import { WatchForm } from "@/components/watch-form";
import { requireAdmin } from "@/lib/auth";
import { getBrands, loadShop } from "@/lib/data";

export default async function NewWatch({ searchParams }: { searchParams: Promise<{ like?: string }> }) {
  await requireAdmin();
  const [{ watches, collections }, brands, { like }] = await Promise.all([loadShop(), getBrands(), searchParams]);
  const similar = watches.find((w) => String(w.id) === like);
  return (
    <>
      <h1>Add a watch</h1>
      {similar && (
        <p className="form-note">
          Copied from {similar.brand} {similar.name}. Add this watch’s own photos, price and model number, and check the rest.
        </p>
      )}
      <WatchForm like={similar} collections={collections} brands={brands} />
    </>
  );
}
