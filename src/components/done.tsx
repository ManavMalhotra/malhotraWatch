"use client";

import { useEffect } from "react";
import type { Watch } from "@/lib/types";
import { DRAFT } from "@/lib/draft";
import { CheckIcon } from "./icons";

/** Throws away the draft of a watch that is now saved. A newer draft, started since, stays. */
export function ClearDraft({ id }: { id?: string }) {
  useEffect(() => {
    if (!id) return;
    try { if (String(JSON.parse(localStorage.getItem(DRAFT) ?? "null")?.key) === id) localStorage.removeItem(DRAFT); } catch { /* A private window keeps nothing. */ }
  }, [id]);
  return null;
}

/** The green line that says a save or a delete worked. With a watch it leads straight to what buyers see. */
export function Done({ saved, deleted, watch }: { saved?: string; deleted?: string; watch?: Pick<Watch, "brand" | "name" | "slug" | "status"> }) {
  if (!saved && !deleted) return null;
  return (
    <p className="form-ok" role="status">
      <CheckIcon />
      <span>{deleted ? "Deleted." : watch ? `${watch.brand} ${watch.name} is saved.` : "Saved. The website is updated."}</span>
      {watch && watch.status !== "hidden" && <a href={`/watch/${watch.slug}`} target="_blank">See it</a>}
    </p>
  );
}
