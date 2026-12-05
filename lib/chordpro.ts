// ChordPro: akordy v hranatých závorkách přímo v textu, např. "[C]Skákal pes [G]přes oves".
// Podporované direktivy: {title}, {artist}, {comment}/{c}, {start_of_chorus}/{soc}, {end_of_chorus}/{eoc}.

export type Segment = { chord: string; text: string };
export type Line =
  | { type: "lyrics"; segments: Segment[]; chorus: boolean }
  | { type: "comment"; text: string }
  | { type: "empty" };

const SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "H"];
const FLATS: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#", B: "A#", Hb: "A#" };

export function parseChordPro(body: string): Line[] {
  const lines: Line[] = [];
  let chorus = false;

  for (const raw of body.replace(/\r/g, "").split("\n")) {
    const line = raw.trimEnd();
    const directive = line.trim().match(/^\{(\w+)(?::\s*(.*))?\}$/);

    if (directive) {
      const [, name, value = ""] = directive;
      if (name === "soc" || name === "start_of_chorus") chorus = true;
      else if (name === "eoc" || name === "end_of_chorus") chorus = false;
      else if (name === "c" || name === "comment") lines.push({ type: "comment", text: value });
      continue; // title/artist apod. jsou v polích písničky
    }

    if (line.trim() === "") {
      lines.push({ type: "empty" });
      continue;
    }

    const segments: Segment[] = [];
    const parts = line.split(/\[([^\]]*)\]/); // liché indexy jsou akordy
    if (parts[0] !== "") segments.push({ chord: "", text: parts[0] });
    for (let i = 1; i < parts.length; i += 2) segments.push({ chord: parts[i], text: parts[i + 1] ?? "" });
    lines.push({ type: "lyrics", segments, chorus });
  }

  return lines;
}

/** Posune akord o daný počet půltónů (C → D při +2). Zachová basový tón (C/G). */
export function transposeChord(chord: string, semitones: number): string {
  if (!chord || semitones % 12 === 0) return chord;
  return chord
    .split("/")
    .map((part) => {
      const match = part.match(/^([A-H])(#|b)?(.*)$/);
      if (!match) return part;
      const [, letter, accidental = "", rest] = match;
      const root = FLATS[letter + accidental] ?? letter + accidental;
      const index = SHARPS.indexOf(root);
      if (index === -1) return part;
      return SHARPS[(((index + semitones) % 12) + 12) % 12] + rest;
    })
    .join("/");
}

const CHORD = /^[A-H](#|b)?(m|mi|maj|dim|aug|sus|add)?\d*(\/[A-H](#|b)?)?$/;

function isChordLine(line: string) {
  const tokens = line.trim().split(/\s+/);
  return line.trim() !== "" && tokens.every((t) => CHORD.test(t));
}

/** Převede prostý text s akordy nad řádky na ChordPro. */
export function plainTextToChordPro(text: string): string {
  const lines = text.replace(/\r/g, "").split("\n");
  const out: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!isChordLine(line)) {
      out.push(line);
      continue;
    }

    const lyrics = i + 1 < lines.length && !isChordLine(lines[i + 1]) ? lines[++i] : "";
    const chords = [...line.matchAll(/\S+/g)].map((m) => ({ chord: m[0], at: m.index }));
    let result = lyrics.padEnd(Math.max(...chords.map((c) => c.at)), " ");
    // vkládáme odzadu, aby se nerozhodily pozice
    for (const { chord, at } of chords.reverse()) result = `${result.slice(0, at)}[${chord}]${result.slice(at)}`;
    out.push(result.trimEnd());
  }

  return out.join("\n");
}
