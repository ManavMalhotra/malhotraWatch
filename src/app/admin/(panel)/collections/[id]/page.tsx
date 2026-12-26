import { notFound } from "next/navigation";
import { deleteCollection, saveCollection } from "@/app/admin/actions";
import { AdminForm, BackLink, DeleteButton, PhotoPicker } from "@/components/admin-form";
import { requireAdmin } from "@/lib/auth";
import { loadShop } from "@/lib/data";

export default async function EditCollection({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const { collections, watches } = await loadShop();
  const c = collections.find((x) => String(x.id) === id);
  if (!c && id !== "new") notFound();
  return (
    <>
      <BackLink href="/admin/collections">Collections</BackLink>
      <h1>{c ? c.title : "Add a collection"}</h1>
      <AdminForm action={saveCollection.bind(null, c?.id ?? null)} submit="Save collection">
        <label>Name<input name="title" required maxLength={80} defaultValue={c?.title} placeholder="Wedding gifts" /></label>
        <label>Short description<textarea name="description" rows={3} maxLength={600} defaultValue={c?.description} /></label>
        <PhotoPicker name="image" label="Cover photo (or we use a watch photo)" initial={c?.imageId ? [c.imageId] : []} />
        <label className="check"><input type="checkbox" name="visible" defaultChecked={c?.visible ?? true} />Show on website</label>
        <fieldset><legend>Watches in this collection</legend>
          {watches.map((w) => (
            <label className="check" key={w.id}>
              <input type="checkbox" name="watches" value={w.id} defaultChecked={c ? w.collectionIds.includes(c.id) : false} />{w.brand} {w.name}
            </label>
          ))}
          {!watches.length && <p className="hint">Add watches first, then come back.</p>}
        </fieldset>
      </AdminForm>
      {c && <div className="form-end"><DeleteButton action={deleteCollection.bind(null, c.id)} what="this collection" /></div>}
    </>
  );
}
