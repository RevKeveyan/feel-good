import { z } from "zod";

export const importedResultSchema = z.object({
  test_name: z.string().trim().min(1).max(160),
  value: z.string().trim().min(1).max(80),
  unit: z.string().trim().max(60),
  reference_range: z.string().trim().max(120),
  flag: z.enum(["low", "normal", "high"]),
  taken_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  practitioner_note: z.string().max(4000),
});
export type ImportedResult = z.infer<typeof importedResultSchema>;

/** Conservative candidates only. A practitioner must check the source before applying. */
export function parseResultLines(text: string, date: string): ImportedResult[] {
  const rows: ImportedResult[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.trim().match(/^([A-Za-z][A-Za-z0-9 ()/,.-]*?)\s+(?:[LH]\s+)?([<>]?\d+(?:\.\d+)?)\s+([^\s]+)\s+([\d.]+\s*(?:-|–|to)\s*[\d.]+)(?:\s+(L|H|low|high|normal))?\s*$/i);
    if (!match) continue;
    const [, name, value, unit, range, flag] = match;
    if (!name || !value || !unit || !range) continue;
    const bounds = range.match(/[\d.]+/g)?.map(Number);
    const low = bounds?.[0]; const high = bounds?.[1];
    const numeric = Number(value);
    const derived = low !== undefined && numeric < low ? "low" : high !== undefined && numeric > high ? "high" : "normal";
    rows.push({ test_name: name.trim(), value, unit, reference_range: range, flag: /^(l|low)$/i.test(flag ?? "") ? "low" : /^(h|high)$/i.test(flag ?? "") ? "high" : derived, taken_on: date, practitioner_note: "" });
  }
  return rows;
}