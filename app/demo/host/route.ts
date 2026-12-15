import { redirect } from "next/navigation";
import { ensureDemoSession } from "@/lib/demo-data";

/** „Vyzkoušet jako host kapely“: bez účtu rovnou do běžící demo živé session. */
export async function GET() {
  const code = await ensureDemoSession();
  redirect(`/live/${code}`);
}
