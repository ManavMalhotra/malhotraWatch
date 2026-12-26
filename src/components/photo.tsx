import type { CSSProperties } from "react";
import { readFrame } from "@/lib/frame";

/** A watch photo in its tile. With the dial's place known, every watch sits at the same size in the middle. */
export function Photo({ id, frame, large, alt = "", eager, first }:
  { id: string; frame?: string | null; large?: boolean; alt?: string; eager?: boolean; first?: boolean }) {
  const f = readFrame(frame);
  const style = f ? ({ "--cx": f.cx, "--cy": f.cy, "--r": f.r, "--tall": f.tall } as CSSProperties) : undefined;
  return (
    <span className={f ? "ph" : "ph is-whole"} style={style}>
      {/* While the sharp copy is on its way, the light one lies in its place. */}
      <img src={`/img/${large ? id : `${id}-s`}`} style={large ? { backgroundImage: `url(/img/${id}-s)` } : undefined} alt={alt} loading={eager || first ? "eager" : "lazy"} decoding={first ? "sync" : "async"}
        fetchPriority={first ? "high" : undefined} />
    </span>
  );
}
