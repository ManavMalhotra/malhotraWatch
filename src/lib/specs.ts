/** The details buyers compare first. Each has its own box in the admin, so every watch says them the same way. */
export const SPEC_FIELDS = [
  { label: "Dial colour", hint: "Colour", options: ["Black", "White", "Silver", "Blue", "Green", "Gold", "Brown"] },
  { label: "Movement", hint: "Movement", options: ["Automatic", "Quartz (battery)", "Solar", "Hand-wound", "Digital"] },
  { label: "Dial size", hint: "Size in mm", options: ["36 mm", "38 mm", "40 mm", "42 mm", "44 mm"] },
  { label: "Strap", hint: "Strap", options: ["Steel", "Leather", "Rubber", "Resin", "Fabric"] },
  { label: "Glass", hint: "Glass", options: ["Sapphire", "Mineral", "Acrylic"] },
  { label: "Water resistance", hint: "Metres", options: ["30 m", "50 m", "100 m", "200 m"] },
] as const;

export const specLines = (specs: string): [label: string, value: string][] =>
  specs.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const at = line.indexOf(":");
    return at > 0 ? [line.slice(0, at).trim(), line.slice(at + 1).trim()] : ["Also", line];
  });

/** Splits saved details into the known boxes and the lines that belong to none of them. */
export function splitSpecs(specs: string) {
  const known: Record<string, string> = {};
  const other: string[] = [];
  for (const line of specs.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [label, value] = specLines(line)[0];
    const field = SPEC_FIELDS.find((f) => f.label.toLowerCase() === label.toLowerCase());
    if (field && !known[field.label] && value.length <= 80) known[field.label] = value;
    else other.push(line);
  }
  return { known, other: other.join("\n") };
}
