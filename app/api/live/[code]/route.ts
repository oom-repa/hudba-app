import { getSession } from "@/lib/queries";

/** Stav session pro záložní režim (dotaz každou 1 s). */
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const session = await getSession((await params).code);
  if (!session) return Response.json({ error: "Session neexistuje" }, { status: 404 });
  return Response.json(
    { id: session.id, current_song_id: session.currentSongId, scroll_position: session.scrollPosition },
    { headers: { "Cache-Control": "no-store" } },
  );
}
