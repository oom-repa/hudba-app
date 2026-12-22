import { GITHUB_TIMEOUT_MS } from "./feedback-limit.ts";

/**
 * Zpětná vazba: co posílá prohlížeč, jak z toho vznikne issue a odeslání na GitHub.
 * Bez importů přes `@/`, ať jde testovat přes `node --test`.
 */

export const FEEDBACK_KINDS = { chyba: "Chyba", napad: "Nápad", dojem: "Dojem" } as const;
export type FeedbackKind = keyof typeof FEEDBACK_KINDS;

export const APP_LABEL = "hudba-app";
export const DEFAULT_FEEDBACK_REPO = "oom-repa/zpetna-vazba";

/** Co posílá prohlížeč (POST /api/feedback). */
export type FeedbackInput = {
  kind: FeedbackKind;
  message: string;
  rating: "up" | "down" | null;
  who: string;
  url: string;
  viewport: string;
  lastError: string;
  context: Record<string, string | number | boolean>;
};

/** Co doplní server. */
export type FeedbackMeta = {
  version: string;
  userEmail: string | null;
  role: string;
  userAgent: string;
  od: string;
};

const cut = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Očistí vstup z prohlížeče; null = nic k uložení. */
export function parseFeedback(raw: unknown): FeedbackInput | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const kind = (typeof r.kind === "string" && r.kind in FEEDBACK_KINDS ? r.kind : "dojem") as FeedbackKind;
  const rating = r.rating === "up" || r.rating === "down" ? r.rating : null;
  const message = cut(r.message, 5000);
  if (!message && !rating) return null;

  const context: FeedbackInput["context"] = {};
  if (r.context && typeof r.context === "object") {
    for (const [k, v] of Object.entries(r.context as Record<string, unknown>).slice(0, 20)) {
      if (typeof v === "string") context[k.slice(0, 40)] = v.slice(0, 200);
      else if (typeof v === "number" || typeof v === "boolean") context[k.slice(0, 40)] = v;
    }
  }

  return {
    kind,
    message,
    rating,
    who: cut(r.who, 100),
    url: cut(r.url, 500),
    viewport: cut(r.viewport, 40),
    lastError: cut(r.lastError, 1000),
    context,
  };
}

/** Název a tělo issue v repu se zpětnou vazbou. */
export function feedbackIssue(input: FeedbackInput, meta: FeedbackMeta) {
  const rating = input.rating === "up" ? "👍" : input.rating === "down" ? "👎" : "";
  const summary = (input.message || rating).replace(/\s+/g, " ").slice(0, 70);
  const title = `[${APP_LABEL}] ${FEEDBACK_KINDS[input.kind]}: ${rating && input.message ? `${rating} ` : ""}${summary}`;

  const rows: [string, string][] = [
    ["Typ", FEEDBACK_KINDS[input.kind]],
    ["Hodnocení", rating],
    ["Kdo", input.who],
    ["Odkaz (?od=)", meta.od],
    ["Účet", meta.userEmail ?? "nepřihlášený"],
    ["Role", meta.role],
    ["Stránka", input.url],
    ["Verze", meta.version],
    ["Prohlížeč", meta.userAgent],
    ["Okno", input.viewport],
    ...Object.entries(input.context).map(([k, v]): [string, string] => [k, String(v)]),
  ];
  const table = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `| ${k} | ${v.replace(/\|/g, "\\|").replace(/\n/g, " ")} |`)
    .join("\n");

  const body = [
    input.message || "_(bez textu)_",
    "",
    "| | |",
    "|---|---|",
    table,
    input.lastError ? `\n**Poslední chyba v konzoli**\n\n\`\`\`\n${input.lastError}\n\`\`\`` : "",
  ].join("\n");

  return { title, body, labels: [APP_LABEL] };
}

/** Založí issue v repu se zpětnou vazbou. Bez tokenu nic nedělá a vrátí null. */
export async function createFeedbackIssue(issue: ReturnType<typeof feedbackIssue>) {
  const token = process.env.FEEDBACK_GITHUB_TOKEN;
  if (!token) return null;
  const repo = process.env.FEEDBACK_GITHUB_REPO || DEFAULT_FEEDBACK_REPO;
  const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify(issue),
  });
  if (!res.ok) throw new Error(`GitHub ${res.status}: ${await res.text()}`);
  return ((await res.json()) as { html_url: string }).html_url;
}
