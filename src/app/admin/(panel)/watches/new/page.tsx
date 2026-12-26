import { WatchForm } from "@/components/watch-form";
import { BackLink } from "@/components/admin-form";
import { ClearDraft, Done } from "@/components/done";
import { requireAdmin } from "@/lib/auth";
import { getBrands, getWarranties, loadShop } from "@/lib/data";

export default async function NewWatch({ searchParams }: { searchParams: Promise<{ like?: string; saved?: string; draft?: string }> }) {
  await requireAdmin();
  const [{ watches, collections }, brands, warranties, { like, saved, draft }] = await Promise.all([loadShop(), getBrands(), getWarranties(), searchParams]);
  const similar = watches.find((w) => String(w.id) === like);
  return (
    <>
      <BackLink href="/admin/watches">Watches</BackLink>
      <h1>Add a watch</h1>
      <ClearDraft id={draft} />
      <Done saved={saved} watch={watches.find((w) => String(w.id) === saved)} />
      {similar && (
        <p className="form-note">
          Copied from {similar.brand} {similar.name}. Add this watch’s own photos, price and model number, and check the rest.
        </p>
      )}
      <WatchForm key={saved} like={similar} collections={collections} brands={brands} warranties={warranties} />
    </>
  );
}
