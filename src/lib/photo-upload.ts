import { sendFile } from "./motion";

/** Draws the photo smaller in halves, which keeps dials and hands sharp. */
export function shrink(source: CanvasImageSource, width: number, height: number, longest: number) {
  const target = Math.min(1, longest / Math.max(width, height));
  const to = { w: Math.round(width * target), h: Math.round(height * target) };
  let w = width;
  let h = height;
  let from = source;
  for (;;) {
    // Phones cannot make a canvas much larger than 4096 pixels.
    let nw = Math.max(to.w, Math.ceil(w / 2));
    let nh = Math.max(to.h, Math.ceil(h / 2));
    const limit = Math.min(1, 4096 / Math.max(nw, nh));
    nw = Math.round(nw * limit);
    nh = Math.round(nh * limit);
    const canvas = document.createElement("canvas");
    canvas.width = nw;
    canvas.height = nh;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black
    ctx.fillRect(0, 0, nw, nh);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(from, 0, 0, nw, nh);
    if (nw <= to.w) return canvas;
    if (from instanceof HTMLCanvasElement && from !== source) from.width = from.height = 0;
    [from, w, h] = [canvas, nw, nh];
  }
}

const jpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error())), "image/jpeg", quality));

/** Three copies: a sharp one for the watch page, a light one for lists, and one that WhatsApp and iMessage show with a link. */
export async function prepare(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const large = shrink(img, img.naturalWidth, img.naturalHeight, 2048);
    const preview = shrink(large, large.width, large.height, 1200);
    const small = shrink(large, large.width, large.height, 640);
    const made = { large: await jpeg(large, 0.86), preview: await jpeg(preview, 0.8), small: await jpeg(small, 0.8) };
    // Link previews are dropped when the picture is heavy.
    if (made.preview.size > 290_000) made.preview = await jpeg(preview, 0.6);
    // An iPhone keeps a canvas in memory until it is made empty.
    for (const canvas of [large, preview, small]) canvas.width = canvas.height = 0;
    return made;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Makes the copies and sends them. `done` hears how far it is, from 0 to 1. */
export async function uploadPhoto(file: File, done: (part: number) => void = () => {}) {
  try {
    const made = await prepare(file).catch(() => { throw new Error(`${file.name} is not a photo this phone can open.`); });
    // Progress is the bytes that have really gone.
    const all = made.large.size + made.small.size + made.preview.size;
    const sent = { large: 0, small: 0, preview: 0 };
    const count = (key: keyof typeof sent) => (bytes: number) => { sent[key] = bytes; done(Math.min(1, (sent.large + sent.small + sent.preview) / all)); };
    const { id } = await sendFile("/api/admin/images", made.large, count("large"));
    await Promise.all([
      sendFile(`/api/admin/images?small=${id}`, made.small, count("small")),
      sendFile(`/api/admin/images?preview=${id}`, made.preview, count("preview")),
    ]);
    return id!;
  } catch (e) {
    throw e instanceof TypeError ? new Error("No internet. Try the photo again.") : e;
  }
}
