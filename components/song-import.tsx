"use client";

import { useState, useTransition } from "react";
import { importSongs } from "@/app/actions";
import { IMPORT_EXTENSIONS, parseSongText, splitPasted, type ImportedSong } from "@/lib/song-import";
import { VisibilitySelect } from "./song-editor";

type Row = ImportedSong & { include: boolean; source: string };

/** Hromadný import: soubory nebo vložený text → náhled rozpoznaných písniček → uložení najednou. */
export function SongImport({ bands, defaultVisibility }: { bands: { id: string; name: string }[]; defaultVisibility: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [pasted, setPasted] = useState("");
  const [makePlaylist, setMakePlaylist] = useState(true);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function add(found: { text: string; source: string; fileName?: string }[]) {
    const parsed = found.flatMap(({ text, source, fileName }) => {
      const song = parseSongText(text, fileName);
      return song ? [{ ...song, include: true, source }] : [];
    });
    setRows((current) => [...current, ...parsed]);
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    add(await Promise.all([...files].map(async (f) => ({ text: await f.text(), source: f.name, fileName: f.name }))));
  }

  function onPaste() {
    add(splitPasted(pasted).map((text, i) => ({ text, source: `vložený text, ${i + 1}.` })));
    setPasted("");
  }

  const chosen = rows.filter((r) => r.include);

  function save(form: FormData) {
    setError("");
    startTransition(async () => {
      try {
        await importSongs(
          chosen.map(({ title, artist, key, capo, tempo, body }) => ({ title, artist, key, capo, tempo, body })),
          String(form.get("visibility")),
          makePlaylist ? String(form.get("playlistName") ?? "") : "",
        );
      } catch (e) {
        // redirect() z akce není chyba; ostatní ukážeme
        if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
        setError("Uložení se nepovedlo. Zkuste to prosím znovu.");
      }
    });
  }

  const today = new Date().toLocaleDateString("cs-CZ");

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold">Hromadný import písniček</h1>
        <p className="mt-1 text-zinc-400">
          Nahraj soubory ChordPro nebo text s akordy nad řádky, nebo vlož víc písniček najednou oddělených řádkem <code>---</code>.
          Název se vezme z <code>{"{title: …}"}</code>, jinak ze jména souboru nebo z prvního řádku („Název – Interpret“).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-600 p-6 text-center hover:border-amber-400">
          <span className="text-lg">📂 Vybrat soubory</span>
          <span className="text-sm text-zinc-400">{IMPORT_EXTENSIONS.join(", ")} · víc najednou</span>
          <input
            type="file"
            multiple
            accept={IMPORT_EXTENSIONS.join(",")}
            className="hidden"
            onChange={(e) => {
              onFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <div className="space-y-2">
          <textarea
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={6}
            placeholder={"Název – Interpret\nC        G\nText první písničky\n---\nDruhá písnička\n[Am]Text s akordy v [E]závorkách"}
            className="input font-mono text-sm"
          />
          <button type="button" className="btn" disabled={!pasted.trim()} onClick={onPaste}>
            Rozpoznat písničky z textu
          </button>
        </div>
      </div>

      {rows.length > 0 && (
        <form action={save} className="space-y-4">
          <h2 className="text-lg font-semibold">
            Náhled: {chosen.length} z {rows.length} k uložení
          </h2>
          <ul className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
            {rows.map((row, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 p-2">
                <input
                  type="checkbox"
                  checked={row.include}
                  onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, include: e.target.checked } : r)))}
                  aria-label="Importovat"
                />
                <input
                  value={row.title}
                  onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, title: e.target.value } : r)))}
                  className="input flex-1 py-1"
                  aria-label="Název"
                />
                <input
                  value={row.artist}
                  onChange={(e) => setRows(rows.map((r, j) => (j === i ? { ...r, artist: e.target.value } : r)))}
                  placeholder="Interpret"
                  className="input w-40 py-1"
                  aria-label="Interpret"
                />
                <span className="w-full text-xs text-zinc-500 md:w-auto">
                  {row.source} · {row.body.split("\n").filter(Boolean).length} řádků
                  {row.key && ` · ${row.key}`}
                </span>
              </li>
            ))}
          </ul>

          <VisibilitySelect bands={bands} defaultValue={defaultVisibility} />
          <label className="flex flex-wrap items-center gap-2 text-sm">
            <input type="checkbox" checked={makePlaylist} onChange={(e) => setMakePlaylist(e.target.checked)} />
            Rovnou z nich udělat playlist
            {makePlaylist && <input name="playlistName" defaultValue={`Import ${today}`} className="input w-auto py-1" />}
          </label>
          {error && <p className="text-red-400">{error}</p>}
          <div className="flex gap-2">
            <button className="btn-primary" disabled={pending || chosen.length === 0}>
              {pending ? "Ukládám…" : `Uložit ${chosen.length} písniček`}
            </button>
            <button type="button" className="btn" onClick={() => setRows([])}>
              Začít znovu
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
