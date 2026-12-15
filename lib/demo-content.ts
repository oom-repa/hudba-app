/**
 * Výchozí obsah dema: vymyšlená kapela „Pod Lípou“, její vlastní (vymyšlené) písničky, playlisty
 * s daty relativně k dnešku a živá session s pevným kódem. Lidovky jsou ze seed.sql.
 * Bez importů přes `@/`, ať jde testovat přes `node --test`.
 */

const id = (prefix: string, n: number) => `00000000-0000-4000-8000-${prefix}${String(n).padStart(12 - prefix.length, "0")}`;

/** Lidovka ze seed.sql (1–10). */
export const seedSong = (n: number) => id("", n);
export const DEMO_BAND_ID = id("b", 1);
export const DEMO_BAND = { name: "Pod Lípou", inviteCode: "DEMOPODLIPOU" };
/** Kód živé session, ke které se připojí „host kapely“. */
export const DEMO_SESSION_CODE = "KAPELA";
/** Vedoucí session, dokud se kapelník poprvé nepřihlásí. */
export const DEMO_LEADER_PLACEHOLDER = "demo:kapelnik";

export const DEMO_BAND_SONGS = [
  {
    id: id("c", 1),
    title: "Píseň ze zkušebny",
    key: "G",
    tempo: 110,
    body: "{c: Intro: G D Em C}\n[G]Ve čtvrtek večer [D]dole ve sklepě\n[Em]ladí se struny [C]a basa tepe,\n[G]zpěvačka zpívá, [D]bubeník spí,\n[C]kapelník počítá [D]raz, dva a [G]tři.\n\n{soc}\n[C]Hrej, hrej, [G]ať je to slyšet až ven,\n[C]hrej, hrej, [D]zítra je zas [G]den.\n{eoc}",
  },
  {
    id: id("c", 2),
    title: "Tramvají na koncert",
    key: "D",
    tempo: 126,
    body: "[D]Tramvají jedem [A]s kytarou v klíně,\n[G]seznam písniček [A]na rubu účtenky,\n[D]v sále už čekaj [A]kamarádi,\n[G]hrajem, co [A]máme [D]rádi.\n\n{soc}\n[G]Na na na, [D]na na na,\n[A]dneska se hraje [D]do rána.\n{eoc}",
  },
  {
    id: id("c", 3),
    title: "Ukolébavka pro bubeníka",
    key: "Am",
    tempo: 72,
    body: "[Am]Spinkej, bubeníku, [Dm]paličky dej spát,\n[G]činely už zvoní [C]jenom potichu,\n[Am]zítra zase [E]budeš do rytmu [Am]hrát.",
  },
].map((s) => ({ ...s, artist: "Pod Lípou (vlastní)", capo: 0 }));

const [c1, c2, c3] = DEMO_BAND_SONGS.map((s) => s.id);

const DAY = 24 * 60 * 60 * 1000;

/** Nejbližší daný den v týdnu po dnešku (0 = neděle … 6 = sobota). */
export function nextWeekday(today: Date, weekday: number): Date {
  const diff = (weekday - today.getDay() + 7) % 7 || 7;
  return new Date(today.getTime() + diff * DAY);
}

const czDay = (date: Date) =>
  date.toLocaleDateString("cs-CZ", { weekday: "short", day: "numeric", month: "numeric", timeZone: "Europe/Prague" });

/** Playlisty kapely s daty relativně k dnešku: nejbližší zkouška (čtvrtek) a koncert (sobota po ní). */
export function demoBandPlaylists(today = new Date()) {
  const rehearsal = nextWeekday(today, 4);
  const concert = nextWeekday(rehearsal, 6);
  return [
    { id: id("d", 1), name: `Zkouška – ${czDay(rehearsal)}`, songs: [c1, c2, c3, seedSong(3)] },
    { id: id("d", 2), name: `Koncert – ${czDay(concert)}`, songs: [c2, seedSong(1), seedSong(8), c1, seedSong(10)] },
  ];
}

/** Playlist, ze kterého běží demo živá session. */
export const DEMO_SESSION_PLAYLIST = id("d", 2);

/** Osobní obsah každého demo účtu podle role. */
export const DEMO_PERSONAL = {
  kapelnik: {
    bandRole: "owner",
    playlists: [{ name: "Táborák", songs: [1, 2, 5, 6].map(seedSong) }],
    mine: [seedSong(1), seedSong(3), seedSong(8), c1],
    notes: [
      { songId: c1, note: "Intro 2×, na konci zpomalit a zastavit na G." },
      { songId: seedSong(1), note: "Začínáme dvakrát refrén, pak sloky." },
    ],
  },
  clen: {
    bandRole: "member",
    playlists: [{ name: "Na chatu", songs: [3, 7, 8, 9].map(seedSong) }],
    mine: [seedSong(9), c2],
    notes: [{ songId: c2, note: "V refrénu druhý hlas o tercii výš." }],
  },
} as const;

export const daysAgo = (days: number, today = new Date()) => new Date(today.getTime() - days * DAY);
