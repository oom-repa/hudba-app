import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { SignOutButton } from "@/components/sign-out-button";
import { FeedbackButton, FeedbackRoot } from "@/components/feedback";
import "./globals.css";

export const metadata: Metadata = { title: "Zpěvník – písničky pro kapelu" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b0b0f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();

  return (
    <html lang="cs">
      <body className="min-h-screen antialiased">
        <header className="flex flex-wrap items-center gap-4 border-b border-zinc-800 px-4 py-3 print:hidden">
          <Link href="/" className="text-lg font-bold text-amber-400">
            🎸 Zpěvník
          </Link>
          {user && (
            <nav className="flex gap-4 text-sm">
              <Link href="/">Knihovna</Link>
              <Link href="/playlists">Playlisty</Link>
              <Link href="/bands">Kapely</Link>
              <Link href="/songs/new">Nová písnička</Link>
            </nav>
          )}
          <Link href="/join" className="text-sm">
            Živá session (kód)
          </Link>
          <Link href="/demo" className="text-sm text-zinc-400">
            O tomto demu
          </Link>
          <FeedbackButton />
          <div className="ml-auto text-sm">
            {user ? (
              <span className="flex items-center gap-3">
                <span className="text-zinc-400">{user.name || user.email}</span>
                <SignOutButton />
              </span>
            ) : (
              <Link href="/auth/sign-in">Přihlásit</Link>
            )}
          </div>
        </header>
        <main>{children}</main>
        <FeedbackRoot />
      </body>
    </html>
  );
}
