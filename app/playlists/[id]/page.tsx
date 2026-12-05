import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getPlaylist, getPlaylistSongs } from "@/lib/queries";
import { PlaylistEditor } from "@/components/playlist-editor";

export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const playlist = await getPlaylist((await params).id);
  if (playlist?.userId !== user.id) notFound();

  const items = await getPlaylistSongs(playlist.id);
  return (
    <PlaylistEditor
      playlist={{ id: playlist.id, name: playlist.name }}
      items={items.map((i) => ({ id: i.itemId, title: i.song.title, artist: i.song.artist }))}
    />
  );
}
