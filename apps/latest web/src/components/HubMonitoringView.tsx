import { useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageLogoRow } from "@/components/BrandLogo";
import { ClientListFilters } from "@/components/ClientListFilters";
import { matchesClientSearch } from "@/lib/client-list-filters";
import { ClinicHomeButton } from "@/components/ClinicHomeButton";
import { ClinicPdfDownload } from "@/components/ClinicPdfDownload";
import { buildHabitReport } from "@/lib/clinic-reports";
import { clientDayDetail, filterMonitoring, lastDays, type MonitoredClient } from "@/lib/hub-monitoring";

function fmt(d: string) { return new Date(`${d}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short" }); }
function dayName(d: string) { return new Date(`${d}T00:00:00`).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" }); }

export function HubMonitoringView({ clients, today, back, onHome, initialOpen }: { clients: MonitoredClient[]; today: string; back: ReactNode; onHome?: () => void; initialOpen?: { id: string; date: string } }) {
  const defaultFrom = lastDays(today)[0] ?? today;
  const earliest = lastDays(today, 30)[0] ?? today;
  const [clientId, setClientId] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(today);
  const dateError = !from || !to ? "Choose both dates." : from > to ? "From date must be on or before To date." : from < earliest || to > today ? "Choose dates within the last 30 days, up to today." : null;
  const rows = dateError ? [] : filterMonitoring(clients.filter((c) => matchesClientSearch(query, c.name)), clientId, from, to);
  const filterKey = JSON.stringify([query, clientId, from, to]);
  const [pdfSelection, setPdfSelection] = useState<{ filterKey: string; ids: string[] } | null>(null);
  const visiblePdfIds = rows.map((row) => row.id);
  const selectedPdfIds = (pdfSelection?.filterKey === filterKey ? pdfSelection.ids : visiblePdfIds).filter((id) => visiblePdfIds.includes(id));
  const pdfClients = clients.filter((client) => selectedPdfIds.includes(client.id));
  const [open, setOpen] = useState<{ id: string; date: string } | null>(initialOpen ?? null);
  const toggle = (id: string, date: string) => setOpen((previous) => previous && previous.id === id && previous.date === date ? null : { id, date });

  return <div className="space-y-5 p-6">
    <PageLogoRow><div>{back}<h1 className="mt-2 font-display italic">Check-in monitoring</h1></div></PageLogoRow>
    <p className="text-sm text-muted-foreground">Client habits, pods and powders in their Feel Good Hub. Activity is available for the last 30 days.</p>
    <section aria-label="Monitoring filters" className="@container min-w-0 space-y-3">
      <ClientListFilters query={query} onQuery={(value) => { setQuery(value); setOpen(null); }} />
      <div className="space-y-1.5">
        <label htmlFor="monitoring-client" className="text-xs font-semibold">Client</label>
        <Select value={clientId || "all"} onValueChange={(value) => { setClientId(value === "all" ? "" : value); setOpen(null); }}>
          <SelectTrigger id="monitoring-client" className="bg-card"><SelectValue placeholder="All clients" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All clients</SelectItem>{[...clients].sort((a, b) => a.name.localeCompare(b.name)).map((client) => <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-1 gap-3 @min-[320px]:grid-cols-2">
        <div className="min-w-0 space-y-1.5"><label htmlFor="monitoring-from" className="text-xs font-semibold">From date</label><Input id="monitoring-from" type="date" className="min-w-0 bg-card" value={from} min={earliest} max={today} aria-invalid={Boolean(dateError)} aria-describedby={dateError ? "monitoring-date-error" : undefined} onChange={(event) => { setFrom(event.target.value); setOpen(null); }} /></div>
        <div className="min-w-0 space-y-1.5"><label htmlFor="monitoring-to" className="text-xs font-semibold">To date</label><Input id="monitoring-to" type="date" className="min-w-0 bg-card" value={to} min={earliest} max={today} aria-invalid={Boolean(dateError)} aria-describedby={dateError ? "monitoring-date-error" : undefined} onChange={(event) => { setTo(event.target.value); setOpen(null); }} /></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-xs text-muted-foreground">{!dateError && `${rows.length} ${rows.length === 1 ? "client" : "clients"} · ${fmt(from)} to ${fmt(to)}`}</p>
        <Button variant="ghost" size="sm" disabled={!query && !clientId && from === defaultFrom && to === today} onClick={() => { setQuery(""); setClientId(""); setFrom(defaultFrom); setTo(today); setOpen(null); }}><RotateCcw />Reset filters</Button>
      </div>
      {dateError && <p id="monitoring-date-error" role="alert" className="text-sm text-destructive">{dateError}</p>}
      <section aria-label="Clients in PDF" className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="text-xs font-semibold">Clients in PDF</h2><p aria-live="polite" className="mt-1 text-xs text-muted-foreground">{selectedPdfIds.length} of {rows.length} selected</p></div>
          <div className="flex gap-1"><Button type="button" variant="ghost" size="sm" disabled={rows.length === 0 || selectedPdfIds.length === rows.length} onClick={() => setPdfSelection(null)}>Select all</Button><Button type="button" variant="ghost" size="sm" disabled={selectedPdfIds.length === 0} onClick={() => setPdfSelection({ filterKey, ids: [] })}>Select none</Button></div>
        </div>
        {rows.length > 0 && <div className="mt-3 grid max-h-52 gap-2 overflow-y-auto pr-1">
          {rows.map((row) => <label key={row.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-background px-3 py-2 ring-1 ring-foreground/10">
            <Checkbox aria-label={`Include ${row.name} in PDF`} checked={selectedPdfIds.includes(row.id)} onCheckedChange={(checked) => setPdfSelection({ filterKey, ids: checked === true ? [...selectedPdfIds, row.id] : selectedPdfIds.filter((id) => id !== row.id) })} />
            <span className="text-sm">{row.name}</span>
          </label>)}
        </div>}
        {rows.length > 0 && selectedPdfIds.length === 0 && <p className="mt-3 text-xs text-muted-foreground">Choose at least one client to prepare a PDF.</p>}
        <ClinicPdfDownload className="mt-4 min-h-12 w-full rounded-full" disabled={Boolean(dateError) || pdfClients.length === 0} report={buildHabitReport(pdfClients, from, to)} />
      </section>
    </section>
    {!dateError && rows.length === 0 && <p className="rounded-2xl bg-card p-5 text-sm ring-1 ring-foreground/10">{clients.length === 0 ? "No clients with a published treatment plan yet." : "No clients match the selected filters."}</p>}
    {rows.map((r) => {
      const client = clients.find((c) => c.id === r.id);
      const isOpen = open?.id === r.id && r.days.some((day) => day.date === open.date);
      return <article key={r.id} className="space-y-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0"><h2 className="truncate text-sm font-semibold">{r.name}</h2><p className="text-xs text-muted-foreground">{r.lastActive ? `Last ticked ${fmt(r.lastActive)}` : "Nothing ticked yet"}</p></div>
          {r.habitPercent + r.dosePercent < 80 && <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-primary-foreground">Check in</span>}
        </div>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-muted p-3"><p className="text-xl font-semibold">{r.habitPercent}%</p><p className="text-xs text-muted-foreground">Habits</p></div>
          <div className="rounded-xl bg-muted p-3"><p className="text-xl font-semibold">{r.dosePercent}%</p><p className="text-xs text-muted-foreground">Pod and powder</p></div>
        </div>
        <div className="grid grid-cols-7 gap-1" aria-label={`${r.name} daily ticks`}>
          {r.days.map((d) => {
            const active = isOpen && open?.date === d.date;
            return <div key={d.date} className="text-center">
              <Button variant="ghost" type="button" onClick={() => toggle(r.id, d.date)} aria-pressed={active} aria-label={`${r.name}, ${fmt(d.date)}: ${d.ticks} of ${d.possible} ticked. Show details.`}
                className={`block h-auto w-full whitespace-normal rounded-md p-0.5 outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary ${active ? "bg-muted ring-2 ring-primary" : ""}`}>
                <span className="mx-auto flex h-12 w-full items-end overflow-hidden rounded-md bg-muted"><span className="w-full bg-primary" style={{ height: `${d.possible ? (d.ticks / d.possible) * 100 : 0}%` }} /></span>
                <span className="mt-1 block text-[10px] text-muted-foreground">{new Date(`${d.date}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}</span>
              </Button>
            </div>;
          })}
        </div>
        {isOpen && open && client && <div className="rounded-xl bg-muted p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold">{dayName(open.date)}</p>
            <Button variant="ghost" size="sm" type="button" onClick={() => setOpen(null)} className="text-muted-foreground">Hide<ChevronUp className="size-4" /></Button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">What {r.name} saw in their Feel Good Hub on this day.</p>
          <div className="mt-3 space-y-2">
            {clientDayDetail(client, open.date).habits.map((h) => <div key={h.name} className="flex items-center gap-3 rounded-lg bg-background px-3 py-2 ring-1 ring-foreground/10">
              <span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${h.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground ring-1 ring-foreground/15"}`}>{h.done && <Check className="size-3.5" />}</span>
              <span className={`min-w-0 text-sm ${h.done ? "font-semibold" : "text-muted-foreground"}`}>{h.name}</span>
              <span className="ml-auto shrink-0 text-[10px] uppercase tracking-widest text-muted-foreground">{h.done ? "Ticked" : "Missed"}</span>
            </div>)}
            {clientDayDetail(client, open.date).supplements.map((s) => <div key={s.name} className="flex items-center gap-3 rounded-lg bg-background px-3 py-2 ring-1 ring-foreground/10">
              <span className={`flex size-6 shrink-0 items-center justify-center rounded-full ${s.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground ring-1 ring-foreground/15"}`}>{s.done && <Check className="size-3.5" />}</span>
              <span className={`min-w-0 text-sm ${s.done ? "font-semibold" : "text-muted-foreground"}`}>{s.name}</span>
              <span className="ml-auto shrink-0 text-[10px] uppercase tracking-widest text-muted-foreground">{s.done ? "Taken" : "Not taken"}</span>
            </div>)}
            {clientDayDetail(client, open.date).habits.length === 0 && clientDayDetail(client, open.date).supplements.length === 0 && <p className="text-sm text-muted-foreground">Nothing to show for this day yet.</p>}
          </div>
        </div>}
        {!isOpen && <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><ChevronDown className="size-3.5" /> Tap any day for the full list</p>}
      </article>;
    })}
    <ClinicHomeButton onHome={onHome} />
  </div>;
}
