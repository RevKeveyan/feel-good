import { useState, type ReactNode } from "react";
import { Alert, Linking, View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";
import { router } from "expo-router";
import { Btn, Field, I, Input, PageLogoRow, T, V } from "@/components/tw";
import { ClinicHomeButton, ContactUsCard, PersonalGreeting } from "@/components/web/common";
import {
  Activity, BookOpen, CalendarClock, Check, ChevronDown, ChevronLeft, ChevronRight, FlaskConical, Pencil, Pill, Plus, ShoppingBag, Target, Trash2,
} from "@/components/ui/icons";
import { adherencePercent, latestResults, type CareHubData, type CareResult, type CareSupplement } from "@/lib/clinic/care-hub";
import { customHabitTitle } from "@/lib/clinic/clinic-custom-habits";
import { SHOP_URL } from "@/lib/contact";
import { twColors } from "@/lib/tw";

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <V cls="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
      <V cls="flex-row items-center gap-2">
        <V cls="size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">{icon}</V>
        <T cls="font-heading text-lg font-semibold">{title}</T>
      </V>
      <V cls="mt-4">{children}</V>
    </V>
  );
}

const flagStyle = { low: "bg-foreground text-background", normal: "bg-muted text-foreground", high: "bg-primary text-primary-foreground" } as const;

/** Tick row used for plan habits and pods/powders: outline button that turns brand red when done. */
function TickButton({ done, onPress, children, accessibilityLabel }: { done: boolean; onPress: () => void; children: ReactNode; accessibilityLabel?: string }) {
  return (
    <Btn variant="outline" selected={done} accessibilityLabel={accessibilityLabel} onPress={onPress} cls={`h-auto min-h-12 w-full justify-start rounded-xl ${done ? "bg-primary text-primary-foreground" : "bg-background"}`}>
      <V cls="size-6 shrink-0 items-center justify-center rounded-full border" style={{ borderColor: done ? twColors["primary-foreground"] : twColors.foreground }}>{done && <I as={Check} cls="size-4" />}</V>
      {children}
    </Btn>
  );
}

/** Web `components/CareHubView.tsx`. */
export function CareHubView({
  data, headerStart, onToggleDose, onToggleHabit, onAddHabit, onEditHabit, onDeleteHabit, onToggleCustomHabit, onRequestAppointment, displayName = "", onJoinChallenge, onOpenLibrary, onOpenDailyData,
}: {
  data: CareHubData;
  onAddHabit?: (title: string) => Promise<void> | void;
  onToggleCustomHabit?: (id: string, done: boolean) => Promise<void> | void;
  onEditHabit?: (id: string, title: string) => Promise<void> | void;
  onDeleteHabit?: (id: string) => Promise<void> | void;
  headerStart?: ReactNode;
  displayName?: string;
  onJoinChallenge?: () => void;
  onOpenLibrary?: () => void;
  onOpenDailyData?: () => void;
  onToggleDose: (supplementId: string, taken: boolean) => void;
  onRequestAppointment: (preferredTime: string, reason: string) => Promise<void> | void;
  onToggleHabit: (index: number, done: boolean) => Promise<void> | void;
}) {
  const [when, setWhen] = useState("");
  const [reason, setReason] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [product, setProduct] = useState<CareSupplement | null>(null);
  const [open, setOpen] = useState<CareResult | null>(null);
  const pct = adherencePercent(data.supplements.length, data.dosesLast7);
  const input = "min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-base";

  if (product) return <ProductDetail product={product} taken={data.takenToday.includes(product.id)} onToggle={() => onToggleDose(product.id, !data.takenToday.includes(product.id))} onBack={() => setProduct(null)} />;
  if (open) return <ResultDetail result={open} history={data.results.filter((r) => r.test_name === open.test_name)} onBack={() => setOpen(null)} />;
  if (showResults) {
    return (
      <V cls="space-y-5 p-6">
        <PageLogoRow><V cls="flex-row"><Btn variant="ghost" size="sm" onPress={() => setShowResults(false)}><I as={ChevronLeft} size={16} /> Feel Good Hub</Btn></V><T h cls="mt-2 font-display italic">Latest results</T></PageLogoRow>
        <T cls="text-xs text-muted-foreground">Test date: {latestResults(data.results)[0]?.taken_on}</T>
        <V cls="space-y-3">{latestResults(data.results).map((r) => <ResultSummary key={r.id} result={r} history={data.results.filter((x) => x.test_name === r.test_name)} onOpen={() => setOpen(r)} />)}</V>
        <ClinicHomeButton onHome={() => setShowResults(false)} />
      </V>
    );
  }
  return (
    <V cls="space-y-5 p-6">
      <V>
        <PageLogoRow>
          {headerStart && <V cls="mb-3">{headerStart}</V>}
          <T cls="font-mono text-[10px] uppercase tracking-widest text-primary">Feel Good Health Hub</T>
          <PersonalGreeting heading name={displayName} />
        </PageLogoRow>
        <T cls="mt-3 text-sm text-muted-foreground">Your treatment plan, daily habits, pods, powders and latest results.</T>
      </V>

      <Btn variant="outline" cls="min-h-12 w-full rounded-2xl bg-card" onPress={onOpenDailyData ?? (() => router.push("/(app)/settings"))}><I as={Activity} cls="size-4 text-primary" /> Your Daily Good Data</Btn>

      <Section icon={<I as={Target} cls="size-4" />} title="Treatment plan">
        {data.plan ? <>
          <T cls="font-semibold">{data.plan.title} <T cls="text-xs font-normal text-muted-foreground">Version {data.plan.version}</T></T>
          {data.plan.summary ? <T cls="mt-2 text-sm text-muted-foreground">{data.plan.summary}</T> : null}
          {data.plan.goals.length > 0 && (
            <V cls="mt-4 space-y-2">
              <T cls="text-xs text-muted-foreground">Today’s habits · {data.habitsToday.length} of {data.plan.goals.length} complete</T>
              {data.plan.goals.map((g, i) => (
                <TickButton key={i} done={data.habitsToday.includes(i)} onPress={() => void onToggleHabit(i, !data.habitsToday.includes(i))}>
                  <T cls="flex-1 text-left">{g}</T>
                </TickButton>
              ))}
            </V>
          )}
        </> : <T cls="text-sm text-muted-foreground">Your practitioner will share your plan here after your review.</T>}
        {(data.customHabits?.length ?? 0) > 0 && (
          <V cls="mt-4 space-y-2">
            <T cls="text-xs font-semibold">Additional habits</T>
            {data.customHabits?.map((habit) => (
              <ClinicHabitRow key={habit.id} habit={habit} onToggle={(done) => onToggleCustomHabit?.(habit.id, done)} {...(onEditHabit ? { onEdit: (t: string) => onEditHabit(habit.id, t) } : {})} {...(onDeleteHabit ? { onDelete: () => onDeleteHabit(habit.id) } : {})} />
            ))}
          </V>
        )}
        {onAddHabit && <AddClinicHabit onAdd={onAddHabit} />}
      </Section>

      <Section icon={<I as={Pill} cls="size-4" />} title="Today's pods and powders">
        {data.supplements.length === 0 ? <T cls="text-sm text-muted-foreground">No pods or powders in your plan yet.</T> : <>
          <T cls="mb-3 text-xs text-muted-foreground">Last 7 days: <T cls="font-semibold text-foreground">{pct}%</T> taken</T>
          <V cls="space-y-2">
            <T cls="font-heading text-sm font-semibold">Today’s tick-off</T>
            {data.supplements.map((s) => {
              const taken = data.takenToday.includes(s.id);
              return (
                <TickButton key={s.id} done={taken} accessibilityLabel={`${taken ? "Undo" : "Mark"} ${s.name} taken`} onPress={() => onToggleDose(s.id, !taken)}>
                  <V cls="min-w-0 flex-1"><T>{s.name}</T><T cls="text-xs font-normal">{taken ? "Taken today" : "Not taken yet"}</T></V>
                </TickButton>
              );
            })}
          </V>
          <V cls="mt-5 space-y-2 border-t border-border pt-4">
            {data.supplements.map((s) => (
              <Btn key={s.id} variant="outline" onPress={() => setProduct(s)} accessibilityLabel={`${s.name} prescription and ingredient details`} cls="h-auto min-h-20 w-full justify-between rounded-xl bg-background p-4">
                <V cls="min-w-0 flex-1">
                  <T cls="font-semibold">{s.name}</T>
                  <T cls="mt-1 text-xs font-normal text-muted-foreground">{[s.dose, s.timing].filter(Boolean).join(", ")}</T>
                  <T cls="mt-2 text-xs font-normal text-primary">Prescription & ingredients</T>
                </V>
                <I as={ChevronRight} size={16} />
              </Btn>
            ))}
          </V>
        </>}
      </Section>

      <Section icon={<I as={FlaskConical} cls="size-4" />} title="Results">
        {data.results.length === 0
          ? <T cls="text-sm text-muted-foreground">Results appear once your practitioner adds them.</T>
          : <Btn onPress={() => setShowResults(true)} cls="min-h-12 w-full rounded-full">View latest results <I as={ChevronRight} size={16} /></Btn>}
      </Section>

      <Section icon={<I as={CalendarClock} cls="size-4" />} title="Appointments">
        {data.appointments.length > 0 && (
          <V cls="mb-4 space-y-2">
            {data.appointments.map((a) => (
              <V key={a.id} cls="flex-row items-start justify-between gap-3 rounded-2xl bg-background p-3 ring-1 ring-foreground/10">
                <V cls="min-w-0 flex-1">
                  <T cls="text-sm font-semibold">{a.preferred_time}</T>
                  {a.reason ? <T cls="text-xs text-muted-foreground">{a.reason}</T> : null}
                  {a.practitioner_note ? <T cls="mt-1 text-xs">{a.practitioner_note}</T> : null}
                </V>
                <V cls="shrink-0 rounded-full bg-muted px-2 py-0.5"><T cls="text-[10px] font-semibold uppercase">{a.status}</T></V>
              </V>
            ))}
          </V>
        )}
        <V cls="space-y-2">
          <Field accessibilityLabel="Preferred time" placeholder="Preferred day and time" value={when} onChangeText={setWhen} cls={input} maxLength={120} />
          <Field accessibilityLabel="Reason" placeholder="What would you like to discuss?" value={reason} onChangeText={setReason} cls={input} maxLength={300} />
          <Btn cls="min-h-11 w-full rounded-full" disabled={!when.trim()} onPress={async () => { if (!when.trim()) return; await onRequestAppointment(when.trim(), reason.trim()); setWhen(""); setReason(""); }}>Request appointment</Btn>
        </V>
      </Section>

      <V cls="grid grid-cols-2 gap-3">
        <Btn variant="outline" cls="h-24 flex-col rounded-lg" onPress={() => void Linking.openURL(SHOP_URL)}><I as={ShoppingBag} cls="size-5" /><T>Shop</T></Btn>
        <Btn variant="outline" cls="h-24 flex-col rounded-lg" onPress={onOpenLibrary ?? (() => router.push("/(app)/clinic/library"))}><I as={BookOpen} cls="size-5" /><T>Library</T></Btn>
      </V>

      <V cls="rounded-3xl bg-foreground p-5 text-background">
        <T cls="text-xs font-semibold uppercase tracking-widest text-background/70">55-day Challenge</T>
        <T cls="mt-2 text-sm">Build daily habits and win prizes.</T>
        <Btn cls="mt-4 min-h-12 w-full rounded-full" onPress={onJoinChallenge ?? (() => router.push("/(app)/choose"))}>Join the challenge <I as={ChevronRight} size={16} /></Btn>
      </V>
      <ContactUsCard cls="pt-2" />
    </V>
  );
}

function parseRange(range: string): [number, number] | null {
  const m = range.match(/([\d.]+)\s*(?:to|-)\s*([\d.]+)/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

function ResultDetail({ result, history, onBack }: { result: CareResult; history: CareResult[]; onBack: () => void }) {
  const range = parseRange(result.reference_range);
  const value = Number(result.value);
  let pos: number | null = null;
  if (range && !Number.isNaN(value)) {
    const [lo, hi] = range; const span = hi - lo;
    pos = Math.max(2, Math.min(98, ((value - (lo - span * 0.5)) / (span * 2)) * 100));
  }
  return (
    <V cls="space-y-5 p-6">
      <PageLogoRow>
        <V cls="flex-row"><Btn variant="ghost" size="sm" onPress={onBack}><I as={ChevronLeft} size={16} /> Latest results</Btn></V>
        <T cls="mt-2 font-mono text-[10px] uppercase tracking-widest text-primary">Result</T>
        <T h cls="mt-1 font-display text-3xl italic tracking-tight">{result.test_name}</T>
      </PageLogoRow>
      <V cls="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <V cls="flex-row items-end justify-between gap-3">
          <T cls="font-heading text-4xl font-semibold">{result.value}<T cls="text-base font-normal text-muted-foreground"> {result.unit}</T></T>
          <V cls={`rounded-full px-3 py-1 ${flagStyle[result.flag]}`}><T cls="text-xs font-semibold uppercase">{result.flag}</T></V>
        </V>
        {pos !== null && (
          <V cls="mt-6">
            <V cls="relative h-3 rounded-full bg-background ring-1 ring-foreground/10">
              <V cls="absolute inset-y-0 left-1/4 right-1/4 rounded-full bg-foreground/15" />
              <View style={{ position: "absolute", top: "50%", left: `${pos}%`, width: 20, height: 20, marginLeft: -10, marginTop: -10, borderRadius: 10, backgroundColor: twColors.primary, borderWidth: 4, borderColor: twColors.card }} />
            </V>
            <V cls="mt-2 flex-row justify-between"><T cls="text-[11px] text-muted-foreground">Low</T><T cls="text-[11px] text-muted-foreground">Healthy range</T><T cls="text-[11px] text-muted-foreground">High</T></V>
          </V>
        )}
        <V cls="mt-6 grid grid-cols-2 gap-3 text-sm">
          <V cls="rounded-2xl bg-background p-3"><T cls="text-xs text-muted-foreground">Reference range</T><T cls="font-semibold">{result.reference_range || "Not given"} {result.reference_range ? result.unit : ""}</T></V>
          <V cls="rounded-2xl bg-background p-3"><T cls="text-xs text-muted-foreground">Test date</T><T cls="font-semibold">{result.taken_on}</T></V>
        </V>
      </V>
      <ResultTrend history={history} />
      <V cls="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <T cls="font-heading font-semibold">What this means</T>
        <T cls="mt-2 text-sm text-muted-foreground">{result.practitioner_note || "No note added yet."}</T>
      </V>
      <ClinicHomeButton onHome={onBack} />
    </V>
  );
}

function ProductDetail({ product, taken, onToggle, onBack }: { product: CareSupplement; taken: boolean; onToggle: () => void; onBack: () => void }) {
  const lines = product.ingredients.split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <V cls="space-y-5 p-6">
      <PageLogoRow>
        <V cls="flex-row"><Btn variant="ghost" size="sm" onPress={onBack}><I as={ChevronLeft} size={16} /> Feel Good Hub</Btn></V>
        <T h cls="mt-2 font-display italic">{product.name}</T>
      </PageLogoRow>
      <V cls="space-y-4">
        <T cls="font-heading font-semibold">How to take it</T>
        <T cls="text-sm">{[product.dose, product.timing].filter(Boolean).join(", ")}</T>
        <T cls="text-sm text-muted-foreground">{product.instructions || "Follow your practitioner’s instructions."}</T>
        <Btn onPress={onToggle} variant={taken ? "default" : "outline"} cls="min-h-12 w-full rounded-full" selected={taken}>{taken && <I as={Check} size={16} />}{taken ? "Taken today" : "Mark taken today"}</Btn>
      </V>
      {lines.length > 0 && (
        <V cls="border-t border-border pt-5">
          <T cls="text-xs font-semibold uppercase tracking-widest text-muted-foreground">What's in your {/pod/i.test(product.name) ? "pod" : "powder"}</T>
          <V cls="mt-3 divide-y divide-border rounded-2xl bg-card ring-1 ring-foreground/10">
            {lines.map((line, i) => {
              const [name, amount, desc] = line.split("|").map((x) => x.trim());
              return (
                <V key={i} cls="p-4">
                  <V cls="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><T cls="min-w-0 font-semibold text-sm">{name}</T>{amount ? <T cls="shrink-0 text-sm text-muted-foreground">{amount}</T> : <V />}</V>
                  {desc ? <T cls="mt-1 text-sm text-muted-foreground">{desc}</T> : null}
                </V>
              );
            })}
          </V>
        </V>
      )}
      {product.notes ? (
        <V cls="border-t border-border pt-5"><T cls="font-heading font-semibold">Practitioner note</T><T cls="mt-3 text-sm text-muted-foreground">{product.notes}</T></V>
      ) : null}
      <ClinicHomeButton onHome={onBack} />
    </V>
  );
}

function ResultSummary({ result, history, onOpen }: { result: CareResult; history: CareResult[]; onOpen: () => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <V cls="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <V cls="flex-row items-start justify-between gap-2">
        <V cls="min-w-0 flex-1"><T cls="font-heading text-base font-semibold">{result.test_name}</T><T cls="mt-1 text-xs text-muted-foreground">Reference: {result.reference_range} {result.unit}</T></V>
        <V cls={`rounded-full px-2 py-1 ${flagStyle[result.flag]}`}><T cls="text-[10px] uppercase">{result.flag}</T></V>
      </V>
      <T cls="mt-4 text-2xl font-semibold">{result.value} <T cls="text-sm font-normal">{result.unit}</T></T>
      <ResultTrend history={history} />
      <V cls="mt-4 border-t border-border pt-3">
        <V cls="flex-row min-h-11 items-center justify-between" onPress={() => setExpanded((v) => !v)}><T cls="text-sm font-semibold">What this means</T><I as={ChevronDown} cls="size-4 text-muted-foreground" /></V>
        {expanded && <T cls="pb-3 text-sm text-muted-foreground">{result.practitioner_note || "Your practitioner has not added an interpretation yet."}</T>}
      </V>
      <Btn variant="outline" cls="w-full rounded-full" onPress={onOpen}>View result details <I as={ChevronRight} size={16} /></Btn>
    </V>
  );
}

function ResultTrend({ history }: { history: CareResult[] }) {
  const points = [...history].sort((a, b) => a.taken_on.localeCompare(b.taken_on)).filter((r) => Number.isFinite(Number(r.value)));
  if (points.length < 2) return <T cls="mt-3 text-xs text-muted-foreground">One test recorded. Trends appear after your next test.</T>;
  const values = points.map((r) => Number(r.value)); const min = Math.min(...values); const span = Math.max(1, Math.max(...values) - min);
  const xy = points.map((r, i) => [20 + i * 260 / (points.length - 1), 75 - (Number(r.value) - min) / span * 55] as const);
  return (
    <V cls="mt-4">
      <Svg viewBox="0 0 300 95" width="100%" height={112} accessibilityLabel={`Result trend: ${points.map((r) => `${r.taken_on}: ${r.value}`).join(", ")}`}>
        <Polyline points={xy.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke={twColors.primary} strokeWidth={2} />
        {xy.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={4} fill={twColors.primary} />)}
      </Svg>
      <V cls="flex-row justify-between gap-2"><T cls="text-[10px] text-muted-foreground">{points[0]?.taken_on}</T><T cls="text-[10px] text-muted-foreground">{points[points.length - 1]?.taken_on}</T></V>
    </V>
  );
}

/** Web `components/ClinicHabitRow.tsx`. */
export function ClinicHabitRow({ habit, onToggle, onEdit, onDelete }: {
  habit: { id: string; title: string; done?: boolean };
  onToggle?: (done: boolean) => Promise<void> | void;
  onEdit?: (title: string) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(habit.title);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<void> | void) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "That didn't save. Please try again."); } finally { setBusy(false); }
  };
  if (editing) {
    return (
      <V cls="space-y-2 rounded-xl bg-background p-3 ring-1 ring-foreground/10">
        <Input accessibilityLabel="Habit name" value={title} maxLength={160} onChangeText={setTitle} editable={!busy} cls="bg-background" />
        <V cls="grid grid-cols-2 gap-2">
          <Btn variant="outline" disabled={busy} onPress={() => { setTitle(habit.title); setEditing(false); setError(""); }}>Cancel</Btn>
          <Btn disabled={busy || !title.trim()} onPress={() => { const parsed = customHabitTitle.safeParse(title); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Enter a habit."); return; } void run(async () => { await onEdit?.(parsed.data); setEditing(false); }); }}>{busy ? "Saving" : "Save"}</Btn>
        </V>
        {error ? <T cls="text-sm text-destructive">{error}</T> : null}
      </V>
    );
  }
  return (
    <V cls="space-y-1">
      <V cls="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        {onToggle
          ? <TickButton done={!!habit.done} onPress={() => void onToggle(!habit.done)}><T cls="min-w-0 flex-1 text-left">{habit.title}</T></TickButton>
          : <T cls="min-w-0 text-sm">{habit.title}</T>}
        <V cls="flex-row shrink-0 items-center gap-1">
          {onEdit && <Btn variant="outline" size="icon" accessibilityLabel={`Edit ${habit.title}`} disabled={busy} onPress={() => { setTitle(habit.title); setEditing(true); }} cls="size-8 rounded-lg text-muted-foreground"><I as={Pencil} cls="size-3.5" /></Btn>}
          {onDelete && <Btn variant="outline" size="icon" accessibilityLabel={`Delete ${habit.title}`} disabled={busy} onPress={() => Alert.alert("Delete habit", `Delete "${habit.title}"? Its ticks will be removed too.`, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: () => void run(onDelete) }])} cls="size-8 rounded-lg text-muted-foreground"><I as={Trash2} cls="size-3.5" /></Btn>}
        </V>
      </V>
      {error ? <T cls="text-sm text-destructive">{error}</T> : null}
    </V>
  );
}

/** Web `components/AddClinicHabit.tsx`. */
export function AddClinicHabit({ onAdd }: { onAdd: (title: string) => Promise<void> | void }) {
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return (
    <V cls="mt-4 space-y-2">
      <V cls="space-y-2"><T cls="text-xs font-semibold">Add a habit</T><Input value={title} maxLength={160} onChangeText={setTitle} placeholder="For example, stretch for 10 minutes" cls="bg-background" editable={!saving} /></V>
      <Btn variant="outline" cls="w-full" disabled={saving || !title.trim()} onPress={async () => {
        const parsed = customHabitTitle.safeParse(title);
        if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Enter a habit."); return; }
        setSaving(true); setError("");
        try { await onAdd(parsed.data); setTitle(""); } catch (e) { setError(e instanceof Error ? e.message : "Your habit could not be saved."); } finally { setSaving(false); }
      }}><I as={Plus} size={16} />{saving ? "Saving habit" : "Add habit"}</Btn>
      {error ? <T cls="text-sm text-destructive">{error}</T> : null}
    </V>
  );
}
