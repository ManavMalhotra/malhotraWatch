import Link from "next/link";
import { availability, rupees } from "@/lib/pricing";
import type { Watch, WatchSummary } from "@/lib/types";

export function NoPhoto() {
  return (
    <span className="no-photo">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="32" /><path d="M50 30v20l12 8M38 20l3-16h18l3 16M38 80l3 16h18l3-16" />
      </svg>
      Ask us for a photo
    </span>
  );
}

/** The brand leads, because it is what people look for first. */
export function Title({ brand, name }: { brand: string; name: string }) {
  return <><span className="brand">{brand}</span> {name}</>;
}

/** Lists show the two prices only. `full` adds the percentage, where one watch has the page to itself. */
export function Price({ price, was, full }: { price: number; was: number | null; full?: boolean }) {
  const percent = was ? Math.floor(((was - price) / was) * 100) : 0;
  return (
    <span className="price">
      <strong>{rupees(price)}</strong>
      {was && <s><span className="sr-only">Was </span>{rupees(was)}</s>}
      {full && percent > 0 && <span>{percent}% off</span>}
    </span>
  );
}

/** Can I have it now, and is it real? Answered right beside the price. */
export function Facts({ watch }: { watch: Pick<Watch, "status" | "orderDays" | "bill" | "warranty"> }) {
  const sold = watch.status === "sold";
  return (
    <ul className="facts">
      <li>{availability(watch.status, watch.orderDays)}.</li>
      {!sold && watch.bill && <li>Shop bill included.</li>}
      {!sold && watch.warranty && <li>Warranty: {watch.warranty.replace(/\.\s*$/, "")}.</li>}
    </ul>
  );
}

export function WatchCard({ watch, eager }: { watch: WatchSummary; eager?: boolean }) {
  return (
    <Link href={`/watch/${watch.slug}`} className={`card${watch.status === "sold" ? " is-sold" : ""}`}>
      <span className="card-photo">
        {watch.image
          ? <img src={`/img/${watch.image}-s`} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />
          : <NoPhoto />}
      </span>
      <span className="card-name"><Title brand={watch.brand} name={watch.name} /></span>
      <Price price={watch.price} was={watch.was} />
      <span className="card-stock">{availability(watch.status, watch.orderDays)}</span>
    </Link>
  );
}

export function WatchGrid({ watches }: { watches: WatchSummary[] }) {
  return (
    <ul className="grid">
      {watches.map((w, i) => <li key={w.id}><WatchCard watch={w} eager={i < 2} /></li>)}
    </ul>
  );
}
