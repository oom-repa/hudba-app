import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canEditSong, canSeeSong, getNote, getPlaylists, getSong, isMySong } from "@/lib/queries";
import { SongView } from "@/components/song-view";
import { SongActions } from "@/components/song-actions";
import { SongErrorLink } from "@/components/feedback";

export default async function SongPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const song = await getSong((await params).id);
  if (!song || !(await canSeeSong(user.id, song))) notFound();

  const [note, mine, playlists, editable] = await Promise.all([
    getNote(user.id, song.id),
    isMySong(user.id, song.id),
    getPlaylists(user.id),
    canEditSong(user.id, song),
  ]);

  return (
    <>
      <SongView song={song} note={note}>
        {editable && (
          <Link href={`/songs/${song.id}/edit`} className="btn">
            ✏️ Upravit
          </Link>
        )}
      </SongView>
      <div className="mx-auto max-w-3xl px-4 pt-4">
        <SongErrorLink title={song.title} artist={song.artist} />
      </div>
      <SongActions songId={song.id} mine={mine} note={note} playlists={playlists.map((p) => ({ id: p.id, name: p.bandName ? `${p.name} (kapela ${p.bandName})` : p.name }))} />
    </>
  );
}
