import { AdminForm, PhotoPicker } from "@/components/admin-form";
import { Done } from "@/components/done";
import { requireAdmin } from "@/lib/auth";
import { getRaw, getSettings, missingAnswers, shopPhotos } from "@/lib/data";
import { formatDate } from "@/lib/pricing";
import { saveSettings } from "../../actions";

export default async function ShopSettings({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const [s, { saved }, backedUp] = await Promise.all([getSettings(), searchParams, getRaw("lastBackupAt")]);
  const missing = missingAnswers(s);
  return (
    <>
      <h1>Shop details</h1>
      <Done saved={saved} />
      {missing.length > 0 && (
        <p className="form-note">Still empty: {new Intl.ListFormat("en-IN").format(missing)}. Buyers look for these before they pay.</p>
      )}
      <AdminForm action={saveSettings} submit="Save shop details">
        <PhotoPicker name="shopPhotos" label="Photos of the shop (up to 4)" max={4} initial={shopPhotos(s)} />
        <p className="hint">First the sign from the street, then the counter and the people buyers will talk to. The first one shows on every watch page.</p>
        <fieldset>
          <legend>What buyers ask before paying</legend>
          <label>How can they pay?<textarea name="payment" rows={2} defaultValue={s.payment} placeholder="For example: UPI, card or cash at the shop" /></label>
          <label>Delivery<textarea name="delivery" rows={2} defaultValue={s.delivery} /></label>
          <p className="hint">Say how many days it takes and what it costs.</p>
          <label>Returns<textarea name="returns" rows={3} defaultValue={s.returns} placeholder="How many days, and in what condition" /></label>
          <label>Complaints<textarea name="grievance" rows={3} defaultValue={s.grievance} placeholder="The shop’s legal name, then the name, phone and email of the person who handles complaints" /></label>
          <label>Line under the WhatsApp button<input name="replyNote" maxLength={120} defaultValue={s.replyNote} placeholder="We reply within 10 minutes, 10 AM to 8 PM" /></label>
          <p className="hint">Promise only a reply time you can keep. Left empty, your opening hours show there.</p>
        </fieldset>
        <fieldset>
          <legend>Name and contact</legend>
          <label>Notice at the top of the website<input name="notice" maxLength={140} defaultValue={s.notice} placeholder="Closed on Monday 26 January" /></label>
          <p className="hint">For a holiday or a change of hours. Empty it when it is over.</p>
          <label>Shop name<input name="shopName" required defaultValue={s.shopName} /></label>
          <label>WhatsApp number for orders<input name="whatsapp" type="tel" required defaultValue={s.whatsapp} /></label>
          <label>Phone number shown<input name="phone" type="tel" required defaultValue={s.phone} /></label>
          <label>Address<textarea name="address" rows={2} required defaultValue={s.address} /></label>
          <label>Opening hours<input name="hours" defaultValue={s.hours} /></label>
          <label>Instagram link<input name="instagram" type="url" defaultValue={s.instagram} placeholder="https://www.instagram.com/yourshop" /></label>
        </fieldset>
        <fieldset>
          <legend>Home page and story</legend>
          <label>Home page headline<input name="heroTitle" required maxLength={80} defaultValue={s.heroTitle} /></label>
          <label>Home page text<textarea name="heroText" rows={3} defaultValue={s.heroText} /></label>
          <label>About the shop<textarea name="about" rows={5} defaultValue={s.about} placeholder="When it opened, who runs it, what customers come for" /></label>
        </fieldset>
      </AdminForm>
      <section className="form-end">
        <h2>Backup</h2>
        <p className="hint">A copy is saved by itself every week when you open the shop pages.
          {backedUp ? ` Last copy: ${formatDate(backedUp.slice(0, 10))}.` : ""}</p>
        <a className="button button-quiet" href="/api/admin/backup" download>Download a copy now</a>
      </section>
    </>
  );
}
