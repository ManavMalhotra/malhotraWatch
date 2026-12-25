import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { sameOrigin } from "@/lib/request";

/** Rebuilds the public pages. For changes made straight in the database, such as sample data. */
export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin())) return new Response("Please log in.", { status: 401 });
  revalidatePath("/", "layout");
  return new Response(null, { status: 204 });
}
