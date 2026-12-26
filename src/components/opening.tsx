"use client";

import { useLinkStatus } from "next/link";

/** A line on the tapped photo while its page is on the way. A fast phone never sees it. */
export function Opening() {
  const { pending } = useLinkStatus();
  return <i className="opening" data-on={pending || undefined} />;
}
