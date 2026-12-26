"use client";

import Link from "next/link";
import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { pointAt } from "@/lib/motion";
import { uploadPhoto } from "@/lib/photo-upload";
import { CloseIcon, LeftIcon, PlusIcon, RightIcon } from "./icons";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** The pickers tell their form when photos or a film are on the way, so nothing is saved without them. */
export const Uploading = createContext<(busy: boolean, what?: "photos" | "video") => void>(() => {});

export const BackLink = ({ href, children }: { href: string; children: React.ReactNode }) =>
  <Link className="back" href={href}><LeftIcon />{children}</Link>;

/**
 * `onData` hears the whole form a moment after every change. `kept` says that the page keeps a draft, so leaving is safe.
 * `next` adds a second button that saves and opens an empty form.
 */
export function AdminForm({ action, submit, children, onData, kept, next }: {
  action: Action; submit: string; children: React.ReactNode; onData?: (data: FormData) => void; kept?: boolean; next?: string;
}) {
  const [state, run, pending] = useActionState(async (old: FormState, data: FormData): Promise<FormState> => {
    try {
      return await action(old, data);
    } catch (e) {
      // A finished save moves to the next page by throwing. Anything else means the phone lost its internet.
      if (e && typeof e === "object" && "digest" in e) throw e;
      return { error: "No internet. Nothing is lost. Try again in a moment." };
    }
  }, {});
  const [busy, setBusy] = useState({ photos: false, video: false });
  const uploading = busy.photos || busy.video;
  const form = useRef<HTMLFormElement>(null);
  const typed = useRef(false);
  const soon = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tell = () => {
    clearTimeout(soon.current);
    if (onData) soon.current = setTimeout(() => { if (form.current) onData(new FormData(form.current)); }, 250);
  };
  const [missing, setMissing] = useState("");
  const changed = () => { typed.current = true; setMissing(""); tell(); };
  useEffect(() => {
    tell();
    // Asks before something typed is thrown away. An iPhone has no such question of its own, so links are watched too.
    const ask = (e: BeforeUnloadEvent) => { if (typed.current && !kept) e.preventDefault(); };
    const leave = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.("a[href]");
      if (typed.current && !kept && link && link.getAttribute("target") !== "_blank" && !confirm("Leave without saving your changes?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", ask);
    document.addEventListener("click", leave, true);
    return () => { window.removeEventListener("beforeunload", ask); document.removeEventListener("click", leave, true); clearTimeout(soon.current); };
  }, []);
  useEffect(() => { if (state.error) changed(); }, [state]);
  return (
    <form
      ref={form}
      className="admin-form"
      onChange={changed}
      // The first field that is missing comes into view and is ringed once.
      onInvalid={(e) => {
        e.preventDefault(); // The browser's own bubble would cover the button.
        const field = e.target as HTMLInputElement;
        if (field !== form.current?.querySelector(":invalid:not(fieldset)")) return;
        field.closest("details")?.setAttribute("open", "");
        pointAt(field);
        const name = field.closest("fieldset.choice")?.querySelector("legend")?.textContent ?? field.closest("label")?.textContent ?? "";
        setMissing(field.type === "checkbox" ? `Please tick: ${name}` : field.validity.valueMissing ? `Still missing: ${name}` : `Please check: ${name}`);
      }}
      onSubmit={(event) => {
        // Submitting by hand keeps what was typed if the server finds a mistake.
        event.preventDefault();
        if (uploading || pending) return;
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        typed.current = false;
        clearTimeout(soon.current);
        startTransition(() => run(data));
      }}
    >
      <Uploading value={(on, what = "photos") => { setBusy((old) => ({ ...old, [what]: on })); changed(); }}>{children}</Uploading>
      {/* The message sits with the button, which is where his eyes are when he taps it. */}
      <div className="save-bar">
        {(missing || state.error) && <p className="form-error" role="alert">{missing || state.error}</p>}
        <button className="button" disabled={pending || uploading}>
          {busy.photos ? "Photos are uploading…" : busy.video ? "Video is not ready yet…" : pending ? "Saving…" : submit}
        </button>
        {next && <button className="button button-quiet" name="next" value="1" disabled={pending || uploading}>{next}</button>}
      </div>
    </form>
  );
}

export function DeleteButton({ action, what, ask }: { action: () => Promise<void>; what: string; ask?: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(ask ?? `Delete ${what}? You cannot undo this.`)) e.preventDefault(); }}>
      <button className="button button-danger">Delete {what}</button>
    </form>
  );
}

export function PhotoPicker({ name, initial, max = 1, label }: { name: string; initial: string[]; max?: number; label: string }) {
  const [photos, setPhotos] = useState(initial);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const setUploading = useContext(Uploading);

  async function add(files: File[]) {
    setError("");
    const room = max - photos.length;
    if (files.length > room) setError(`Only ${max} photos fit. The rest were left out.`);
    const chosen = files.slice(0, room);
    setBusy(chosen.length);
    setUploading(true);
    for (const file of chosen) {
      try {
        const id = await uploadPhoto(file);
        setPhotos((old) => [...old, id]);
      } catch (e) {
        setError((e as Error).message);
      }
      setBusy((n) => n - 1);
    }
    setUploading(false);
  }

  const move = (from: number, by: number) => setPhotos((old) => {
    const next = [...old];
    [next[from], next[from + by]] = [next[from + by], next[from]];
    return next;
  });

  return (
    <fieldset>
      <legend>{label}</legend>
      <input type="hidden" name={name} value={photos.join(",")} />
      <div className="photo-row">
        {photos.map((id, i) => (
          <div className="photo" key={id}>
            <img src={`/img/${id}-s`} alt={`Photo ${i + 1}`} />
            <button type="button" className="photo-remove" aria-label={`Remove photo ${i + 1}`}
              onClick={() => setPhotos(photos.filter((p) => p !== id))}><CloseIcon /></button>
            {max > 1 && (
              <div className="photo-order">
                <button type="button" disabled={i === 0} aria-label={`Move photo ${i + 1} earlier`} onClick={() => move(i, -1)}><LeftIcon /></button>
                <span>{i === 0 ? "Main" : i + 1}</span>
                <button type="button" disabled={i === photos.length - 1} aria-label={`Move photo ${i + 1} later`} onClick={() => move(i, 1)}><RightIcon /></button>
              </div>
            )}
          </div>
        ))}
        {photos.length < max && (
          <label className="photo-add">
            <PlusIcon />{busy ? `Uploading ${busy}…` : max > 1 ? "Add photos" : "Add photo"}
            <input type="file" accept="image/*" multiple={max > 1} disabled={busy > 0}
              onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; void add(files); }} />
          </label>
        )}
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </fieldset>
  );
}
