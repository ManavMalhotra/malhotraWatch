import { isAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { sameOrigin } from "@/lib/request";
import { bucket, videoKey } from "@/lib/storage";

const MAX = 60_000_000;

/** Stores a film under the number of its still picture. It goes straight into storage and never fills the memory here. */
export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin())) return Response.json({ error: "Please log in again." }, { status: 401 });
  const asked = new URL(request.url).searchParams;
  const problem = asked.get("problem");
  if (problem) {
    console.error({ event: "video_problem", problem: problem.slice(0, 200), phone: request.headers.get("user-agent") });
    return new Response(null, { status: 204 });
  }
  const id = asked.get("id") ?? "";
  const size = Number(request.headers.get("content-length"));
  if (!/^[a-f0-9]{32}$/.test(id) || !size || !request.body) return Response.json({ error: "This video could not be used." }, { status: 400 });
  if (size > MAX) return Response.json({ error: "This video is too large. Film a shorter one, about 30 seconds." }, { status: 413 });
  if (!(await query("select 1 from images where id = $1", [id])).length) return Response.json({ error: "This video could not be used." }, { status: 400 });

  // Storage has to know the length before it starts.
  const measured = new FixedLengthStream(size);
  const sent = request.body.pipeTo(measured.writable);
  try {
    await Promise.all([sent, bucket().put(videoKey(id), measured.readable, { httpMetadata: { contentType: "video/mp4" } })]);
  } catch (e) {
    console.error({ event: "video_not_stored", id, size, message: (e as Error).message });
    return Response.json({ error: "Upload failed. Try again." }, { status: 500 });
  }
  // Our form always sends MP4, which says so at its start.
  const start = await bucket().get(videoKey(id), { range: { offset: 4, length: 4 } });
  if (!start || (await start.text()) !== "ftyp") {
    await bucket().delete(videoKey(id));
    return Response.json({ error: "This video could not be used." }, { status: 400 });
  }
  return Response.json({ id });
}
