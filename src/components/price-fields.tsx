"use client";

import { useState } from "react";
import { rupees } from "@/lib/pricing";

const number = { type: "number", inputMode: "numeric", min: 1, max: 10_000_000 } as const;
const CUTS = [0, 5, 10, 15, 20, 25];
/** A discount off the MRP. Rounded down to ₹10, so buyers never read a smaller discount than the one he tapped. */
const cut = (mrp: number, percent: number) => { const exact = (mrp * (100 - percent)) / 100; return Math.max(1, exact >= 100 ? Math.floor(exact / 10) * 10 : Math.floor(exact)); };

/** He copies one number from the box and taps a discount. The selling price can still be typed. */
export function PriceFields({ price: p0, mrp: m0, cost: c0 }: { price?: number; mrp?: number | null; cost?: number | null }) {
  const [v, setV] = useState({ price: String(p0 ?? ""), mrp: String(m0 ?? ""), cost: String(c0 ?? "") });
  const [percent, setPercent] = useState<number | null>(null);
  const [price, mrp, cost] = [Number(v.price), Number(v.mrp), Number(v.cost)];
  const off = price && mrp > price ? Math.floor(((mrp - price) / mrp) * 100) : 0;
  const pick = (p: number) => { setPercent(p); if (mrp) setV({ ...v, price: String(p ? cut(mrp, p) : mrp) }); };
  return (
    <fieldset>
      <legend>Price</legend>
      <label>MRP on the box ₹<input {...number} name="mrp" value={v.mrp}
        onChange={(e) => { const m = Number(e.target.value); setV({ ...v, mrp: e.target.value, price: percent !== null && m ? String(percent ? cut(m, percent) : m) : v.price }); }} /></label>
      <fieldset className="choice" disabled={!mrp}>
        <legend>Discount</legend>
        <div className="choice-row">
          {CUTS.map((p) => (
            <label key={p}><input type="radio" name="cutpick" checked={percent === p && price === (p ? cut(mrp, p) : mrp)} onChange={() => pick(p)} /><span>{p ? `${p}%` : "None"}</span></label>
          ))}
        </div>
      </fieldset>
      <label>Selling price ₹<input {...number} name="price" value={v.price} required onChange={(e) => { setPercent(null); setV({ ...v, price: e.target.value }); }} /></label>
      <p className="hint" role="status">
        {price && mrp && mrp < price ? "The MRP is lower than the selling price. Check the box."
          : off ? `Buyers see ${rupees(price)} and ${off}% off.` : price ? `Buyers see ${rupees(price)}.` : "Type the MRP, then tap a discount. Or type the selling price yourself."}
      </p>
      <label>What you paid ₹ (private, optional)<input {...number} name="cost" value={v.cost} onChange={(e) => setV({ ...v, cost: e.target.value })} /></label>
      <p className="hint" role="status">
        {price && cost ? (price > cost ? `You keep ${rupees(price - cost)} on each one, before any offer.` : "You do not earn anything at this price.") : "Buyers never see this. It warns you before you sell at a loss."}
      </p>
    </fieldset>
  );
}
