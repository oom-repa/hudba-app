"use client";

import Link from "next/link";
import { useState } from "react";
import { convertPlainText, saveSong } from "@/app/actions";
import type { Song } from "@/lib/schema";
import { SongBody } from "./song-body";

/** Editor písničky v ChordPro s živým náhledem a importem prostého textu. */
export function SongEditor({ song, bands, defaultBandId }: { song?: Song; bands: { id: string; name: string }[]; defaultBandId?: string }) {
  const [body, setBody] = useState(song?.bodyChordpro ?? "");
  const [plain, setPlain] = useState("");

  return (
    <form action={saveSong} className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-2">
      <div className="space-y-3">
        <input type="hidden" name="id" value={song?.id ?? ""} />
        <input name="title" defaultValue={song?.title} placeholder="Název" required className="input" />
        <input name="artist" defaultValue={song?.artist} placeholder="Interpret" className="input" />
        <div className="grid grid-cols-3 gap-2">
          <input name="key" defaultValue={song?.key} placeholder="Tónina (např. G)" className="input" />
          <input name="capo" type="number" min={0} defaultValue={song?.capo ?? 0} placeholder="Capo" className="input" />
          <input name="tempo" type="number" min={0} defaultValue={song?.tempo ?? ""} placeholder="Tempo BPM" className="input" />
        </div>
        <textarea
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={16}
          placeholder={"[G]Text s akordy v [D]závorkách\n{soc}\n[C]Refrén\n{eoc}"}
          className="input font-mono"
        />
        <VisibilitySelect bands={bands} defaultValue={songVisibility(song, bands, defaultBandId)} />
        <button className="btn-primary">Uložit písničku</button>

        <p className="text-sm text-zinc-400">
          Víc písniček najednou?{" "}
          <Link href="/songs/import" className="text-amber-400">
            Hromadný import ze souborů nebo textu
          </Link>
        </p>
        <details className="rounded-lg border border-zinc-800 p-3">
          <summary className="cursor-pointer text-sm">Import z prostého textu (akordy nad řádky)</summary>
          <textarea value={plain} onChange={(e) => setPlain(e.target.value)} rows={8} className="input mt-2 font-mono" />
          <button type="button" className="btn mt-2" onClick={async () => setBody(await convertPlainText(plain))}>
            Převést do ChordPro
          </button>
        </details>
      </div>

      <div className="rounded-lg border border-zinc-800 p-4 text-xl">
        <p className="mb-2 text-sm text-zinc-400">Náhled</p>
        <SongBody body={body} shift={0} />
      </div>
    </form>
  );
}

/** Výchozí hodnota viditelnosti pro formulář: "public", "private" nebo "band:<id>". */
export function songVisibility(song: Song | undefined, bands: { id: string }[], defaultBandId?: string) {
  if (song?.bandId) return `band:${song.bandId}`;
  if (song) return song.isPublic ? "public" : "private";
  return defaultBandId && bands.some((b) => b.id === defaultBandId) ? `band:${defaultBandId}` : "public";
}

/** Kdo písničku uvidí: všichni, jen já, nebo členové kapely. */
export function VisibilitySelect({ bands, defaultValue }: { bands: { id: string; name: string }[]; defaultValue: string }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      Kdo ji uvidí:
      <select name="visibility" defaultValue={defaultValue} className="input w-auto">
        <option value="public">Veřejná (všichni)</option>
        <option value="private">Soukromá (jen já)</option>
        {bands.map((b) => (
          <option key={b.id} value={`band:${b.id}`}>
            Repertoár kapely {b.name}
          </option>
        ))}
      </select>
    </label>
  );
}
