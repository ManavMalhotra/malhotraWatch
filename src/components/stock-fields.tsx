"use client";

import { useState } from "react";
import type { WatchStatus } from "@/lib/types";

/** Warranty and bill are needed as soon as buyers can see the watch, so the phone asks for them before it saves. */
export function StockFields({ status: first, orderDays, warranty, bill }:
  { status: WatchStatus; orderDays: number | null; warranty: string; bill: boolean }) {
  const [status, setStatus] = useState(first);
  const shown = status !== "hidden";
  return (
    <fieldset>
      <legend>Stock and warranty</legend>
      <label>Where is it?
        <select name="status" value={status} onChange={(e) => setStatus(e.target.value as WatchStatus)}>
          <option value="in_shop">In the shop</option><option value="on_order">On order</option>
          <option value="sold">Sold</option><option value="hidden">Hidden from buyers</option>
        </select>
      </label>
      {status === "on_order" && (
        <label>How many days does it take?
          <input name="orderDays" type="number" inputMode="numeric" required min={1} max={90} defaultValue={orderDays ?? ""} />
        </label>
      )}
      <label>Warranty, as the buyer should read it
        <input name="warranty" required={shown} maxLength={120} defaultValue={warranty} placeholder="2 years, brand warranty card" />
      </label>
      <label className="check"><input type="checkbox" name="bill" required={shown} defaultChecked={bill} />The buyer gets our shop bill</label>
      <p className="hint">
        {shown && "Both are needed before buyers can see the watch. "}Write only what is true. If there is no warranty, write “No warranty”.
      </p>
    </fieldset>
  );
}
