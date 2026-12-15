import { plainTextToChordPro } from "./chordpro.ts";

/**
 * Hromadný import písniček: soubory .cho/.chopro/.txt nebo dlouhý vložený text s oddělovačem.
 * Bez importů přes `@/`, ať jde testovat přes `node --test`.
 */

export type ImportedSong = { title: string; artist: string; key: string; capo: number; tempo: number | null; body: string };

/** Přípony souborů, které import bere. */
export const IMPORT_EXTENSIONS = [".cho", ".chopro", ".chordpro", ".crd", ".pro", ".txt"];

/** Oddělovač písniček ve vloženém textu: řádek jen z pomlček nebo rovnítek (aspoň 3), nebo {new_song}. */
const SEPARATOR = /^\s*(?:-{3,}|={3,}|\{(?:new_song|ns)\})\s*$/m;

/** Rozdělí vložený text na jednotlivé písničky. */
export function splitPasted(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split(new RegExp(SEPARATOR.source, "m"))
    .map((part) => part.trim())
    .filter(Boolean);
}

const META: Record<string, keyof ImportedSong> = {
  title: "title",
  t: "title",
  artist: "artist",
  subtitle: "artist",
  st: "artist",
  key: "key",
  capo: "capo",
  tempo: "tempo",
};

/** Rozpozná jednu písničku z textu (ChordPro nebo akordy nad řádky). Název bere z {title}, jména souboru nebo prvního řádku. */
export function parseSongText(text: string, fileName = ""): ImportedSong | null {
  const meta: Partial<Record<keyof ImportedSong, string>> = {};
  const rest: string[] = [];

  for (const line of text.replace(/\r/g, "").replace(/^﻿/, "").split("\n")) {
    const directive = line.trim().match(/^\{(\w+)\s*:\s*(.*)\}$/);
    const field = directive && META[directive[1].toLowerCase()];
    if (field) meta[field] = directive[2].trim();
    else rest.push(line.trimEnd());
  }

  while (rest.length && rest[0].trim() === "") rest.shift();
  let title = meta.title ?? fileName.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim();
  let artist = meta.artist ?? "";

  // Bez {title} a jména souboru: první řádek je název, případně „Název – Interpret“.
  if (!title && rest.length) {
    const first = rest.shift()!.trim();
    const [name, ...by] = first.split(/\s+[–—-]\s+/);
    title = name.trim();
    if (!artist && by.length) artist = by.join(" - ").trim();
  }

  while (rest.length && rest[0].trim() === "") rest.shift();
  const raw = rest.join("\n").trimEnd();
  if (!title && !raw) return null;

  // Akordy nad řádky (bez [akordů] v textu) převedeme na ChordPro.
  const body = /\[[^\]]+\]/.test(raw) ? raw : plainTextToChordPro(raw);
  const tempo = Number.parseInt(meta.tempo ?? "", 10);

  return {
    title: (title || "Bez názvu").slice(0, 200),
    artist: artist.slice(0, 200),
    key: (meta.key ?? "").slice(0, 10),
    capo: Number.parseInt(meta.capo ?? "", 10) || 0,
    tempo: tempo > 0 ? tempo : null,
    body,
  };
}
