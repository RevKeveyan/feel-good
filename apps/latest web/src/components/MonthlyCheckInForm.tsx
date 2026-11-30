import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, ChevronLeft, LoaderCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageLogoRow } from "@/components/BrandLogo";
import { ClinicHomeButton } from "@/components/ClinicHomeButton";
import {
  MONTHLY_ADHERENCE_OPTIONS,
  MONTHLY_CHECK_IN_EMERGENCY_DISCLAIMER,
  MONTHLY_CHECK_IN_QUESTIONS,
  MONTHLY_CHECK_IN_SCORE_SCALES,
  MONTHLY_SUPPORT_OPTIONS,
  MONTHLY_SYMPTOM_AREAS,
  MONTHLY_SYMPTOM_CHANGE_OPTIONS,
  getMonthlyCheckInFlags,
  validateMonthlyCheckIn,
  type MonthlyCheckInResponses,
} from "@/lib/monthly-check-in";
import {
  getMyMonthlyCheckIns,
  saveMonthlyCheckInDraft,
  submitMonthlyCheckIn,
} from "@/lib/monthly-check-in.functions";
import { queryOptions } from "@tanstack/react-query";
import { formatCheckInDate } from "@/lib/clinic-availability";

export const monthlyCheckInsQuery = queryOptions({
  queryKey: ["clinic-monthly-check-ins"],
  queryFn: () => getMyMonthlyCheckIns(),
  staleTime: 0,
});

type Responses = Partial<MonthlyCheckInResponses>;

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonth(month: string) {
  return new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}

function ScoreInput({ name, value, onChange }: { name: keyof typeof MONTHLY_CHECK_IN_SCORE_SCALES; value?: number; onChange: (value: number) => void }) {
  const scale = MONTHLY_CHECK_IN_SCORE_SCALES[name];
  return (
    <fieldset className="space-y-3">
      <legend className="font-heading text-sm font-semibold">{MONTHLY_CHECK_IN_QUESTIONS[name]}</legend>
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-11" role="group" aria-label={`${name} score`}>
        {Array.from({ length: 11 }, (_, score) => (
          <button
            key={score}
            type="button"
            aria-pressed={value === score}
            onClick={() => onChange(score)}
            className={`h-11 rounded-xl text-sm font-semibold ring-1 transition ${value === score ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-foreground ring-foreground/10 hover:ring-primary/40"}`}
          >
            {score}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <span className="min-w-0">0, {scale.low}</span><span className="min-w-0 text-right">10, {scale.high}</span>
      </div>
    </fieldset>
  );
}

function ChoiceGroup({ label, options, value, onChange }: { label: string; options: readonly string[]; value?: string; onChange: (value: string) => void }) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-heading text-sm font-semibold">{label}</legend>
      <div className="grid gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`flex min-h-11 items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left text-sm ring-1 transition ${value === option ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10 hover:ring-primary/40"}`}
          >
            <span>{option}</span>{value === option && <Check className="size-4 shrink-0" />}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function TextArea({ label, value, onChange, required = false }: { label: string; value?: string; onChange: (value: string) => void; required?: boolean }) {
  return (
    <label className="block space-y-2">
      <span className="font-heading text-sm font-semibold">{label}{required && <span className="text-primary"> *</span>}</span>
      <textarea
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        maxLength={5000}
        className="min-h-28 w-full rounded-2xl bg-card px-4 py-3 text-base ring-1 ring-foreground/10 outline-none focus:ring-2 focus:ring-primary/40 sm:text-sm"
      />
    </label>
  );
}

function TrendCard({ title, values, higherIsBetter }: { title: string; values: number[]; higherIsBetter: boolean }) {
  const points = values.map((value, index) => {
    const x = values.length <= 1 ? 50 : (index / (values.length - 1)) * 100;
    return `${x},${40 - value * 3.5}`;
  }).join(" ");
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold">{title}</p>
        <p className="text-[10px] text-muted-foreground">{higherIsBetter ? "Higher is better" : "Lower is better"}</p>
      </div>
      {values.length === 0 ? <p className="mt-5 text-xs text-muted-foreground">No submitted scores yet.</p> : (
        <svg viewBox="0 0 100 42" className="mt-3 h-16 w-full text-primary" role="img" aria-label={`${title} history`} preserveAspectRatio="none">
          <line x1="0" y1="40" x2="100" y2="40" stroke="currentColor" strokeOpacity="0.15" strokeWidth="0.5" />
          {values.length > 1 ? <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke" /> : <circle cx="50" cy={40 - values[0]! * 3.5} r="2" fill="currentColor" />}
        </svg>
      )}
      <p className="mt-1 text-right font-display text-xl italic">{values.at(-1) ?? "-"}/10</p>
    </div>
  );
}

export function MonthlyCheckInForm() {
  const { data, refetch } = useSuspenseQuery(monthlyCheckInsQuery);
  const saveDraft = useServerFn(saveMonthlyCheckInDraft);
  const submit = useServerFn(submitMonthlyCheckIn);
  return <MonthlyCheckInFormView data={data} refetch={refetch} saveDraft={saveDraft} submit={submit} />;
}

export function MonthlyCheckInFormView({ data, refetch, saveDraft, submit, onReturn, onHome }: {
  data: Awaited<ReturnType<typeof getMyMonthlyCheckIns>>;
  refetch: () => Promise<unknown>;
  saveDraft: (input: { data: { reportingMonth: string; responses: Partial<MonthlyCheckInResponses> } }) => Promise<unknown>;
  submit: (input: { data: { reportingMonth: string; responses: Partial<MonthlyCheckInResponses> } }) => Promise<unknown>;
  onReturn?: () => void;
  onHome?: () => void;
}) {
  const [reportingMonth, setReportingMonth] = useState(currentMonth);
  const initial = data.records.find((record) => record.reporting_month === `${currentMonth()}-01`);
  const [responses, setResponses] = useState<Responses>((initial?.responses ?? {}) as Responses);
  const [submitted, setSubmitted] = useState(initial?.status === "submitted");
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const selectedRecord = data.records.find((record) => record.reporting_month === `${reportingMonth}-01`);

  const locked = !submitted && !data.availability.checkInOpen;

  const flags = useMemo(() => getMonthlyCheckInFlags(responses), [responses]);
  const submittedRecords = useMemo(() => data.records.filter((record) => record.status === "submitted"), [data.records]);

  useEffect(() => {
    if (!dirty || submitted || submitting || locked) return;
    const timer = window.setTimeout(async () => {
      setSaveState("saving");
      try {
        await saveDraft({ data: { reportingMonth, responses } });
        setDirty(false);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [dirty, reportingMonth, responses, saveDraft, submitted, submitting, locked]);

  function update<K extends keyof MonthlyCheckInResponses>(key: K, value: MonthlyCheckInResponses[K]) {
    setResponses((previous) => ({ ...previous, [key]: value }));
    setDirty(true);
    setSaveState("idle");
    setErrors([]);
  }

  function chooseMonth(month: string) {
    const record = data.records.find((item) => item.reporting_month === `${month}-01`);
    setReportingMonth(month);
    setResponses((record?.responses ?? {}) as Responses);
    setSubmitted(record?.status === "submitted");
    setDirty(false);
    setSaveState("idle");
    setErrors([]);
  }

  function toggleArea(area: string) {
    const existing = responses.changed_areas ?? [];
    const next = area === "No notable changes"
      ? existing.includes(area) ? [] : [area]
      : existing.includes(area) ? existing.filter((item) => item !== area) : [...existing.filter((item) => item !== "No notable changes"), area];
    update("changed_areas", next);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (locked || submitted) return;
    const validation = validateMonthlyCheckIn(responses);
    if (validation.length > 0) {
      setErrors(validation);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSubmitting(true);
    try {
      await submit({ data: { reportingMonth, responses } });
      setSubmitted(true);
      setDirty(false);
      await refetch();
      toast.success("Your monthly check-in has been sent for practitioner review.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to submit your check-in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background pb-2 text-foreground">
      <header className="mx-auto max-w-3xl px-6 pt-6 sm:px-8">
        <PageLogoRow><div>
          {onReturn ? <Button variant="ghost" onClick={onReturn}><ChevronLeft className="size-3" /> Return to main menu</Button> : <Link to="/app" className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"><ChevronLeft className="size-3" /> Return to main menu</Link>}
          <h1 className="mt-4 font-display text-3xl italic tracking-tight sm:text-4xl">Monthly Health Check-In</h1>
        </div></PageLogoRow>
        <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">A short monthly review to help us understand your progress, any changes in your health and where you may need additional support.</p>
      </header>

      <main className="mx-auto max-w-3xl px-6 sm:px-8">
        <section className="mt-8 grid gap-3 rounded-3xl bg-card p-5 ring-1 ring-foreground/10 sm:grid-cols-3">
          <label className="text-xs text-muted-foreground">Name<span className="mt-1 block font-semibold text-foreground">{data.displayName}</span></label>
          <p className="text-xs text-muted-foreground">Reporting month<span className="mt-1 block font-semibold text-foreground">{formatMonth(reportingMonth)}</span></p>
          <p className="text-xs text-muted-foreground">Completion date<span className="mt-1 block font-semibold text-foreground">{submitted && selectedRecord?.submitted_at ? new Intl.DateTimeFormat("en-AU").format(new Date(selectedRecord.submitted_at)) : new Intl.DateTimeFormat("en-AU").format(new Date())}</span></p>
        </section>

        {submitted && <div role="status" className="mt-5 rounded-2xl bg-secondary/45 p-4 text-sm">This check-in has been submitted and cannot be changed. Your practitioner can now review it.</div>}
        {locked && <div role="status" className="mt-5 rounded-2xl bg-card p-4 text-sm">{data.availability.nextCheckInDate ? `Your next check-in opens on ${formatCheckInDate(data.availability.nextCheckInDate)}.` : "Submit your intake form before completing a check-in."}</div>}
        {errors.length > 0 && <div role="alert" className="mt-5 rounded-2xl bg-primary/10 p-4 text-sm text-primary"><p className="font-semibold">Please complete the following:</p><ul className="mt-2 list-disc space-y-1 pl-5">{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}

        <form onSubmit={onSubmit} className="mt-8 space-y-10">
          <fieldset disabled={submitted || submitting || locked} className="space-y-10 disabled:opacity-80">
            <section className="space-y-5"><p className="font-mono text-[10px] uppercase tracking-widest text-primary">01, Overall wellbeing</p><ScoreInput name="overall_wellbeing" value={responses.overall_wellbeing} onChange={(value) => update("overall_wellbeing", value)} /></section>
            <section className="space-y-6"><div><p className="font-mono text-[10px] uppercase tracking-widest text-primary">02, Your health markers</p><p className="mt-2 text-sm text-muted-foreground">{MONTHLY_CHECK_IN_QUESTIONS.health_markers}</p></div><ScoreInput name="energy" value={responses.energy} onChange={(value) => update("energy", value)} /><ScoreInput name="sleep_quality" value={responses.sleep_quality} onChange={(value) => update("sleep_quality", value)} /><ScoreInput name="stress" value={responses.stress} onChange={(value) => update("stress", value)} /></section>
            <section className="space-y-6"><p className="font-mono text-[10px] uppercase tracking-widest text-primary">03, Symptoms and progress</p><ChoiceGroup label={MONTHLY_CHECK_IN_QUESTIONS.symptom_change} options={MONTHLY_SYMPTOM_CHANGE_OPTIONS} value={responses.symptom_change} onChange={(value) => update("symptom_change", value as MonthlyCheckInResponses["symptom_change"])} /><fieldset><legend className="font-heading text-sm font-semibold">{MONTHLY_CHECK_IN_QUESTIONS.changed_areas}</legend><div className="mt-3 grid gap-2 sm:grid-cols-2">{MONTHLY_SYMPTOM_AREAS.map((area) => <button key={area} type="button" aria-pressed={responses.changed_areas?.includes(area)} onClick={() => toggleArea(area)} className={`min-h-11 rounded-2xl px-4 py-3 text-left text-sm ring-1 ${responses.changed_areas?.includes(area) ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10"}`}>{area}</button>)}</div></fieldset><TextArea label={MONTHLY_CHECK_IN_QUESTIONS.symptom_details} value={responses.symptom_details} onChange={(value) => update("symptom_details", value)} /></section>
            <section className="space-y-6"><p className="font-mono text-[10px] uppercase tracking-widest text-primary">04, Your treatment plan</p><ChoiceGroup label={MONTHLY_CHECK_IN_QUESTIONS.adherence} options={MONTHLY_ADHERENCE_OPTIONS} value={responses.adherence} onChange={(value) => update("adherence", value as MonthlyCheckInResponses["adherence"])} /><div className="rounded-3xl bg-muted/45 p-5"><p className="text-sm font-semibold">{MONTHLY_CHECK_IN_QUESTIONS.medication_changes_and_unwanted_effects}</p><div className="mt-5 space-y-6"><ChoiceGroup label="Have you started, stopped or changed any medications or supplements?" options={["yes", "no"]} value={responses.medication_changes} onChange={(value) => update("medication_changes", value as "yes" | "no")} />{responses.medication_changes === "yes" && <TextArea label="Tell us what started, stopped or changed." value={responses.medication_change_details} onChange={(value) => update("medication_change_details", value)} required />}<ChoiceGroup label="Have you experienced any unwanted effects?" options={["yes", "no"]} value={responses.unwanted_effects} onChange={(value) => update("unwanted_effects", value as "yes" | "no")} />{responses.unwanted_effects === "yes" && <TextArea label="Tell us what you have noticed." value={responses.unwanted_effect_details} onChange={(value) => update("unwanted_effect_details", value)} required />}</div></div></section>
            <section className="space-y-6"><p className="font-mono text-[10px] uppercase tracking-widest text-primary">05, Reflection and support</p><TextArea label={MONTHLY_CHECK_IN_QUESTIONS.biggest_win} value={responses.biggest_win} onChange={(value) => update("biggest_win", value)} required /><TextArea label={MONTHLY_CHECK_IN_QUESTIONS.concerns} value={responses.concerns} onChange={(value) => update("concerns", value)} required /><ChoiceGroup label={MONTHLY_CHECK_IN_QUESTIONS.support_request} options={MONTHLY_SUPPORT_OPTIONS} value={responses.support_request} onChange={(value) => update("support_request", value as MonthlyCheckInResponses["support_request"])} /></section>
          </fieldset>

          <div className="rounded-2xl bg-primary/10 p-4 text-sm leading-6 text-primary"><strong>Important:</strong> This form is for routine monitoring and is not monitored for emergencies. Seek urgent medical care for severe or rapidly worsening symptoms.</div>
          {flags.length > 0 && !submitted && <p className="text-xs text-muted-foreground">Your practitioner will be asked to review the changes and support requests you shared.</p>}
          {!submitted && !locked && <div className="flex flex-col items-center gap-3"><Button type="submit" disabled={submitting} className="h-12 w-full rounded-full sm:w-auto sm:px-10">{submitting ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}{submitting ? "Submitting" : "Submit monthly check-in"}</Button><p role="status" className="text-xs text-muted-foreground">{saveState === "saving" ? "Saving draft" : saveState === "saved" ? "Draft saved" : saveState === "error" ? "Draft could not be saved. Try again or submit." : "Your answers save as you go."}</p></div>}
        </form>

        <section className="mt-14"><h2 className="font-display text-2xl italic">Your progress</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{(["overall_wellbeing", "energy", "sleep_quality", "stress"] as const).map((key) => { const records = [...submittedRecords].reverse(); return <TrendCard key={key} title={key === "overall_wellbeing" ? "Overall wellbeing" : key === "sleep_quality" ? "Sleep quality" : key.charAt(0).toUpperCase() + key.slice(1)} values={records.map((record) => Number((record.responses as Responses)[key])).filter(Number.isFinite)} higherIsBetter={MONTHLY_CHECK_IN_SCORE_SCALES[key].higherIsBetter} />; })}</div></section>
        <section className="mt-8"><h2 className="font-display text-2xl italic">Check-in history</h2>{submittedRecords.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Your submitted check-ins will appear here.</p> : <div className="mt-4 space-y-3">{submittedRecords.map((record) => { const answers = record.responses as Responses; return <button type="button" key={record.id} onClick={() => chooseMonth(record.reporting_month.slice(0, 7))} className="flex w-full items-center justify-between gap-4 rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/10"><span><span className="block text-sm font-semibold">{formatMonth(record.reporting_month.slice(0, 7))}</span><span className="mt-1 block text-xs text-muted-foreground">Wellbeing {String(answers.overall_wellbeing ?? "-")}/10, energy {String(answers.energy ?? "-")}/10, stress {String(answers.stress ?? "-")}/10</span></span><span className="text-xs text-primary">View</span></button>; })}</div>}</section>
      </main>
      <ClinicHomeButton onHome={onHome} className="mx-auto mt-4 max-w-3xl px-6 sm:px-8" />
    </div>
  );
}
