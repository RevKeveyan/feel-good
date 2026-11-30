import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Info, LoaderCircle, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageLogoRow } from "@/components/BrandLogo";
import { ClinicHomeButton } from "@/components/ClinicHomeButton";
import { INTAKE_COMPLETION_MESSAGE, INTAKE_STEPS, type IntakeField } from "@/lib/clinical-intake-definition";
import { isIntakeFieldVisible, validateCompleteIntake, validateIntakeStep, type IntakeResponses } from "@/lib/clinical-intake";
import { getMyClinicIntake, saveClinicIntakeDraft, submitClinicIntake } from "@/lib/clinical-intake.functions";

export const clinicIntakeQuery = queryOptions({
  queryKey: ["clinic-intake"],
  queryFn: () => getMyClinicIntake(),
  staleTime: 0,
});

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function BristolVisual({ type }: { type: number }) {
  return (
    <svg viewBox="0 0 100 42" className="h-10 w-20 text-current" aria-hidden="true">
      {type === 1 && <>{[15, 34, 53, 72].map((x) => <circle key={x} cx={x} cy="21" r="7" fill="currentColor" />)}</>}
      {type === 2 && <path d="M12 25 Q20 8 32 22 T52 20 T74 22 T90 17" fill="none" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />}
      {type === 3 && <path d="M10 22 Q50 12 90 22" fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" />}
      {type === 4 && <path d="M10 22 Q50 12 90 22" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />}
      {type === 5 && <>{[20, 45, 70].map((x) => <rect key={x} x={x} y="13" width="17" height="15" rx="7" fill="currentColor" />)}</>}
      {type === 6 && <path d="M10 28 L20 12 L32 27 L45 11 L58 27 L72 13 L90 26" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />}
      {type === 7 && <path d="M8 15 Q20 8 32 15 T56 15 T80 15 M12 28 Q24 21 36 28 T60 28 T88 28" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />}
    </svg>
  );
}

const BRISTOL_DESCRIPTIONS = [
  "Separate hard lumps",
  "Sausage-shaped but lumpy",
  "Like a sausage with cracks",
  "Smooth and soft",
  "Soft blobs with clear edges",
  "Fluffy, mushy pieces",
  "Watery, no solid pieces",
];

function medicationColumns(field: IntakeField): string[] {
  if (field.id === "prescription_medication_list") return ["Medicine / product name", "Dose", "How often do you take it?", "What do you take it for?", "How long have you been taking it?"];
  if (field.id === "supplement_list") return ["Supplement / product", "Brand", "Dose", "How often", "Reason for taking"];
  return ["Name / product", "Dose", "How often", "Reason for use"];
}

function FieldRenderer({ field, value, onChange }: { field: IntakeField; value: unknown; onChange: (value: unknown) => void }) {
  const baseInput = "mt-2 min-h-12 w-full rounded-2xl bg-card px-4 py-3 text-base ring-1 ring-foreground/10 outline-none focus:ring-2 focus:ring-primary/40 sm:text-sm";
  const label = <span className="font-heading text-sm font-semibold">{field.label}</span>;

  if (field.type === "single_choice" || field.type === "bristol") {
    return (
      <fieldset>
        <legend className="font-heading text-sm font-semibold">{field.label}</legend>
        {field.help && field.type !== "bristol" && <p className="mt-1 whitespace-pre-line text-xs leading-5 text-muted-foreground">{field.help}</p>}
        <div className={`mt-3 grid gap-2 ${field.type === "bristol" ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
          {(field.options ?? []).map((option) => {
            const selected = value === option;
            const bristolNumber = field.type === "bristol" && option.startsWith("Type ") ? Number(option.slice(5)) : 0;
            return (
              <button key={option} type="button" aria-pressed={selected} onClick={() => onChange(option)} className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm ring-1 transition ${selected ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10 hover:ring-primary/40"}`}>
                {bristolNumber > 0 && <BristolVisual type={bristolNumber} />}
                <span className="min-w-0 flex-1"><span className="block font-medium">{option}</span>{bristolNumber > 0 && <span className={`mt-0.5 block text-xs ${selected ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{BRISTOL_DESCRIPTIONS[bristolNumber - 1]}</span>}</span>
                {selected && <Check className="size-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  }

  if (field.type === "multi_choice") {
    const selectedValues = stringArray(value);
    const consentField = ["information_accuracy", "privacy_acknowledgement", "informed_consent"].includes(field.id);
    return (
      <fieldset>
        {!consentField && <legend className="font-heading text-sm font-semibold">{field.label}</legend>}
        {field.help && <p className="mt-1 text-xs leading-5 text-muted-foreground">{field.help}</p>}
        <div className={`mt-3 grid gap-2 ${consentField ? "" : "sm:grid-cols-2"}`}>
          {(field.options ?? []).map((option) => {
            const selected = selectedValues.includes(option);
            return (
              <button key={option} type="button" aria-pressed={selected} onClick={() => onChange(selected ? selectedValues.filter((item) => item !== option) : [...selectedValues, option])} className={`flex min-h-12 items-start gap-3 rounded-2xl px-4 py-3 text-left text-sm ring-1 transition ${selected ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10 hover:ring-primary/40"}`}>
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${selected ? "bg-primary-foreground text-primary" : "bg-secondary text-foreground"}`}>{selected && <Check className="size-3" />}</span>
                <span className="min-w-0 flex-1">{option}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
    );
  }

  if (field.type === "scale") {
    const min = field.min ?? 1;
    const max = field.max ?? 10;
    return (
      <fieldset>
        <legend className="font-heading text-sm font-semibold">{field.label}</legend>
        <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
          {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((score) => (
            <button key={score} type="button" aria-pressed={value === score} onClick={() => onChange(score)} className={`h-11 rounded-xl text-sm font-semibold ring-1 ${value === score ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10 hover:ring-primary/40"}`}>{score}</button>
          ))}
        </div>
        {field.help && <p className="mt-2 text-xs text-muted-foreground">{field.help}</p>}
      </fieldset>
    );
  }

  if (field.type === "medication_list") {
    const columns = medicationColumns(field);
    const rows = Array.isArray(value) ? value.filter((row): row is Record<string, string> => Boolean(row) && typeof row === "object" && !Array.isArray(row)) : [];
    return (
      <fieldset className="rounded-3xl bg-muted/40 p-4">
        <legend className="px-1 font-heading text-sm font-semibold">{field.label}</legend>
        <p className="mt-1 whitespace-pre-line text-xs leading-5 text-muted-foreground">{field.help}</p>
        <div className="mt-4 space-y-4">
          {rows.map((row, rowIndex) => (
            <div key={rowIndex} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
              <div className="mb-3 flex items-center justify-between"><p className="text-xs font-semibold">Entry {rowIndex + 1}</p><button type="button" onClick={() => onChange(rows.filter((_, index) => index !== rowIndex))} className="inline-flex items-center gap-1 text-xs text-primary"><Trash2 className="size-3" /> Remove</button></div>
              <div className="grid gap-3 sm:grid-cols-2">
                {columns.map((column) => <label key={column} className="text-xs font-medium">{column}<input value={row[column] ?? ""} onChange={(event) => onChange(rows.map((item, index) => index === rowIndex ? { ...item, [column]: event.target.value } : item))} maxLength={1000} className={baseInput} /></label>)}
              </div>
            </div>
          ))}
          <Button type="button" variant="outline" onClick={() => onChange([...rows, Object.fromEntries(columns.map((column) => [column, ""]))])}><Plus className="size-4" /> Add another</Button>
        </div>
      </fieldset>
    );
  }

  const inputType = field.type === "long_text" ? "textarea" : field.type === "short_text" ? "text" : field.type;
  return (
    <label className="block">
      {label}
      {field.help && <span className="mt-1 block whitespace-pre-line text-xs leading-5 text-muted-foreground">{field.help}</span>}
      {inputType === "textarea" ? (
        <textarea value={typeof value === "string" ? value : ""} onChange={(event) => onChange(event.target.value)} rows={4} maxLength={10000} placeholder={field.placeholder} className={baseInput} />
      ) : (
        <input type={inputType} inputMode={field.type === "number" ? "decimal" : undefined} value={typeof value === "string" || typeof value === "number" ? value : ""} onChange={(event) => onChange(field.type === "number" ? event.target.value === "" ? "" : Number(event.target.value) : event.target.value)} placeholder={field.placeholder} maxLength={field.type === "short_text" ? 1000 : undefined} className={baseInput} />
      )}
      {field.id === "signature" && <span className="mt-2 block text-xs text-muted-foreground">Typing your full name here acts as your electronic signature.</span>}
    </label>
  );
}

function SectionDescription({ description, welcome, open }: { description: string; welcome: boolean; open: boolean }) {
  const blocks = description.split(/\n{2,}/).filter(Boolean);

  return (
    <details className="group overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 font-heading text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2"><Info className="size-4 text-primary" />About this section</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-border px-6 py-5 sm:px-6 sm:py-6">
        {welcome ? (
          <div className="space-y-4">
            {blocks.map((block, index) => {
              if (index === 0) {
                const lines = block.split("\n");
                return (
                  <div key={block} className="pb-1">
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{lines[0]}</p>
                    {lines[1] && <p className="mt-2 font-display text-3xl leading-tight text-foreground">{lines[1]}</p>}
                    {lines[2] && <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">{lines[2]}</p>}
                  </div>
                );
              }
              if (index === blocks.length - 1) {
                return <p key={block} className="whitespace-pre-line border-t border-border pt-4 text-xs leading-6 text-muted-foreground">{block}</p>;
              }
              return <p key={block} className="whitespace-pre-line text-sm leading-6 text-muted-foreground">{block}</p>;
            })}
          </div>
        ) : (
          <p className="whitespace-pre-line text-sm leading-6 text-muted-foreground">{description}</p>
        )}
      </div>
    </details>
  );
}

export function ClinicIntakeForm() {
  const navigate = useNavigate();
  const { data, refetch } = useSuspenseQuery(clinicIntakeQuery);
  const saveDraft = useServerFn(saveClinicIntakeDraft);
  const submit = useServerFn(submitClinicIntake);
  return <ClinicIntakeFormView data={data} saveDraft={saveDraft} submit={submit} refetch={refetch} onComplete={() => void navigate({ to: "/clinic/care" })} />;
}

export function ClinicIntakeFormView({ data, saveDraft, submit, refetch, onReturn, onComplete, onHome, preview = false }: {
  data: Awaited<ReturnType<typeof getMyClinicIntake>>;
  saveDraft: (input: { data: { currentStep: number; responses: IntakeResponses } }) => Promise<unknown>;
  submit: (input: { data: { currentStep: number; responses: IntakeResponses } }) => Promise<unknown>;
  refetch: () => Promise<unknown>;
  onReturn?: () => void;
  onComplete?: (() => void) | undefined;
  onHome?: () => void;
  preview?: boolean;
}) {
  const [stepIndex, setStepIndex] = useState(Math.max(0, (data.intake?.current_step ?? 1) - 1));
  const [responses, setResponses] = useState<IntakeResponses>((data.intake?.responses ?? {}) as IntakeResponses);
  const [submitted, setSubmitted] = useState(data.intake?.status === "submitted");
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const step = INTAKE_STEPS[stepIndex] ?? INTAKE_STEPS[0];
  const visibleSections = useMemo(() => (step?.sections ?? []).map((section) => ({ ...section, fields: section.fields.filter((field) => isIntakeFieldVisible(field, responses)) })).filter((section) => section.fields.length > 0), [step, responses]);

  useEffect(() => {
    if (!dirty || submitted || submitting) return;
    const timer = window.setTimeout(async () => {
      setSaveState("saving");
      try {
        await saveDraft({ data: { currentStep: stepIndex + 1, responses } });
        setDirty(false);
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [dirty, responses, saveDraft, stepIndex, submitted, submitting]);

  function update(id: string, value: unknown) {
    setResponses((previous) => ({ ...previous, [id]: value }));
    setDirty(true);
    setSaveState("idle");
    setErrors([]);
  }

  async function goTo(nextIndex: number) {
    if (nextIndex > stepIndex && !preview) {
      const validation = validateIntakeStep(stepIndex, responses);
      if (validation.length > 0) {
        setErrors(validation);
        return;
      }
    }
    setStepIndex(nextIndex);
    setDirty(true);
    setErrors([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function onSubmit() {
    const validation = validateCompleteIntake(responses);
    if (validation.length > 0) {
      setErrors(validation);
      const firstIncompleteStep = INTAKE_STEPS.findIndex((_, index) => validateIntakeStep(index, responses, true).length > 0);
      if (firstIncompleteStep >= 0) setStepIndex(firstIncompleteStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSubmitting(true);
    try {
      await submit({ data: { currentStep: 8, responses } });
      setSubmitted(true);
      setDirty(false);
      await refetch();
      toast.success("Your intake form has been sent for practitioner review.");
      onComplete?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to submit your intake form.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!step) return null;

  if (submitted) {
    return (
      <div className="min-h-screen bg-background px-6 pb-2 pt-6 text-foreground">
        <div className="mx-auto max-w-2xl">
          <PageLogoRow>{onReturn ? <Button variant="ghost" onClick={onReturn}><ChevronLeft className="size-3" /> Return to main menu</Button> : <Link to="/app" className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"><ChevronLeft className="size-3" /> Return to main menu</Link>}</PageLogoRow>
          <div className="mt-4 rounded-3xl bg-card p-7 ring-1 ring-foreground/10 sm:p-10">
            <span className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-6" /></span>
            <p className="mt-6 whitespace-pre-line font-heading text-lg leading-8">{INTAKE_COMPLETION_MESSAGE}</p>
            <p className="mt-4 text-sm text-muted-foreground">Submitted answers are read-only.</p>
            {onComplete ? <Button className="mt-8 rounded-full" onClick={onComplete}>Open Feel Good Hub</Button> : <Button asChild className="mt-8 rounded-full"><Link to="/clinic/care">Open Feel Good Hub</Link></Button>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-2 text-foreground">
      <header className="mx-auto max-w-3xl px-6 pt-6 sm:px-8">
        <PageLogoRow><div>
          {onReturn ? <Button variant="ghost" onClick={onReturn}><ChevronLeft className="size-3" /> Return to main menu</Button> : <Link to="/app" className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"><ChevronLeft className="size-3" /> Return to main menu</Link>}
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.25em] text-primary">Health & Wellness Intake Form</p>
          <h1 className="page-title-wide mt-2 font-display text-3xl italic tracking-tight sm:text-4xl">{step.title}</h1>
        </div></PageLogoRow>
        <p className="mt-3 text-sm text-muted-foreground">Step {stepIndex + 1} of 8. Your answers save as you go, so you can leave and return later.</p>
        <div className="mt-3 grid grid-cols-8 gap-1.5" aria-label="Intake progress">
          {INTAKE_STEPS.map((item, index) => <button key={item.id} type="button" aria-label={`Step ${index + 1}: ${item.title}`} aria-current={index === stepIndex ? "step" : undefined} onClick={() => goTo(index)} className="relative h-10 rounded-full"><span className={`absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full ${index === stepIndex ? "bg-primary" : index < stepIndex ? "bg-secondary" : "bg-card ring-1 ring-foreground/10"}`} /></button>)}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 sm:px-8">
        {errors.length > 0 && <div role="alert" className="mt-6 rounded-2xl bg-primary/10 p-4 text-sm text-primary"><p className="font-semibold">Please check your answers:</p><ul className="mt-2 list-disc space-y-1 pl-5">{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
        <div className="mt-4 space-y-6">
          {visibleSections.map((section) => (
            <section key={section.id} className="space-y-4">
              {section.title !== step.title && <h2 className="font-display text-2xl italic">{section.title}</h2>}
              {section.description && <SectionDescription description={section.description} welcome={stepIndex === 0} open={stepIndex === 0} />}
              {section.fields.map((field) => <FieldRenderer key={field.id} field={field} value={responses[field.id]} onChange={(value) => update(field.id, value)} />)}
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button type="button" variant="outline" disabled={stepIndex === 0} onClick={() => goTo(stepIndex - 1)} className="h-12 w-full rounded-full sm:w-auto"><ChevronLeft className="size-4" /> Back</Button>
          {stepIndex < 7 ? <Button type="button" onClick={() => goTo(stepIndex + 1)} className="h-12 w-full rounded-full sm:w-auto">Next <ChevronRight className="size-4" /></Button> : <Button type="button" disabled={submitting} onClick={onSubmit} className="h-12 w-full rounded-full sm:w-auto">{submitting ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}{submitting ? "Submitting" : "Submit intake form"}</Button>}
        </div>
        <p role="status" className="mt-3 text-center text-xs text-muted-foreground">{saveState === "saving" ? "Saving draft" : saveState === "saved" ? "Draft saved" : saveState === "error" ? "Draft could not be saved. Your answers remain on this screen." : "Automatic saving is on."}</p>
        <ClinicHomeButton onHome={onHome} className="mt-4" />
      </main>
    </div>
  );
}
