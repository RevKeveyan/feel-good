import { useId } from "react";
import { Search, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ClientListFilters({ query, onQuery, dates, searchPlaceholder = "Type a client name" }: {
  query: string;
  onQuery: (value: string) => void;
  searchPlaceholder?: string;
  dates?: { from: string; to: string; onFrom: (value: string) => void; onTo: (value: string) => void; label: string };
}) {
  const id = useId();
  const invalid = Boolean(dates?.from && dates.to && dates.from > dates.to);
  return <section aria-label="Client search filters" className="@container my-4 min-w-0 space-y-3">
    <div className="space-y-1.5"><label htmlFor={`${id}-search`} className="text-xs font-semibold">Search clients</label><div className="relative"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" /><Input id={`${id}-search`} type="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder={searchPlaceholder} className="bg-card pl-9" /></div></div>
    {dates && <fieldset className="min-w-0"><legend className="mb-2 text-xs font-semibold">{dates.label}</legend><div className="grid grid-cols-1 gap-3 @min-[320px]:grid-cols-2"><div className="min-w-0 space-y-1.5"><label htmlFor={`${id}-from`} className="text-xs text-muted-foreground">From date</label><Input id={`${id}-from`} type="date" value={dates.from} onChange={(event) => dates.onFrom(event.target.value)} className="min-w-0 bg-card" aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined} /></div><div className="min-w-0 space-y-1.5"><label htmlFor={`${id}-to`} className="text-xs text-muted-foreground">To date</label><Input id={`${id}-to`} type="date" value={dates.to} onChange={(event) => dates.onTo(event.target.value)} className="min-w-0 bg-card" aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined} /></div></div></fieldset>}
    {invalid && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">From date must be on or before To date.</p>}
    <div className="flex justify-end"><Button variant="ghost" size="sm" disabled={!query && !dates?.from && !dates?.to} onClick={() => { onQuery(""); dates?.onFrom(""); dates?.onTo(""); }}><RotateCcw />Clear search</Button></div>
  </section>;
}
