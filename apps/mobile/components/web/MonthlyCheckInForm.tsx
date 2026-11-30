import { useEffect, useMemo, useState } from "react";
import type { ScrollRef } from "@/components/web/common";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { router } from "expo-router";
import { Btn, Field, I, PageLogoRow, T, V } from "@/components/tw";
import { ClinicHomeButton } from "@/components/web/common";
import { Check, ChevronLeft, LoaderCircle, Send } from "@/components/ui/icons";
import {
  MONTHLY_ADHERENCE_OPTIONS, MONTHLY_CHECK_IN_QUESTIONS, MONTHLY_CHECK_IN_SCORE_SCALES, MONTHLY_SUPPORT_OPTIONS,
  MONTHLY_SYMPTOM_AREAS, MONTHLY_SYMPTOM_CHANGE_OPTIONS, getMonthlyCheckInFlags, validateMonthlyCheckIn, type MonthlyCheckInResponses,
} from "@/lib/clinic/monthly-check-in";
import { formatCheckInDate } from "@/lib/clinic/clinic-availability";
import type { MyMonthlyCheckIns } from "@/lib/clinic/api";
import { notify } from "@/lib/notify";
import { twColors } from "@/lib/tw";

type Responses = Partial<MonthlyCheckInResponses>;

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}
function formatMonth(month: string) {
  return new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}

function ScoreInput({ name, value, onChange, disabled }: { name: keyof typeof MONTHLY_CHECK_IN_SCORE_SCALES; value?: number; onChange: (value: number) => void; disabled?: boolean }) {
  const scale = MONTHLY_CHECK_IN_SCORE_SCALES[name];
  return (
    <V cls="space-y-3">
      <T cls="font-heading text-sm font-semibold">{MONTHLY_CHECK_IN_QUESTIONS[name]}</T>
      <V cls="grid grid-cols-6 gap-2">
        {Array.from({ length: 11 }, (_, score) => (
          <V key={score} disabled={disabled} selected={value === score} onPress={() => onChange(score)} cls={`h-11 items-center justify-center rounded-xl text-sm font-semibold ring-1 ${value === score ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-foreground ring-foreground/10"}`}>{String(score)}</V>
        ))}
      </V>
      <V cls="grid grid-cols-2 gap-2"><T cls="min-w-0 text-xs text-muted-foreground">0, {scale.low}</T><T cls="min-w-0 text-right text-xs text-muted-foreground">10, {scale.high}</T></V>
    </V>
  );
}

function ChoiceGroup({ label, options, value, onChange, disabled }: { label: string; options: readonly string[]; value?: string; onChange: (value: string) => void; disabled?: boolean }) {
  return (
    <V cls="space-y-3">
      <T cls="font-heading text-sm font-semibold">{label}</T>
      <V cls="grid gap-2">
        {options.map((option) => (
          <V key={option} disabled={disabled} selected={value === option} onPress={() => onChange(option)} cls={`flex-row min-h-11 items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ${value === option ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10"}`}>
            <T cls="flex-1">{option}</T>{value === option && <I as={Check} cls="size-4 shrink-0" />}
          </V>
        ))}
      </V>
    </V>
  );
}

function TextArea({ label, value, onChange, required = false, disabled }: { label: string; value?: string; onChange: (value: string) => void; required?: boolean; disabled?: boolean }) {
  return (
    <V cls="space-y-2">
      <T cls="font-heading text-sm font-semibold">{label}{required && <T cls="text-primary"> *</T>}</T>
      <Field multiline editable={!disabled} value={value ?? ""} onChangeText={onChange} maxLength={5000} cls="min-h-28 w-full rounded-2xl bg-card px-4 py-3 text-base ring-1 ring-foreground/10" />
    </V>
  );
}

function TrendCard({ title, values, higherIsBetter }: { title: string; values: number[]; higherIsBetter: boolean }) {
  const points = values.map((value, index) => `${values.length <= 1 ? 50 : (index / (values.length - 1)) * 100},${40 - value * 3.5}`).join(" ");
  return (
    <V cls="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <V cls="flex-row items-center justify-between gap-2">
        <T cls="text-xs font-semibold">{title}</T>
        <T cls="text-[10px] text-muted-foreground">{higherIsBetter ? "Higher is better" : "Lower is better"}</T>
      </V>
      {values.length === 0 ? <T cls="mt-5 text-xs text-muted-foreground">No submitted scores yet.</T> : (
        <V cls="mt-3 h-16 w-full">
          <Svg viewBox="0 0 100 42" width="100%" height={64} preserveAspectRatio="none">
            <Line x1={0} y1={40} x2={100} y2={40} stroke={twColors.primary} strokeOpacity={0.15} strokeWidth={0.5} />
            {values.length > 1
              ? <Polyline points={points} fill="none" stroke={twColors.primary} strokeWidth={1.8} vectorEffect="non-scaling-stroke" />
              : <Circle cx={50} cy={40 - values[0]! * 3.5} r={2} fill={twColors.primary} />}
          </Svg>
        </V>
      )}
      <T cls="mt-1 text-right font-display text-xl italic">{values[values.length - 1] ?? "-"}/10</T>
    </V>
  );
}

function Eyebrow({ children }: { children: string }) {
  return <T cls="font-mono text-[10px] uppercase tracking-widest text-primary">{children}</T>;
}

/** Web `MonthlyCheckInFormView`. */
export function MonthlyCheckInFormView({ data, refetch, saveDraft, submit, onReturn, onHome, scrollRef }: {
  data: MyMonthlyCheckIns;
  refetch: () => Promise<unknown>;
  saveDraft: (input: { reportingMonth: string; responses: Responses }) => Promise<unknown>;
  submit: (input: { reportingMonth: string; responses: Responses }) => Promise<unknown>;
  onReturn?: () => void;
  onHome?: () => void;
  scrollRef?: ScrollRef;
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
  const disabled = submitted || submitting || locked;
  const flags = useMemo(() => getMonthlyCheckInFlags(responses), [responses]);
  const submittedRecords = useMemo(() => data.records.filter((record) => record.status === "submitted"), [data.records]);

  useEffect(() => {
    if (!dirty || submitted || submitting || locked) return;
    const timer = setTimeout(async () => {
      setSaveState("saving");
      try { await saveDraft({ reportingMonth, responses }); setDirty(false); setSaveState("saved"); }
      catch { setSaveState("error"); }
    }, 800);
    return () => clearTimeout(timer);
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
    scrollRef?.current?.scrollTo({ y: 0, animated: true });
  }

  function toggleArea(area: string) {
    const existing = responses.changed_areas ?? [];
    const next = area === "No notable changes"
      ? existing.includes(area) ? [] : [area]
      : existing.includes(area) ? existing.filter((item) => item !== area) : [...existing.filter((item) => item !== "No notable changes"), area];
    update("changed_areas", next);
  }

  async function onSubmit() {
    if (locked || submitted) return;
    const validation = validateMonthlyCheckIn(responses);
    if (validation.length > 0) { setErrors(validation); scrollRef?.current?.scrollTo({ y: 0, animated: true }); return; }
    setSubmitting(true);
    try {
      await submit({ reportingMonth, responses });
      setSubmitted(true);
      setDirty(false);
      await refetch();
      notify.success("Your monthly check-in has been sent for practitioner review.");
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Unable to submit your check-in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <V cls="pb-2">
      <V cls="px-6 pt-6">
        <PageLogoRow>
          {onReturn
            ? <V cls="flex-row"><Btn variant="ghost" onPress={onReturn}><I as={ChevronLeft} cls="size-3" /> Return to main menu</Btn></V>
            : <V cls="flex-row items-center gap-1" onPress={() => router.push("/(app)/choose")}><I as={ChevronLeft} cls="size-3 text-muted-foreground" /><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Return to main menu</T></V>}
          <T h cls="mt-4 font-display text-3xl italic tracking-tight">Monthly Health Check-In</T>
        </PageLogoRow>
        <T cls="mt-3 text-sm leading-6 text-muted-foreground">A short monthly review to help us understand your progress, any changes in your health and where you may need additional support.</T>
      </V>

      <V cls="px-6">
        <V cls="mt-8 grid gap-3 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
          <V><T cls="text-xs text-muted-foreground">Name</T><T cls="mt-1 text-xs font-semibold text-foreground">{data.displayName}</T></V>
          <V><T cls="text-xs text-muted-foreground">Reporting month</T><T cls="mt-1 text-xs font-semibold text-foreground">{formatMonth(reportingMonth)}</T></V>
          <V><T cls="text-xs text-muted-foreground">Completion date</T><T cls="mt-1 text-xs font-semibold text-foreground">{submitted && selectedRecord?.submitted_at ? new Intl.DateTimeFormat("en-AU").format(new Date(selectedRecord.submitted_at)) : new Intl.DateTimeFormat("en-AU").format(new Date())}</T></V>
        </V>

        {submitted && <V cls="mt-5 rounded-2xl bg-secondary/45 p-4"><T cls="text-sm">This check-in has been submitted and cannot be changed. Your practitioner can now review it.</T></V>}
        {locked && <V cls="mt-5 rounded-2xl bg-card p-4"><T cls="text-sm">{data.availability.nextCheckInDate ? `Your next check-in opens on ${formatCheckInDate(data.availability.nextCheckInDate)}.` : "Submit your intake form before completing a check-in."}</T></V>}
        {errors.length > 0 && (
          <V cls="mt-5 rounded-2xl bg-primary/10 p-4 text-sm text-primary">
            <T cls="font-semibold">Please complete the following:</T>
            <V cls="mt-2 space-y-1 pl-5">{errors.map((error) => <T key={error}>{"•"} {error}</T>)}</V>
          </V>
        )}

        <V cls="mt-8 space-y-10">
          <V cls={`space-y-10 ${disabled ? "opacity-80" : ""}`}>
            <V cls="space-y-5"><Eyebrow>01, Overall wellbeing</Eyebrow><ScoreInput disabled={disabled} name="overall_wellbeing" value={responses.overall_wellbeing} onChange={(value) => update("overall_wellbeing", value)} /></V>
            <V cls="space-y-6">
              <V><Eyebrow>02, Your health markers</Eyebrow><T cls="mt-2 text-sm text-muted-foreground">{MONTHLY_CHECK_IN_QUESTIONS.health_markers}</T></V>
              <ScoreInput disabled={disabled} name="energy" value={responses.energy} onChange={(value) => update("energy", value)} />
              <ScoreInput disabled={disabled} name="sleep_quality" value={responses.sleep_quality} onChange={(value) => update("sleep_quality", value)} />
              <ScoreInput disabled={disabled} name="stress" value={responses.stress} onChange={(value) => update("stress", value)} />
            </V>
            <V cls="space-y-6">
              <Eyebrow>03, Symptoms and progress</Eyebrow>
              <ChoiceGroup disabled={disabled} label={MONTHLY_CHECK_IN_QUESTIONS.symptom_change} options={MONTHLY_SYMPTOM_CHANGE_OPTIONS} value={responses.symptom_change} onChange={(value) => update("symptom_change", value as MonthlyCheckInResponses["symptom_change"])} />
              <V>
                <T cls="font-heading text-sm font-semibold">{MONTHLY_CHECK_IN_QUESTIONS.changed_areas}</T>
                <V cls="mt-3 grid gap-2">
                  {MONTHLY_SYMPTOM_AREAS.map((area) => (
                    <V key={area} disabled={disabled} selected={responses.changed_areas?.includes(area)} onPress={() => toggleArea(area)} cls={`min-h-11 justify-center rounded-2xl px-4 py-3 text-sm ring-1 ${responses.changed_areas?.includes(area) ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10"}`}>{area}</V>
                  ))}
                </V>
              </V>
              <TextArea disabled={disabled} label={MONTHLY_CHECK_IN_QUESTIONS.symptom_details} value={responses.symptom_details} onChange={(value) => update("symptom_details", value)} />
            </V>
            <V cls="space-y-6">
              <Eyebrow>04, Your treatment plan</Eyebrow>
              <ChoiceGroup disabled={disabled} label={MONTHLY_CHECK_IN_QUESTIONS.adherence} options={MONTHLY_ADHERENCE_OPTIONS} value={responses.adherence} onChange={(value) => update("adherence", value as MonthlyCheckInResponses["adherence"])} />
              <V cls="rounded-3xl bg-muted/45 p-5">
                <T cls="text-sm font-semibold">{MONTHLY_CHECK_IN_QUESTIONS.medication_changes_and_unwanted_effects}</T>
                <V cls="mt-5 space-y-6">
                  <ChoiceGroup disabled={disabled} label="Have you started, stopped or changed any medications or supplements?" options={["yes", "no"]} value={responses.medication_changes} onChange={(value) => update("medication_changes", value as "yes" | "no")} />
                  {responses.medication_changes === "yes" && <TextArea disabled={disabled} label="Tell us what started, stopped or changed." value={responses.medication_change_details} onChange={(value) => update("medication_change_details", value)} required />}
                  <ChoiceGroup disabled={disabled} label="Have you experienced any unwanted effects?" options={["yes", "no"]} value={responses.unwanted_effects} onChange={(value) => update("unwanted_effects", value as "yes" | "no")} />
                  {responses.unwanted_effects === "yes" && <TextArea disabled={disabled} label="Tell us what you have noticed." value={responses.unwanted_effect_details} onChange={(value) => update("unwanted_effect_details", value)} required />}
                </V>
              </V>
            </V>
            <V cls="space-y-6">
              <Eyebrow>05, Reflection and support</Eyebrow>
              <TextArea disabled={disabled} label={MONTHLY_CHECK_IN_QUESTIONS.biggest_win} value={responses.biggest_win} onChange={(value) => update("biggest_win", value)} required />
              <TextArea disabled={disabled} label={MONTHLY_CHECK_IN_QUESTIONS.concerns} value={responses.concerns} onChange={(value) => update("concerns", value)} required />
              <ChoiceGroup disabled={disabled} label={MONTHLY_CHECK_IN_QUESTIONS.support_request} options={MONTHLY_SUPPORT_OPTIONS} value={responses.support_request} onChange={(value) => update("support_request", value as MonthlyCheckInResponses["support_request"])} />
            </V>
          </V>

          <V cls="rounded-2xl bg-primary/10 p-4"><T cls="text-sm leading-6 text-primary"><T cls="font-bold">Important:</T> This form is for routine monitoring and is not monitored for emergencies. Seek urgent medical care for severe or rapidly worsening symptoms.</T></V>
          {flags.length > 0 && !submitted && <T cls="text-xs text-muted-foreground">Your practitioner will be asked to review the changes and support requests you shared.</T>}
          {!submitted && !locked && (
            <V cls="items-center gap-3">
              <Btn disabled={submitting} onPress={() => void onSubmit()} cls="h-12 w-full rounded-full"><I as={submitting ? LoaderCircle : Send} cls="size-4" />{submitting ? "Submitting" : "Submit monthly check-in"}</Btn>
              <T cls="text-xs text-muted-foreground">{saveState === "saving" ? "Saving draft" : saveState === "saved" ? "Draft saved" : saveState === "error" ? "Draft could not be saved. Try again or submit." : "Your answers save as you go."}</T>
            </V>
          )}
        </V>

        <V cls="mt-14">
          <T cls="font-display text-2xl italic">Your progress</T>
          <V cls="mt-4 grid gap-3">
            {(["overall_wellbeing", "energy", "sleep_quality", "stress"] as const).map((key) => {
              const records = [...submittedRecords].reverse();
              return <TrendCard key={key} title={key === "overall_wellbeing" ? "Overall wellbeing" : key === "sleep_quality" ? "Sleep quality" : key.charAt(0).toUpperCase() + key.slice(1)} values={records.map((record) => Number((record.responses as Responses)[key])).filter(Number.isFinite)} higherIsBetter={MONTHLY_CHECK_IN_SCORE_SCALES[key].higherIsBetter} />;
            })}
          </V>
        </V>
        <V cls="mt-8">
          <T cls="font-display text-2xl italic">Check-in history</T>
          {submittedRecords.length === 0 ? <T cls="mt-3 text-sm text-muted-foreground">Your submitted check-ins will appear here.</T> : (
            <V cls="mt-4 space-y-3">
              {submittedRecords.map((record) => {
                const answers = record.responses as Responses;
                return (
                  <V key={record.id} onPress={() => chooseMonth(record.reporting_month.slice(0, 7))} cls="flex-row w-full items-center justify-between gap-4 rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
                    <V cls="flex-1"><T cls="text-sm font-semibold">{formatMonth(record.reporting_month.slice(0, 7))}</T><T cls="mt-1 text-xs text-muted-foreground">Wellbeing {String(answers.overall_wellbeing ?? "-")}/10, energy {String(answers.energy ?? "-")}/10, stress {String(answers.stress ?? "-")}/10</T></V>
                    <T cls="text-xs text-primary">View</T>
                  </V>
                );
              })}
            </V>
          )}
        </V>
      </V>
      <ClinicHomeButton onHome={onHome} cls="mt-4 px-6" />
    </V>
  );
}
