import { getSession } from "@/lib/queries";
import { sealSessionQuery } from "@/lib/realtime";

/** Obnoví zapečetěný živý dotaz (vyprší po minutě). Kód session funguje jako pozvánka. */
export async function POST(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const session = await getSession((await params).code);
  if (!session) return Response.json({ error: "Session neexistuje" }, { status: 404 });
  return Response.json(await sealSessionQuery(session.code), { headers: { "Cache-Control": "no-store" } });
}
