"use client";

import { useEffect, useRef } from "react";

/** A number that changes the way a watch's date does: one short step. It stays still when the page opens. */
export function DateWindow({ n }: { n: number }) {
  const last = useRef(n);
  const was = last.current;
  useEffect(() => { last.current = n; }, [n]);
  return <span className="date-window"><b key={n} data-was={was === n ? undefined : was} data-down={n < was || undefined}>{n}</b></span>;
}
