import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { demoAccountByEmail } from "@/lib/demo-account";
import { createFeedbackIssue, feedbackIssue, parseFeedback } from "@/lib/feedback";
import { feedback } from "@/lib/schema";
import { takeFeedbackSlot } from "@/lib/feedback-limit";

/** Zpětná vazba (i od nepřihlášených): uloží se do DB a s tokenem i jako issue do repa se zpětnou vazbou. */
export async function POST(request: Request) {
  const input = parseFeedback(await request.json().catch(() => null));
  if (!input) return Response.json({ error: "Prázdná zpětná vazba" }, { status: 400 });

  const user = await currentUser();
  const limited = await takeFeedbackSlot(db(), request.headers, user?.id);
  if (limited) return Response.json({ ok: false, error: limited }, { status: 429 });
  const meta = {
    version: (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 7) || "lokální",
    userEmail: user?.email ?? null,
    role: !user ? "nepřihlášený" : demoAccountByEmail(user.email) ? `demo účet (${demoAccountByEmail(user.email)!.name})` : "uživatel",
    userAgent: (request.headers.get("user-agent") ?? "").slice(0, 300),
    od: decodeURIComponent((await cookies()).get("od")?.value ?? "").slice(0, 100),
  };

  const [row] = await db()
    .insert(feedback)
    .values({ ...input, ...meta, userId: user?.id ?? null })
    .returning({ id: feedback.id });

  try {
    const issueUrl = await createFeedbackIssue(feedbackIssue(input, meta));
    if (issueUrl) await db().update(feedback).set({ githubIssueUrl: issueUrl }).where(eq(feedback.id, row.id));
  } catch (error) {
    console.error("Zpětnou vazbu se nepodařilo poslat na GitHub", error);
  }

  return Response.json({ ok: true });
}
