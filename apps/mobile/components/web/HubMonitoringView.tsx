import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { Btn, Checkbox, I, PageLogoRow, Select, T, V } from "@/components/tw";
import { ClientListFilters, ClinicHomeButton, ClinicPdfDownload, DateInput } from "@/components/web/common";
import { Check, ChevronDown, ChevronUp, RotateCcw } from "@/components/ui/icons";
import { matchesClientSearch } from "@/lib/clinic/client-list-filters";
import { buildHabitReport } from "@/lib/clinic/clinic-reports";
import { clientDayDetail, filterMonitoring, lastDays, type MonitoredClient } from "@/lib/clinic/hub-monitoring";
import { twColors } from "@/lib/tw";

function fmt(d: string) { return new Date(`${d}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short" }); }
function dayName(d: string) { return new Date(`${d}T00:00:00`).toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" }); }

/** Web `components/HubMonitoringView.tsx`. */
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

  return (
    <V cls="space-y-5 p-6">
      <PageLogoRow>{back}<T h cls="mt-2 font-display italic">Check-in monitoring</T></PageLogoRow>
      <T cls="text-sm text-muted-foreground">Client habits, pods and powders in their Feel Good Hub. Activity is available for the last 30 days.</T>
      <V cls="min-w-0 space-y-3">
        <ClientListFilters query={query} onQuery={(value) => { setQuery(value); setOpen(null); }} />
        <V cls="space-y-1.5">
          <T cls="text-xs font-semibold">Client</T>
          <Select cls="flex-row h-11 w-full items-center justify-between rounded-md border border-input bg-card px-3 py-2 text-sm" value={clientId || "all"} placeholder="All clients" accessibilityLabel="Client"
            options={[{ value: "all", label: "All clients" }, ...[...clients].sort((a, b) => a.name.localeCompare(b.name)).map((client) => ({ value: client.id, label: client.name }))]}
            onChange={(value) => { setClientId(value === "all" ? "" : value); setOpen(null); }} />
        </V>
        <V cls="grid grid-cols-1 gap-3 @min-[320px]:grid-cols-2">
          <V cls="min-w-0 space-y-1.5"><T cls="text-xs font-semibold">From date</T><DateInput cls="min-w-0 bg-card" value={from} onChange={(value) => { setFrom(value); setOpen(null); }} accessibilityLabel="From date" /></V>
          <V cls="min-w-0 space-y-1.5"><T cls="text-xs font-semibold">To date</T><DateInput cls="min-w-0 bg-card" value={to} onChange={(value) => { setTo(value); setOpen(null); }} accessibilityLabel="To date" /></V>
        </V>
        <V cls="flex-row flex-wrap items-center justify-between gap-2">
          <T cls="text-xs text-muted-foreground">{!dateError ? `${rows.length} ${rows.length === 1 ? "client" : "clients"} · ${fmt(from)} to ${fmt(to)}` : ""}</T>
          <Btn variant="ghost" size="sm" disabled={!query && !clientId && from === defaultFrom && to === today} onPress={() => { setQuery(""); setClientId(""); setFrom(defaultFrom); setTo(today); setOpen(null); }}><I as={RotateCcw} size={16} />Reset filters</Btn>
        </V>
        {dateError && <T cls="text-sm text-destructive">{dateError}</T>}
        <V cls="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <V cls="flex-row flex-wrap items-center justify-between gap-2">
            <V><T cls="text-xs font-semibold">Clients in PDF</T><T cls="mt-1 text-xs text-muted-foreground">{selectedPdfIds.length} of {rows.length} selected</T></V>
            <V cls="flex-row gap-1">
              <Btn variant="ghost" size="sm" disabled={rows.length === 0 || selectedPdfIds.length === rows.length} onPress={() => setPdfSelection(null)}>Select all</Btn>
              <Btn variant="ghost" size="sm" disabled={selectedPdfIds.length === 0} onPress={() => setPdfSelection({ filterKey, ids: [] })}>Select none</Btn>
            </V>
          </V>
          {rows.length > 0 && (
            <ScrollView nestedScrollEnabled style={{ maxHeight: 208, marginTop: 12 }}>
              <V cls="grid gap-2 pr-1">
                {rows.map((row) => {
                  const checked = selectedPdfIds.includes(row.id);
                  const set = (next: boolean) => setPdfSelection({ filterKey, ids: next ? [...selectedPdfIds, row.id] : selectedPdfIds.filter((id) => id !== row.id) });
                  return (
                    <V key={row.id} cls="flex-row min-h-11 items-center gap-3 rounded-xl bg-background px-3 py-2 ring-1 ring-foreground/10" onPress={() => set(!checked)}>
                      <Checkbox accessibilityLabel={`Include ${row.name} in PDF`} checked={checked} onChange={set} />
                      <T cls="text-sm">{row.name}</T>
                    </V>
                  );
                })}
              </V>
            </ScrollView>
          )}
          {rows.length > 0 && selectedPdfIds.length === 0 && <T cls="mt-3 text-xs text-muted-foreground">Choose at least one client to prepare a PDF.</T>}
          <ClinicPdfDownload cls="mt-4 min-h-12 w-full rounded-full" disabled={Boolean(dateError) || pdfClients.length === 0} report={buildHabitReport(pdfClients, from, to)} />
        </V>
      </V>
      {!dateError && rows.length === 0 && <V cls="rounded-2xl bg-card p-5 ring-1 ring-foreground/10"><T cls="text-sm">{clients.length === 0 ? "No clients with a published treatment plan yet." : "No clients match the selected filters."}</T></V>}
      {rows.map((r) => {
        const client = clients.find((c) => c.id === r.id);
        const isOpen = open?.id === r.id && r.days.some((day) => day.date === open.date);
        const detail = isOpen && open && client ? clientDayDetail(client, open.date) : null;
        return (
          <V key={r.id} cls="space-y-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
            <V cls="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <V cls="min-w-0"><T cls="text-sm font-semibold" numberOfLines={1}>{r.name}</T><T cls="text-xs text-muted-foreground">{r.lastActive ? `Last ticked ${fmt(r.lastActive)}` : "Nothing ticked yet"}</T></V>
              {r.habitPercent + r.dosePercent < 80 ? <V cls="shrink-0 rounded-full bg-primary px-3 py-1"><T cls="text-[10px] font-semibold uppercase tracking-widest text-primary-foreground">Check in</T></V> : <V />}
            </V>
            <V cls="grid grid-cols-2 gap-2">
              <V cls="rounded-xl bg-muted p-3 items-center"><T cls="text-xl font-semibold">{r.habitPercent}%</T><T cls="text-xs text-muted-foreground">Habits</T></V>
              <V cls="rounded-xl bg-muted p-3 items-center"><T cls="text-xl font-semibold">{r.dosePercent}%</T><T cls="text-xs text-muted-foreground">Pod and powder</T></V>
            </V>
            <V cls="grid grid-cols-7 gap-1">
              {r.days.map((d) => {
                const active = isOpen && open?.date === d.date;
                return (
                  <V key={d.date} onPress={() => toggle(r.id, d.date)} selected={active} accessibilityLabel={`${r.name}, ${fmt(d.date)}: ${d.ticks} of ${d.possible} ticked. Show details.`} cls={`w-full rounded-md p-0.5 items-center ${active ? "bg-muted ring-2 ring-primary" : ""}`}>
                    <V cls="h-12 w-full justify-end overflow-hidden rounded-md bg-muted">
                      <View style={{ width: "100%", backgroundColor: twColors.primary, height: `${d.possible ? (d.ticks / d.possible) * 100 : 0}%` }} />
                    </V>
                    <T cls="mt-1 text-[10px] text-muted-foreground text-center">{fmt(d.date)}</T>
                  </V>
                );
              })}
            </V>
            {detail && open && (
              <V cls="rounded-xl bg-muted p-4">
                <V cls="flex-row items-center justify-between gap-3">
                  <T cls="flex-1 text-sm font-semibold">{dayName(open.date)}</T>
                  <Btn variant="ghost" size="sm" cls="text-muted-foreground" onPress={() => setOpen(null)}>Hide<I as={ChevronUp} cls="size-4" /></Btn>
                </V>
                <T cls="mt-1 text-xs text-muted-foreground">What {r.name} saw in their Feel Good Hub on this day.</T>
                <V cls="mt-3 space-y-2">
                  {[...detail.habits.map((h) => ({ ...h, on: "Ticked", off: "Missed" })), ...detail.supplements.map((s) => ({ ...s, on: "Taken", off: "Not taken" }))].map((item, i) => (
                    <V key={`${item.name}-${i}`} cls="flex-row items-center gap-3 rounded-lg bg-background px-3 py-2 ring-1 ring-foreground/10">
                      <V cls={`size-6 shrink-0 items-center justify-center rounded-full ${item.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground ring-1 ring-foreground/15"}`}>{item.done && <I as={Check} cls="size-3.5" />}</V>
                      <T cls={`min-w-0 flex-1 text-sm ${item.done ? "font-semibold" : "text-muted-foreground"}`}>{item.name}</T>
                      <T cls="shrink-0 text-[10px] uppercase tracking-widest text-muted-foreground">{item.done ? item.on : item.off}</T>
                    </V>
                  ))}
                  {detail.habits.length === 0 && detail.supplements.length === 0 && <T cls="text-sm text-muted-foreground">Nothing to show for this day yet.</T>}
                </V>
              </V>
            )}
            {!isOpen && <V cls="flex-row items-center gap-1"><I as={ChevronDown} cls="size-3.5 text-muted-foreground" /><T cls="text-[11px] text-muted-foreground">Tap any day for the full list</T></V>}
          </V>
        );
      })}
      <ClinicHomeButton onHome={onHome} />
    </V>
  );
}
