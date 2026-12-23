import { and, eq, sql } from "drizzle-orm";
import { db } from "./db";
import { DEMO_ACCOUNTS, demoAccountByEmail, type DemoAccount } from "./demo-account";
import {
  DEMO_BAND,
  DEMO_BAND_ID,
  DEMO_BAND_SONGS,
  DEMO_LEADER_PLACEHOLDER,
  DEMO_PERSONAL,
  DEMO_SESSION_CODE,
  DEMO_SESSION_PLAYLIST,
  daysAgo,
  demoBandPlaylists,
} from "./demo-content";
import {
  bandMembers,
  bands,
  demoAccounts,
  demoSeeded,
  playlistItems,
  playlists,
  sessions,
  songNotes,
  songs,
  userSongs,
} from "./schema";

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
type User = { id: string; email: string; name?: string | null };

// Ukázková data nad lidovkami ze seed.sql. Demo účty (lib/demo-account.ts) dostanou kapelu
// „Pod Lípou“ s repertoárem, playlisty a živou session (lib/demo-content.ts); běžný nový
// uživatel dva playlisty, oblíbené písničky a poznámku, ať po přihlášení nevidí prázdno.

const song = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const DEFAULT_PLAYLISTS = [
  { name: "Táborák", songs: [1, 2, 5, 6] },
  { name: "Na chatu s kapelou", songs: [3, 7, 8, 9] },
];
const DEFAULT_MINE = [1, 3, 8];
const DEFAULT_NOTE = { song: 1, note: "Začínáme dvakrát refrén, pak sloky." };

/** Založí uživateli ukázková data, pokud ještě žádná nedostal. Idempotentní. */
export async function ensureDemoData(user: User) {
  try {
    const account = demoAccountByEmail(user.email);
    if (account) await registerDemoAccount(user, account);

    const [done] = await db().select().from(demoSeeded).where(eq(demoSeeded.userId, user.id));
    if (done) return;
    await db().transaction(async (tx) => {
      // Primární klíč demo_seeded: souběžný požadavek tu počká a pak nic nevloží.
      const marked = await tx.insert(demoSeeded).values({ userId: user.id }).onConflictDoNothing().returning();
      if (!marked.length) return;
      if (account) {
        await seedSharedDemo(tx);
        await seedDemoAccount(tx, user.id, account);
        return;
      }
      const [ownPlaylist] = await tx.select({ id: playlists.id }).from(playlists).where(eq(playlists.userId, user.id)).limit(1);
      const [ownSong] = await tx.select({ id: userSongs.songId }).from(userSongs).where(eq(userSongs.userId, user.id)).limit(1);
      if (ownPlaylist || ownSong) return;
      await seedPersonal(tx, user.id, {
        playlists: DEFAULT_PLAYLISTS.map((p) => ({ name: p.name, songs: p.songs.map(song) })),
        mine: DEFAULT_MINE.map(song),
        notes: [{ songId: song(DEFAULT_NOTE.song), note: DEFAULT_NOTE.note }],
      });
    });
  } catch (error) {
    console.error("Ukázková data se nepodařilo založit", error); // appka funguje i bez nich
  }
}

/** Zapamatuje si user_id demo účtu (pro přegenerování dat). */
async function registerDemoAccount(user: User, account: DemoAccount) {
  await db()
    .insert(demoAccounts)
    .values({ email: account.email, userId: user.id, role: account.role })
    .onConflictDoUpdate({ target: demoAccounts.email, set: { userId: user.id, lastLoginAt: new Date() } });
}

/** Společná část dema: kapela, její repertoár, playlisty a živá session. Idempotentní. */
export async function seedSharedDemo(tx: Tx, today = new Date()) {
  await tx
    .insert(bands)
    .values({ id: DEMO_BAND_ID, ...DEMO_BAND, createdBy: DEMO_LEADER_PLACEHOLDER, createdAt: daysAgo(60, today) })
    .onConflictDoNothing();
  await tx
    .insert(songs)
    .values(
      DEMO_BAND_SONGS.map((s, i) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        key: s.key,
        capo: s.capo,
        tempo: s.tempo,
        bodyChordpro: s.body,
        createdBy: DEMO_LEADER_PLACEHOLDER,
        isPublic: false,
        bandId: DEMO_BAND_ID,
        createdAt: daysAgo(40 - i * 10, today),
      })),
    )
    .onConflictDoNothing();

  for (const [i, p] of demoBandPlaylists(today).entries()) {
    const created = await tx
      .insert(playlists)
      .values({ id: p.id, userId: DEMO_LEADER_PLACEHOLDER, name: p.name, bandId: DEMO_BAND_ID, createdAt: daysAgo(7 - i * 3, today) })
      .onConflictDoNothing()
      .returning({ id: playlists.id });
    if (created.length) {
      await tx.insert(playlistItems).values(p.songs.map((songId, position) => ({ playlistId: p.id, songId, position: position + 1 })));
    }
  }

  const leader = await tx.select({ userId: demoAccounts.userId }).from(demoAccounts).where(eq(demoAccounts.role, "kapelnik"));
  const first = demoBandPlaylists(today).find((p) => p.id === DEMO_SESSION_PLAYLIST)!.songs[0];
  await tx
    .insert(sessions)
    .values({
      code: DEMO_SESSION_CODE,
      playlistId: DEMO_SESSION_PLAYLIST,
      leaderId: leader[0]?.userId ?? DEMO_LEADER_PLACEHOLDER,
      currentSongId: first,
    })
    .onConflictDoNothing();
}

/** Osobní část demo účtu podle role: členství v kapele, playlist, ★ moje a poznámky. */
async function seedDemoAccount(tx: Tx, userId: string, account: DemoAccount) {
  const personal = DEMO_PERSONAL[account.role];
  await tx
    .insert(bandMembers)
    .values({ bandId: DEMO_BAND_ID, userId, name: account.name, role: personal.bandRole })
    .onConflictDoNothing();
  if (account.role === "kapelnik") {
    // Kapelník vede demo session a je zakladatel kapely i autor jejího repertoáru.
    await tx.update(sessions).set({ leaderId: userId }).where(eq(sessions.code, DEMO_SESSION_CODE));
    await tx.update(bands).set({ createdBy: userId }).where(eq(bands.id, DEMO_BAND_ID));
    await tx.update(songs).set({ createdBy: userId }).where(and(eq(songs.bandId, DEMO_BAND_ID), eq(songs.createdBy, DEMO_LEADER_PLACEHOLDER)));
    await tx.update(playlists).set({ userId }).where(and(eq(playlists.bandId, DEMO_BAND_ID), eq(playlists.userId, DEMO_LEADER_PLACEHOLDER)));
  }
  await seedPersonal(tx, userId, {
    playlists: personal.playlists.map((p) => ({ name: p.name, songs: [...p.songs] })),
    mine: [...personal.mine],
    notes: [...personal.notes],
  });
}

async function seedPersonal(
  tx: Tx,
  userId: string,
  data: { playlists: { name: string; songs: string[] }[]; mine: string[]; notes: { songId: string; note: string }[] },
) {
  for (const p of data.playlists) {
    const [playlist] = await tx.insert(playlists).values({ userId, name: p.name }).returning({ id: playlists.id });
    await tx.insert(playlistItems).values(p.songs.map((songId, position) => ({ playlistId: playlist.id, songId, position: position + 1 })));
  }
  if (data.mine.length) await tx.insert(userSongs).values(data.mine.map((songId) => ({ userId, songId }))).onConflictDoNothing();
  for (const n of data.notes) await tx.insert(songNotes).values({ userId, ...n }).onConflictDoNothing();
}

/** Zajistí demo kapelu a živou session pro hosta bez účtu; vrací kód session. */
export async function ensureDemoSession() {
  await db().transaction((tx) => seedSharedDemo(tx));
  return DEMO_SESSION_CODE;
}


/** Písně z automatických testů: jméno končí časem v ms, např. „E2E píseň 1796479217219“. */
export const TEST_SONG_TITLE = "^(E2E|Live|Soukromá) .*[0-9]{13}$";

/**
 * „Přegenerovat demo data“: smaže všechno, co patří demo účtům a demo kapele (písničky, playlisty,
 * poznámky, session, členství), a nahraje výchozí sadu znovu s daty k dnešku. Data běžných
 * uživatelů nemění (jen z jejich playlistů zmizí smazané demo písničky). Uklidí i písně po testech. Lidovky ze seed.sql zůstávají.
 */
export async function resetDemoData(today = new Date()) {
  const demoUsers = sql`(SELECT user_id FROM demo_accounts)`;
  const owners = sql`(SELECT user_id FROM demo_accounts UNION SELECT ${DEMO_LEADER_PLACEHOLDER}::text)`;
  await db().transaction(async (tx) => {
    const demoSongs = sql`(SELECT id FROM songs WHERE band_id = ${DEMO_BAND_ID} OR created_by IN ${owners}
        OR title ~ ${TEST_SONG_TITLE})`;
    const demoPlaylists = sql`(SELECT id FROM playlists WHERE band_id = ${DEMO_BAND_ID} OR user_id IN ${owners})`;
    await tx.execute(
      sql`DELETE FROM sessions WHERE code = ${DEMO_SESSION_CODE} OR leader_id IN ${owners}
          OR playlist_id IN ${demoPlaylists} OR current_song_id IN ${demoSongs}`,
    );
    await tx.execute(sql`DELETE FROM playlists WHERE id IN ${demoPlaylists}`);
    await tx.execute(sql`DELETE FROM songs WHERE id IN ${demoSongs}`);
    await tx.execute(sql`DELETE FROM user_songs WHERE user_id IN ${demoUsers}`);
    await tx.execute(sql`DELETE FROM song_notes WHERE user_id IN ${demoUsers}`);
    await tx.execute(sql`DELETE FROM band_members WHERE user_id IN ${demoUsers}`);
    await tx.execute(sql`DELETE FROM bands WHERE id = ${DEMO_BAND_ID} OR created_by IN ${owners}`);
    await tx.execute(sql`DELETE FROM demo_seeded WHERE user_id IN ${demoUsers}`);

    await seedSharedDemo(tx, today);
    const registered = await tx.select().from(demoAccounts);
    for (const row of registered) {
      const account = DEMO_ACCOUNTS.find((a) => a.email === row.email);
      if (!account) continue;
      await tx.insert(demoSeeded).values({ userId: row.userId }).onConflictDoNothing();
      await seedDemoAccount(tx, row.userId, account);
    }
  });
}
