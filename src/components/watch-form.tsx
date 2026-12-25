import { saveWatch } from "@/app/admin/actions";
import type { Collection, Watch } from "@/lib/types";
import { AdminForm, PhotoPicker } from "./admin-form";
import { StockFields } from "./stock-fields";

/** `like` starts a new watch from a similar one. Photos, price, model number and description are never copied. */
export function WatchForm({ watch, like, collections, brands }:
  { watch?: Watch; like?: Watch; collections: Collection[]; brands: string[] }) {
  const same = watch ?? like;
  return (
    <AdminForm action={saveWatch.bind(null, watch?.id ?? null)} submit={watch ? "Save changes" : "Save watch"}>
      <PhotoPicker name="images" label="Photos (up to 8)" max={8} initial={watch?.images ?? []} />
      <p className="hint">Take the same five every time: front, side, back, on a wrist, and with the box, bill and warranty card.</p>
      <fieldset>
        <legend>The watch</legend>
        <label>Brand<input name="brand" required maxLength={60} list="brands" defaultValue={same?.brand} autoComplete="off" /></label>
        <datalist id="brands">{brands.map((b) => <option key={b} value={b} />)}</datalist>
        <label>Watch name<input name="name" required maxLength={120} defaultValue={same?.name} /></label>
        <label>Model number (optional)<input name="reference" maxLength={60} defaultValue={watch?.reference} /></label>
        <label>For
          <select name="gender" defaultValue={same?.gender ?? "men"}>
            <option value="men">Men</option><option value="women">Women</option><option value="unisex">Anyone</option>
          </select>
        </label>
      </fieldset>
      <fieldset>
        <legend>Price</legend>
        <div className="pair">
          <label>Selling price ₹<input name="price" type="number" inputMode="numeric" required min={1} max={10000000} defaultValue={watch?.basePrice} /></label>
          <label>MRP ₹<input name="mrp" type="number" inputMode="numeric" min={1} max={10000000} defaultValue={watch?.mrp ?? ""} /></label>
        </div>
        <p className="hint">Copy the MRP from the box. The website shows the discount by itself.</p>
      </fieldset>
      <StockFields status={watch?.status ?? "in_shop"} orderDays={watch?.orderDays ?? null}
        warranty={same?.warranty ?? ""} bill={same?.bill ?? false} />
      <details className="more" open={Boolean(like)}>
        <summary>More, if you want: home page, description, size and strap, collections</summary>
        <label className="check"><input type="checkbox" name="featured" defaultChecked={watch?.featured} />Show on the home page</label>
        <label>About this watch<textarea name="description" rows={4} maxLength={3000} defaultValue={watch?.description} /></label>
        <label>Details, one on each line
          <textarea name="specs" rows={5} maxLength={2000} defaultValue={same?.specs}
            placeholder={"Dial size: 40 mm\nStrap: Steel\nMade in: \nImported by: "} />
        </label>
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
      </details>
    </AdminForm>
  );
}
