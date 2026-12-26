"use client";

import { useEffect, useState } from "react";
import { clock, nowInDelhi, readHours } from "@/lib/hours";
import { Track } from "./track";

/** Is the shop open? The hand stands at the time in Delhi, on the hours the shop keeps. */
export function ShopDay({ hours, place }: { hours: string; place?: string }) {
  const day = readHours(hours);
  // The page is kept in a cache, so the time is asked for on the phone.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(nowInDelhi());
    tick();
    const every = setInterval(tick, 60_000);
    return () => clearInterval(every);
  }, []);
  if (!day) return <p className="shop-day">{hours}</p>;
  const { from, to } = day;
  const open = now !== null && now >= from && now < to;
  const first = Math.ceil(from / 60);
  const count = Math.floor(to / 60) - first + 1;
  const every = count > 10 ? 2 : 1;
  const numbers = Array.from({ length: count }, (_, i) => first + i).filter((_, i) => i % every === 0)
    .map((h) => ({ at: (h * 60 - from) / (to - from), text: String(h % 12 || 12) }));
  return (
    <div className="shop-day">
      <p>
        <b>{now === null ? `${clock(from)} to ${clock(to)}` : open ? `Open now, until ${clock(to)}` : `Closed now, opens ${clock(from)}`}</b>
        {place && <span>{place}</span>}
      </p>
      <Track steps={Math.round((to - from) / 5)} major={12} past at={open ? (now - from) / (to - from) : null} numbers={numbers} />
    </div>
  );
}
