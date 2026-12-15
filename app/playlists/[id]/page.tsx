import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAccessiblePlaylist, getBand, getPlaylistSongs } from "@/lib/queries";
import { PlaylistEditor } from "@/components/playlist-editor";

export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const playlist = await getAccessiblePlaylist(user.id, (await params).id);
  if (!playlist) notFound();

  const [items, band] = await Promise.all([getPlaylistSongs(playlist.id), playlist.bandId ? getBand(playlist.bandId) : null]);
  return (
    <PlaylistEditor
      playlist={{ id: playlist.id, name: playlist.name }}
      band={band ? { id: band.id, name: band.name } : null}
      items={items.map((i) => ({ id: i.itemId, title: i.song.title, artist: i.song.artist }))}
    />
  );
}
