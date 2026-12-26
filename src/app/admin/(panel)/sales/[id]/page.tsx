import { notFound } from "next/navigation";
import { saveSale, undoSale } from "@/app/admin/actions";
import { ActionButton } from "@/components/admin-bits";
import { AdminForm, BackLink } from "@/components/admin-form";
import { requireAdmin } from "@/lib/auth";
import { today } from "@/lib/pricing";
import { getSale } from "@/lib/sales";

export default async function EditSale({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  const s = Number.isInteger(id) ? await getSale(id) : undefined;
  if (!s) notFound();
  return (
    <>
      <BackLink href={`/admin/sales?month=${s.sold_on.slice(0, 7)}`}>Sales</BackLink>
      <h1>{s.title}</h1>
      <AdminForm action={saveSale.bind(null, id)} submit="Save sale">
        <div className="pair">
          <label>Sold for ₹<input name="price" type="number" inputMode="numeric" required min={1} max={10000000} defaultValue={s.price} /></label>
          <label>You paid ₹<input name="cost" type="number" inputMode="numeric" min={1} max={10000000} defaultValue={s.cost ?? ""} /></label>
        </div>
        <label>Day<input name="soldOn" type="date" required max={today()} defaultValue={s.sold_on} /></label>
        <label>Note<textarea name="note" rows={3} maxLength={300} defaultValue={s.note} placeholder="Bill number, paid by UPI, delivered on Sunday" /></label>
      </AdminForm>
      <div className="form-end">
        <ActionButton className="button button-danger" action={undoSale.bind(null, id)} ask="Take this sale back? The piece goes back into stock.">Take this sale back</ActionButton>
      </div>
    </>
  );
}
