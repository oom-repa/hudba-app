"use client";

import { createRealtimeClient, type SealedLiveQuery } from "@neon/realtime/client";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { setSessionSong } from "@/app/actions";
import type { LiveSession } from "@/lib/realtime";
import { useStored } from "@/lib/use-stored";
import type { Song } from "@/lib/schema";
import { FeedbackQuestion, shouldAskQuestion } from "./feedback";
import { SongView } from "./song-view";

type Props = {
  code: string;
  isLeader: boolean;
  songs: Song[];
  notes: Record<string, string>;
  initial: LiveSession;
  realtime: { url: string; sealed: SealedLiveQuery<LiveSession> } | null;
};

/** Živá session: leader ovládá písničku a pozici, ostatní vidí totéž. */
export function LiveView(props: Props) {
  return props.realtime ? <RealtimeSession {...props} realtime={props.realtime} /> : <PollingSession {...props} />;
}

function RealtimeSession(props: Props & { realtime: NonNullable<Props["realtime"]> }) {
  const [client] = useState(() => createRealtimeClient({ url: props.realtime.url }));
  return (
    <RealtimeProvider client={client}>
      <RealtimeState {...props} />
    </RealtimeProvider>
  );
}

function RealtimeState(props: Props & { realtime: NonNullable<Props["realtime"]> }) {
  const [sealed] = useState(props.realtime.sealed); // obnovy jdou přes refreshQuery
  const refreshQuery = useCallback(async () => {
    const res = await fetch(`/api/live/${props.code}/seal`, { method: "POST" });
    if (!res.ok) throw new Error("Obnova živého dotazu selhala");
    return (await res.json()) as SealedLiveQuery<LiveSession>;
  }, [props.code]);
  const { data, status } = useLiveQuery(sealed, { initialData: [props.initial], refreshQuery });
  // Dokud Realtime neběží (nedostupný, výpadek, obnova), stav se dotazuje každou sekundu.
  const live = status === "live";
  const polled = usePolledState(props.code, props.initial, !live);
  return <Session {...props} state={live ? (data?.[0] ?? props.initial) : polled} connection={live ? "živě" : "každou 1 s"} />;
}

/** Záložní režim bez Realtime (LIVE_MODE=poll nebo Realtime nedostupný na serveru). */
function PollingSession(props: Props) {
  const state = usePolledState(props.code, props.initial, true);
  return <Session {...props} state={state} connection="každou 1 s" />;
}

/** Stav session dotazem na server každou sekundu (jen když `enabled`). */
function usePolledState(code: string, initial: LiveSession, enabled: boolean) {
  const [state, setState] = useState(initial);
  useEffect(() => {
    if (!enabled) return;
    const timer = setInterval(async () => {
      if (document.hidden) return;
      const res = await fetch(`/api/live/${code}`, { cache: "no-store" });
      if (res.ok) setState(await res.json());
    }, 1000);
    return () => clearInterval(timer);
  }, [code, enabled]);
  return state;
}

function Session({ code, isLeader, songs, notes, state, connection }: Props & { state: LiveSession; connection: string }) {
  const [name] = useStored("liveName", "");
  const lastSent = useRef(0);
  const [asking, setAsking] = useState(false);

  const index = Math.max(0, songs.findIndex((s) => s.id === state.current_song_id));
  const song = songs[index];

  const reportScroll = useCallback(
    (position: number) => {
      const now = Date.now();
      if (now - lastSent.current < 300) return;
      lastSent.current = now;
      fetch(`/api/live/${code}/position`, { method: "POST", body: JSON.stringify({ position }) });
    },
    [code],
  );

  if (!song) return <p className="p-6 text-zinc-400">Playlist je prázdný.</p>;
  const last = index === songs.length - 1;

  return (
    <>
      <SongView
        key={song.id}
        song={song}
        note={notes[song.id]}
        onScroll={isLeader ? reportScroll : undefined}
        position={isLeader ? undefined : state.scroll_position}
      >
        <span className="ml-auto flex items-center gap-2">
          <span className="rounded bg-amber-500 px-2 py-1 font-mono font-bold text-black">{code}</span>
          <span className="text-zinc-400">
            {isLeader ? "leader" : name || "host"} · {connection} · {index + 1}/{songs.length}
          </span>
          {isLeader && (
            <>
              <button className="btn" disabled={index === 0} onClick={() => setSessionSong(code, songs[index - 1].id)}>
                ◀
              </button>
              {!last && (
                <button className="btn-primary" onClick={() => setSessionSong(code, songs[index + 1].id)}>
                  Další ▶
                </button>
              )}
            </>
          )}
          {last && (
            <button className="btn-primary" onClick={() => shouldAskQuestion() && setAsking(true)}>
              Dohráno ✓
            </button>
          )}
        </span>
      </SongView>
      {asking && (
        <FeedbackQuestion
          question="Dalo se podle toho hrát?"
          context={{
            Režim: "živá session",
            Písniček: songs.length,
            "Živá session": true,
            "Režim spojení": connection === "živě" ? "realtime (živě)" : "dotazování každou 1 s",
            "Role v session": isLeader ? "leader" : "host",
          }}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
}
