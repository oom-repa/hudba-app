import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { ensureDemoData } from "@/lib/demo-data";
import { searchSongs } from "@/lib/queries";
import { DemoLogin } from "@/components/demo-login";
import { DEMO_ACCOUNTS, DEMO_GUEST } from "@/lib/demo-account";

type Props = { searchParams: Promise<{ q?: string; mine?: string }> };

export default async function Home({ searchParams }: Props) {
  const user = await currentUser();
  if (!user) return <Landing />;

  await ensureDemoData(user);
  const { q = "", mine } = await searchParams;
  const songs = await searchSongs(user.id, q, mine === "1");

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Hledat název nebo interpreta…" className="input flex-1" autoFocus />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="mine" value="1" defaultChecked={mine === "1"} /> jen moje
        </label>
        <button className="btn">Hledat</button>
        <Link href="/play?shuffle=library" className="btn">
          🔀 Náhodně celou knihovnu
        </Link>
        <Link href="/songs/import" className="btn">
          📥 Hromadný import
        </Link>
      </form>
      <ul className="divide-y divide-zinc-800">
        {songs.map((song) => (
          <li key={song.id}>
            <Link href={`/songs/${song.id}`} className="flex items-baseline gap-3 py-3 hover:text-amber-300">
              <span className="text-lg font-medium">{song.title}</span>
              <span className="text-zinc-400">{song.artist}</span>
              <span className="ml-auto flex gap-2 text-xs">
                {song.bandName && <span className="text-zinc-400">kapela {song.bandName}</span>}
                {song.mine && <span className="text-amber-400">★ moje</span>}
              </span>
            </Link>
          </li>
        ))}
        {songs.length === 0 && <li className="py-6 text-zinc-400">Nic nenalezeno.</li>}
      </ul>
    </div>
  );
}

function Landing() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-4xl font-bold">Zpěvník pro kapelu</h1>
      <p className="mt-4 text-lg text-zinc-300">
        Akordy u všech slok přes celou obrazovku, transpozice, auto-scroll, playlisty jako na Spotify a živá session: celá
        kapela vidí stejnou písničku ve stejnou chvíli.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/auth/sign-up" className="btn-primary">
          Začít zdarma
        </Link>
        <Link href="/auth/sign-in" className="btn">
          Přihlásit
        </Link>
        <Link href="/join" className="btn">
          Mám kód od kapely
        </Link>
      </div>
      <div className="mx-auto mt-10 max-w-sm">
        <DemoLogin accounts={DEMO_ACCOUNTS.map(({ name, description }) => ({ name, description }))} guest={DEMO_GUEST} />
      </div>
    </div>
  );
}
