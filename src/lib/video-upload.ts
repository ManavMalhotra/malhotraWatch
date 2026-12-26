import { sendFile } from "./motion";
import { uploadPhoto } from "./photo-upload";

/** Longest film that goes online. Buyers pay for the data. */
export const MAX_SECONDS = 60;
const MAX_BYTES = 60_000_000;

/** Tells the shop's logs why a film could not be used, since nobody else sees his phone. */
function report(problem: string) {
  fetch(`/api/admin/video?problem=${encodeURIComponent(problem.slice(0, 200))}`, { method: "POST" }).catch(() => {});
}

/** The same picture on a phone too old to read films piece by piece: let it play the film and look. */
async function lookAt(film: Blob) {
  const v = Object.assign(document.createElement("video"), { muted: true, playsInline: true, preload: "auto", src: URL.createObjectURL(film) });
  const once = (event: string) => new Promise<void>((ok, fail) => {
    v.addEventListener(event, () => ok(), { once: true });
    v.addEventListener("error", () => fail(new Error("unreadable")), { once: true });
    setTimeout(() => fail(new Error("too slow")), 15_000);
  });
  try {
    await Promise.all([once("loadeddata"), v.play().catch(() => {})]);
    v.pause();
    const there = once("seeked");
    v.currentTime = Math.min(1, v.duration / 2);
    await there;
    const canvas = Object.assign(document.createElement("canvas"), { width: v.videoWidth, height: v.videoHeight });
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    return canvas;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(v.src);
    v.removeAttribute("src");
  }
}

/**
 * An iPhone films in HEVC, which many Android phones cannot play. The phone itself turns it into H.264, which plays
 * everywhere, at most 1080 pixels wide and a minute long. A film that is fine already is only packed again.
 */
async function convert(file: File, signal: AbortSignal, done: (part: number) => void) {
  // Large, and needed only here.
  const { BlobSource, BufferTarget, canEncodeVideo, CanvasSink, Conversion, Input, MP4, Mp4OutputFormat, Output, QTFF, Quality, WEBM } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(file), formats: [QTFF, MP4, WEBM] });
  const track = await input.getPrimaryVideoTrack().catch(() => null);
  if (!track) throw new Error("This is not a video this phone can open.");

  const [codec, w, h, length, hdr, stats, readable] = await Promise.all([track.getCodec(), track.getDisplayWidth(), track.getDisplayHeight(),
    input.computeDuration(), track.hasHighDynamicRange(), track.computePacketStats(200), track.canDecode()]);
  const small = Math.min(1, 1080 / Math.min(w, h));
  const even = (n: number) => Math.round((n * small) / 2) * 2;
  const [width, height] = [even(w), even(h)];
  const quality = new Quality({ bitrate: 4_000_000 });
  const plays = codec === "avc" && !hdr;
  const able = readable && (await canEncodeVideo("avc", { width, height, quality }));
  if (!plays && !able) {
    report(`cannot convert ${codec} ${w}x${h}${hdr ? " hdr" : ""}, readable ${readable}`);
    throw new Error("This phone cannot convert this video. On the iPhone open Settings, Camera, Formats, choose Most Compatible, and film again.");
  }
  const again = able && (!plays || small < 1 || stats.averageBitrate > 6_000_000);

  // The still picture, a moment in, when the watch is steady.
  const still = readable ? (await new CanvasSink(track, { width, height, fit: "fill" }).getCanvas(Math.min(1, length / 2)))?.canvas : null;

  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target });
  // Drawing each picture turns an iPhone's HDR colours into ordinary ones.
  let canvas: HTMLCanvasElement | null = null;
  const conversion = await Conversion.init({
    input, output, tracks: "primary",
    trim: length > MAX_SECONDS ? { end: MAX_SECONDS } : undefined,
    video: again ? {
      codec: "avc", quality, width, height, fit: "fill", frameRate: stats.averagePacketRate > 31 ? 30 : undefined, keyFrameInterval: 2, allowTransformationMetadata: false,
      ...(hdr && {
        process: (sample) => {
          canvas ??= Object.assign(document.createElement("canvas"), { width, height });
          sample.draw(canvas.getContext("2d")!, 0, 0, width, height);
          return canvas;
        },
        processedWidth: width, processedHeight: height,
      }),
    } : {},
  });
  if (!conversion.isValid || !conversion.utilizedTracks.includes(track)) {
    report(`no valid conversion ${codec}: ${conversion.discardedTracks.map((t) => t.reason).join()}`);
    throw new Error("This phone cannot convert this video. Try a shorter one.");
  }
  conversion.onProgress = done;
  const stop = () => void conversion.cancel();
  signal.addEventListener("abort", stop);
  // The phone must not go to sleep half way.
  const awake = await navigator.wakeLock?.request("screen").catch(() => null);
  try {
    signal.throwIfAborted();
    await conversion.execute();
  } catch (e) {
    if (!signal.aborted) report(`conversion failed ${codec} ${w}x${h}: ${(e as Error).message}`);
    throw signal.aborted ? e : new Error("The video could not be converted. Close other apps and try again.");
  } finally {
    signal.removeEventListener("abort", stop);
    awake?.release().catch(() => {});
    input.dispose();
  }
  const film = new Blob([target.buffer!], { type: "video/mp4" });
  return { film, still: still ?? (await lookAt(film)) };
}

const jpeg = (canvas: HTMLCanvasElement | OffscreenCanvas) => canvas instanceof HTMLCanvasElement
  ? new Promise<Blob>((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error())), "image/jpeg", 0.92))
  : canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 });

/** Converts and sends a film. Gives back its number. `step` hears what is happening and how far it is, from 0 to 1. */
export async function uploadVideo(file: File, signal: AbortSignal, step: (what: "convert" | "send", part: number) => void, seen: (still: Blob) => void) {
  step("convert", 0);
  const { film, still } = await convert(file, signal, (part) => step("convert", part));
  if (!still) throw new Error("This phone cannot show a picture of this video. Try another one.");
  if (film.size > MAX_BYTES) throw new Error("This video is too large. Film a shorter one, about 30 seconds.");
  const picture = await jpeg(still);
  seen(picture);
  step("send", 0);
  try {
    const id = await uploadPhoto(new File([picture], "still.jpg", { type: "image/jpeg" }));
    signal.throwIfAborted();
    await sendFile(`/api/admin/video?id=${id}`, film, (bytes) => step("send", bytes / film.size), { minutes: 15, signal });
    return id;
  } catch (e) {
    throw e instanceof TypeError ? new Error("No internet. Try the video again.") : e;
  }
}
