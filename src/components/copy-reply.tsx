"use client";

import { useState } from "react";

/** A ready answer with the watches, prices and stock already in it. He pastes it in WhatsApp and changes what he likes. */
export function CopyReply({ text }: { text: string }) {
  const [state, setState] = useState<"" | "copied" | "show">("");
  return (
    <div className="copy-reply">
      <button type="button" className="button button-quiet" onClick={() => {
        navigator.clipboard.writeText(text).then(() => { setState("copied"); setTimeout(() => setState(""), 2500); }, () => setState("show"));
      }}><span key={state} className={state ? "fresh" : undefined}>{state === "copied" ? "Copied. Paste it in WhatsApp" : "Copy a reply"}</span></button>
      <p className="hint">{text}</p>
    </div>
  );
}
