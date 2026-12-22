import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Bez přihlášení: úvodní stránka, připojení ke session kódem a její API, stránka o demu (/demo, host bez účtu),
// health, zpětná vazba a webhook Neon Auth (ověřený podpisem).
export default function proxy(request: NextRequest) {
  return auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: ["/", "/join", "/demo", "/o-demu", "/live", "/api/live", "/api/health", "/api/feedback", "/api/neon-auth-webhook"],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};
