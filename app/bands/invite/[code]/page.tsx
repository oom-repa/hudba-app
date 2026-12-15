import { joinBand } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { getBandByInvite, isBandMember } from "@/lib/queries";
import { redirect } from "next/navigation";

/** Pozvánka do kapely odkazem. Nepřihlášeného pošle proxy na přihlášení. */
export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const user = await requireUser();
  const band = await getBandByInvite((await params).code);
  if (!band) return <p className="p-6">Pozvánka neplatí. Požádej spoluhráče o nový odkaz.</p>;
  if (await isBandMember(user.id, band.id)) redirect(`/bands/${band.id}`);

  return (
    <form action={joinBand.bind(null, band.inviteCode)} className="mx-auto mt-16 flex max-w-sm flex-col gap-3 px-4 text-center">
      <h1 className="text-2xl font-bold">Pozvánka do kapely</h1>
      <p className="text-lg">{band.name}</p>
      <p className="text-zinc-400">Uvidíš společný repertoár a playlisty kapely a budeš je moct upravovat.</p>
      <button className="btn-primary">Přidat se ke kapele</button>
    </form>
  );
}
