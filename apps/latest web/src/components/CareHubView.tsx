import { ClinicHabitRow } from "@/components/ClinicHabitRow";
import { useState, type ReactNode } from "react";
import { Activity, BookOpen, ShoppingBag, CalendarClock, Check, ChevronLeft, ChevronRight, FlaskConical, Pill, Target } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PageLogoRow } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { ContactUsCard } from "@/components/ContactUsCard";
import { ClinicHomeButton } from "@/components/ClinicHomeButton";
import { AddClinicHabit } from "@/components/AddClinicHabit";
import { PersonalGreeting } from "@/components/PersonalGreeting";
import { adherencePercent, type CareHubData, latestResults, type CareResult, type CareSupplement } from "@/lib/care-hub";

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
      <div className="flex items-center gap-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">{icon}</span>
        <h2 className="font-heading text-lg font-semibold">{title}</h2>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const flagStyle = { low: "bg-foreground text-background", normal: "bg-muted text-foreground", high: "bg-primary text-primary-foreground" } as const;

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
  const input = "min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-base sm:text-sm";

  if (product) return <ProductDetail product={product} taken={data.takenToday.includes(product.id)} onToggle={() => onToggleDose(product.id, !data.takenToday.includes(product.id))} onBack={() => setProduct(null)} />;
  if (open) return <ResultDetail result={open} history={data.results.filter((r) => r.test_name === open.test_name)} onBack={() => setOpen(null)} />;
  if (showResults) return <div className="space-y-5 p-6"><PageLogoRow><div><Button variant="ghost" size="sm" onClick={() => setShowResults(false)}><ChevronLeft /> Feel Good Hub</Button><h1 className="mt-2 font-display italic">Latest results</h1></div></PageLogoRow><p className="text-xs text-muted-foreground">Test date: {latestResults(data.results)[0]?.taken_on}</p><div className="space-y-3">{latestResults(data.results).map((r) => <ResultSummary key={r.id} result={r} history={data.results.filter((x) => x.test_name === r.test_name)} onOpen={() => setOpen(r)} />)}</div><ClinicHomeButton onHome={() => setShowResults(false)} /></div>;
  return (
    <div className="space-y-5 p-6">
      <header>
        <PageLogoRow>
          <div>
            {headerStart && <div className="mb-3">{headerStart}</div>}
            <p className="font-mono text-[10px] uppercase tracking-widest text-primary">Feel Good Health Hub</p>
            <PersonalGreeting heading name={displayName} />
          </div>
        </PageLogoRow>
        <p className="mt-3 text-sm text-muted-foreground">Your treatment plan, daily habits, pods, powders and latest results.</p>
      </header>

      {onOpenDailyData ? <Button variant="outline" className="min-h-12 w-full rounded-2xl bg-card" onClick={onOpenDailyData}><Activity className="size-4 text-primary" /> Your Daily Good Data</Button> : <Button asChild variant="outline" className="min-h-12 w-full rounded-2xl bg-card"><Link to="/settings"><Activity className="size-4 text-primary" /> Your Daily Good Data</Link></Button>}

      <Section icon={<Target className="size-4" />} title="Treatment plan">
        {data.plan ? <>
          <p className="font-semibold">{data.plan.title} <span className="text-xs font-normal text-muted-foreground">Version {data.plan.version}</span></p>
          {data.plan.summary && <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{data.plan.summary}</p>}
          {data.plan.goals.length > 0 && <div className="mt-4 space-y-2"><p className="text-xs text-muted-foreground">Today’s habits · {data.habitsToday.length} of {data.plan.goals.length} complete</p>{data.plan.goals.map((g, i) => <Button key={i} variant="outline" aria-pressed={data.habitsToday.includes(i)} onClick={() => onToggleHabit(i, !data.habitsToday.includes(i))} className={`h-auto min-h-12 w-full justify-start whitespace-normal rounded-xl text-left ${data.habitsToday.includes(i) ? "bg-primary text-primary-foreground" : "bg-background"}`}><span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-current">{data.habitsToday.includes(i) && <Check />}</span>{g}</Button>)}</div>}
        </> : <p className="text-sm text-muted-foreground">Your practitioner will share your plan here after your review.</p>}
        {(data.customHabits?.length ?? 0) > 0 && <div className="mt-4 space-y-2"><h3 className="text-xs font-semibold">Additional habits</h3>{data.customHabits?.map((habit) => <ClinicHabitRow key={habit.id} habit={habit} onToggle={(done) => onToggleCustomHabit?.(habit.id, done)} {...(onEditHabit ? { onEdit: (t: string) => onEditHabit(habit.id, t) } : {})} {...(onDeleteHabit ? { onDelete: () => onDeleteHabit(habit.id) } : {})} />)}</div>}
        {onAddHabit && <AddClinicHabit onAdd={onAddHabit} />}
      </Section>

      <Section icon={<Pill className="size-4" />} title="Today's pods and powders">
        {data.supplements.length === 0 ? <p className="text-sm text-muted-foreground">No pods or powders in your plan yet.</p> : <>
          <p className="mb-3 text-xs text-muted-foreground">Last 7 days: <span className="font-semibold text-foreground">{pct}%</span> taken</p>
          <div className="space-y-2">
            <h3 className="font-heading text-sm font-semibold">Today’s tick-off</h3>
            {data.supplements.map((s) => {
              const taken = data.takenToday.includes(s.id);
              return <Button key={s.id} variant="outline" aria-label={`${taken ? "Undo" : "Mark"} ${s.name} taken`} aria-pressed={taken} onClick={() => onToggleDose(s.id, !taken)} className={`h-auto min-h-12 w-full justify-start whitespace-normal rounded-xl text-left ${taken ? "bg-primary text-primary-foreground" : "bg-background"}`}><span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-current">{taken && <Check className="size-4" />}</span><span className="min-w-0 flex-1"><span className="block">{s.name}</span><span className="block text-xs font-normal">{taken ? "Taken today" : "Not taken yet"}</span></span></Button>;
            })}
          </div>
          <div className="mt-5 space-y-2 border-t border-border pt-4">{data.supplements.map((s) => <Button key={s.id} variant="outline" onClick={() => setProduct(s)} aria-label={`${s.name} prescription and ingredient details`} className="h-auto min-h-20 w-full justify-between whitespace-normal rounded-xl bg-background p-4 text-left hover:bg-secondary hover:text-secondary-foreground"><span className="min-w-0"><span className="block font-semibold">{s.name}</span><span className="mt-1 block text-xs font-normal text-muted-foreground">{[s.dose, s.timing].filter(Boolean).join(", ")}</span><span className="mt-2 block text-xs font-normal text-primary">Prescription & ingredients</span></span><ChevronRight className="shrink-0" /></Button>)}</div>
        </>}
      </Section>

      <Section icon={<FlaskConical className="size-4" />} title="Results">
        {data.results.length === 0 ? <p className="text-sm text-muted-foreground">Results appear once your practitioner adds them.</p> : <Button onClick={() => setShowResults(true)} className="min-h-12 w-full rounded-full">View latest results <ChevronRight /></Button>}

      </Section>

      <Section icon={<CalendarClock className="size-4" />} title="Appointments">
        {data.appointments.length > 0 && <div className="mb-4 space-y-2">{data.appointments.map((a) => <div key={a.id} className="flex items-start justify-between gap-3 rounded-2xl bg-background p-3 ring-1 ring-foreground/10"><div className="min-w-0"><p className="text-sm font-semibold">{a.preferred_time}</p>{a.reason && <p className="text-xs text-muted-foreground">{a.reason}</p>}{a.practitioner_note && <p className="mt-1 text-xs">{a.practitioner_note}</p>}</div><span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase">{a.status}</span></div>)}</div>}
        <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); if (!when.trim()) return; await onRequestAppointment(when.trim(), reason.trim()); setWhen(""); setReason(""); }}>
          <input aria-label="Preferred time" placeholder="Preferred day and time" value={when} onChange={(e) => setWhen(e.target.value)} className={input} maxLength={120} />
          <input aria-label="Reason" placeholder="What would you like to discuss?" value={reason} onChange={(e) => setReason(e.target.value)} className={input} maxLength={300} />
          <Button type="submit" className="min-h-11 w-full rounded-full" disabled={!when.trim()}>Request appointment</Button>
        </form>
      </Section>

      <div className="grid grid-cols-2 gap-3"><Button asChild variant="outline" className="h-24 rounded-lg"><a href="https://www.thefeelgoodsociety.com.au/store" target="_blank" rel="noopener noreferrer" className="flex-col"><ShoppingBag className="size-5" />Shop</a></Button>{onOpenLibrary ? <Button variant="outline" onClick={onOpenLibrary} className="h-24 flex-col rounded-lg"><BookOpen className="size-5" />Library</Button> : <Button asChild variant="outline" className="h-24 rounded-lg"><Link to="/clinic/library" className="flex-col"><BookOpen className="size-5" />Library</Link></Button>}</div>

      <section className="rounded-3xl bg-foreground p-5 text-background">
        <p className="text-xs font-semibold uppercase tracking-widest text-background/70">55-day Challenge</p>
        <p className="mt-2 text-sm">Build daily habits and win prizes.</p>
        {onJoinChallenge ? <Button className="mt-4 min-h-12 w-full rounded-full" onClick={onJoinChallenge}>Join the challenge <ChevronRight /></Button> : <Button asChild className="mt-4 min-h-12 w-full rounded-full"><Link to="/app">Join the challenge <ChevronRight /></Link></Button>}
      </section>
      <ContactUsCard className="pt-2" />
    </div>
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
    <div className="space-y-5 p-6">
      <header><PageLogoRow><div>
        <Button variant="ghost" size="sm" onClick={onBack}><ChevronLeft /> Latest results</Button>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-primary">Result</p>
        <h1 className="mt-1 font-display text-3xl italic tracking-tight">{result.test_name}</h1>
      </div></PageLogoRow></header>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <div className="flex items-end justify-between gap-3">
          <p className="font-heading text-4xl font-semibold">{result.value}<span className="ml-1 text-base font-normal text-muted-foreground">{result.unit}</span></p>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${flagStyle[result.flag]}`}>{result.flag}</span>
        </div>
        {pos !== null && <div className="mt-6">
          <div className="relative h-3 rounded-full bg-background ring-1 ring-foreground/10">
            <div className="absolute inset-y-0 left-1/4 right-1/4 rounded-full bg-foreground/15" />
            <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-4 ring-card" style={{ left: `${pos}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-muted-foreground"><span>Low</span><span>Healthy range</span><span>High</span></div>
        </div>}
        <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-background p-3"><dt className="text-xs text-muted-foreground">Reference range</dt><dd className="font-semibold">{result.reference_range || "Not given"} {result.reference_range && result.unit}</dd></div>
          <div className="rounded-2xl bg-background p-3"><dt className="text-xs text-muted-foreground">Test date</dt><dd className="font-semibold">{result.taken_on}</dd></div>
        </dl>
      </section>
      <ResultTrend history={history} />
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="font-heading font-semibold">What this means</h2>
        <p className="mt-2 text-sm text-muted-foreground">{result.practitioner_note || "No note added yet."}</p>
      </section>
      <ClinicHomeButton onHome={onBack} />
    </div>
  );
}

function ProductDetail({ product, taken, onToggle, onBack }: { product: CareSupplement; taken: boolean; onToggle: () => void; onBack: () => void }) {
  return <div className="space-y-5 p-6"><PageLogoRow><div><Button variant="ghost" size="sm" onClick={onBack}><ChevronLeft /> Feel Good Hub</Button><h1 className="mt-2 font-display italic">{product.name}</h1></div></PageLogoRow>
    <section className="space-y-4"><h2 className="font-heading font-semibold">How to take it</h2><p className="text-sm">{[product.dose, product.timing].filter(Boolean).join(", ")}</p><p className="whitespace-pre-line text-sm text-muted-foreground">{product.instructions || "Follow your practitioner’s instructions."}</p><Button onClick={onToggle} variant={taken ? "default" : "outline"} className="min-h-12 w-full rounded-full" aria-pressed={taken}>{taken && <Check />}{taken ? "Taken today" : "Mark taken today"}</Button></section>
    {product.ingredients.trim() && <section className="border-t border-border pt-5"><h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">What's in your {/pod/i.test(product.name) ? "pod" : "powder"}</h2><ul className="mt-3 divide-y divide-border rounded-2xl bg-card ring-1 ring-foreground/10">{product.ingredients.split("\n").map((l) => l.trim()).filter(Boolean).map((line, i) => { const [name, amount, desc] = line.split("|").map((x) => x.trim()); return <li key={i} className="p-4"><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3"><p className="min-w-0 font-semibold text-sm">{name}</p>{amount && <p className="shrink-0 text-sm text-muted-foreground">{amount}</p>}</div>{desc && <p className="mt-1 text-sm text-muted-foreground">{desc}</p>}</li>; })}</ul></section>}
    {product.notes && <section className="border-t border-border pt-5"><h2 className="font-heading font-semibold">Practitioner note</h2><p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{product.notes}</p></section>}
    <ClinicHomeButton onHome={onBack} />
  </div>;
}

function ResultSummary({ result, history, onOpen }: { result: CareResult; history: CareResult[]; onOpen: () => void }) {
  return <section className="rounded-xl bg-card p-5 ring-1 ring-foreground/10"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h2 className="break-words font-heading text-base font-semibold">{result.test_name}</h2><p className="mt-1 text-xs text-muted-foreground">Reference: {result.reference_range} {result.unit}</p></div><span className={`rounded-full px-2 py-1 text-[10px] uppercase ${flagStyle[result.flag]}`}>{result.flag}</span></div><p className="mt-4 text-2xl font-semibold">{result.value} <span className="text-sm font-normal">{result.unit}</span></p><ResultTrend history={history} /><details className="mt-4 border-t border-border pt-3"><summary className="min-h-11 cursor-pointer text-sm font-semibold">What this means</summary><p className="pb-3 text-sm text-muted-foreground">{result.practitioner_note || "Your practitioner has not added an interpretation yet."}</p></details><Button variant="outline" className="w-full rounded-full" onClick={onOpen}>View result details <ChevronRight /></Button></section>;
}

function ResultTrend({ history }: { history: CareResult[] }) {
  const points = [...history].sort((a, b) => a.taken_on.localeCompare(b.taken_on)).filter((r) => Number.isFinite(Number(r.value)));
  if (points.length < 2) return <p className="mt-3 text-xs text-muted-foreground">One test recorded. Trends appear after your next test.</p>;
  const values = points.map((r) => Number(r.value)); const min = Math.min(...values); const span = Math.max(1, Math.max(...values) - min);
  const xy = points.map((r, i) => `${20 + i * 260 / (points.length - 1)},${75 - (Number(r.value) - min) / span * 55}`);
  return <div className="mt-4"><svg viewBox="0 0 300 95" role="img" aria-label={`Result trend: ${points.map((r) => `${r.taken_on}: ${r.value}`).join(", ")}`} className="h-28 w-full text-primary"><polyline points={xy.join(" ")} fill="none" stroke="currentColor" strokeWidth="2" />{xy.map((p, i) => { const [x, y] = p.split(","); return <circle key={i} cx={x} cy={y} r="4" fill="currentColor" />; })}</svg><div className="flex justify-between gap-2 text-[10px] text-muted-foreground"><span>{points[0]?.taken_on}</span><span>{points.at(-1)?.taken_on}</span></div></div>;
}
