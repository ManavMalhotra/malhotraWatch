"use client";

import { type Ref, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import { uploadVideo } from "@/lib/video-upload";
import { Uploading } from "./admin-form";
import { CloseIcon, PlayIcon, VideoIcon } from "./icons";

type State = { id: string; shown?: string; file?: File; what?: "convert" | "send"; part: number; error?: string };

/** The box for one short film. The phone converts it first, which takes about as long as the film. */
export function WatchVideo({ video, ref }: { video: string; ref: Ref<{ take: (file: File) => void }> }) {
  const [state, setState] = useState<State>({ id: video, part: 1 });
  const setUploading = useContext(Uploading);
  const work = useRef<AbortController>(undefined);
  useEffect(() => () => work.current?.abort(), []);

  async function take(file: File) {
    work.current?.abort();
    const mine = (work.current = new AbortController());
    const change = (by: Partial<State>) => { if (work.current === mine && !mine.signal.aborted) setState((old) => ({ ...old, ...by })); };
    setState({ id: "", file, what: "convert", part: 0 });
    setUploading(true, "video");
    try {
      const id = await uploadVideo(file, mine.signal, (what, part) => change({ what, part }), (still) => change({ shown: URL.createObjectURL(still) }));
      change({ id, what: undefined, file: undefined });
    } catch (e) {
      change({ error: (e as Error).message, what: undefined });
    }
    if (work.current === mine) setUploading(false, "video");
  }
  function clear() {
    work.current?.abort();
    work.current = undefined;
    if (state.shown) URL.revokeObjectURL(state.shown);
    setState({ id: "", part: 1 });
    setUploading(false, "video");
  }
  useImperativeHandle(ref, () => ({ take }));

  const input = <input type="file" accept="video/*" aria-label="Video" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) take(file); }} />;
  const picture = state.shown ?? (state.id && `/img/${state.id}-s`);
  const full = Boolean(state.id || state.what || state.error);
  return (
    <>
      <input type="hidden" name="video" value={state.id} />
      {!full ? <label className="shot"><span className="shot-photo"><VideoIcon /></span>Video{input}</label> : (
        <div className="shot is-full is-video">
          <span className="shot-photo">
            {picture ? <img src={picture} alt="Video" /> : <VideoIcon />}
            {state.id && <PlayIcon />}
            {state.what && <i className="shot-part" style={{ transform: `scaleX(${state.what === "convert" ? state.part * 0.6 : 0.6 + state.part * 0.4})` }} />}
          </span>
          <button type="button" className="photo-remove" aria-label="Remove video" onClick={clear}><CloseIcon /></button>
          {state.error
            ? <button type="button" className="link" onClick={() => state.file && take(state.file)}>Try again</button>
            : <span className="shot-name" role="status">{state.what === "convert" ? `Preparing ${Math.round(state.part * 100)}%` : state.what === "send" ? `Sending ${Math.round(state.part * 100)}%` : "Video"}</span>}
        </div>
      )}
      {state.error && <p className="form-error shots-wide" role="alert">{state.error}</p>}
    </>
  );
}
