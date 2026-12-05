import { createRealtime, rawSql } from "@neon/realtime/server";

export type LiveSession = { id: string; current_song_id: string | null; scroll_position: number };

let instance: ReturnType<typeof createRealtime> | undefined;

function realtime() {
  instance ??= createRealtime({
    secret: process.env.NEON_REALTIME_SECRET!,
    db: new URL(process.env.DATABASE_URL!).pathname.slice(1),
  });
  return instance;
}

/** Živý dotaz na stav session. Kód session slouží jako pozvánka, proto se ověřuje jen jím. */
export function sealSessionQuery(code: string) {
  const query = rawSql<LiveSession>("SELECT id, current_song_id, scroll_position FROM sessions WHERE code = $1", [code]);
  return realtime().seal({ query });
}

/**
 * Připojení k Realtime pro stránku živé session, nebo null = záložní režim (dotaz každou 1 s).
 * Null při LIVE_MODE=poll, chybějícím nastavení nebo když Realtime nejde použít.
 */
export async function liveRealtime(code: string) {
  const url = process.env.NEON_REALTIME_URL;
  if (process.env.LIVE_MODE === "poll" || !url) return null;
  try {
    return { url, sealed: await sealSessionQuery(code) };
  } catch (error) {
    console.error("Realtime nedostupný, živá session jede v záložním režimu", error);
    return null;
  }
}
