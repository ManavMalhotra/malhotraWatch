"use client";

import { useRef, useState } from "react";
import { NoPhoto } from "./watch-card";

/** Photos sit side by side: swiped on a phone, picked from the small copies on a larger screen. */
export function Gallery({ images, title }: { images: string[]; title: string }) {
  const strip = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  // The sharp copy loads only for photos that have been on screen, which saves the buyer's data.
  const [seen, setSeen] = useState([0]);
  const many = images.length > 1;

  function settle(at: number) {
    if (at === current || !images[at]) return;
    setCurrent(at);
    setSeen((old) => (old.includes(at) ? old : [...old, at]));
  }

  return (
    <div className="gallery">
      <div className="gallery-main">
        {images.length ? (
          <ul ref={strip} tabIndex={many ? 0 : undefined} aria-label={`Photos of ${title}`}
            onScroll={(e) => settle(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {images.map((id, i) => (
              <li key={id}>
                <img src={`/img/${seen.includes(i) ? id : `${id}-s`}`} fetchPriority={i ? "low" : "high"}
                  alt={`${title}, photo ${i + 1} of ${images.length}`} />
              </li>
            ))}
          </ul>
        ) : <NoPhoto />}
        {many && <span className="gallery-count" aria-hidden="true">{current + 1} / {images.length}</span>}
      </div>
      {many && (
        <div className="thumbs">
          {images.map((id, i) => (
            <button key={id} type="button" aria-label={`Show photo ${i + 1}`} aria-pressed={i === current}
              onClick={() => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: "instant" })}>
              <img src={`/img/${id}-s`} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
