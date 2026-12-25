/** The green line that says a save or a delete worked. */
export function Done({ saved, deleted }: { saved?: string; deleted?: string }) {
  if (!saved && !deleted) return null;
  return <p className="form-ok" role="status">{deleted ? "Deleted." : "Saved."} The website is updated.</p>;
}
