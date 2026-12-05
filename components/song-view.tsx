"use client";

import { useEffect, useRef, useState } from "react";
import { transposeChord } from "@/lib/chordpro";
import { useStored } from "@/lib/use-stored";
import type { Song } from "@/lib/schema";
import { SongBody } from "./song-body";

type Props = {
  song: Pick<Song, "title" | "artist" | "key" | "capo" | "tempo" | "bodyChordpro">;
  note?: string;
  /** Leader: hlásí pozici scrollu (0–1). */
  onScroll?: (position: number) => void;
  /** Follower: pozice scrollu řízená zvenku (0–1). */
  position?: number;
  children?: React.ReactNode;
};

function scrollFraction() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? window.scrollY / max : 0;
}

/** Zobrazení písničky: velikost písma, transpozice, capo, auto-scroll, světlý/tmavý režim, celá obrazovka. */
export function SongView({ song, note, onScroll, position, children }: Props) {
  const [storedFont, setStoredFont] = useStored("fontSize", "24");
  const fontSize = Number(storedFont);
  const setFontSize = (update: (size: number) => number) => setStoredFont(String(update(fontSize)));
  const [transpose, setTranspose] = useState(0);
  const [capo, setCapo] = useState(song.capo);
  const [speed, setSpeed] = useState(0);
  const [light, setLight] = useState(false);
  const carry = useRef(0);

  // Auto-scroll: speed = pixely za sekundu / 10.
  useEffect(() => {
    if (speed === 0) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      carry.current += (speed * 10 * (now - last)) / 1000;
      last = now;
      const whole = Math.floor(carry.current);
      if (whole > 0) {
        window.scrollBy(0, whole);
        carry.current -= whole;
      }
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [speed]);

  // Leader hlásí pozici.
  useEffect(() => {
    if (!onScroll) return;
    const handler = () => onScroll(scrollFraction());
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, [onScroll]);

  // Follower se posouvá podle leadera.
  useEffect(() => {
    if (position === undefined) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: position * max, behavior: "smooth" });
  }, [position]);

  const shift = transpose - capo;
  const key = song.key ? transposeChord(song.key, transpose) : "";

  return (
    <div className={light ? "min-h-screen bg-white text-black" : "min-h-screen"}>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-zinc-800 bg-zinc-950/90 px-3 py-2 text-sm text-zinc-100 backdrop-blur">
        <Control label="Písmo" value={`${fontSize}px`} onMinus={() => setFontSize((s) => Math.max(12, s - 2))} onPlus={() => setFontSize((s) => s + 2)} />
        <Control label="Transpozice" value={transpose > 0 ? `+${transpose}` : String(transpose)} onMinus={() => setTranspose((t) => t - 1)} onPlus={() => setTranspose((t) => t + 1)} />
        <Control label="Capo" value={String(capo)} onMinus={() => setCapo((c) => Math.max(0, c - 1))} onPlus={() => setCapo((c) => c + 1)} />
        <Control label="Scroll" value={speed ? String(speed) : "stop"} onMinus={() => setSpeed((s) => Math.max(0, s - 1))} onPlus={() => setSpeed((s) => s + 1)} />
        <button className="btn" onClick={() => setLight((l) => !l)}>
          {light ? "🌙" : "☀️"}
        </button>
        <button className="btn" onClick={() => document.documentElement.requestFullscreen?.()}>
          ⛶
        </button>
        {children}
      </div>

      <article className="px-4 py-4 sm:px-8" style={{ fontSize }}>
        <h1 className="text-[1.3em] font-bold">{song.title}</h1>
        <p className="mb-4 text-[0.7em] opacity-70">
          {song.artist}
          {key && ` · tónina ${key}`}
          {capo > 0 && ` · capo ${capo}`}
          {song.tempo && ` · ${song.tempo} BPM`}
        </p>
        {note && <p className="mb-4 rounded-lg bg-amber-500/15 p-3 text-[0.7em] whitespace-pre-wrap">📝 {note}</p>}
        <SongBody body={song.bodyChordpro} shift={shift} />
        <div className="h-[50vh]" />
      </article>
    </div>
  );
}

function Control(props: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <span className="flex items-center gap-1">
      <span className="text-zinc-400">{props.label}</span>
      <button className="btn px-2 py-1" onClick={props.onMinus} aria-label={`${props.label} méně`}>
        −
      </button>
      <span className="w-10 text-center tabular-nums">{props.value}</span>
      <button className="btn px-2 py-1" onClick={props.onPlus} aria-label={`${props.label} více`}>
        +
      </button>
    </span>
  );
}
