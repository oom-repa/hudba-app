import { requireUser } from "@/lib/auth";
import { getMyBands } from "@/lib/queries";
import { SongEditor } from "@/components/song-editor";

export default async function NewSongPage({ searchParams }: { searchParams: Promise<{ band?: string }> }) {
  const user = await requireUser();
  const { band } = await searchParams;
  return <SongEditor bands={await getMyBands(user.id)} defaultBandId={band} />;
}
