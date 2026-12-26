"use client";

import { useRef } from "react";
import type { Frame } from "@/lib/frame";

/** The ring on the main photo. It is placed by itself; he drags it only when it is wrong. */
export function DialRing({ image, frame, onChange }: { image: string; frame: Frame; onChange: (f: Frame) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const keep = (v: number) => Math.min(0.95, Math.max(0.05, v));
  const step = (dx: number, dy: number) => onChange({ ...frame, cx: keep(frame.cx + dx), cy: keep(frame.cy + dy) });
  return (
    <div className="ring">
      <div ref={box} className="ring-photo" style={{ aspectRatio: `1 / ${frame.tall}` }}
        onPointerMove={(e) => {
          const start = from.current;
          const area = box.current?.getBoundingClientRect();
          if (start && area) onChange({ ...frame, cx: keep(start.cx + (e.clientX - start.x) / area.width), cy: keep(start.cy + (e.clientY - start.y) / area.height) });
        }}
        onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }}>
        <img src={image} alt="" draggable={false} />
        <button type="button" aria-label="Ring around the dial. Drag it, or use the arrow keys."
          style={{ left: `${frame.cx * 100}%`, top: `${frame.cy * 100}%`, width: `${frame.r * 200}%` }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY, cx: frame.cx, cy: frame.cy }; }}
          onKeyDown={(e) => {
            const by = { ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.01], ArrowDown: [0, 0.01] }[e.key];
            if (by) { e.preventDefault(); step(by[0], by[1]); }
          }} />
      </div>
      <label>Size of the ring
        <input type="range" min={0.08} max={0.55} step={0.005} value={frame.r} onChange={(e) => onChange({ ...frame, r: Number(e.target.value) })} />
      </label>
      <p className="hint">The ring should sit on the edge of the dial, where the glass ends. Drag it if it does not. Every watch then shows at the same size.</p>
    </div>
  );
}
