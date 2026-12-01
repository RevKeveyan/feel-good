/** Mobile ports of the web preview wrappers. Fictional, local-only data: nothing reads or writes client records. */
import { useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { Activity, BedDouble, Footprints, HeartPulse } from "@/components/ui/icons";
import { Btn, I, PageLogoRow, Select, T, V } from "@/components/tw";
import { AddClinicHabit, CareHubView, ClinicHabitRow } from "@/components/web/CareHubView";
import { ProductEditor, ResultImport } from "@/components/web/CareManager";
import { ClientUploads, type ClientUpload } from "@/components/web/ClinicView";
import { ClinicIntakeFormView } from "@/components/web/ClinicIntakeForm";
import { MonthlyCheckInFormView } from "@/components/web/MonthlyCheckInForm";
import { ClinicalReviewQueueView } from "@/components/web/ClinicalReviewQueue";
import { ClinicLibraryView, LibraryUploadPanel, type LibraryDocument } from "@/components/web/ClinicLibraryView";
import { HubMonitoringView } from "@/components/web/HubMonitoringView";
import { SettingsView, type DeviceRow } from "@/components/web/SettingsView";
import { ClientListFilters, ClinicHomeButton, PersonalGreeting, type ScrollRef } from "@/components/web/common";
import { AdminAreaApprovalsView } from "@/components/web/AdminAreaApprovals";
import { toggleHabit, type CareHubData } from "@/lib/clinic/care-hub";
import { matchesClientSearch } from "@/lib/clinic/client-list-filters";
import { lastDays, type MonitoredClient } from "@/lib/clinic/hub-monitoring";
import { createPreviewIntakeResponses, createPreviewReviewData, previewIntake, previewMonthlyRecord, PREVIEW_CLIENT_ID, PREVIEW_DATE, PREVIEW_MONTHLY_RESPONSES, type PreviewIntakeData, type PreviewMonthlyData } from "@/lib/clinic/clinic-preview";
import type { AccessStatus, AppArea } from "@/lib/clinic/area-access";
import { notify } from "@/lib/notify";

const localRefresh = async () => undefined;
let previewId = 0;
const nextId = () => `preview-${Date.now()}-${previewId++}`;

export const CARE_HUB_PREVIEW_DEMO: CareHubData = {
  selfId: "preview-client",
  plan: { id: "p", version: 2, title: "Energy and iron reset", summary: "Focus on iron-rich meals, steady morning routines and gentle movement for the next eight weeks.", goals: ["Include an iron-rich meal", "Keep a regular bedtime", "Walk for 30 minutes"], published_at: "2026-11-20" },
  supplements: [
    { id: "s1", name: "Personalised Precision Pod", dose: "1 pod", timing: "With food", notes: "", instructions: "Take one pod with food each day.", ingredients: `Iron bisglycinate | 24 mg | A gentle, well-absorbed form of iron that rebuilds low iron stores and supports energy.
Vitamin C | 200 mg | Helps your body absorb iron and supports immune health.
Vitamin B12 | 500 µg | Supports energy, mood, concentration and healthy nerves.
Calcium folinate | 400 µg | An active form of folate that supports energy and healthy cell renewal.` },
    { id: "s4", name: "Personalised powder", dose: "1 scoop", timing: "After dinner or before bed", notes: "", instructions: "Mix one scoop into water after dinner or before bed.", ingredients: `Magnesium glycinate | 300 mg | Supports sleep, muscle relaxation and steady energy.\nL-glutamine | 3 g | Supports the repair of your gut lining.\nVitamin D3 | 1000 IU | Supports immune balance, mood and bone health.` },
  ],
  takenToday: ["s1"],
  habitsToday: [0],
  dosesLast7: 15,
  results: [
    { id: "r0", test_name: "Ferritin", value: "12", unit: "µg/L", reference_range: "30 to 200", flag: "low", taken_on: "2026-08-12", practitioner_note: "" },
    { id: "r1", test_name: "Ferritin", value: "18", unit: "µg/L", reference_range: "30 to 200", flag: "low", taken_on: "2026-11-12", practitioner_note: "Iron stores are low, which can explain tiredness. Your Precision Pod covers this and we'll retest in 12 weeks." },
    { id: "r2", test_name: "Vitamin D", value: "72", unit: "nmol/L", reference_range: "50 to 150", flag: "normal", taken_on: "2026-11-12", practitioner_note: "In range. Keep taking your Precision Pod through winter." },
    { id: "r3", test_name: "TSH", value: "4.6", unit: "mIU/L", reference_range: "0.5 to 4.0", flag: "high", taken_on: "2026-11-12", practitioner_note: "Slightly high. We'll add a full thyroid panel to your next test." },
    { id: "r4", test_name: "Vitamin B12", value: "310", unit: "pmol/L", reference_range: "150 to 700", flag: "normal", taken_on: "2026-11-12", practitioner_note: "" },
  ],
  appointments: [{ id: "a1", preferred_time: "Tuesday 10am", reason: "Review results", status: "confirmed", practitioner_note: "See you on Zoom", created_at: "2026-11-21" }],
  messages: [],
};

export function CareHubPreview({ data, onDataChange, onJoinChallenge, onOpenLibrary, onOpenDailyData, managementOnly = false, onManagementBack }: { data: CareHubData; onDataChange: Dispatch<SetStateAction<CareHubData>>; onJoinChallenge?: () => void; onOpenLibrary?: () => void; onOpenDailyData?: () => void; managementOnly?: boolean; onManagementBack?: () => void }) {
  const [clientQuery, setClientQuery] = useState("");
  const clientMatches = matchesClientSearch(clientQuery, "Suzzi Hartery");
  const [editing, setEditing] = useState("s1");
  const product = data.supplements.find((s) => s.id === editing);
  const select = "flex-row items-center justify-between min-h-11 w-full rounded-lg border border-border bg-card px-3 text-base";
  if (managementOnly) {
    return (
      <V cls="space-y-5 p-6">
        <PageLogoRow><V cls="flex-row"><Btn variant="ghost" size="sm" onPress={onManagementBack}>← Administration</Btn></V><T h cls="mt-2 font-display italic">Client script details</T></PageLogoRow>
        <ClientListFilters query={clientQuery} onQuery={setClientQuery} />
        <V cls="space-y-2"><T cls="text-sm font-semibold">Client</T><Select cls={select} value={clientMatches ? data.selfId : ""} options={[{ value: "", label: "Choose a client" }, ...(clientMatches ? [{ value: data.selfId, label: "Suzzi Hartery" }] : [])]} onChange={() => undefined} /></V>
        {!clientMatches && <T cls="text-sm text-muted-foreground">No clients match your search.</T>}
        <T cls="text-sm text-muted-foreground">Script for Suzzi Hartery</T>
        {data.customHabits?.map((habit) => <ClinicHabitRow key={habit.id} habit={habit} onEdit={(title) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.map((h) => h.id === habit.id ? { ...h, title } : h) ?? [] }))} onDelete={() => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.filter((h) => h.id !== habit.id) ?? [] }))} />)}
        <AddClinicHabit onAdd={(title) => onDataChange((d) => ({ ...d, customHabits: [...(d.customHabits ?? []), { id: nextId(), title, done: false }] }))} />
        <Select cls={select} value={editing} options={data.supplements.map((s) => ({ value: s.id, label: s.name }))} onChange={setEditing} accessibilityLabel="Edit product" />
        {product && <ProductEditor key={product.id} product={product} onSave={async (fields) => { onDataChange((d) => ({ ...d, supplements: d.supplements.map((s) => s.id === editing ? { ...s, ...fields } : s) })); notify.success("Preview product updated"); }} />}
        <ResultImport onApply={async (rows) => { onDataChange((d) => ({ ...d, results: [...rows.map((r) => ({ ...r, id: nextId() })), ...d.results] })); notify.success("Preview results applied locally"); }} />
      </V>
    );
  }
  return (
    <CareHubView data={data} displayName="Suzzi Hartery" onJoinChallenge={onJoinChallenge} onOpenLibrary={onOpenLibrary} onOpenDailyData={onOpenDailyData}
      onToggleDose={(id, taken) => onDataChange((d) => ({ ...d, takenToday: taken ? [...d.takenToday, id] : d.takenToday.filter((x) => x !== id), dosesLast7: d.dosesLast7 + (taken ? 1 : -1) }))}
      onRequestAppointment={(preferred_time, reason) => { onDataChange((d) => ({ ...d, appointments: [{ id: nextId(), preferred_time, reason, status: "requested", practitioner_note: "", created_at: "" }, ...d.appointments] })); notify.message("Preview mode, request not saved."); }}
      onAddHabit={(title) => onDataChange((d) => ({ ...d, customHabits: [...(d.customHabits ?? []), { id: nextId(), title, done: false }] }))}
      onEditHabit={(id, title) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.map((h) => h.id === id ? { ...h, title } : h) ?? [] }))}
      onDeleteHabit={(id) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.filter((h) => h.id !== id) ?? [] }))}
      onToggleCustomHabit={(id, done) => onDataChange((d) => ({ ...d, customHabits: d.customHabits?.map((h) => h.id === id ? { ...h, done } : h) ?? [] }))}
      onToggleHabit={(i, done) => onDataChange((d) => ({ ...d, habitsToday: toggleHabit(d.habitsToday, i, done) }))}
    />
  );
}

export function ClinicIntakePreview({ onReturn, onComplete, onHome, initialSubmitted = false, scrollRef }: { onReturn: () => void; onComplete?: () => void; onHome?: () => void; initialSubmitted?: boolean; scrollRef?: ScrollRef }) {
  const [data, setData] = useState<PreviewIntakeData>({ displayName: "Suzzi Hartery", intake: initialSubmitted ? previewIntake(createPreviewIntakeResponses(), "submitted", 8) : null });
  const [revision, setRevision] = useState(0);
  return (
    <>
      <V cls="flex-row flex-wrap gap-2 border-b border-border px-6 py-4">
        <Btn variant="outline" size="sm" onPress={() => { setData({ displayName: "Suzzi Hartery", intake: previewIntake(createPreviewIntakeResponses()) }); setRevision((v) => v + 1); }}>Use sample answers</Btn>
        <Btn variant="ghost" size="sm" onPress={() => { setData({ displayName: "Suzzi Hartery", intake: null }); setRevision((v) => v + 1); }}>Start blank</Btn>
      </V>
      <ClinicIntakeFormView key={revision} data={data} preview scrollRef={scrollRef} onReturn={onReturn} onComplete={onComplete} onHome={onHome} refetch={localRefresh}
        saveDraft={async (input) => { setData({ displayName: "Suzzi Hartery", intake: previewIntake(input.responses, "draft", input.currentStep) }); }}
        submit={async (input) => { setData({ displayName: "Suzzi Hartery", intake: previewIntake(input.responses, "submitted", 8) }); }} />
    </>
  );
}

export function MonthlyCheckInPreview({ onReturn, onHome, scrollRef }: { onReturn: () => void; onHome?: () => void; scrollRef?: ScrollRef }) {
  const [data, setData] = useState<PreviewMonthlyData>({ displayName: "Suzzi Hartery", availability: { intakeSubmitted: true, nextCheckInDate: "2026-11-01", checkInOpen: true }, records: [
    previewMonthlyRecord("2026-09", { ...PREVIEW_MONTHLY_RESPONSES, overall_wellbeing: 5, energy: 4, sleep_quality: 4, stress: 7 }),
    previewMonthlyRecord("2026-10", { ...PREVIEW_MONTHLY_RESPONSES, overall_wellbeing: 6, energy: 6, sleep_quality: 5, stress: 5 }),
  ].reverse() });
  return (
    <MonthlyCheckInFormView data={data} scrollRef={scrollRef} onReturn={onReturn} onHome={onHome} refetch={localRefresh}
      saveDraft={async (input) => { setData((previous) => ({ ...previous, records: [previewMonthlyRecord(input.reportingMonth, input.responses, "draft"), ...previous.records.filter((item) => item.reporting_month !== `${input.reportingMonth}-01`)] })); }}
      submit={async (input) => { setData((previous) => ({ ...previous, availability: { intakeSubmitted: true, nextCheckInDate: "2026-12-28", checkInOpen: false }, records: [previewMonthlyRecord(input.reportingMonth, input.responses), ...previous.records.filter((item) => item.reporting_month !== `${input.reportingMonth}-01`)] })); }} />
  );
}

export function ClinicalReviewPreview({ onReturn }: { onReturn: () => void }) {
  const [data, setData] = useState(createPreviewReviewData);
  return (
    <ClinicalReviewQueueView data={data} onReturn={onReturn} refetch={localRefresh}
      review={async (input) => { setData((previous) => ({ ...previous, reviews: [{ id: `preview-review-${previous.reviews.length}`, client_id: PREVIEW_CLIENT_ID, reviewer_id: "preview-practitioner", record_type: input.recordType, record_id: input.recordId, summary: input.summary, created_at: PREVIEW_DATE }, ...previous.reviews] })); }} />
  );
}

export function AdminPreview({ onManageCare }: { onManageCare: () => void }) {
  const [library, setLibrary] = useState(false);
  const [access, setAccess] = useState<Array<{ user_id: string; area: AppArea; status: AccessStatus; requested_at: string }>>([
    { user_id: PREVIEW_CLIENT_ID, area: "clinic", status: "pending", requested_at: PREVIEW_DATE },
    { user_id: PREVIEW_CLIENT_ID, area: "challenge", status: "approved", requested_at: PREVIEW_DATE },
  ]);
  const list = useCallback(async () => ({ profiles: [{ id: PREVIEW_CLIENT_ID, display_name: "Suzzi Hartery", email: "member@example.test" }], access }), [access]);
  if (library) return <ClinicLibraryPreview administration onBack={() => setLibrary(false)} />;
  return (
    <V cls="px-6 pb-8 pt-6">
      <PageLogoRow><T h cls="font-display text-3xl">Administration</T></PageLogoRow>
      <V cls="mb-8" />
      <Btn variant="outline" cls="mb-5 min-h-12 w-full rounded-full" onPress={onManageCare}>Manage client care plans</Btn>
      <Btn variant="outline" cls="mb-5 min-h-12 w-full rounded-full" onPress={() => setLibrary(true)}>Manage Library PDFs</Btn>
      <AdminAreaApprovalsView list={list} review={async (input) => { setAccess((previous) => previous.map((item) => item.area === input.area ? { ...item, status: input.status } : item)); }} />
    </V>
  );
}

/** Preview Library keeps picked PDFs in memory for this session only. */
const previewLibrary: { docs: Array<LibraryDocument & { uri: string }> } = { docs: [] };

export function ClinicLibraryPreview({ onBack, administration = false }: { onBack: () => void; administration?: boolean }) {
  const [documents, setDocuments] = useState(previewLibrary.docs);
  const update = (docs: typeof documents) => { previewLibrary.docs = docs; setDocuments(docs); };
  return (
    <>
      {administration && <V cls="px-6 pt-4"><LibraryUploadPanel preview onUpload={async (file) => { update([...previewLibrary.docs, { id: nextId(), title: file.name.replace(/\.pdf$/i, ""), file_name: file.name, description: "", storage_path: "", created_at: new Date().toISOString(), uri: file.uri }]); }} /></V>}
      <ClinicLibraryView documents={documents} isAdmin={administration} onHome={onBack}
        back={<Btn variant="ghost" cls="self-start" onPress={onBack}>‹ {administration ? "Administration" : "Feel Good Hub"}</Btn>}
        onRename={async (doc, title, description) => update(previewLibrary.docs.map((f) => f.id === doc.id ? { ...f, title, description } : f))}
        onRemove={async (doc) => update(previewLibrary.docs.filter((f) => f.id !== doc.id))}
        onOpen={async (doc) => { const found = previewLibrary.docs.find((f) => f.id === doc.id); if (!found) throw new Error("PDF is no longer available."); return found.uri; }} />
    </>
  );
}

export function ClientUploadsPreview() {
  const [files, setFiles] = useState<ClientUpload[]>([]);
  return <ClientUploads preview files={files} onUpload={async (file) => { setFiles((previous) => [...previous, { id: nextId(), file_name: file.name, url: file.uri }]); }} />;
}

const MONITOR_DAYS = lastDays(new Date().toISOString().slice(0, 10), 30);
const HABITS = ["Move 30 minutes", "Eat the rainbow", "Hydrate well", "Mindset session", "Sleep well"];
const PODS = ["Personalised Precision Pod", "Personalised Precision Powder"];
function sample(id: string, name: string, rate: number): MonitoredClient {
  return {
    id, name, habitCount: HABITS.length, supplementCount: PODS.length, habitNames: HABITS, supplementNames: PODS,
    habitTicks: MONITOR_DAYS.flatMap((d, i) => HABITS.map((_, h) => h).filter((h) => (i * 3 + h) % 10 < rate * 10).map((h) => ({ habit_index: h, completed_on: d }))),
    doseTicks: MONITOR_DAYS.flatMap((d, i) => PODS.map((_, s) => s).filter((s) => (i * 2 + s) % 10 < rate * 10).map((s) => ({ completed_on: d, supplement_index: s }))),
  };
}
const MONITOR_CLIENTS = [sample("p1", "Suzzi Hartery", 0.9), sample("p2", "James Liu", 0.5), sample("p3", "Mia Thompson", 0.2)];

export function HubMonitoringPreview({ onHome }: { onHome?: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  return <HubMonitoringView clients={MONITOR_CLIENTS} today={today} onHome={onHome} initialOpen={{ id: "p3", date: today }} back={<T cls="text-xs text-muted-foreground">Fictional sample clients</T>} />;
}

const DEVICES: DeviceRow[] = [
  { name: "Oura ring", status: "connected", detail: "Synced 8 min ago" },
  { name: "Apple Watch", status: "manual", detail: "Today, 7:10am" },
  { name: "Fitbit", status: "none" },
  { name: "Garmin", status: "none" },
  { name: "Whoop", status: "none" },
];

export function SettingsPreview({ onAppAccess }: { onAppAccess: () => void }) {
  const [devices, setDevices] = useState(DEVICES);
  const set = (name: string, status: DeviceRow["status"], detail?: string) => setDevices((ds) => ds.map((d) => d.name === name ? { ...d, status, ...(detail ? { detail } : { detail: undefined }) } : d));
  return (
    <SettingsView onAppAccess={onAppAccess} devices={devices} displayName="Suzzi Hartery" email="hello@thefeelgoodsociety.com.au" deviceNote="Preview with example data only."
      onConnect={(name) => { set(name, "connected", "Just now"); notify.message("Preview only, nothing was really connected.", { description: name }); }}
      onRemove={(name) => set(name, "none")}
      onSignOut={() => notify.message("Preview mode, you stay signed in.")}
      preview onSaveReminder={async () => undefined} onChangePassword={async () => undefined} />
  );
}

/* ------------------------------------------------ Your Daily Good Data (web WearablesPreview) */

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SLEEP = [6.8, 7.4, 6.2, 7.9, 7.1, 8.3, 7.6];
const QUALITY = [72, 81, 58, 88, 76, 91, 84];
const BANDS = [
  { min: 85, label: "Excellent", cls: "bg-primary" },
  { min: 70, label: "Good", cls: "bg-primary/70" },
  { min: 60, label: "Fair", cls: "bg-brand-pink" },
  { min: 0, label: "Poor", cls: "bg-muted-foreground/40" },
];
const band = (v: number) => BANDS.find((b) => v >= b.min)!;
const STAGES = [
  { label: "Deep", time: "1h 28m", pct: 19, cls: "bg-foreground", note: "Physical repair and recovery" },
  { label: "REM", time: "1h 52m", pct: 25, cls: "bg-primary", note: "Memory, mood and learning" },
  { label: "Light", time: "3h 54m", pct: 51, cls: "bg-brand-pink", note: "Transitions between stages" },
  { label: "Awake", time: "22m", pct: 5, cls: "bg-muted-foreground/40", note: "Brief wake-ups through the night" },
];
const STEPS = [6200, 8400, 5100, 9800, 7300, 11200, 6900];

function Bars({ values, max, label }: { values: number[]; max: number; label: (v: number) => string }) {
  return (
    <V cls="mt-3 grid grid-cols-7 items-end gap-2">
      {values.map((v, i) => (
        <V key={DAYS[i]} cls="items-center gap-1">
          <T cls="text-[10px] text-muted-foreground">{label(v)}</T>
          <V cls="h-24 w-full justify-end rounded-lg bg-background"><V cls="w-full rounded-lg bg-primary" style={{ height: `${(v / max) * 100}%` }} /></V>
          <T cls="text-[10px] font-semibold">{DAYS[i]}</T>
        </V>
      ))}
    </V>
  );
}

export function WearablesPreview({ onHome }: { onHome?: () => void }) {
  const stats = [
    { icon: BedDouble, label: "Sleep", value: "7h 36m", note: "Score 84" },
    { icon: HeartPulse, label: "Resting heart rate", value: "58 bpm", note: "Down 3 this week" },
    { icon: Activity, label: "Heart rate variability", value: "46 ms", note: "Steady" },
    { icon: Footprints, label: "Steps", value: "6,900", note: "Goal 5,000" },
  ];
  return (
    <V cls="space-y-5 p-6">
      <V>
        <PageLogoRow><T cls="font-mono text-[10px] uppercase tracking-widest text-primary">Your Daily Good Data</T><PersonalGreeting heading name="Suzzi Hartery" /></PageLogoRow>
        <T cls="mt-3 text-sm text-muted-foreground">Sleep, heart and activity data from your devices, shared with your practitioner and assessed at check-ins.</T>
        <V cls="mt-2 rounded-xl bg-card px-3 py-2 ring-1 ring-foreground/10"><T cls="text-xs">Preview with example data only.</T></V>
      </V>
      <V cls="grid grid-cols-2 gap-3">
        {stats.map((s) => (
          <V key={s.label} cls="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
            <V cls="size-8 items-center justify-center rounded-full bg-primary text-primary-foreground"><I as={s.icon} cls="size-4" /></V>
            <T cls="mt-3 text-xs text-muted-foreground">{s.label}</T><T cls="font-heading text-lg font-semibold">{s.value}</T><T cls="text-[11px] text-muted-foreground">{s.note}</T>
          </V>
        ))}
      </V>
      <V cls="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <V cls="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <V cls="min-w-0"><T cls="font-heading font-semibold">Sleep quality</T><T cls="text-xs text-muted-foreground">Last night, 10:48pm to 6:24am</T></V>
          <V cls="items-end"><T cls="font-heading text-2xl font-semibold">84</T><T cls="text-[11px] font-semibold text-primary">Good</T></V>
        </V>
        <V cls="mt-4 flex-row h-3 overflow-hidden rounded-full">{STAGES.map((st) => <V key={st.label} cls={`h-3 ${st.cls}`} style={{ width: `${st.pct}%` }} />)}</V>
        <V cls="mt-4 space-y-3">
          {STAGES.map((st) => (
            <V key={st.label} cls="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
              <V cls={`size-3 rounded-full ${st.cls}`} />
              <V cls="min-w-0"><T cls="text-sm font-semibold">{st.label}</T><T cls="text-xs text-muted-foreground">{st.note}</T></V>
              <T cls="text-sm">{st.time}</T>
            </V>
          ))}
        </V>
        <V cls="mt-5 border-t border-border pt-4">
          <T cls="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Quality this week</T>
          <V cls="mt-3 grid grid-cols-7 gap-2">
            {QUALITY.map((q, i) => (
              <V key={DAYS[i]} cls="items-center gap-1">
                <V cls={`size-9 items-center justify-center rounded-full ${band(q).cls}`}><T cls={`text-[11px] font-semibold ${q >= 70 ? "text-primary-foreground" : "text-foreground"}`}>{q}</T></V>
                <T cls="text-[10px] font-semibold">{DAYS[i]}</T>
              </V>
            ))}
          </V>
          <V cls="mt-4 grid grid-cols-2 gap-2">
            {BANDS.map((b, i) => (
              <V key={b.label} cls="flex-row items-center gap-2">
                <V cls={`size-3 shrink-0 rounded-full ${b.cls}`} />
                <T cls="flex-1 text-xs"><T cls="font-semibold">{b.label}</T> <T cls="text-muted-foreground">{i === 0 ? "85 to 100" : `${b.min} to ${BANDS[i - 1]!.min - 1}`}</T></T>
              </V>
            ))}
          </V>
        </V>
      </V>
      <V cls="rounded-3xl bg-card p-5 ring-1 ring-foreground/10"><T cls="font-heading font-semibold">Sleep hours this week</T><Bars values={SLEEP} max={9} label={(v) => `${v}h`} /></V>
      <V cls="rounded-3xl bg-card p-5 ring-1 ring-foreground/10"><T cls="font-heading font-semibold">Steps this week</T><Bars values={STEPS} max={12000} label={(v) => `${Math.round(v / 100) / 10}k`} /></V>
      <ClinicHomeButton onHome={onHome} />
    </V>
  );
}
