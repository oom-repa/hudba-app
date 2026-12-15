import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { createPlaylist } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getBand, getBandMembers, getBandPlaylists, getBandSessions, getBandSongs } from "@/lib/queries";
import { CopyLink } from "@/components/copy-link";

export default async function BandPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const band = await getBand((await params).id);
  if (!band) notFound();
  const members = await getBandMembers(band.id);
  if (!members.some((m) => m.userId === user.id)) notFound();

  const [playlists, songs, liveSessions] = await Promise.all([
    getBandPlaylists(band.id),
    getBandSongs(band.id),
    getBandSessions(band.id),
  ]);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const invite = `${origin}/bands/invite/${band.inviteCode}`;

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-6">
      <div>
        <h1 className="text-2xl font-bold">{band.name}</h1>
        <p className="mt-1 text-zinc-400">
          Členové: {members.map((m) => m.name + (m.role === "owner" ? " (zakladatel)" : "")).join(", ")}
        </p>
      </div>

      {liveSessions.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Živé session kapely</h2>
          <ul className="space-y-1">
            {liveSessions.map((s) => (
              <li key={s.code}>
                <Link href={`/live/${s.code}`} className="text-amber-400">
                  📡 {s.playlistName} · kód <span className="font-mono">{s.code}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="mb-2 text-lg font-semibold">Pozvat spoluhráče</h2>
        <p className="mb-2 text-sm text-zinc-400">Pošli odkaz. Kdo ho otevře a přihlásí se, stane se členem kapely.</p>
        <CopyLink url={invite} />
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Playlisty kapely</h2>
        <form action={createPlaylist} className="mb-3 flex gap-2">
          <input type="hidden" name="bandId" value={band.id} />
          <input name="name" placeholder="Název playlistu (např. Zkouška ve čtvrtek)" required className="input" />
          <button className="btn-primary whitespace-nowrap">Vytvořit</button>
        </form>
        <ul className="divide-y divide-zinc-800">
          {playlists.map((p) => (
            <li key={p.id}>
              <Link href={`/playlists/${p.id}`} className="block py-2 text-lg hover:text-amber-300">
                {p.name}
              </Link>
            </li>
          ))}
          {playlists.length === 0 && <li className="py-2 text-zinc-400">Zatím žádný playlist.</li>}
        </ul>
      </section>

      <section>
        <div className="mb-2 flex flex-wrap items-baseline gap-3">
          <h2 className="text-lg font-semibold">Společný repertoár</h2>
          <Link href={`/songs/new?band=${band.id}`} className="text-sm text-amber-400">
            + Nová písnička
          </Link>
          <Link href={`/songs/import?band=${band.id}`} className="text-sm text-amber-400">
            + Hromadný import
          </Link>
        </div>
        <ul className="divide-y divide-zinc-800">
          {songs.map((s) => (
            <li key={s.id}>
              <Link href={`/songs/${s.id}`} className="flex items-baseline gap-3 py-2 hover:text-amber-300">
                <span>{s.title}</span>
                <span className="text-zinc-400">{s.artist}</span>
              </Link>
            </li>
          ))}
          {songs.length === 0 && <li className="py-2 text-zinc-400">Repertoár je prázdný. Veřejné písničky z knihovny jdou do playlistů kapely také.</li>}
        </ul>
      </section>
    </div>
  );
}
