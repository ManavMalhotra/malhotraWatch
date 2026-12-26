import Link from "next/link";
import { availability, rupees } from "@/lib/pricing";
import type { Watch, WatchSummary } from "@/lib/types";
import { PlayIcon, ReceiptIcon, ShieldIcon, ShopIcon } from "./icons";
import { NoPhoto } from "./no-photo";
import { Opening } from "./opening";
import { Photo } from "./photo";

/** The brand leads, because it is what people look for first. */
export function Title({ brand, name }: { brand: string; name: string }) {
  return <><span className="brand">{brand}</span> <span className="name">{name}</span></>;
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

/** Can I have it now, and is it real? Answered right under the price. */
export function Proof({ watch }: { watch: Pick<Watch, "status" | "orderDays" | "bill" | "warranty"> }) {
  if (watch.status === "sold") return <p className="sold-line">Sold</p>;
  return (
    <ul className="proof">
      <li><ShopIcon /><span><b>{availability(watch.status, watch.orderDays)}</b>{watch.status === "in_shop" && ", come and try it on"}</span></li>
      {watch.warranty && <li><ShieldIcon /><span>Warranty: {watch.warranty.replace(/\.\s*$/, "")}</span></li>}
      {watch.bill && <li><ReceiptIcon /><span>Shop bill included</span></li>}
    </ul>
  );
}

export function WatchCard({ watch, eager }: { watch: WatchSummary; eager?: boolean }) {
  return (
    <Link href={`/watch/${watch.slug}`} className={`card${watch.status === "sold" ? " is-sold" : ""}`}>
      <span className="card-photo">
        {watch.image ? <Photo id={watch.image} frame={watch.frame} eager={eager} /> : <NoPhoto />}
        {watch.film && <span className="card-film"><PlayIcon /><span className="sr-only">Has a video</span></span>}
        <Opening />
      </span>
      <span className="card-text">
        <Title brand={watch.brand} name={watch.name} />
        <Price price={watch.price} was={watch.was} />
        {/* Said only when it is not simply here. */}
        {watch.status !== "in_shop" && <span className="card-stock">{availability(watch.status, watch.orderDays)}</span>}
      </span>
    </Link>
  );
}

/** Photos lie edge to edge, like watches in a counter tray. `lead` gives every fifth one a large tile. */
export function WatchGrid({ watches, lead }: { watches: WatchSummary[]; lead?: boolean }) {
  return (
    <ul className={`tray${lead ? " has-lead" : ""}`}>
      {watches.map((w, i) => <li key={w.id}><WatchCard watch={w} eager={i < 3} /></li>)}
    </ul>
  );
}
