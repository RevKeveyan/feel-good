export function matchesClientSearch(query: string, ...values: Array<string | null | undefined>): boolean {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const text = values.filter(Boolean).join(" ").toLocaleLowerCase();
  return terms.every((term) => text.includes(term));
}

export function matchesDateRange(timestamp: string | null | undefined, from: string, to: string): boolean {
  if (!from && !to) return true;
  if (from && to && from > to) return false;
  if (!timestamp) return false;
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return false;
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  return (!from || localDate >= from) && (!to || localDate <= to);
}
