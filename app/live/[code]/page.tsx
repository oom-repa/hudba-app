import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getNotesFor, getPlaylistSongs, getSession } from "@/lib/queries";
import { liveRealtime } from "@/lib/realtime";
import { LiveView } from "@/components/live-view";

export default async function LivePage({ params }: { params: Promise<{ code: string }> }) {
  const session = await getSession((await params).code);
  if (!session) {
    return (
      <p className="p-6">
        Session s tímto kódem neexistuje. <Link href="/join" className="text-amber-400">Zkusit jiný kód</Link>
      </p>
    );
  }

  const user = await currentUser();
  const songs = (await getPlaylistSongs(session.playlistId)).map((i) => i.song);
  const notes = user ? await getNotesFor(user.id, songs.map((s) => s.id)) : {};

  return (
    <LiveView
      code={session.code}
      isLeader={user?.id === session.leaderId}
      songs={songs}
      notes={notes}
      initial={{ id: session.id, current_song_id: session.currentSongId, scroll_position: session.scrollPosition }}
      realtime={await liveRealtime(session.code)}
    />
  );
}
