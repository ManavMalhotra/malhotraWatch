import { isAdmin } from "@/lib/auth";
import { makeBackup } from "@/lib/backup";
import { today } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return new Response("Please log in.", { status: 401 });
  return new Response(await makeBackup(), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="malhotra-watch-${today()}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
