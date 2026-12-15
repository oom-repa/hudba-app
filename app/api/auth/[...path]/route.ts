import { isEmailAllowed } from "@/lib/allowed-emails";
import { demoSecret, resolveDemoLogin } from "@/lib/demo-account";
import { auth } from "@/lib/auth";

type Context = { params: Promise<{ path: string[] }> };

export function GET(request: Request, context: Context) {
  return auth().handler().GET(request, context);
}

export async function POST(request: Request, context: Context) {
  const { path } = await context.params;
  const route = path.join("/");

  // Registrace jen pro e-maily z env ALLOWED_EMAILS; přihlášení existujících účtů beze změny.
  if (route.endsWith("sign-up/email")) {
    const body = await request.clone().json().catch(() => ({}));
    if (!isEmailAllowed(String(body.email ?? ""), process.env.ALLOWED_EMAILS)) {
      return Response.json({ message: "Registrace je jen pro pozvané" }, { status: 403 });
    }
  }

  if (route.endsWith("sign-in/email")) {
    const demo = await demoSignIn(request);
    if (demo) return demo;
  }
  return auth().handler().POST(request, context);
}

/**
 * Demo jméno + heslo `demo` (tlačítka „Vyzkoušet jako …“) → přihlášení do demo účtu dané role.
 * Když účet v Neon Auth ještě není, založí ho a přihlásí. Vrací null pro běžné přihlášení.
 */
async function demoSignIn(request: Request): Promise<Response | null> {
  const body = (await request.clone().json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return null;
  const demo = resolveDemoLogin(String(body.email ?? ""), String(body.password ?? ""), demoSecret());
  if (!demo) return null;

  const headers = new Headers(request.headers);
  headers.delete("content-length"); // tělo se mění
  const call = (action: "sign-in" | "sign-up", payload: Record<string, unknown>) =>
    auth()
      .handler()
      .POST(
        new Request(request.url.replace(/sign-in\/email(\?.*)?$/, `${action}/email$1`), {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        }),
        { params: Promise.resolve({ path: [action, "email"] }) },
      );

  const credentials = { ...body, email: demo.email, password: demo.password };
  const signedIn = await call("sign-in", credentials);
  if (signedIn.ok) return signedIn;

  // Účet ještě neexistuje: založit (demo e-maily jsou povolené i v webhooku) a přihlásit.
  const created = await call("sign-up", { email: demo.email, password: demo.password, name: demo.account.name });
  if (!created.ok) console.error("Demo účet se nepodařilo založit", created.status, await created.text().catch(() => ""));
  return call("sign-in", credentials);
}
