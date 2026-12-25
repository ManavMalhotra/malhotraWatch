import { bucket, photoKey } from "@/lib/storage";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{32}(-s)?$/.test(id)) return new Response("Not found", { status: 404 });
  // A missing small copy falls back to the large one.
  const photo = (await bucket().get(photoKey(id))) ?? (id.endsWith("-s") ? await bucket().get(photoKey(id.slice(0, -2))) : null);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.body, {
    headers: {
      "Content-Type": "image/jpeg",
      // A photo never changes under the same address, so phones keep it.
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: photo.httpEtag,
    },
  });
}
