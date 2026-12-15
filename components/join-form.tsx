"use client";

import { useRouter } from "next/navigation";

/** Připojení k živé session kapely: šestimístný kód a jméno, účet není potřeba. */
export function JoinForm() {
  const router = useRouter();

  function join(form: FormData) {
    localStorage.setItem("liveName", String(form.get("name")));
    router.push(`/live/${String(form.get("code")).trim().toUpperCase()}`);
  }

  return (
    <form action={join} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4">
      <h1 className="text-2xl font-bold">Připojit se k živé session</h1>
      <input name="code" placeholder="Kód (6 znaků)" required maxLength={6} className="input text-center text-2xl tracking-widest uppercase" />
      <input name="name" placeholder="Tvoje jméno" required className="input" />
      <button className="btn-primary">Připojit</button>
    </form>
  );
}
