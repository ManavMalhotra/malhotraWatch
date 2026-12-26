"use client";

import { useId, useState } from "react";

type Option = string | { value: string; label: string };
const asOption = (o: Option) => (typeof o === "string" ? { value: o, label: o } : o);

/**
 * One tap instead of typing. `other` adds a last choice with a box for anything that is not listed.
 * Choices that are not required can be tapped again to take them off.
 */
export function Choice({ name, label, options, value: first = "", other, required, onPick }: {
  name: string; label: string; options: readonly Option[]; value?: string; other?: string; required?: boolean; onPick?: (value: string) => void;
}) {
  const id = useId();
  const list = options.map(asOption);
  const [value, setValue] = useState(first);
  const [own, setOwn] = useState(Boolean(other && first && !list.some((o) => o.value === first)));
  const pick = (next: string) => { setValue(next); onPick?.(next); };
  return (
    <fieldset className="choice">
      <legend>{label}</legend>
      <div className="choice-row">
        {list.map((o) => (
          <label key={o.value}>
            <input type="radio" name={`${id}pick`} checked={!own && value === o.value} required={required && !own}
              onChange={() => { setOwn(false); pick(o.value); }}
              onClick={() => { if (!required && !own && value === o.value) pick(""); }} />
            <span>{o.label}</span>
          </label>
        ))}
        {other && (
          <label>
            <input type="radio" name={`${id}pick`} checked={own} required={required && !own} onChange={() => { setOwn(true); pick(""); }} />
            <span>Other</span>
          </label>
        )}
      </div>
      {own
        ? <input name={name} aria-label={`${label}, other`} placeholder={other} value={value} required={required} maxLength={120} autoComplete="off" autoFocus={!first}
            onChange={(e) => pick(e.target.value)} />
        : <input type="hidden" name={name} value={value} />}
    </fieldset>
  );
}

/** Minus and plus, for a number that is nearly always small. */
export function Stepper({ name, label, value: first, min = 1, max = 999 }: { name: string; label: string; value: number; min?: number; max?: number }) {
  const [n, setN] = useState(first);
  const to = (next: number) => setN(Math.min(max, Math.max(min, next)));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label="One less" disabled={n <= min} onClick={() => to(n - 1)}>−</button>
      <input name={name} type="number" inputMode="numeric" aria-label={label} required min={min} max={max} value={n || ""}
        onChange={(e) => setN(Number(e.target.value))} />
      <button type="button" aria-label="One more" disabled={n >= max} onClick={() => to(n + 1)}>+</button>
    </div>
  );
}
