import { eq } from "drizzle-orm";
import { db } from "./db";
import { demoSeeded, playlistItems, playlists, songNotes, userSongs } from "./schema";

// Ukázková data pro nového uživatele nad lidovkami ze seed.sql: dva playlisty, oblíbené
// písničky (★ moje) a jedna poznámka, ať po přihlášení nevidí prázdné playlisty.

const song = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const DEMO_PLAYLISTS = [
  { name: "Táborák", songs: [1, 2, 5, 6] },
  { name: "Na chatu s kapelou", songs: [3, 7, 8, 9] },
];
const DEMO_MINE = [1, 3, 8];
const DEMO_NOTE = { song: 1, note: "Začínáme dvakrát refrén, pak sloky." };

/** Založí uživateli ukázková data, pokud ještě žádná nedostal a nemá vlastní playlist ani písničku. Idempotentní. */
export async function ensureDemoData(userId: string) {
  try {
    const [done] = await db().select().from(demoSeeded).where(eq(demoSeeded.userId, userId));
    if (done) return;
    await db().transaction(async (tx) => {
      // Primární klíč demo_seeded: souběžný požadavek tu počká a pak nic nevloží.
      const marked = await tx.insert(demoSeeded).values({ userId }).onConflictDoNothing().returning();
      if (!marked.length) return;
      const [ownPlaylist] = await tx.select({ id: playlists.id }).from(playlists).where(eq(playlists.userId, userId)).limit(1);
      const [ownSong] = await tx.select({ id: userSongs.songId }).from(userSongs).where(eq(userSongs.userId, userId)).limit(1);
      if (ownPlaylist || ownSong) return;

      for (const p of DEMO_PLAYLISTS) {
        const [playlist] = await tx.insert(playlists).values({ userId, name: p.name }).returning({ id: playlists.id });
        await tx
          .insert(playlistItems)
          .values(p.songs.map((n, position) => ({ playlistId: playlist.id, songId: song(n), position: position + 1 })));
      }
      await tx.insert(userSongs).values(DEMO_MINE.map((n) => ({ userId, songId: song(n) })));
      await tx.insert(songNotes).values({ userId, songId: song(DEMO_NOTE.song), note: DEMO_NOTE.note });
    });
  } catch (error) {
    console.error("Ukázková data se nepodařilo založit", error); // appka funguje i bez nich
  }
}
