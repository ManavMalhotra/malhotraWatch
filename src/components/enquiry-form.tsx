"use client";

import { useRef } from "react";
import { saveEnquiry } from "@/app/admin/actions";
import { CART_STATUS, type CartStatus } from "@/lib/cart-status";
import { Waiting } from "./admin-bits";

const QUICK = ["Wants a lower price", "Will visit the shop", "Asking family", "Call later", "Wants delivery"];

/** Where it stands is one tap and saves at once. Common notes are a tap too. */
export function EnquiryForm({ code, status, note }: { code: string; status: CartStatus; note: string }) {
  const box = useRef<HTMLInputElement>(null);
  const add = (text: string) => {
    const el = box.current;
    if (!el || el.value.includes(text)) return;
    el.value = [el.value.trim(), text].filter(Boolean).join(". ");
    el.form?.requestSubmit();
  };
  return (
    <form className="enquiry-form" action={saveEnquiry.bind(null, code)}>
      <div className="choice-row" role="group" aria-label="Where it stands">
        {Object.entries(CART_STATUS).map(([key, label]) => (
          <button key={key} name="status" value={key} aria-pressed={status === key}>{label}</button>
        ))}
      </div>
      <div className="choice-row" role="group" aria-label="Add a note">
        {QUICK.filter((q) => !note.includes(q)).map((q) => <button key={q} type="button" className="quick-note" onClick={() => add(q)}>{q}</button>)}
      </div>
      <div className="enquiry-note">
        <label>Private note<input ref={box} name="note" maxLength={500} defaultValue={note} key={note} /></label>
        <Waiting className="button button-quiet">Save</Waiting>
      </div>
    </form>
  );
}
