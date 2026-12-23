import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_GUEST } from "@/lib/demo-account";
import { DemoReset } from "@/components/demo-reset";
import { DEMO_PURPOSE, DEMO_SIMULATED, DEMO_STEPS, DEMO_WORKS } from "@/lib/demo-about";

export const metadata = { title: "O tomto demu – Zpěvník" };

/** „O tomto demu“: co appka dělá, role, co funguje a co je simulované, postup ukázky. Bez přihlášení. */
export default async function AboutDemoPage() {
  const user = await currentUser();

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-3xl font-bold">O tomto demu</h1>
        <p className="mt-3 text-lg text-zinc-300">{DEMO_PURPOSE}</p>
      </div>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Role v demu</h2>
        <ul className="space-y-2">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email}>
              <strong>{a.name}</strong> – {a.description}
            </li>
          ))}
          <li>
            <strong>{DEMO_GUEST.name}</strong> (bez účtu) – {DEMO_GUEST.description}
          </li>
        </ul>
        <p className="mt-2 text-sm text-zinc-400">
          Přihlášení jedním klikem je na{" "}
          <Link href="/auth/sign-in" className="text-amber-400">
            přihlašovací stránce
          </Link>
          ; ručně jde zadat demo jméno (např. „kapelník Petr“) a heslo „demo“.
        </p>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Co je plně funkční</h2>
        <ul className="list-disc space-y-1 pl-5">
          {DEMO_WORKS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Co je simulované nebo zatím chybí</h2>
        <ul className="list-disc space-y-1 pl-5">
          {DEMO_SIMULATED.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Ukázka za pět minut</h2>
        <ol className="list-decimal space-y-2 pl-5">
          {DEMO_STEPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">Vrátit demo do výchozího stavu</h2>
        <p className="mb-3 text-zinc-400">
          Smaže všechno, co v demu vzniklo (písničky, playlisty, poznámky a session demo účtů i kapely Pod Lípou), a nahraje
          výchozí sadu znovu s daty k dnešku. Účty mimo demo se nemění.
        </p>
        {user ? (
          <DemoReset />
        ) : (
          <p>
            <Link href="/auth/sign-in" className="underline">
              Přihlaste se
            </Link>{" "}
            (stačí demo účet) a tlačítko se tu objeví.
          </p>
        )}
      </section>

      {!user && (
        <Link href="/auth/sign-in" className="btn-primary inline-block">
          Vyzkoušet demo
        </Link>
      )}
    </div>
  );
}
