import type { CSSProperties } from "react";
import { readFrame } from "@/lib/frame";
import { Photo } from "./photo";
import { Track } from "./track";

const COIN = 27; // a ₹10 coin is 27 mm across

/** Size is the hardest thing to judge from a photo, so the watch stands on a ruler beside a coin everyone knows. */
export function RealSize({ mm, image, frame }: { mm: number; image?: string; frame: string }) {
  if (!image || !readFrame(frame) || !(mm >= 18 && mm <= 60)) return null;
  const long = Math.ceil((mm + COIN + 5) / 10) * 10;
  return (
    <section className="real-size" style={{ "--mm": long } as CSSProperties}>
      <h2>How big is it?</h2>
      <div className="scale" aria-hidden="true">
        <span className="scale-dial" style={{ width: `${(mm / long) * 100}%` }}><Photo id={image} frame={frame} /></span>
        <span className="scale-coin" style={{ width: `${(COIN / long) * 100}%` }}><i>₹10</i></span>
      </div>
      <Track steps={long} major={10} numbers={Array.from({ length: long / 10 + 1 }, (_, i) => ({ at: (i * 10) / long, text: String(i * 10) }))} />
      <p>{mm} mm across, beside a ₹10 coin at the same scale.</p>
    </section>
  );
}
