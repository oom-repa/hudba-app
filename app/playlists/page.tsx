import Link from "next/link";
import { createPlaylist } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getMyBands, getPlaylists } from "@/lib/queries";

export default async function PlaylistsPage() {
  const user = await requireUser();
  const [playlists, bands] = await Promise.all([getPlaylists(user.id), getMyBands(user.id)]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Playlisty</h1>
      <form action={createPlaylist} className="mb-6 flex flex-wrap gap-2">
        <input name="name" placeholder="Název nového playlistu" required className="input flex-1" />
        {bands.length > 0 && (
          <select name="bandId" className="input w-auto" defaultValue="">
            <option value="">Osobní</option>
            {bands.map((b) => (
              <option key={b.id} value={b.id}>
                Kapela {b.name}
              </option>
            ))}
          </select>
        )}
        <button className="btn-primary whitespace-nowrap">Vytvořit</button>
      </form>
      <ul className="divide-y divide-zinc-800">
        {playlists.map((p) => (
          <li key={p.id}>
            <Link href={`/playlists/${p.id}`} className="flex items-baseline gap-3 py-3 text-lg hover:text-amber-300">
              {p.name}
              {p.bandName && <span className="text-xs text-amber-400">kapela {p.bandName}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
