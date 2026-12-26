import type { CSSProperties } from "react";

/**
 * A dial's minute track, laid flat. It only ever measures something true: the shop's day, the photo in view, a size
 * in millimetres. `at` (0 to 1) places the blue hand; without it there is no hand.
 */
export function Track({ steps, major, at, past, numbers }:
  { steps: number; major: number; at?: number | null; past?: boolean; numbers?: { at: number; text: string }[] }) {
  const done = past && at != null ? at * steps : -1;
  return (
    <span className="track" style={{ "--at": at ?? 0 } as CSSProperties} aria-hidden="true">
      <svg viewBox={`0 0 ${steps} 14`} preserveAspectRatio="none">
        {Array.from({ length: steps + 1 }, (_, i) => (
          <path key={i} className={`${i % major ? "" : "is-long"}${i < done ? " is-past" : ""}`} d={`M${i} 0V${i % major ? 7 : 14}`} />
        ))}
      </svg>
      {at != null && <i className="hand"><i /></i>}
      {numbers && <span className="track-numbers">{numbers.map((n) => <span key={n.at} style={{ left: `${n.at * 100}%` }}>{n.text}</span>)}</span>}
    </span>
  );
}
