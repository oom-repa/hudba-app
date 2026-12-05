"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { plainTextToChordPro } from "@/lib/chordpro";
import { db } from "@/lib/db";
import { getPlaylist, getSession, getSong } from "@/lib/queries";
import { playlistItems, playlists, sessions, songNotes, songs, userSongs } from "@/lib/schema";

// Oprávnění (v původním zadání RLS) hlídáme tady: upravovat smí jen autor/vlastník.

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
    isPublic: formData.get("isPublic") === "on",
  };

  let songId = id;
  if (id) {
    await db().update(songs).set(values).where(and(eq(songs.id, id), eq(songs.createdBy, user.id)));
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

export async function createPlaylist(formData: FormData) {
  const user = await requireUser();
  const [playlist] = await db()
    .insert(playlists)
    .values({ userId: user.id, name: String(formData.get("name")) })
    .returning();
  redirect(`/playlists/${playlist.id}`);
}

async function ownPlaylist(playlistId: string) {
  const user = await requireUser();
  const playlist = await getPlaylist(playlistId);
  if (playlist?.userId !== user.id) throw new Error("Cizí playlist");
  return { user, playlist };
}

export async function addToPlaylist(playlistId: string, songId: string) {
  const { user } = await ownPlaylist(playlistId);
  const song = await getSong(songId);
  if (!song || (!song.isPublic && song.createdBy !== user.id)) throw new Error("Cizí soukromá písnička");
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

export async function startSession(playlistId: string) {
  const { user } = await ownPlaylist(playlistId);
  const [first] = await db()
    .select({ songId: playlistItems.songId })
    .from(playlistItems)
    .where(eq(playlistItems.playlistId, playlistId))
    .orderBy(playlistItems.position)
    .limit(1);

  const code = Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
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
