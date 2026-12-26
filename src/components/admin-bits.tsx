"use client";

import { useFormStatus } from "react-dom";

/** A one-tap action. It stops listening while it works, so a double tap cannot sell two watches. */
export function ActionButton({ action, ask, className, children }:
  { action: () => Promise<void>; ask?: string; className?: string; children: React.ReactNode }) {
  return (
    <form action={action} onSubmit={(e) => { if (ask && !confirm(ask)) e.preventDefault(); }}>
      <Waiting className={className}>{children}</Waiting>
    </form>
  );
}

export function Waiting({ className, children, ...rest }: React.ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return <button {...rest} className={className} disabled={pending} aria-busy={pending}>{children}</button>;
}

/** Filters apply as soon as one is chosen. Without JavaScript the button still works. */
export function FilterForm({ children }: { children: React.ReactNode }) {
  return (
    <form className="list-filters" onChange={(e) => { if ((e.target as HTMLElement).tagName === "SELECT") e.currentTarget.requestSubmit(); }}>
      {children}
    </form>
  );
}
