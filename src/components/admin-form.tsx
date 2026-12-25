"use client";

import { createContext, startTransition, useActionState, useContext, useState } from "react";
import type { FormState } from "@/app/admin/actions";
import { CloseIcon, PlusIcon } from "./icons";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/** The photo picker tells its form when photos are on the way, so nothing is saved without them. */
const Uploading = createContext<(busy: boolean) => void>(() => {});

export function AdminForm({ action, submit, children }: { action: Action; submit: string; children: React.ReactNode }) {
  const [state, run, pending] = useActionState(action, {});
  const [uploading, setUploading] = useState(false);
  return (
    <form
      className="admin-form"
      onSubmit={(event) => {
        // Submitting by hand keeps what was typed if the server finds a mistake.
        event.preventDefault();
        if (uploading) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => run(data));
      }}
    >
      <Uploading value={setUploading}>{children}</Uploading>
      {/* The message sits with the button, which is where his eyes are when he taps it. */}
      <div className="save-bar">
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <button className="button" disabled={pending || uploading}>
          {uploading ? "Photos are uploading…" : pending ? "Saving…" : submit}
        </button>
      </div>
    </form>
  );
}

export function DeleteButton({ action, what }: { action: () => Promise<void>; what: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(`Delete ${what}? You cannot undo this.`)) e.preventDefault(); }}>
      <button className="button button-danger">Delete {what}</button>
    </form>
  );
}

/** Draws the photo smaller in halves, which keeps dials and hands sharp. */
function shrink(source: CanvasImageSource, width: number, height: number, longest: number) {
  const target = Math.min(1, longest / Math.max(width, height));
  const to = { w: Math.round(width * target), h: Math.round(height * target) };
  let w = width;
  let h = height;
  let from = source;
  for (;;) {
    // Phones cannot make a canvas much larger than 4096 pixels.
    let nw = Math.max(to.w, Math.ceil(w / 2));
    let nh = Math.max(to.h, Math.ceil(h / 2));
    const limit = Math.min(1, 4096 / Math.max(nw, nh));
    nw = Math.round(nw * limit);
    nh = Math.round(nh * limit);
    const canvas = document.createElement("canvas");
    canvas.width = nw;
    canvas.height = nh;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // transparent PNGs would otherwise turn black
    ctx.fillRect(0, 0, nw, nh);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(from, 0, 0, nw, nh);
    if (nw <= to.w) return canvas;
    [from, w, h] = [canvas, nw, nh];
  }
}

const jpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error())), "image/jpeg", quality));

/** A sharp copy for the watch page and a light one for lists. */
async function prepare(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const large = shrink(img, img.naturalWidth, img.naturalHeight, 2048);
    const small = shrink(large, large.width, large.height, 640);
    return { large: await jpeg(large, 0.86), small: await jpeg(small, 0.8) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function send(path: string, body: Blob) {
  const response = await fetch(path, { method: "POST", body, headers: { "Content-Type": "image/jpeg" } });
  const result = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
  if (!response.ok) throw new Error(result.error ?? "Upload failed. Try again.");
  return result.id!;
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
        const { large, small } = await prepare(file).catch(() => { throw new Error(`${file.name} is not a photo this phone can open.`); });
        const id = await send("/api/admin/images", large);
        await send(`/api/admin/images?small=${id}`, small);
        setPhotos((old) => [...old, id]);
      } catch (e) {
        setError(e instanceof TypeError ? "No internet. Try the photo again." : (e as Error).message);
      }
      setBusy((n) => n - 1);
    }
    setUploading(false);
  }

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
            {max > 1 && (i === 0 ? <span>Main photo</span> : (
              <button type="button" className="photo-main" onClick={() => setPhotos([id, ...photos.filter((p) => p !== id)])}>Make main</button>
            ))}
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
