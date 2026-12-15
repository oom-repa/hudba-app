"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { removeFromPlaylist, reorderPlaylist, startSession } from "@/app/actions";

type Item = { id: string; title: string; artist: string };

/** Řazení playlistu tažením (na mobilu šipkami), odebrání, přehrání a živá session. */
export function PlaylistEditor({
  playlist,
  band,
  items: initial,
}: {
  playlist: { id: string; name: string };
  band: { id: string; name: string } | null;
  items: Item[];
}) {
  const [items, setItems] = useState(initial);
  const [dragged, setDragged] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setItems(next);
    startTransition(() => reorderPlaylist(playlist.id, next.map((i) => i.id)));
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-2xl font-bold">{playlist.name}</h1>
      {band && (
        <p className="text-sm text-zinc-400">
          Playlist kapely{" "}
          <Link href={`/bands/${band.id}`} className="text-amber-400">
            {band.name}
          </Link>
          : upravovat ho a spustit živou session může kterýkoli člen.
        </p>
      )}
      <div className="my-4 flex flex-wrap gap-2">
        <Link href={`/play?playlist=${playlist.id}`} className="btn-primary">
          ▶ Koncert
        </Link>
        <Link href={`/play?playlist=${playlist.id}&shuffle=1`} className="btn">
          🔀 Náhodně
        </Link>
        <button className="btn" disabled={pending || items.length === 0} onClick={() => startTransition(() => startSession(playlist.id))}>
          📡 Živá session pro kapelu
        </button>
      </div>

      {items.length === 0 && <p className="text-zinc-400">Prázdný playlist. Písničky přidáš z jejich detailu.</p>}
      <ol className="divide-y divide-zinc-800">
        {items.map((item, index) => (
          <li
            key={item.id}
            draggable
            onDragStart={() => setDragged(index)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => dragged !== null && move(dragged, index)}
            className="flex cursor-grab items-center gap-3 py-3"
          >
            <span className="w-6 text-zinc-500">{index + 1}.</span>
            <span className="flex-1">
              {item.title} <span className="text-zinc-400">{item.artist}</span>
            </span>
            <button className="btn px-2 py-1" onClick={() => move(index, index - 1)} aria-label="Nahoru">
              ↑
            </button>
            <button className="btn px-2 py-1" onClick={() => move(index, index + 1)} aria-label="Dolů">
              ↓
            </button>
            <button
              className="btn px-2 py-1"
              onClick={() => {
                setItems(items.filter((i) => i.id !== item.id));
                startTransition(() => removeFromPlaylist(playlist.id, item.id));
              }}
              aria-label="Odebrat"
            >
              ✕
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
