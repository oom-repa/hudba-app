import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "./db";
import { bandMembers, bands, playlistItems, playlists, sessions, songNotes, songs, userSongs, type Song } from "./schema";

const unaccented = (column: unknown) => sql`unaccent(${column})`;

/** Kapely, ve kterých je uživatel členem (poddotaz pro podmínky). */
const myBandIds = (userId: string) => sql`(SELECT band_id FROM band_members WHERE user_id = ${userId})`;

/** Písnička je vidět: veřejná, vlastní, nebo z repertoáru mé kapely. */
const visibleSong = (userId: string) =>
  or(eq(songs.isPublic, true), eq(songs.createdBy, userId), sql`${songs.bandId} IN ${myBandIds(userId)}`);

/** Knihovna: veřejné písničky, vlastní a z repertoáru mých kapel; volitelně hledání a filtr „jen moje“. */
export async function searchSongs(userId: string, q: string, onlyMine: boolean) {
  const mine = sql<boolean>`${userSongs.userId} IS NOT NULL`;
  const pattern = `%${q}%`;
  return db()
    .select({ id: songs.id, title: songs.title, artist: songs.artist, key: songs.key, mine, bandName: bands.name })
    .from(songs)
    .leftJoin(userSongs, and(eq(userSongs.songId, songs.id), eq(userSongs.userId, userId)))
    .leftJoin(bands, eq(bands.id, songs.bandId))
    .where(
      and(
        visibleSong(userId),
        q ? or(ilike(unaccented(songs.title), unaccented(pattern)), ilike(unaccented(songs.artist), unaccented(pattern))) : undefined,
        onlyMine ? sql`${userSongs.userId} IS NOT NULL` : undefined,
      ),
    )
    .orderBy(asc(songs.title))
    .limit(200);
}

export async function getSong(id: string) {
  const [song] = await db().select().from(songs).where(eq(songs.id, id));
  return song ?? null;
}

export async function isBandMember(userId: string, bandId: string) {
  const [row] = await db()
    .select({ userId: bandMembers.userId })
    .from(bandMembers)
    .where(and(eq(bandMembers.bandId, bandId), eq(bandMembers.userId, userId)));
  return Boolean(row);
}

/** Smí uživatel písničku vidět? */
export async function canSeeSong(userId: string, song: Pick<Song, "isPublic" | "createdBy" | "bandId">) {
  if (song.isPublic || song.createdBy === userId) return true;
  return song.bandId ? isBandMember(userId, song.bandId) : false;
}

/** Smí uživatel písničku upravit? Autor, nebo člen kapely, do jejíhož repertoáru patří. */
export async function canEditSong(userId: string, song: Pick<Song, "createdBy" | "bandId">) {
  if (song.createdBy === userId) return true;
  return song.bandId ? isBandMember(userId, song.bandId) : false;
}

export async function getNote(userId: string, songId: string) {
  const [row] = await db().select().from(songNotes).where(and(eq(songNotes.userId, userId), eq(songNotes.songId, songId)));
  return row?.note ?? "";
}

export async function isMySong(userId: string, songId: string) {
  const [row] = await db().select().from(userSongs).where(and(eq(userSongs.userId, userId), eq(userSongs.songId, songId)));
  return Boolean(row);
}

/** Osobní playlisty a playlisty mých kapel. */
export async function getPlaylists(userId: string) {
  return db()
    .select({ id: playlists.id, name: playlists.name, bandId: playlists.bandId, bandName: bands.name })
    .from(playlists)
    .leftJoin(bands, eq(bands.id, playlists.bandId))
    .where(or(eq(playlists.userId, userId), sql`${playlists.bandId} IN ${myBandIds(userId)}`))
    .orderBy(sql`${bands.name} NULLS FIRST`, asc(playlists.name));
}

export async function getPlaylist(id: string) {
  const [playlist] = await db().select().from(playlists).where(eq(playlists.id, id));
  return playlist ?? null;
}

/** Playlist uživatele nebo jeho kapely; jinak null. */
export async function getAccessiblePlaylist(userId: string, id: string) {
  const playlist = await getPlaylist(id);
  if (!playlist) return null;
  if (playlist.userId === userId) return playlist;
  return playlist.bandId && (await isBandMember(userId, playlist.bandId)) ? playlist : null;
}

/** Písničky playlistu v pořadí. */
export async function getPlaylistSongs(playlistId: string) {
  return db()
    .select({ itemId: playlistItems.id, song: songs })
    .from(playlistItems)
    .innerJoin(songs, eq(songs.id, playlistItems.songId))
    .where(eq(playlistItems.playlistId, playlistId))
    .orderBy(asc(playlistItems.position));
}

/** Všechny písničky viditelné uživateli (pro náhodné přehrávání knihovny). */
export async function getVisibleSongs(userId: string) {
  return db().select().from(songs).where(visibleSong(userId));
}

export async function getSession(code: string) {
  const [session] = await db().select().from(sessions).where(eq(sessions.code, code.toUpperCase()));
  return session ?? null;
}

export async function getNotesFor(userId: string, songIds: string[]) {
  if (songIds.length === 0) return {};
  const rows = await db()
    .select()
    .from(songNotes)
    .where(and(eq(songNotes.userId, userId), sql`${songNotes.songId} IN ${songIds}`));
  return Object.fromEntries(rows.map((r) => [r.songId, r.note]));
}

/** Kapely uživatele. */
export async function getMyBands(userId: string) {
  return db()
    .select({ id: bands.id, name: bands.name, role: bandMembers.role })
    .from(bandMembers)
    .innerJoin(bands, eq(bands.id, bandMembers.bandId))
    .where(eq(bandMembers.userId, userId))
    .orderBy(asc(bands.name));
}

export async function getBand(id: string) {
  const [band] = await db().select().from(bands).where(eq(bands.id, id));
  return band ?? null;
}

export async function getBandByInvite(code: string) {
  const [band] = await db().select().from(bands).where(eq(bands.inviteCode, code));
  return band ?? null;
}

export async function getBandMembers(bandId: string) {
  return db().select().from(bandMembers).where(eq(bandMembers.bandId, bandId)).orderBy(asc(bandMembers.joinedAt));
}

/** Playlisty kapely. */
export async function getBandPlaylists(bandId: string) {
  return db().select().from(playlists).where(eq(playlists.bandId, bandId)).orderBy(asc(playlists.name));
}

/** Společný repertoár kapely. */
export async function getBandSongs(bandId: string) {
  return db()
    .select({ id: songs.id, title: songs.title, artist: songs.artist })
    .from(songs)
    .where(eq(songs.bandId, bandId))
    .orderBy(asc(songs.title));
}

/** Poslední živé session z playlistů kapely (pro rychlé připojení). */
export async function getBandSessions(bandId: string) {
  return db()
    .select({ code: sessions.code, playlistName: playlists.name, createdAt: sessions.createdAt })
    .from(sessions)
    .innerJoin(playlists, eq(playlists.id, sessions.playlistId))
    .where(eq(playlists.bandId, bandId))
    .orderBy(sql`${sessions.createdAt} DESC`)
    .limit(3);
}
