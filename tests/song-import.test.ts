import assert from "node:assert/strict";
import { test } from "node:test";
import { parseSongText, splitPasted } from "../lib/song-import.ts";

test("ChordPro soubor: metadata z direktiv, tělo beze změny", () => {
  const song = parseSongText("{title: Pod mostem}\n{artist: Kapela Ze Zkušebny}\n{key: G}\n{capo: 2}\n{tempo: 96}\n[G]Pod mostem [D]teče řeka", "soubor.cho");
  assert.deepEqual(song, {
    title: "Pod mostem",
    artist: "Kapela Ze Zkušebny",
    key: "G",
    capo: 2,
    tempo: 96,
    body: "[G]Pod mostem [D]teče řeka",
  });
});

test("bez {title} se název bere ze jména souboru a akordy nad řádky se převedou", () => {
  const song = parseSongText("C          G\nSkákal pes přes oves", "Skakal_pes.txt");
  assert.equal(song?.title, "Skakal pes");
  assert.equal(song?.body, "[C]Skákal pes [G]přes oves");
});

test("vložený text: oddělovač --- a název z prvního řádku včetně interpreta", () => {
  const parts = splitPasted("První – lidová\n[C]la la\n---\nDruhá\n[G]li li\n\n===\n\n{title: Třetí}\n[D]lo");
  assert.equal(parts.length, 3);
  const songs = parts.map((p) => parseSongText(p));
  assert.deepEqual(
    songs.map((s) => [s?.title, s?.artist, s?.body]),
    [
      ["První", "lidová", "[C]la la"],
      ["Druhá", "", "[G]li li"],
      ["Třetí", "", "[D]lo"],
    ],
  );
});
