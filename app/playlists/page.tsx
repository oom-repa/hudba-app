import Link from "next/link";
import { createPlaylist } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getPlaylists } from "@/lib/queries";

export default async function PlaylistsPage() {
  const user = await requireUser();
  const playlists = await getPlaylists(user.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Playlisty</h1>
      <form action={createPlaylist} className="mb-6 flex gap-2">
        <input name="name" placeholder="Název nového playlistu" required className="input" />
        <button className="btn-primary whitespace-nowrap">Vytvořit</button>
      </form>
      <ul className="divide-y divide-zinc-800">
        {playlists.map((p) => (
          <li key={p.id}>
            <Link href={`/playlists/${p.id}`} className="block py-3 text-lg hover:text-amber-300">
              {p.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
