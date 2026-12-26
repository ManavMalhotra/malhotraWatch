import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../../actions";
import { MoreLinks } from "@/components/more-links";

export default async function More() {
  await requireAdmin();
  return (
    <>
      <h1>More</h1>
      <MoreLinks />
      <div className="admin-out">
        <Link href="/" target="_blank">See website</Link>
        <form action={logout}><button className="link">Log out</button></form>
      </div>
    </>
  );
}
