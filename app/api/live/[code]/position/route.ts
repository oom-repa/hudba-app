import { eq } from "drizzle-orm";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSession } from "@/lib/queries";
import { sessions } from "@/lib/schema";

/** Leader posílá pozici scrollu (0–1) několikrát za sekundu. */
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const user = await currentUser();
  const session = await getSession((await params).code);
  if (!user || session?.leaderId !== user.id) return Response.json({ error: "Jen leader" }, { status: 403 });

  const { position } = (await request.json()) as { position: number };
  await db().update(sessions).set({ scrollPosition: position }).where(eq(sessions.id, session.id));
  return Response.json({ ok: true });
}
