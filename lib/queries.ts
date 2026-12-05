import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "./db";
import { playlistItems, playlists, sessions, songNotes, songs, userSongs } from "./schema";

const unaccented = (column: unknown) => sql`unaccent(${column})`;

/** Knihovna: veřejné písničky a vlastní; volitelně hledání a filtr „jen moje“. */
export async function searchSongs(userId: string, q: string, onlyMine: boolean) {
  const mine = sql<boolean>`${userSongs.userId} IS NOT NULL`;
  const pattern = `%${q}%`;
  return db()
    .select({ id: songs.id, title: songs.title, artist: songs.artist, key: songs.key, mine })
    .from(songs)
    .leftJoin(userSongs, and(eq(userSongs.songId, songs.id), eq(userSongs.userId, userId)))
    .where(
      and(
        or(eq(songs.isPublic, true), eq(songs.createdBy, userId)),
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

export async function getNote(userId: string, songId: string) {
  const [row] = await db().select().from(songNotes).where(and(eq(songNotes.userId, userId), eq(songNotes.songId, songId)));
  return row?.note ?? "";
}

export async function isMySong(userId: string, songId: string) {
  const [row] = await db().select().from(userSongs).where(and(eq(userSongs.userId, userId), eq(userSongs.songId, songId)));
  return Boolean(row);
}

export async function getPlaylists(userId: string) {
  return db().select().from(playlists).where(eq(playlists.userId, userId)).orderBy(asc(playlists.name));
}

export async function getPlaylist(id: string) {
  const [playlist] = await db().select().from(playlists).where(eq(playlists.id, id));
  return playlist ?? null;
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
  return db()
    .select()
    .from(songs)
    .where(or(eq(songs.isPublic, true), eq(songs.createdBy, userId)));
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
