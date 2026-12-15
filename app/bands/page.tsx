import Link from "next/link";
import { createBand } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getMyBands } from "@/lib/queries";

export default async function BandsPage() {
  const user = await requireUser();
  const bands = await getMyBands(user.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-2 text-2xl font-bold">Kapely</h1>
      <p className="mb-4 text-zinc-400">
        Kapela je společný prostor: všichni členové vidí a upravují stejný repertoár a playlisty a kterýkoli z nich spustí
        živou session. Poznámky k písničkám zůstávají osobní.
      </p>
      <form action={createBand} className="mb-6 flex gap-2">
        <input name="name" placeholder="Název nové kapely" required className="input" />
        <button className="btn-primary whitespace-nowrap">Založit kapelu</button>
      </form>
      <ul className="divide-y divide-zinc-800">
        {bands.map((b) => (
          <li key={b.id}>
            <Link href={`/bands/${b.id}`} className="flex items-baseline gap-3 py-3 text-lg hover:text-amber-300">
              {b.name}
              {b.role === "owner" && <span className="text-xs text-zinc-400">zakladatel</span>}
            </Link>
          </li>
        ))}
        {bands.length === 0 && <li className="py-6 text-zinc-400">Zatím nejsi v žádné kapele. Založ ji, nebo otevři pozvánku od spoluhráče.</li>}
      </ul>
    </div>
  );
}
