"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function AuthForm({ mode, children }: { mode: "sign-in" | "sign-up"; children?: React.ReactNode }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // onSubmit místo `action`: React po akci formulář vyprázdní a po špatném hesle by zmizel i e-mail.
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    try {
      // @neon/auth při chybě (např. špatné heslo) výjimku vyhazuje, jindy ji vrací v `error`.
      const { error } =
        mode === "sign-up"
          ? await authClient.signUp.email({ email, password, name: String(form.get("name")) })
          : await authClient.signIn.email({ email, password });
      if (error) throw error;
      window.location.replace("/");
    } catch (e) {
      const message = (e as { message?: string } | null)?.message ?? "";
      setError(message === "Invalid email or password" ? "Špatný e-mail, demo jméno nebo heslo" : message || "Nepovedlo se");
      setPending(false);
    }
  }

  return (
    <div className="mx-auto mt-10 flex max-w-sm flex-col gap-8 px-4 pb-10">
    {children}
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">{mode === "sign-up" ? "Registrace" : "Přihlášení"}</h1>
      {mode === "sign-up" && <input name="name" placeholder="Jméno" required className="input" />}
      {mode === "sign-up" ? (
        <input name="email" type="email" inputMode="email" placeholder="E-mail" required className="input" />
      ) : (
        <input name="email" type="text" autoCapitalize="none" placeholder="E-mail nebo demo jméno" aria-label="E-mail nebo demo jméno" required className="input" />
      )}
      {mode === "sign-up" ? (
        <input name="password" type="password" placeholder="Heslo (aspoň 8 znaků)" minLength={8} required className="input" />
      ) : (
        <input name="password" type="password" placeholder="Heslo" required className="input" />
      )}
      {error && <p className="text-red-400">{error}</p>}
      <button disabled={pending} className="btn-primary">
        {mode === "sign-up" ? "Zaregistrovat" : "Přihlásit"}
      </button>
      {mode === "sign-up" ? (
        <Link href="/auth/sign-in" className="text-sm text-zinc-400">
          Už mám účet
        </Link>
      ) : (
        <Link href="/auth/sign-up" className="text-sm text-zinc-400">
          Nemám účet – registrace
        </Link>
      )}
      {mode === "sign-in" && <p className="text-xs opacity-60">Demo jde i ručně: demo jméno (např. „kapelník Petr“) a heslo „demo“.</p>}
    </form>
    </div>
  );
}
