"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { findDial } from "@/lib/find-dial";
import { PHOTO_KINDS, readFrame, writeFrame, type Frame } from "@/lib/frame";
import { uploadPhoto } from "@/lib/photo-upload";
import { Uploading } from "./admin-form";
import { DialRing } from "./dial-ring";
import { CloseIcon, PlusIcon } from "./icons";
import { Photo } from "./photo";
import { WatchVideo } from "./watch-video";

const MAX = 8;
/** `frame` is undefined until it was looked for, and null when no dial was found. */
type Item = { key: string; id: string; kind: string; frame?: Frame | null; shown?: string; file?: File; part: number; error?: string };

const order = (items: Item[]) => {
  const place = (i: Item) => { const at = (PHOTO_KINDS as readonly string[]).indexOf(i.kind); return at < 0 ? 9 : at; };
  return [...items].sort((a, b) => place(a) - place(b));
};

/** Five boxes with names and one for a film. He fills them one by one, or picks everything at once and corrects a name if needed. */
export function WatchPhotos({ images, kinds, frame, video }: { images: string[]; kinds: string[]; frame: string; video: string }) {
  const [items, setItems] = useState<Item[]>(() => {
    // Photos from before the boxes had names take the empty ones in turn.
    const free = PHOTO_KINDS.filter((k) => !kinds.includes(k));
    return images.map((id, i) => ({ key: id, id, kind: kinds[i] || (kinds.some(Boolean) ? "" : free[i] ?? ""), part: 1, frame: i ? undefined : readFrame(frame) ?? undefined }));
  });
  const [ring, setRing] = useState(false);
  const [error, setError] = useState("");
  const setUploading = useContext(Uploading);
  const line = useRef(Promise.resolve());
  const waiting = useRef(0);
  const film = useRef<{ take: (file: File) => void }>(null);
  const shown = order(items);
  const ready = shown.filter((i) => i.id);
  const main = ready[0];

  const change = (key: string, by: Partial<Item>) => setItems((old) => old.map((i) => (i.key === key ? { ...i, ...by } : i)));

  /** One photo at a time, so a phone with little memory keeps up. */
  function upload(list: Item[]) {
    waiting.current += list.length;
    setUploading(true);
    for (const { key, file } of list)
      line.current = line.current.then(async () => {
        try {
          change(key, { id: await uploadPhoto(file!, (part) => change(key, { part })), error: undefined });
        } catch (e) {
          change(key, { error: (e as Error).message });
        }
        if (--waiting.current === 0) setUploading(false);
      });
  }

  function add(all: File[], kind?: string) {
    const isFilm = (f: File) => f.type.startsWith("video/");
    const [films, files] = [all.filter(isFilm), all.filter((f) => !isFilm(f))];
    if (films[0]) film.current?.take(films[0]);
    if (!files.length) return;
    setError(files.length > MAX - items.length ? `Only ${MAX} photos fit. The rest were left out.` : "");
    const free = PHOTO_KINDS.filter((k) => !items.some((i) => i.kind === k));
    const chosen = files.slice(0, MAX - items.length).map((file, n): Item => ({
      key: crypto.randomUUID(), id: "", kind: kind ?? free[n] ?? "", shown: URL.createObjectURL(file), file, part: 0.05,
    }));
    setItems((old) => [...old, ...chosen]);
    upload(chosen);
  }

  function remove(item: Item) {
    if (item.shown) URL.revokeObjectURL(item.shown);
    setItems((old) => old.filter((i) => i !== item));
    setUploading(waiting.current > 0);
  }

  /** A name that is already taken changes places. */
  function name(item: Item, kind: string) {
    setItems((old) => old.map((i) => (i.key === item.key ? { ...i, kind } : kind && i.kind === kind ? { ...i, kind: item.kind } : i)));
    setUploading(waiting.current > 0);
  }

  // The main photo gets its ring by itself, once.
  useEffect(() => {
    if (!main || main.frame !== undefined) return;
    const img = new Image();
    img.src = main.shown ?? `/img/${main.id}-s`;
    img.decode().then(() => findDial(img, img.naturalWidth, img.naturalHeight)).catch(() => null)
      .then((found) => { change(main.key, { frame: found }); setUploading(waiting.current > 0); });
  }, [main?.key, main?.frame === undefined]);

  const picture = (item: Item) => (
    <div className="shot is-full" key={item.key}>
      <span className="shot-photo">
        <img src={item.shown ?? `/img/${item.id}-s`} alt={item.kind || "More"} />
        {!item.id && !item.error && <i className="shot-part" style={{ transform: `scaleX(${item.part})` }} />}
      </span>
      <button type="button" className="photo-remove" aria-label={`Remove photo: ${item.kind || "more"}`} onClick={() => remove(item)}><CloseIcon /></button>
      {item.error
        ? <button type="button" className="link" onClick={() => { change(item.key, { error: undefined, part: 0.05 }); upload([item]); }}>Try again</button>
        : <select aria-label="What this photo shows" value={item.kind} onChange={(e) => name(item, e.target.value)}>
            {PHOTO_KINDS.map((k) => <option key={k}>{k}</option>)}
            <option value="">More</option>
          </select>}
    </div>
  );
  const input = (many: boolean, kind?: string) => (
    <input type="file" accept={many ? "image/*,video/*" : "image/*"} multiple={many} onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) add(files, kind); }} />
  );

  return (
    <fieldset>
      <legend>Photos and video</legend>
      <input type="hidden" name="images" value={ready.map((i) => i.id).join(",")} />
      <input type="hidden" name="kinds" value={ready.map((i) => i.kind).join(",")} />
      <input type="hidden" name="frame" value={main?.frame ? writeFrame(main.frame) : ""} />
      <div className="shots">
        {PHOTO_KINDS.map((kind) => {
          const item = shown.find((i) => i.kind === kind);
          return item ? picture(item) : <label className="shot" key={kind}><span className="shot-photo"><PlusIcon /></span>{kind}{input(false, kind)}</label>;
        })}
        <WatchVideo ref={film} video={video} />
        {shown.filter((i) => !i.kind).map(picture)}
        {items.length < MAX && (
          <label className="shot is-all"><span className="shot-photo"><PlusIcon /></span>{items.length ? "Add more" : "All at once"}{input(true)}</label>
        )}
      </div>
      {(error || items.find((i) => i.error)) && <p className="form-error" role="alert">{error || items.find((i) => i.error)?.error}</p>}
      {main && main.frame !== undefined && (
        <div className="ring-row">
          <span className="ring-tile"><Photo id={main.id} frame={main.frame ? writeFrame(main.frame) : null} eager /></span>
          <p>
            {main.frame ? "This is how the watch sits in the shop." : "We could not find the dial in this photo. Place the ring once, so this watch shows as large as the others."}
            <button type="button" className="link" aria-expanded={ring} onClick={() => {
              if (!main.frame) {
                const img = document.querySelector<HTMLImageElement>(".ring-tile img");
                change(main.key, { frame: { cx: 0.5, cy: 0.5, r: 0.3, tall: img?.naturalWidth ? img.naturalHeight / img.naturalWidth : 1.25 } });
              }
              setRing(!ring);
            }}>{ring ? "Done" : main.frame ? "Not in the middle? Fix it" : "Place the ring"}</button>
          </p>
        </div>
      )}
      {ring && main?.frame && <DialRing image={main.shown ?? `/img/${main.id}-s`} frame={main.frame} onChange={(f) => { change(main.key, { frame: f }); setUploading(waiting.current > 0); }} />}
    </fieldset>
  );
}
