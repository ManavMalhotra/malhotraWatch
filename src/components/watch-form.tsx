"use client";

import { useEffect, useRef, useState } from "react";
import { type FormState, saveWatch } from "@/app/admin/actions";
import type { Collection, Watch } from "@/lib/types";
import { DRAFT } from "@/lib/draft";
import { filledIn } from "@/lib/motion";
import { SPEC_FIELDS, splitSpecs } from "@/lib/specs";
import { AdminForm } from "./admin-form";
import { Choice } from "./choice";
import { Photo } from "./photo";
import { PriceFields } from "./price-fields";
import { StockFields } from "./stock-fields";
import { Price, Title } from "./watch-card";
import { WatchPhotos } from "./watch-photos";

/** Offered until the shop has its own. */
const COMMON_BRANDS = ["Titan", "Casio", "Fossil", "Seiko", "Citizen", "Timex", "Tissot"];
/** These three are asked first, because together they name the watch. */
const LOOK = ["Dial colour", "Strap", "Movement"];

const nameFrom = (look: Record<string, string>) => {
  const words = (s: string) => s.replace(/ \(.*\)$/, "").toLowerCase();
  const text = [
    look["Dial colour"] && `${words(look["Dial colour"])} dial`,
    look.Movement && words(look.Movement),
    look.Strap && `${words(look.Strap)} strap`,
  ].filter(Boolean).join(", ");
  return text && text[0].toUpperCase() + text.slice(1);
};

/** A half-filled form is kept on this phone, so a call or a customer costs him nothing. */
function readDraft(): Watch | null {
  try {
    const { at, fields } = JSON.parse(localStorage.getItem(DRAFT) ?? "null") as { at: number; fields: [string, string][] };
    const f = new FormData();
    for (const [k, v] of fields) f.append(k, v);
    const text = (k: string) => String(f.get(k) ?? "");
    const number = (k: string) => Number(text(k)) || null;
    // Photos that were never saved are cleared away after a day.
    const fresh = Date.now() - at < 20 * 3_600_000;
    if (!text("name") && !text("brand") && !text("price") && !(fresh && (text("images") || text("video")))) return null;
    const images = fresh ? text("images").split(",").filter(Boolean) : [];
    return {
      id: 0, slug: "", name: text("name"), brand: text("brand"), reference: text("reference"), gender: text("gender") as Watch["gender"],
      basePrice: number("price") as number, price: 0, mrp: number("mrp"), cost: number("cost"), promoTitle: null, warranty: text("warranty"), bill: f.has("bill"),
      description: text("description"), status: (text("status") || "in_shop") as Watch["status"], orderDays: number("orderDays"), pieces: number("pieces") ?? 1,
      featured: f.has("featured"), images, kinds: images.length ? text("kinds").split(",") : [], frame: images.length ? text("frame") : "", video: fresh ? text("video") : "", collectionIds: f.getAll("collections").map(Number),
      specs: [...SPEC_FIELDS.flatMap(({ label }) => (text(`spec:${label}`) ? [`${label}: ${text(`spec:${label}`)}`] : [])), text("specs")].filter(Boolean).join("\n"),
    } as Watch;
  } catch {
    return null;
  }
}

type Props = { watch?: Watch; like?: Watch; collections: Collection[]; brands: string[]; warranties: string[] };

export function WatchForm(props: Props) {
  const fresh = !props.watch && !props.like;
  const [draft, setDraft] = useState<Watch | null>(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => { if (fresh) { const kept = readDraft(); if (kept) { setDraft(kept); setTurn(1); } } }, [fresh]);
  return (
    <>
      {draft && (
        <p className="form-note is-row">You did not finish this one. It is all still here.
          <button type="button" className="link" onClick={() => { localStorage.removeItem(DRAFT); setDraft(null); setTurn(turn + 1); }}>Start empty</button>
        </p>
      )}
      <Fields key={turn} {...props} draft={draft ?? undefined} keep={fresh} />
    </>
  );
}

/** What buyers will see in the list, changing as he fills the form. */
function Preview({ data }: { data: FormData | null }) {
  const text = (k: string) => String(data?.get(k) ?? "");
  const [price, mrp] = [Number(text("price")), Number(text("mrp"))];
  const image = text("images").split(",")[0];
  const missing = [!image && "photos", !text("brand") && "brand", !price && "price", !text("warranty") && "warranty", !data?.has("bill") && "shop bill"].filter(Boolean);
  return (
    <section className="preview" aria-label="What buyers will see">
      <span className="preview-photo">{image && <Photo id={image} frame={text("frame")} eager />}</span>
      <div>
        <p className="hint">Buyers will see</p>
        <Title brand={text("brand") || "Brand"} name={text("name") || "Name"} />
        {price > 0 && <Price price={price} was={mrp > price ? mrp : null} full />}
        {missing.length > 0 && text("status") !== "hidden" && <p className="warn">Still to fill in: {missing.join(", ")}</p>}
      </div>
    </section>
  );
}

/** `like` starts a new watch from a similar one. Photos, price, model number and description are never copied. */
function Fields({ watch: saved, like, draft, keep, collections, brands, warranties }: Props & { draft?: Watch; keep: boolean }) {
  const watch = saved ?? draft;
  const same = watch ?? like;
  const [data, setData] = useState<FormData | null>(null);
  // Sent along with the form, so that a save throws away this draft and no other.
  const key = useRef("");
  const heard = (f: FormData) => {
    setData(f);
    if (keep) try { localStorage.setItem(DRAFT, JSON.stringify({ key: (key.current ||= String(Date.now())), at: Date.now(), fields: [...f].filter(([k, v]) => typeof v === "string" && !k.endsWith("pick")) })); } catch { /* A private window keeps nothing. */ }
  };
  const specs = splitSpecs(same?.specs ?? "");
  const [look, setLook] = useState<Record<string, string>>(specs.known);
  // The name writes itself from the choices, until he writes his own.
  const [typed, setTyped] = useState<string | null>(same?.name ?? null);
  const name = typed ?? nameFrom(look);
  const nameBox = useRef<HTMLInputElement>(null);
  const opened = useRef(true);
  useEffect(() => { if (!opened.current && typed === null && nameBox.current) filledIn(nameBox.current); opened.current = false; }, [name]);
  const shownBrands = [...brands, ...COMMON_BRANDS.filter((b) => !brands.includes(b))].slice(0, Math.max(8, brands.length));
  const spec = (label: string) => {
    const field = SPEC_FIELDS.find((f) => f.label === label)!;
    return <Choice key={label} name={`spec:${label}`} label={label} options={field.options} value={specs.known[label]} other={field.hint}
      onPick={(v) => setLook((old) => ({ ...old, [label]: v }))} />;
  };
  const save = (state: FormState, f: FormData) => { if (keep) f.set("draft", key.current); return saveWatch(saved?.id ?? null, state, f); };
  return (
    <AdminForm action={save} submit={saved ? "Save changes" : "Put it on the website"} onData={heard} kept={keep} next={saved ? undefined : "Save and add next"}>
      <WatchPhotos images={watch?.images ?? []} kinds={watch?.kinds ?? []} frame={watch?.frame ?? ""} video={watch?.video ?? ""} />
      <fieldset>
        <legend>The watch</legend>
        <Choice name="brand" label="Brand" options={shownBrands} value={same?.brand} other="Brand name" required />
        {LOOK.map(spec)}
        <Choice name="gender" label="For" options={[{ value: "men", label: "Men" }, { value: "women", label: "Women" }, { value: "unisex", label: "Anyone" }]} value={same?.gender ?? "men"} required />
        <label>Name buyers see<input ref={nameBox} name="name" required maxLength={120} value={name} onChange={(e) => setTyped(e.target.value)} autoComplete="off" /></label>
        <p className="hint">Fills itself in from your choices. Change it if the watch has its own name.</p>
        <label>Model number, from the box<input name="reference" maxLength={60} defaultValue={watch?.reference} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} /></label>
      </fieldset>
      <PriceFields price={watch?.basePrice} mrp={watch?.mrp} cost={watch?.cost} />
      <StockFields status={watch?.status ?? "in_shop"} orderDays={watch?.orderDays ?? null}
        warranty={same?.warranty ?? ""} warranties={warranties} bill={same?.bill ?? false} pieces={watch?.pieces ?? 1} />
      <details className="more" open={Boolean(like)}>
        <summary>More details (optional)</summary>
        {SPEC_FIELDS.filter((f) => !LOOK.includes(f.label)).map((f) => spec(f.label))}
        <label className="check"><input type="checkbox" name="featured" defaultChecked={watch?.featured} />Show on the home page</label>
        {collections.length > 0 && (
          <fieldset>
            <legend>Collections</legend>
            {collections.map((c) => (
              <label className="check" key={c.id}>
                <input type="checkbox" name="collections" value={c.id} defaultChecked={same?.collectionIds.includes(c.id)} />{c.title}
              </label>
            ))}
          </fieldset>
        )}
        <label>About this watch<textarea name="description" rows={4} maxLength={3000} defaultValue={watch?.description} /></label>
        <label>Anything else, one on each line
          <textarea name="specs" rows={3} maxLength={2000} defaultValue={specs.other} placeholder={"Made in: \nImported by: "} />
        </label>
      </details>
      <Preview data={data} />
    </AdminForm>
  );
}
