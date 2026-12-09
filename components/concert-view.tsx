"use client";

import { useRef, useState } from "react";
import type { Song } from "@/lib/schema";
import { FeedbackQuestion, shouldAskQuestion } from "./feedback";
import { SongView } from "./song-view";

/** Přehrávání: velké tlačítko Další, swipe doleva/doprava. */
export function ConcertView({ songs, notes }: { songs: Song[]; notes: Record<string, string> }) {
  const [index, setIndex] = useState(0);
  const touchX = useRef(0);
  const [asking, setAsking] = useState(false);

  if (songs.length === 0) return <p className="p-6 text-zinc-400">Žádné písničky.</p>;

  function go(delta: number) {
    setIndex((i) => Math.min(songs.length - 1, Math.max(0, i + delta)));
    window.scrollTo(0, 0);
  }

  const song = songs[index];
  return (
    <div
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
      }}
    >
      <SongView key={song.id} song={song} note={notes[song.id]}>
        <span className="ml-auto text-zinc-400">
          {index + 1} / {songs.length}
        </span>
      </SongView>
      <div className="fixed right-4 bottom-4 flex gap-2">
        <button className="btn px-5 py-4 text-xl" onClick={() => go(-1)} disabled={index === 0}>
          ◀
        </button>
        {index === songs.length - 1 ? (
          <button className="btn-primary px-8 py-4 text-xl" onClick={() => shouldAskQuestion() && setAsking(true)}>
            Dohráno ✓
          </button>
        ) : (
          <button className="btn-primary px-8 py-4 text-xl" onClick={() => go(1)}>
            Další ▶
          </button>
        )}
      </div>
      {asking && (
        <FeedbackQuestion
          question="Dalo se podle toho hrát?"
          context={{ Režim: "koncert", Písniček: songs.length, "Živá session": false, "Režim spojení": "bez spojení" }}
          onClose={() => setAsking(false)}
        />
      )}
    </div>
  );
}
