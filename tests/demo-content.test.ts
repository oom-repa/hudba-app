import assert from "node:assert/strict";
import { test } from "node:test";
import { DEMO_BAND, DEMO_BAND_SONGS, DEMO_PERSONAL, demoBandPlaylists, nextWeekday } from "../lib/demo-content.ts";

test("playlisty kapely mají data relativně k dnešku (zkouška ve čtvrtek, koncert v sobotu po ní)", () => {
  const monday = new Date("2026-12-14T10:00:00Z");
  assert.equal(nextWeekday(monday, 4).toISOString().slice(0, 10), "2026-12-17");
  assert.equal(nextWeekday(new Date("2026-12-17T10:00:00Z"), 4).toISOString().slice(0, 10), "2026-12-24");
  const [rehearsal, concert] = demoBandPlaylists(monday);
  assert.match(rehearsal.name, /17\. 12\./);
  assert.match(concert.name, /19\. 12\./);
});

test("výchozí sada neobsahuje testovací zbytky", () => {
  const texts = [
    DEMO_BAND.name,
    ...DEMO_BAND_SONGS.flatMap((s) => [s.title, s.artist, s.body]),
    ...demoBandPlaylists().map((p) => p.name),
    ...Object.values(DEMO_PERSONAL).flatMap((p) => [...p.playlists.map((x) => x.name), ...p.notes.map((n) => n.note)]),
  ];
  for (const text of texts) {
    assert.doesNotMatch(text, /\b(test|e2e|lorem|asdf|xxx)\b/i, text);
  }
});
