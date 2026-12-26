"use client";

import Link from "next/link";
import { SECTIONS } from "./admin-nav";

const SHOWN = ["/admin/sales", "/admin/offers", "/admin/collections", "/admin/interest", "/admin/shop"];

export function MoreLinks() {
  return (
    <ul className="more-links">
      {SECTIONS.filter(([href]) => SHOWN.includes(href)).map(([href, label, Icon]) => (
        <li key={href}><Link href={href}><Icon />{label}</Link></li>
      ))}
    </ul>
  );
}
