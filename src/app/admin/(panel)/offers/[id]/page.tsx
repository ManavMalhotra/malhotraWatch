import { notFound } from "next/navigation";
import { deletePromo, savePromo } from "@/app/admin/actions";
import { AdminForm, BackLink, DeleteButton, PhotoPicker } from "@/components/admin-form";
import { requireAdmin } from "@/lib/auth";
import { loadShop } from "@/lib/data";
import { today } from "@/lib/pricing";

export default async function EditOffer({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { promos, collections } = await loadShop();
  const p = promos.find((x) => String(x.id) === id);
  if (!p && id !== "new") notFound();
  return (
    <>
      <BackLink href="/admin/offers">Offers</BackLink>
      <h1>{p ? p.title : "Add an offer"}</h1>
      <AdminForm action={savePromo.bind(null, p?.id ?? null)} submit="Save offer">
        <label>Offer name<input name="title" required maxLength={80} defaultValue={p?.title} placeholder="Wedding season offer" /></label>
        <label>Discount %<input name="percent" type="number" inputMode="numeric" min={0} max={90} defaultValue={p?.percent ?? 0} /></label>
        <p className="hint">This comes off your selling price automatically. Check you still make a profit. Put 0 for an announcement without a discount.</p>
        <label>Which watches?
          <select name="collectionId" defaultValue={p?.collectionId ?? ""}>
            <option value="">All watches</option>
            {collections.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </label>
        <div className="pair">
          <label>Starts<input type="date" name="startsOn" required defaultValue={p?.startsOn ?? today()} /></label>
          <label>Last day<input type="date" name="endsOn" required defaultValue={p?.endsOn} /></label>
        </div>
        <label>Message<textarea name="body" rows={3} maxLength={300} defaultValue={p?.body} /></label>
        <PhotoPicker name="image" label="Banner photo" initial={p?.imageId ? [p.imageId] : []} />
        <label className="check"><input type="checkbox" name="active" defaultChecked={p?.active ?? true} />Offer is on</label>
      </AdminForm>
      {p && <div className="form-end"><DeleteButton action={deletePromo.bind(null, p.id)} what="this offer" /></div>}
    </>
  );
}
