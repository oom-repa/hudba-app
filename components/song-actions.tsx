"use client";

import { useState, useTransition } from "react";
import { addToPlaylist, saveNote, toggleMySong } from "@/app/actions";

type Props = { songId: string; mine: boolean; note: string; playlists: { id: string; name: string }[] };

/** Pod písničkou: Moje písničky, přidání do playlistu, osobní poznámka. */
export function SongActions({ songId, mine, note, playlists }: Props) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [text, setText] = useState(note);

  return (
    <section className="mx-auto max-w-3xl space-y-4 border-t border-zinc-800 px-4 py-6">
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={pending} onClick={() => startTransition(() => toggleMySong(songId))}>
          {mine ? "★ V mých písničkách" : "☆ Uložit do mých písniček"}
        </button>
        {playlists.length > 0 && (
          <select
            className="input w-auto"
            defaultValue=""
            onChange={(e) => {
              const playlistId = e.target.value;
              e.target.value = "";
              startTransition(async () => {
                await addToPlaylist(playlistId, songId);
                setMessage("Přidáno do playlistu.");
              });
            }}
          >
            <option value="" disabled>
              + Přidat do playlistu…
            </option>
            {playlists.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label className="mb-1 block text-sm text-zinc-400">Moje poznámky a vyhrávky (vidím jen já)</label>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className="input font-mono" />
        <button
          className="btn mt-2"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await saveNote(songId, text);
              setMessage("Poznámka uložena.");
            })
          }
        >
          Uložit poznámku
        </button>
      </div>
      {message && <p className="text-sm text-green-400">{message}</p>}
    </section>
  );
}
