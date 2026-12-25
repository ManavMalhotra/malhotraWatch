import Link from "next/link";

export default function NotFound() {
  return (
    <main className="section page">
      <h1>We can’t find that page</h1>
      <p>The watch may have been removed. We may still be able to get it, so ask us on WhatsApp.</p>
      <Link className="button" href="/watches">See all watches</Link>
    </main>
  );
}
