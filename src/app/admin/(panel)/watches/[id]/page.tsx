import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteWatch } from "@/app/admin/actions";
import { BackLink, DeleteButton } from "@/components/admin-form";
import { LinkMaker } from "@/components/link-maker";
import { WatchForm } from "@/components/watch-form";
import { requireAdmin } from "@/lib/auth";
import { getBrands, getWarranties, loadShop } from "@/lib/data";
import { siteUrl } from "@/lib/pricing";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ missing?: string }> };

export default async function EditWatch({ params, searchParams }: Props) {
  await requireAdmin();
  const id = Number((await params).id);
  const [{ watches, collections }, brands, warranties, { missing }] = await Promise.all([loadShop(), getBrands(), getWarranties(), searchParams]);
  const watch = watches.find((w) => w.id === id);
  if (!watch) notFound();
  return (
    <>
      <BackLink href="/admin/watches">Watches</BackLink>
      <h1>{watch.brand} {watch.name}</h1>
      {missing && <p className="form-error" role="alert">Choose the warranty and tick the bill box to put this watch on sale.</p>}
      <WatchForm watch={watch} collections={collections} brands={brands} warranties={warranties} />
      {watch.status !== "hidden" && <LinkMaker url={`${siteUrl()}/watch/${watch.slug}`} />}
      <div className="form-end">
        {watch.status !== "hidden" && <Link className="button button-quiet" href={`/watch/${watch.slug}`} target="_blank">See it on the website</Link>}
        <Link className="button button-quiet" href={`/admin/watches/new?like=${id}`}>Add another like this</Link>
        <DeleteButton action={deleteWatch.bind(null, id)} what="this watch" ask="Move this watch to the Bin? You can put it back for 30 days." />
      </div>
    </>
  );
}
