"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type DemoRole = { name: string; description: string };

/** Tlačítka „Vyzkoušet jako …“: jedno kliknutí přihlásí do demo účtu role (bez psaní hesla). */
export function DemoLogin({ accounts, guest }: { accounts: DemoRole[]; guest: DemoRole }) {
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");

  async function tryAs(name: string) {
    setPending(name);
    setError("");
    try {
      const { error } = await authClient.signIn.email({ email: name, password: "demo" });
      if (error) throw error;
      window.location.replace("/");
    } catch {
      setError("Přihlášení do dema se nepovedlo. Zkuste to prosím za chvíli znovu.");
      setPending("");
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-left">
      <h2 className="text-lg font-semibold">Vyzkoušet demo jedním klikem</h2>
      {accounts.map((a) => (
        <div key={a.name}>
          <button type="button" disabled={Boolean(pending)} onClick={() => tryAs(a.name)} className="btn-primary w-full">
            {pending === a.name ? "Přihlašuji…" : `Vyzkoušet jako ${a.name}`}
          </button>
          <p className="mt-1 text-sm text-zinc-400">{a.description}</p>
        </div>
      ))}
      <div>
        <Link href="/demo/host" className="btn block w-full text-center">
          Vyzkoušet jako {guest.name} (bez účtu)
        </Link>
        <p className="mt-1 text-sm text-zinc-400">{guest.description}</p>
      </div>
      {error && <p className="text-red-400">{error}</p>}
      <Link href="/demo" className="text-sm text-amber-400">
        O tomto demu: co funguje a jak ho předvést →
      </Link>
    </section>
  );
}
