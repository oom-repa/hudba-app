import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canEditSong, getMyBands, getSong } from "@/lib/queries";
import { SongEditor } from "@/components/song-editor";

export default async function EditSongPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const song = await getSong((await params).id);
  if (!song || !(await canEditSong(user.id, song))) notFound();
  return <SongEditor song={song} bands={await getMyBands(user.id)} />;
}
