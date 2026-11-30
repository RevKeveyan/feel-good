import { PersonalGreeting } from "@/components/PersonalGreeting";
import { Activity, BedDouble, Footprints, HeartPulse } from "lucide-react";
import { PageLogoRow } from "@/components/BrandLogo";
import { ClinicHomeButton } from "@/components/ClinicHomeButton";

/** Fictional, local-only wearable data to show what synced device data will look like. */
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

function SleepQuality() {
  return <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div className="min-w-0"><h2 className="font-heading font-semibold">Sleep quality</h2><p className="text-xs text-muted-foreground">Last night, 10:48pm to 6:24am</p></div><div className="text-right"><p className="font-heading text-2xl font-semibold">84</p><p className="text-[11px] font-semibold text-primary">Good</p></div></div>
    <div className="mt-4 flex h-3 overflow-hidden rounded-full">{STAGES.map((st) => <div key={st.label} className={st.cls} style={{ width: `${st.pct}%` }} />)}</div>
    <ul className="mt-4 space-y-3">{STAGES.map((st) => <li key={st.label} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"><span className={`size-3 rounded-full ${st.cls}`} /><div className="min-w-0"><p className="text-sm font-semibold">{st.label}</p><p className="text-xs text-muted-foreground">{st.note}</p></div><p className="text-sm">{st.time}</p></li>)}</ul>
    <div className="mt-5 border-t border-border pt-4"><h3 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Quality this week</h3>
      <div className="mt-3 grid grid-cols-7 gap-2">{QUALITY.map((q, i) => <div key={DAYS[i]} className="flex flex-col items-center gap-1"><span className={`flex size-9 items-center justify-center rounded-full text-[11px] font-semibold ${band(q).cls} ${q >= 70 ? "text-primary-foreground" : "text-foreground"}`}>{q}</span><span className="text-[10px] font-semibold">{DAYS[i]}</span></div>)}</div>
      <div className="mt-4 grid grid-cols-2 gap-2">{BANDS.map((b, i) => <div key={b.label} className="flex items-center gap-2 text-xs"><span className={`size-3 shrink-0 rounded-full ${b.cls}`} /><span><span className="font-semibold">{b.label}</span> <span className="text-muted-foreground">{i === 0 ? "85 to 100" : `${b.min} to ${BANDS[i - 1]!.min - 1}`}</span></span></div>)}</div>
    </div>
  </section>;
}
const STEPS = [6200, 8400, 5100, 9800, 7300, 11200, 6900];

function Bars({ values, max, label }: { values: number[]; max: number; label: (v: number) => string }) {
  return <div className="mt-3 grid grid-cols-7 items-end gap-2">{values.map((v, i) => (
    <div key={DAYS[i]} className="flex flex-col items-center gap-1">
      <span className="text-[10px] text-muted-foreground">{label(v)}</span>
      <div className="flex h-24 w-full items-end rounded-lg bg-background"><div className="w-full rounded-lg bg-primary" style={{ height: `${(v / max) * 100}%` }} /></div>
      <span className="text-[10px] font-semibold">{DAYS[i]}</span>
    </div>))}</div>;
}

export function WearablesPreview({ onHome }: { onHome?: () => void }) {
  const stats = [
    { icon: <BedDouble className="size-4" />, label: "Sleep", value: "7h 36m", note: "Score 84" },
    { icon: <HeartPulse className="size-4" />, label: "Resting heart rate", value: "58 bpm", note: "Down 3 this week" },
    { icon: <Activity className="size-4" />, label: "Heart rate variability", value: "46 ms", note: "Steady" },
    { icon: <Footprints className="size-4" />, label: "Steps", value: "6,900", note: "Goal 5,000" },
  ];
  return (
    <div className="space-y-5 p-6">
      <header><PageLogoRow><div><p className="font-mono text-[10px] uppercase tracking-widest text-primary">Your Daily Good Data</p><PersonalGreeting heading name="Suzzi Hartery" /></div></PageLogoRow>
        <p className="mt-3 text-sm text-muted-foreground">Sleep, heart and activity data from your devices, shared with your practitioner and assessed at check-ins.</p>
        <p className="mt-2 rounded-xl bg-card px-3 py-2 text-xs ring-1 ring-foreground/10">Preview with example data only.</p></header>
      <div className="grid grid-cols-2 gap-3">{stats.map((s) => <div key={s.label} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
        <span className="flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">{s.icon}</span>
        <p className="mt-3 text-xs text-muted-foreground">{s.label}</p><p className="font-heading text-lg font-semibold">{s.value}</p><p className="text-[11px] text-muted-foreground">{s.note}</p></div>)}</div>
      <SleepQuality />
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10"><h2 className="font-heading font-semibold">Sleep hours this week</h2><Bars values={SLEEP} max={9} label={(v) => `${v}h`} /></section>
      <section className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10"><h2 className="font-heading font-semibold">Steps this week</h2><Bars values={STEPS} max={12000} label={(v) => `${Math.round(v / 100) / 10}k`} /></section>
      <ClinicHomeButton onHome={onHome} />
    </div>
  );
}
