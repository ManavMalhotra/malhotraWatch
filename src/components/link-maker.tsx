"use client";

import { useState } from "react";
import { cleanRef } from "@/lib/pricing";

/** A separate link for each Reel, post or ad, so the shop can tell which one brought buyers. */
export function LinkMaker({ url }: { url: string }) {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const clean = cleanRef(code);
  const link = clean ? `${url}?ref=${clean}` : url;

  return (
    <div className="link-maker">
      <h2>Link for a Reel or ad</h2>
      <label>Short code
        <input value={code} onChange={(e) => { setCode(e.target.value); setCopied(false); }} maxLength={20} placeholder="reel1" autoCapitalize="off" />
      </label>
      <p className="share-link">{link}</p>
      <button type="button" className="button button-quiet"
        onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>
        {copied ? "Copied" : "Copy link"}
      </button>
      <p className="hint">The code shows at the bottom of the buyer’s WhatsApp message.</p>
    </div>
  );
}
