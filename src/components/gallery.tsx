"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useBackCloses } from "@/lib/back-closes";
import { grow, landPhoto, loupe } from "@/lib/motion";
import { flushSync } from "react-dom";
import { CloseIcon, ExpandIcon, PlayIcon } from "./icons";
import { NoPhoto } from "./no-photo";
import { Photo } from "./photo";
import { Track } from "./track";

/** Photos sit side by side and are swiped. The hand under them follows the finger, and each photo says what it shows. */
export function Gallery({ images: photos, kinds: photoKinds, frame, video, title }: { images: string[]; kinds: string[]; frame: string; video: string; title: string }) {
  // The film comes right after the first photo.
  const place = video ? Math.min(1, photos.length) : -1;
  const images = video ? [...photos.slice(0, place), video, ...photos.slice(place)] : photos;
  const kinds = video ? [photoKinds[0] ?? "", "Video", ...photos.slice(1).map((_, i) => photoKinds[i + 1] ?? "")].slice(place ? 0 : 1) : photoKinds;
  const film = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const strip = useRef<HTMLUListElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(0);
  const [near, setNear] = useState(false);
  // The sharp copy loads only for photos that have been on screen, which saves the buyer's data.
  const [seen, setSeen] = useState([0]);
  const [opened, setOpened] = useState(false);
  // The hint covers a part of the photo, so it is there only until the buyer has held or swiped one.
  const [hint, setHint] = useState(false);
  useEffect(() => { try { setHint(!localStorage.getItem("mw_held")); } catch { setHint(true); } }, []);
  const known = () => { setHint(false); try { localStorage.setItem("mw_held", "1"); } catch { /* A private window forgets. */ } };
  useBackCloses(opened, () => dialog.current?.close());
  const n = images.length;
  const many = n > 1;
  // Names help only when every photo has its own.
  const named = many && n <= 6 && kinds.length === n && kinds.every(Boolean) && new Set(kinds).size === n;
  const say = (i: number) => (kinds[i] ? `${title}, ${kinds[i].toLowerCase()}` : `${title}, photo ${i + 1} of ${n}`);

  useEffect(() => {
    const el = strip.current;
    if (!el || !many) return;
    let waiting = 0;
    const follow = () => {
      waiting = 0;
      const p = el.scrollLeft / el.clientWidth;
      track.current?.querySelector<HTMLElement>(".track")?.style.setProperty("--at", String((p + 0.5) / n));
      const at = Math.round(p);
      setCurrent(at);
      if (at) known();
      setSeen((old) => (old.includes(at) ? old : [...old, at]));
    };
    const onScroll = () => { waiting ||= requestAnimationFrame(follow); };
    follow();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => { el.removeEventListener("scroll", onScroll); cancelAnimationFrame(waiting); };
  }, [many, n]);

  // The photo he tapped in the list travels to its place here, and holding a photo brings up the loupe.
  useLayoutEffect(() => landPhoto(strip.current?.querySelector(".ph") ?? null), []);
  useEffect(() => (strip.current ? loupe(strip.current, { onUse: known }) : undefined), []);

  // A film that is swiped away stops.
  useEffect(() => { if (current !== place) film.current?.pause(); }, [current, place]);
  function play() {
    // An iPhone starts a film with sound only inside the tap itself.
    flushSync(() => setPlaying(true));
    film.current?.play().catch(() => {});
  }

  const show = (i: number) => strip.current?.scrollTo({
    left: i * strip.current.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
  });

  function enlarge() {
    const from = strip.current?.children[current]?.querySelector("img")?.getBoundingClientRect();
    setNear(false);
    flushSync(() => setOpened(true));
    dialog.current?.showModal();
    const large = dialog.current?.querySelector("img");
    if (large && from) grow(large, from);
  }

  /** The second tap goes close, to the place that was tapped. */
  function closer(e: React.MouseEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const [x, y] = e.detail ? [(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height] : [0.5, 0.5];
    setNear(!near);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const d = dialog.current;
      d?.scrollTo((d.scrollWidth - d.clientWidth) * x, (d.scrollHeight - d.clientHeight) * y);
    }));
  }

  return (
    <div className="gallery">
      <div className="gallery-main">
        {n ? (
          <ul ref={strip} tabIndex={many ? 0 : undefined} aria-label={`Photos of ${title}`}>
            {images.map((id, i) => i === place ? (
              <li key={id} className="is-film">
                {playing
                  ? <video ref={film} src={`/video/${id}`} poster={`/img/${id}`} controls playsInline preload="metadata" aria-label={`Video of ${title}`} />
                  : <button type="button" aria-label={`Play the video of ${title}`} onClick={play}><img src={`/img/${seen.includes(i) ? id : `${id}-s`}`} alt="" /><PlayIcon /></button>}
              </li>
            ) : (
              <li key={id} onClick={enlarge}><Photo id={id} frame={i ? null : frame} large={seen.includes(i)} alt={say(i)} first={!i} /></li>
            ))}
          </ul>
        ) : <NoPhoto />}
        {n > 0 && hint && current !== place && <p className="look-hint">Hold to look closer</p>}
        {n > 0 && current !== place && <button type="button" className="gallery-expand" aria-label="See this photo large" onClick={enlarge}><ExpandIcon /></button>}
      </div>
      {many && (
        <div className="gallery-views" ref={track}>
          <Track steps={n * Math.max(3, Math.round(60 / n))} major={Math.max(3, Math.round(60 / n))} at={0.5 / n} />
          <div className="views-names">
            {images.map((id, i) => (
              <button key={id} type="button" aria-pressed={i === current} aria-label={named ? undefined : `Show photo ${i + 1}`} onClick={() => show(i)}>
                {named ? (kinds[i] === "Box and bill" ? "Bill" : kinds[i]) : i + 1}
              </button>
            ))}
          </div>
        </div>
      )}
      {n > 0 && (
        <dialog ref={dialog} className="large-photo" aria-label={`${title}, large photo`} onClose={() => setOpened(false)}>
          <button type="button" className="large-photo-close" aria-label="Close" onClick={() => dialog.current?.close()}><CloseIcon /></button>
          <button type="button" className={near ? "is-near" : ""} aria-label={near ? "Show the whole photo" : "Look closer"} onClick={closer}>
            {opened && <img src={`/img/${images[current]}`} alt={say(current)} />}
          </button>
        </dialog>
      )}
    </div>
  );
}
