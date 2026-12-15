import { requireUser } from "@/lib/auth";
import { getMyBands } from "@/lib/queries";
import { SongImport } from "@/components/song-import";

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ band?: string }> }) {
  const user = await requireUser();
  const bands = await getMyBands(user.id);
  const { band } = await searchParams;
  const defaultVisibility = band && bands.some((b) => b.id === band) ? `band:${band}` : "private";
  return <SongImport bands={bands} defaultVisibility={defaultVisibility} />;
}
