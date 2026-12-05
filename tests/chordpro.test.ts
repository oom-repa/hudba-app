import assert from "node:assert/strict";
import { test } from "node:test";
import { parseChordPro, plainTextToChordPro, transposeChord } from "../lib/chordpro.ts";

test("parser rozdělí řádek na akordy a text a pozná refrén", () => {
  const lines = parseChordPro("{soc}\n[C]Skákal pes [G]přes oves\n{eoc}");
  assert.deepEqual(lines[0], {
    type: "lyrics",
    chorus: true,
    segments: [
      { chord: "C", text: "Skákal pes " },
      { chord: "G", text: "přes oves" },
    ],
  });
});

test("transpozice posouvá akordy včetně basu a béček", () => {
  assert.equal(transposeChord("C", 2), "D");
  assert.equal(transposeChord("Am7", 3), "Cm7");
  assert.equal(transposeChord("G/H", -2), "F/A");
  assert.equal(transposeChord("Bb", 1), "H");
});

test("prostý text s akordy nad řádkem se převede na ChordPro", () => {
  assert.equal(plainTextToChordPro("C          G\nSkákal pes přes oves"), "[C]Skákal pes [G]přes oves");
});
