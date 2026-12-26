import type { Frame } from "./frame";
import { shrink } from "./photo-upload";

/**
 * Looks for the watch's round edge in a photo, so he seldom has to place the ring himself. Every strong edge votes for
 * the centres it could belong to; the circle with the most votes for its size wins. Runs on the phone in a moment.
 */
export function findDial(source: CanvasImageSource, width: number, height: number): Frame | null {
  const w = 150;
  const h = Math.round((height / width) * w);
  if (h < 60 || h > 400) return null;
  const canvas = shrink(source, width, height, Math.max(w, h));
  const px = canvas.getContext("2d")!.getImageData(0, 0, w, h).data;
  canvas.width = canvas.height = 0;
  let grey = new Float32Array(w * h);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2];
  // A light blur hides scratches and print. Done by hand, because Safari has no blur for a canvas.
  for (const step of [1, w, 1, w]) {
    const soft = grey.slice();
    for (let i = step; i < grey.length - step; i++) soft[i] = (grey[i - step] + 2 * grey[i] + grey[i + step]) / 4;
    grey = soft;
  }

  const edges: { x: number; y: number; dx: number; dy: number }[] = [];
  const strength: number[] = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const at = y * w + x;
      const gx = grey[at + 1] - grey[at - 1];
      const gy = grey[at + w] - grey[at - w];
      const m = Math.hypot(gx, gy);
      if (m > 8) { edges.push({ x, y, dx: gx / m, dy: gy / m }); strength.push(m); }
    }
  if (edges.length < 80) return null;

  const small = Math.min(w, h);
  let best = { score: 0, x: 0, y: 0, r: 0 };
  const votes = new Float32Array(w * h);
  for (let r = Math.round(small * 0.14); r <= small * 0.5; r++) {
    votes.fill(0);
    for (const e of edges)
      for (const side of [-1, 1]) {
        const x = Math.round(e.x + side * e.dx * r);
        const y = Math.round(e.y + side * e.dy * r);
        if (x > 0 && y > 0 && x < w - 1 && y < h - 1) votes[y * w + x]++;
      }
    for (let y = Math.round(h * 0.2); y < h * 0.8; y++)
      for (let x = Math.round(w * 0.2); x < w * 0.8; x++) {
        const at = y * w + x;
        const near = votes[at] + votes[at - 1] + votes[at + 1] + votes[at - w] + votes[at + w]
          + votes[at - w - 1] + votes[at - w + 1] + votes[at + w - 1] + votes[at + w + 1];
        // A share of the whole circle, leaning a little towards the larger one: the case, not the ring inside it.
        const score = near / (2 * Math.PI * r) * (1 + r / small * 0.5);
        if (score > best.score) best = { score, x, y, r };
      }
  }
  return best.score > 0.55 ? { cx: best.x / w, cy: best.y / h, r: best.r / w, tall: height / width } : null;
}
