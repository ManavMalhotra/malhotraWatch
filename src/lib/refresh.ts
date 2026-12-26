import "server-only";
import { revalidatePath } from "next/cache";
import { after } from "next/server";

/**
 * Shows a change to buyers at once, and again a little later. A page that read the shop just before the change
 * but finished just after it is stored as new, and would keep the old price or stock for up to an hour.
 */
export function refreshShop() {
  revalidatePath("/", "layout");
  after(async () => {
    await new Promise((done) => setTimeout(done, 5000));
    revalidatePath("/", "layout");
  });
}
