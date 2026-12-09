import assert from "node:assert/strict";
import { test } from "node:test";
import { feedbackIssue, parseFeedback } from "../lib/feedback.ts";

const meta = { version: "abc1234", userEmail: null, role: "nepřihlášený", userAgent: "Test", od: "jana" };

test("prázdná zpětná vazba se neuloží", () => {
  assert.equal(parseFeedback(null), null);
  assert.equal(parseFeedback({ kind: "chyba", message: "  " }), null);
});

test("neznámý typ je dojem, hodnocení stačí i bez textu", () => {
  const input = parseFeedback({ kind: "x", rating: "up", context: { "Režim spojení": "realtime (živě)", Písniček: 3, nested: {} } });
  assert.equal(input?.kind, "dojem");
  assert.equal(input?.rating, "up");
  assert.deepEqual(input?.context, { "Režim spojení": "realtime (živě)", Písniček: 3 });
});

test("issue má štítek appky a v těle kontext i režim spojení", () => {
  const input = parseFeedback({ kind: "dojem", rating: "down", message: "Sekalo se to", context: { "Režim spojení": "dotazování každou 1 s" } })!;
  const issue = feedbackIssue(input, meta);
  assert.deepEqual(issue.labels, ["hudba-app"]);
  assert.match(issue.title, /^\[hudba-app\] Dojem: 👎 Sekalo se to/);
  assert.match(issue.body, /\| Režim spojení \| dotazování každou 1 s \|/);
  assert.match(issue.body, /\| Odkaz \(\?od=\) \| jana \|/);
});
