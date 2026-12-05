"use client";

import { useState } from "react";
import { convertPlainText, saveSong } from "@/app/actions";
import type { Song } from "@/lib/schema";
import { SongBody } from "./song-body";

/** Editor písničky v ChordPro s živým náhledem a importem prostého textu. */
export function SongEditor({ song }: { song?: Song }) {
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
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="isPublic" defaultChecked={song?.isPublic ?? true} /> Veřejná (uvidí ji všichni)
        </label>
        <button className="btn-primary">Uložit písničku</button>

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
