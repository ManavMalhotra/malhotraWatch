/**
 * Where the dial is in a photo: centre across, centre down, radius (a part of the photo's width), and the photo's
 * height for each unit of width. With these every watch is shown at the same size and place, whoever took the photo.
 */
export type Frame = { cx: number; cy: number; r: number; tall: number };

export function readFrame(text: unknown): Frame | null {
  const n = String(text ?? "").split(",").map(Number);
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) return null;
  const [cx, cy, r, tall] = n;
  return cx > 0 && cx < 1 && cy > 0 && cy < 1 && r >= 0.05 && r <= 0.6 && tall > 0.2 && tall < 5 ? { cx, cy, r, tall } : null;
}

export const writeFrame = (f: Frame) => [f.cx, f.cy, f.r, f.tall].map((v) => v.toFixed(4)).join(",");

/** The five photos every watch should have, in the order buyers want them. */
export const PHOTO_KINDS = ["Front", "Side", "Back", "Wrist", "Box and bill"] as const;
