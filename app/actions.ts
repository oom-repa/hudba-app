"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { plainTextToChordPro } from "@/lib/chordpro";
import { db } from "@/lib/db";
import { resetDemoData } from "@/lib/demo-data";
import { canEditSong, canSeeSong, getAccessiblePlaylist, getBandByInvite, getSession, getSong, isBandMember } from "@/lib/queries";
import { bandMembers, bands, playlistItems, playlists, sessions, songNotes, songs, userSongs } from "@/lib/schema";

// Oprávnění (v původním zadání RLS) hlídáme tady: upravovat smí autor/vlastník, u kapely kterýkoli člen.

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const randomCode = (length: number) =>
  Array.from({ length }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join("");

/**
 * Viditelnost z formuláře: "public", "private" nebo "band:<id>" (repertoár kapely, jen pro členy).
 * Kapelu ověří členstvím; cizí kapela spadne na soukromou.
 */
async function visibility(userId: string, value: FormDataEntryValue | null) {
  const raw = String(value ?? "public");
  if (raw.startsWith("band:")) {
    const bandId = raw.slice(5);
    if (await isBandMember(userId, bandId)) return { isPublic: false, bandId };
    return { isPublic: false, bandId: null };
  }
  return { isPublic: raw !== "private", bandId: null };
}

export async function saveSong(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");
  const tempo = Number(formData.get("tempo"));
  const values = {
    title: String(formData.get("title")),
    artist: String(formData.get("artist") ?? ""),
    key: String(formData.get("key") ?? ""),
    capo: Number(formData.get("capo") ?? 0),
    tempo: tempo > 0 ? tempo : null,
    bodyChordpro: String(formData.get("body") ?? ""),
    ...(await visibility(user.id, formData.get("visibility"))),
  };

  let songId = id;
  if (id) {
    const song = await getSong(id);
    if (!song || !(await canEditSong(user.id, song))) throw new Error("Cizí písnička");
    await db().update(songs).set(values).where(eq(songs.id, id));
  } else {
    const [created] = await db().insert(songs).values({ ...values, createdBy: user.id }).returning({ id: songs.id });
    songId = created.id;
    await db().insert(userSongs).values({ userId: user.id, songId }).onConflictDoNothing();
  }
  redirect(`/songs/${songId}`);
}

/** Převede vložený prostý text s akordy nad řádky na ChordPro (pro editor). */
export async function convertPlainText(text: string) {
  return plainTextToChordPro(text);
}

export async function toggleMySong(songId: string) {
  const user = await requireUser();
  const where = and(eq(userSongs.userId, user.id), eq(userSongs.songId, songId));
  const deleted = await db().delete(userSongs).where(where).returning();
  if (deleted.length === 0) await db().insert(userSongs).values({ userId: user.id, songId });
  revalidatePath(`/songs/${songId}`);
}

export async function saveNote(songId: string, note: string) {
  const user = await requireUser();
  await db()
    .insert(songNotes)
    .values({ userId: user.id, songId, note })
    .onConflictDoUpdate({ target: [songNotes.userId, songNotes.songId], set: { note } });
}

/** Nový playlist: osobní, nebo (pole bandId) společný playlist kapely. */
export async function createPlaylist(formData: FormData) {
  const user = await requireUser();
  const bandId = String(formData.get("bandId") ?? "");
  if (bandId && !(await isBandMember(user.id, bandId))) throw new Error("Cizí kapela");
  const [playlist] = await db()
    .insert(playlists)
    .values({ userId: user.id, name: String(formData.get("name")), bandId: bandId || null })
    .returning();
  redirect(`/playlists/${playlist.id}`);
}

/** Playlist uživatele nebo jeho kapely (upravovat smí všichni členové). */
async function ownPlaylist(playlistId: string) {
  const user = await requireUser();
  const playlist = await getAccessiblePlaylist(user.id, playlistId);
  if (!playlist) throw new Error("Cizí playlist");
  return { user, playlist };
}

export async function addToPlaylist(playlistId: string, songId: string) {
  const { user } = await ownPlaylist(playlistId);
  const song = await getSong(songId);
  if (!song || !(await canSeeSong(user.id, song))) throw new Error("Cizí soukromá písnička");
  await db()
    .insert(playlistItems)
    .values({
      playlistId,
      songId,
      position: sql`(SELECT coalesce(max(position), 0) + 1 FROM playlist_items WHERE playlist_id = ${playlistId})`,
    });
  revalidatePath(`/playlists/${playlistId}`);
}

export async function removeFromPlaylist(playlistId: string, itemId: string) {
  await ownPlaylist(playlistId);
  await db().delete(playlistItems).where(and(eq(playlistItems.id, itemId), eq(playlistItems.playlistId, playlistId)));
  revalidatePath(`/playlists/${playlistId}`);
}

/** Uloží nové pořadí položek (pole id v pořadí). */
export async function reorderPlaylist(playlistId: string, itemIds: string[]) {
  await ownPlaylist(playlistId);
  for (const [index, itemId] of itemIds.entries()) {
    await db()
      .update(playlistItems)
      .set({ position: index + 1 })
      .where(and(eq(playlistItems.id, itemId), eq(playlistItems.playlistId, playlistId)));
  }
  revalidatePath(`/playlists/${playlistId}`);
}

/** Živou session smí spustit kdokoli, kdo má k playlistu přístup (u kapely kterýkoli člen). */
export async function startSession(playlistId: string) {
  const { user } = await ownPlaylist(playlistId);
  const [first] = await db()
    .select({ songId: playlistItems.songId })
    .from(playlistItems)
    .where(eq(playlistItems.playlistId, playlistId))
    .orderBy(playlistItems.position)
    .limit(1);

  const code = randomCode(6);
  await db().insert(sessions).values({ code, playlistId, leaderId: user.id, currentSongId: first?.songId ?? null });
  redirect(`/live/${code}`);
}

/** Leader přepne aktuální písničku; pozice se vrací na začátek. */
export async function setSessionSong(code: string, songId: string) {
  const user = await requireUser();
  const session = await getSession(code);
  if (session?.leaderId !== user.id) throw new Error("Jen leader může přepínat");
  await db().update(sessions).set({ currentSongId: songId, scrollPosition: 0 }).where(eq(sessions.id, session.id));
}

/** Založí kapelu; zakladatel je její první člen (owner). */
export async function createBand(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Chybí název kapely");
  const [band] = await db()
    .insert(bands)
    .values({ name, inviteCode: randomCode(10), createdBy: user.id })
    .returning({ id: bands.id });
  await db().insert(bandMembers).values({ bandId: band.id, userId: user.id, name: user.name || user.email, role: "owner" });
  redirect(`/bands/${band.id}`);
}

/** Přidá přihlášeného uživatele do kapely podle kódu z pozvánky. */
export async function joinBand(inviteCode: string) {
  const user = await requireUser();
  const band = await getBandByInvite(inviteCode);
  if (!band) throw new Error("Pozvánka neplatí");
  await db()
    .insert(bandMembers)
    .values({ bandId: band.id, userId: user.id, name: user.name || user.email })
    .onConflictDoNothing();
  redirect(`/bands/${band.id}`);
}

type ImportInput = { title: string; artist: string; key: string; capo: number; tempo: number | null; body: string };

/**
 * Hromadný import (lib/song-import.ts rozpozná písničky v prohlížeči): uloží je najednou jako
 * soukromé nebo do repertoáru kapely, přidá do „mých písniček“ a volitelně z nich založí playlist.
 */
export async function importSongs(input: ImportInput[], visibilityValue: string, playlistName: string) {
  const user = await requireUser();
  const vis = await visibility(user.id, visibilityValue || "private");
  const values = input
    .filter((s) => String(s.title ?? "").trim())
    .slice(0, 200)
    .map((s) => ({
      title: String(s.title).trim().slice(0, 200),
      artist: String(s.artist ?? "").slice(0, 200),
      key: String(s.key ?? "").slice(0, 10),
      capo: Number(s.capo) || 0,
      tempo: Number(s.tempo) > 0 ? Number(s.tempo) : null,
      bodyChordpro: String(s.body ?? ""),
      createdBy: user.id,
      ...vis,
    }));
  if (values.length === 0) throw new Error("Žádná písnička k importu");

  const created = await db().insert(songs).values(values).returning({ id: songs.id });
  await db()
    .insert(userSongs)
    .values(created.map((c) => ({ userId: user.id, songId: c.id })))
    .onConflictDoNothing();

  const name = playlistName.trim();
  if (name) {
    const [playlist] = await db()
      .insert(playlists)
      .values({ userId: user.id, name, bandId: vis.bandId })
      .returning({ id: playlists.id });
    await db()
      .insert(playlistItems)
      .values(created.map((c, i) => ({ playlistId: playlist.id, songId: c.id, position: i + 1 })));
    redirect(`/playlists/${playlist.id}`);
  }
  redirect(vis.bandId ? `/bands/${vis.bandId}` : "/?mine=1");
}

/** „Přegenerovat demo data“ (stránka O tomto demu): demo do výchozího stavu, data k dnešku. Jen po přihlášení. */
export async function regenerateDemoData() {
  await requireUser();
  await resetDemoData();
  revalidatePath("/", "layout");
}
