"use client";

import { useState } from "react";
import type { WatchStatus } from "@/lib/types";
import { Choice, Stepper } from "./choice";

const WARRANTIES = ["1 year, brand warranty card", "2 years, brand warranty card", "No warranty"];

/** Warranty and bill are needed as soon as buyers can see the watch, so the phone asks for them before it saves. */
export function StockFields({ status: first, orderDays, warranty, warranties, bill, pieces }:
  { status: WatchStatus; orderDays: number | null; warranty: string; warranties: string[]; bill: boolean; pieces: number }) {
  const [status, setStatus] = useState<string>(first);
  const shown = status !== "hidden";
  const days = ["3", "7", "15"];
  return (
    <fieldset>
      <legend>Stock and warranty</legend>
      <Choice name="status" label="Where is it?" value={first} required onPick={setStatus} options={[
        { value: "in_shop", label: "In the shop" }, { value: "on_order", label: "On order" },
        { value: "sold", label: "Sold" }, { value: "hidden", label: "Hidden" }]} />
      {status === "on_order" && <Choice name="orderDays" label="Days it takes" options={days} value={orderDays ? String(orderDays) : ""} other="1 to 90" required />}
      {(status === "in_shop" || status === "hidden") && <Stepper name="pieces" label="Pieces" value={pieces || 1} />}
      <Choice name="warranty" label="Warranty" value={warranty} required={shown} other="Write what the buyer gets"
        options={[...new Set([...warranties, ...WARRANTIES])].slice(0, 6)} />
      <label className="check"><input type="checkbox" name="bill" required={shown} defaultChecked={bill} />The buyer gets our shop bill</label>
      <p className="hint">{shown && "Buyers must see both. "}Choose only what is true.</p>
    </fieldset>
  );
}
