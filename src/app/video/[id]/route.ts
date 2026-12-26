import { bucket, videoKey } from "@/lib/storage";

declare const __PHOTOS_FROM__: string;

/** An iPhone asks for a film in pieces and does not play it otherwise. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = () => new Response("Not found", { status: 404 });
  if (!/^[a-f0-9]{32}$/.test(id)) return missing();
  const [, from, to] = request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
  const partial = Boolean(from || to);
  let film: R2ObjectBody | null;
  try {
    const range = !partial ? undefined
      : !from ? { suffix: Number(to) }
      : { offset: Number(from), ...(to && { length: Number(to) - Number(from) + 1 }) };
    film = await bucket().get(videoKey(id), { range });
  } catch {
    const whole = await bucket().head(videoKey(id));
    return whole ? new Response(null, { status: 416, headers: { "Content-Range": `bytes */${whole.size}` } }) : missing();
  }
  if (!film && __PHOTOS_FROM__) return Response.redirect(`${__PHOTOS_FROM__}/video/${id}`, 302);
  if (!film) return missing();

  const headers = new Headers({
    "Content-Type": "video/mp4", "Accept-Ranges": "bytes", ETag: film.httpEtag,
    // A film never changes under the same address.
    "Cache-Control": "public, max-age=31536000, immutable",
  });
  if (!partial) {
    headers.set("Content-Length", String(film.size));
    return new Response(film.body, { headers });
  }
  const start = from ? Number(from) : Math.max(0, film.size - Number(to));
  const end = from && to ? Math.min(Number(to), film.size - 1) : film.size - 1;
  headers.set("Content-Range", `bytes ${start}-${end}/${film.size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(film.body, { status: 206, headers });
}
