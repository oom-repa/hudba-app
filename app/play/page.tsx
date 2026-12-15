import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAccessiblePlaylist, getNotesFor, getPlaylistSongs, getVisibleSongs } from "@/lib/queries";
import { ConcertView } from "@/components/concert-view";

type Props = { searchParams: Promise<{ playlist?: string; shuffle?: string }> };

/** Režim „koncert“: playlist nebo náhodně celá knihovna, písnička přes celou obrazovku a tlačítko Další. */
export default async function PlayPage({ searchParams }: Props) {
  const user = await requireUser();
  const { playlist: playlistId, shuffle } = await searchParams;

  let songs;
  if (playlistId) {
    const playlist = await getAccessiblePlaylist(user.id, playlistId);
    if (!playlist) notFound();
    songs = (await getPlaylistSongs(playlistId)).map((i) => i.song);
  } else {
    songs = await getVisibleSongs(user.id);
  }

  if (shuffle) songs = shuffled(songs);
  const notes = await getNotesFor(user.id, songs.map((s) => s.id));

  return <ConcertView songs={songs} notes={notes} />;
}

function shuffled<T>(items: T[]) {
  return items.map((item) => ({ item, r: Math.random() })).sort((a, b) => a.r - b.r).map(({ item }) => item);
}
