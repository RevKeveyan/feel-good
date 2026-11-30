import { useEffect, useMemo, useState } from "react";
import type { ScrollRef } from "@/components/web/common";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { router } from "expo-router";
import { Btn, Field, I, PageLogoRow, T, V } from "@/components/tw";
import { ClinicHomeButton } from "@/components/web/common";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Info, LoaderCircle, Plus, Send, Trash2 } from "@/components/ui/icons";
import { INTAKE_COMPLETION_MESSAGE, INTAKE_STEPS, type IntakeField } from "@/lib/clinic/clinical-intake-definition";
import { isIntakeFieldVisible, validateCompleteIntake, validateIntakeStep, type IntakeResponses } from "@/lib/clinic/clinical-intake";
import type { MyClinicIntake } from "@/lib/clinic/api";
import { notify } from "@/lib/notify";
import { twColors } from "@/lib/tw";

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function BristolVisual({ type, color }: { type: number; color: string }) {
  return (
    <Svg viewBox="0 0 100 42" width={80} height={40}>
      {type === 1 && [15, 34, 53, 72].map((x) => <Circle key={x} cx={x} cy={21} r={7} fill={color} />)}
      {type === 2 && <Path d="M12 25 Q20 8 32 22 T52 20 T74 22 T90 17" fill="none" stroke={color} strokeWidth={13} strokeLinecap="round" />}
      {type === 3 && <Path d="M10 22 Q50 12 90 22" fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" />}
      {type === 4 && <Path d="M10 22 Q50 12 90 22" fill="none" stroke={color} strokeWidth={11} strokeLinecap="round" />}
      {type === 5 && [20, 45, 70].map((x) => <Rect key={x} x={x} y={13} width={17} height={15} rx={7} fill={color} />)}
      {type === 6 && <Path d="M10 28 L20 12 L32 27 L45 11 L58 27 L72 13 L90 26" fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />}
      {type === 7 && <Path d="M8 15 Q20 8 32 15 T56 15 T80 15 M12 28 Q24 21 36 28 T60 28 T88 28" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" />}
    </Svg>
  );
}

const BRISTOL_DESCRIPTIONS = ["Separate hard lumps", "Sausage-shaped but lumpy", "Like a sausage with cracks", "Smooth and soft", "Soft blobs with clear edges", "Fluffy, mushy pieces", "Watery, no solid pieces"];

function medicationColumns(field: IntakeField): string[] {
  if (field.id === "prescription_medication_list") return ["Medicine / product name", "Dose", "How often do you take it?", "What do you take it for?", "How long have you been taking it?"];
  if (field.id === "supplement_list") return ["Supplement / product", "Brand", "Dose", "How often", "Reason for taking"];
  return ["Name / product", "Dose", "How often", "Reason for use"];
}

const BASE_INPUT = "mt-2 min-h-12 w-full rounded-2xl bg-card px-4 py-3 text-base ring-1 ring-foreground/10";

function FieldRenderer({ field, value, onChange }: { field: IntakeField; value: unknown; onChange: (value: unknown) => void }) {
  if (field.type === "single_choice" || field.type === "bristol") {
    return (
      <V>
        <T cls="font-heading text-sm font-semibold">{field.label}</T>
        {field.help && field.type !== "bristol" ? <T cls="mt-1 text-xs leading-5 text-muted-foreground">{field.help}</T> : null}
        <V cls="mt-3 grid gap-2">
          {(field.options ?? []).map((option) => {
            const selected = value === option;
            const bristolNumber = field.type === "bristol" && option.startsWith("Type ") ? Number(option.slice(5)) : 0;
            return (
              <V key={option} selected={selected} onPress={() => onChange(option)} cls={`flex-row min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ${selected ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10"}`}>
                {bristolNumber > 0 && <BristolVisual type={bristolNumber} color={selected ? twColors["primary-foreground"] : twColors.foreground} />}
                <V cls="min-w-0 flex-1">
                  <T cls="font-medium">{option}</T>
                  {bristolNumber > 0 && <T cls={`mt-0.5 text-xs ${selected ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{BRISTOL_DESCRIPTIONS[bristolNumber - 1]}</T>}
                </V>
                {selected && <I as={Check} cls="size-4 shrink-0" />}
              </V>
            );
          })}
        </V>
      </V>
    );
  }

  if (field.type === "multi_choice") {
    const selectedValues = stringArray(value);
    const consentField = ["information_accuracy", "privacy_acknowledgement", "informed_consent"].includes(field.id);
    return (
      <V>
        {!consentField && <T cls="font-heading text-sm font-semibold">{field.label}</T>}
        {field.help ? <T cls="mt-1 text-xs leading-5 text-muted-foreground">{field.help}</T> : null}
        <V cls="mt-3 grid gap-2">
          {(field.options ?? []).map((option) => {
            const selected = selectedValues.includes(option);
            return (
              <V key={option} selected={selected} onPress={() => onChange(selected ? selectedValues.filter((item) => item !== option) : [...selectedValues, option])} cls={`flex-row min-h-12 items-start gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ${selected ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10"}`}>
                <V cls={`mt-0.5 size-5 shrink-0 items-center justify-center rounded-full ${selected ? "bg-primary-foreground text-primary" : "bg-secondary text-foreground"}`}>{selected && <I as={Check} cls="size-3" />}</V>
                <T cls="min-w-0 flex-1">{option}</T>
              </V>
            );
          })}
        </V>
      </V>
    );
  }

  if (field.type === "scale") {
    const min = field.min ?? 1;
    const max = field.max ?? 10;
    return (
      <V>
        <T cls="font-heading text-sm font-semibold">{field.label}</T>
        <V cls="mt-3 grid grid-cols-5 gap-2">
          {Array.from({ length: max - min + 1 }, (_, index) => min + index).map((score) => (
            <V key={score} selected={value === score} onPress={() => onChange(score)} cls={`h-11 items-center justify-center rounded-xl text-sm font-semibold ring-1 ${value === score ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-foreground/10"}`}>{String(score)}</V>
          ))}
        </V>
        {field.help ? <T cls="mt-2 text-xs text-muted-foreground">{field.help}</T> : null}
      </V>
    );
  }

  if (field.type === "medication_list") {
    const columns = medicationColumns(field);
    const rows = Array.isArray(value) ? value.filter((row): row is Record<string, string> => Boolean(row) && typeof row === "object" && !Array.isArray(row)) : [];
    return (
      <V cls="rounded-3xl bg-muted/40 p-4">
        <T cls="px-1 font-heading text-sm font-semibold">{field.label}</T>
        <T cls="mt-1 text-xs leading-5 text-muted-foreground">{field.help}</T>
        <V cls="mt-4 space-y-4">
          {rows.map((row, rowIndex) => (
            <V key={rowIndex} cls="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
              <V cls="mb-3 flex-row items-center justify-between">
                <T cls="text-xs font-semibold">Entry {rowIndex + 1}</T>
                <V cls="flex-row items-center gap-1" onPress={() => onChange(rows.filter((_, index) => index !== rowIndex))}><I as={Trash2} cls="size-3 text-primary" /><T cls="text-xs text-primary">Remove</T></V>
              </V>
              <V cls="grid gap-3">
                {columns.map((column) => (
                  <V key={column}>
                    <T cls="text-xs font-medium">{column}</T>
                    <Field value={row[column] ?? ""} onChangeText={(text) => onChange(rows.map((item, index) => index === rowIndex ? { ...item, [column]: text } : item))} maxLength={1000} cls={BASE_INPUT} />
                  </V>
                ))}
              </V>
            </V>
          ))}
          <V cls="flex-row"><Btn variant="outline" onPress={() => onChange([...rows, Object.fromEntries(columns.map((column) => [column, ""]))])}><I as={Plus} cls="size-4" /> Add another</Btn></V>
        </V>
      </V>
    );
  }

  const keyboard = field.type === "number" ? "decimal-pad" : field.type === "email" ? "email-address" : field.type === "phone" ? "phone-pad" : field.type === "date" || field.type === "time" ? "numbers-and-punctuation" : "default";
  const placeholder = field.placeholder ?? (field.type === "date" ? "YYYY-MM-DD" : field.type === "time" ? "HH:MM" : undefined);
  return (
    <V>
      <T cls="font-heading text-sm font-semibold">{field.label}</T>
      {field.help ? <T cls="mt-1 text-xs leading-5 text-muted-foreground">{field.help}</T> : null}
      {field.type === "long_text" ? (
        <Field multiline numberOfLines={4} value={typeof value === "string" ? value : ""} onChangeText={onChange} maxLength={10000} placeholder={placeholder} cls={`${BASE_INPUT} min-h-28`} />
      ) : (
        <Field
          value={typeof value === "string" || typeof value === "number" ? String(value) : ""}
          onChangeText={(text) => onChange(field.type === "number" ? text === "" ? "" : Number.isFinite(Number(text)) ? Number(text) : text : text)}
          keyboardType={keyboard}
          autoCapitalize={field.type === "email" ? "none" : "sentences"}
          placeholder={placeholder}
          maxLength={field.type === "short_text" ? 1000 : undefined}
          cls={BASE_INPUT}
        />
      )}
      {field.id === "signature" && <T cls="mt-2 text-xs text-muted-foreground">Typing your full name here acts as your electronic signature.</T>}
    </V>
  );
}

function SectionDescription({ description, welcome, open: initialOpen }: { description: string; welcome: boolean; open: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  const blocks = description.split(/\n{2,}/).filter(Boolean);
  return (
    <V cls="overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10">
      <V cls="flex-row items-center justify-between gap-4 px-6 py-4" onPress={() => setOpen((v) => !v)}>
        <V cls="flex-row items-center gap-2"><I as={Info} cls="size-4 text-primary" /><T cls="font-heading text-sm font-semibold text-foreground">About this section</T></V>
        <V style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}><I as={ChevronDown} cls="size-4 shrink-0 text-muted-foreground" /></V>
      </V>
      {open && (
        <V cls="border-t border-border px-6 py-5">
          {welcome ? (
            <V cls="space-y-4">
              {blocks.map((block, index) => {
                if (index === 0) {
                  const lines = block.split("\n");
                  return (
                    <V key={block} cls="pb-1">
                      <T cls="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{lines[0]}</T>
                      {lines[1] ? <T cls="mt-2 font-display text-3xl leading-tight text-foreground">{lines[1]}</T> : null}
                      {lines[2] ? <T cls="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-primary">{lines[2]}</T> : null}
                    </V>
                  );
                }
                if (index === blocks.length - 1) return <T key={block} cls="border-t border-border pt-4 text-xs leading-6 text-muted-foreground">{block}</T>;
                return <T key={block} cls="text-sm leading-6 text-muted-foreground">{block}</T>;
              })}
            </V>
          ) : (
            <T cls="text-sm leading-6 text-muted-foreground">{description}</T>
          )}
        </V>
      )}
    </V>
  );
}

function ReturnLink({ onReturn }: { onReturn?: () => void }) {
  return onReturn
    ? <V cls="flex-row"><Btn variant="ghost" onPress={onReturn}><I as={ChevronLeft} cls="size-3" /> Return to main menu</Btn></V>
    : <V cls="flex-row items-center gap-1" onPress={() => router.push("/(app)/choose")}><I as={ChevronLeft} cls="size-3 text-muted-foreground" /><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Return to main menu</T></V>;
}

/** Web `ClinicIntakeFormView`. */
export function ClinicIntakeFormView({ data, saveDraft, submit, refetch, onReturn, onComplete, onHome, preview = false, scrollRef }: {
  data: MyClinicIntake;
  saveDraft: (input: { currentStep: number; responses: IntakeResponses }) => Promise<unknown>;
  submit: (input: { currentStep: number; responses: IntakeResponses }) => Promise<unknown>;
  refetch: () => Promise<unknown>;
  onReturn?: () => void;
  onComplete?: () => void;
  onHome?: () => void;
  preview?: boolean;
  scrollRef?: ScrollRef;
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
  const scrollTop = () => scrollRef?.current?.scrollTo({ y: 0, animated: true });

  useEffect(() => {
    if (!dirty || submitted || submitting) return;
    const timer = setTimeout(async () => {
      setSaveState("saving");
      try { await saveDraft({ currentStep: stepIndex + 1, responses }); setDirty(false); setSaveState("saved"); }
      catch { setSaveState("error"); }
    }, 900);
    return () => clearTimeout(timer);
  }, [dirty, responses, saveDraft, stepIndex, submitted, submitting]);

  function update(id: string, value: unknown) {
    setResponses((previous) => ({ ...previous, [id]: value }));
    setDirty(true);
    setSaveState("idle");
    setErrors([]);
  }

  function goTo(nextIndex: number) {
    if (nextIndex > stepIndex && !preview) {
      const validation = validateIntakeStep(stepIndex, responses);
      if (validation.length > 0) { setErrors(validation); scrollTop(); return; }
    }
    setStepIndex(nextIndex);
    setDirty(true);
    setErrors([]);
    scrollTop();
  }

  async function onSubmit() {
    const validation = validateCompleteIntake(responses);
    if (validation.length > 0) {
      setErrors(validation);
      const firstIncompleteStep = INTAKE_STEPS.findIndex((_, index) => validateIntakeStep(index, responses, true).length > 0);
      if (firstIncompleteStep >= 0) setStepIndex(firstIncompleteStep);
      scrollTop();
      return;
    }
    setSubmitting(true);
    try {
      await submit({ currentStep: 8, responses });
      setSubmitted(true);
      setDirty(false);
      await refetch();
      notify.success("Your intake form has been sent for practitioner review.");
      onComplete?.();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Unable to submit your intake form.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!step) return null;

  if (submitted) {
    return (
      <V cls="px-6 pb-2 pt-6">
        <PageLogoRow><ReturnLink onReturn={onReturn} /></PageLogoRow>
        <V cls="mt-4 rounded-3xl bg-card p-7 ring-1 ring-foreground/10">
          <V cls="size-12 items-center justify-center rounded-full bg-primary text-primary-foreground"><I as={Check} cls="size-6" /></V>
          <T cls="mt-6 font-heading text-lg leading-8">{INTAKE_COMPLETION_MESSAGE}</T>
          <T cls="mt-4 text-sm text-muted-foreground">Submitted answers are read-only.</T>
          <V cls="mt-8 flex-row"><Btn cls="rounded-full" onPress={onComplete ?? (() => router.replace("/(app)/clinic/care"))}>Open Feel Good Hub</Btn></V>
        </V>
      </V>
    );
  }

  return (
    <V cls="pb-2">
      <V cls="px-6 pt-6">
        <PageLogoRow>
          <ReturnLink onReturn={onReturn} />
          <T cls="mt-4 font-mono text-[10px] uppercase tracking-[0.25em] text-primary">Health & Wellness Intake Form</T>
          <T h cls="mt-2 font-display text-3xl italic tracking-tight">{step.title}</T>
        </PageLogoRow>
        <T cls="mt-3 text-sm text-muted-foreground">Step {stepIndex + 1} of 8. Your answers save as you go, so you can leave and return later.</T>
        <V cls="mt-3 grid grid-cols-8 gap-1.5">
          {INTAKE_STEPS.map((item, index) => (
            <V key={item.id} accessibilityLabel={`Step ${index + 1}: ${item.title}`} onPress={() => goTo(index)} cls="h-10 justify-center rounded-full">
              <V cls={`h-2 rounded-full ${index === stepIndex ? "bg-primary" : index < stepIndex ? "bg-secondary" : "bg-card ring-1 ring-foreground/10"}`} />
            </V>
          ))}
        </V>
      </V>

      <V cls="px-6">
        {errors.length > 0 && (
          <V cls="mt-6 rounded-2xl bg-primary/10 p-4 text-sm text-primary">
            <T cls="font-semibold">Please check your answers:</T>
            <V cls="mt-2 space-y-1 pl-5">{errors.map((error) => <T key={error}>{"•"} {error}</T>)}</V>
          </V>
        )}
        <V cls="mt-4 space-y-6">
          {visibleSections.map((section) => (
            <V key={section.id} cls="space-y-4">
              {section.title !== step.title && <T cls="font-display text-2xl italic">{section.title}</T>}
              {section.description ? <SectionDescription description={section.description} welcome={stepIndex === 0} open={stepIndex === 0} /> : null}
              {section.fields.map((field) => <FieldRenderer key={field.id} field={field} value={responses[field.id]} onChange={(value) => update(field.id, value)} />)}
            </V>
          ))}
        </V>

        <V cls="mt-10 flex-col-reverse gap-3">
          <Btn variant="outline" disabled={stepIndex === 0} onPress={() => goTo(stepIndex - 1)} cls="h-12 w-full rounded-full"><I as={ChevronLeft} cls="size-4" /> Back</Btn>
          {stepIndex < 7
            ? <Btn onPress={() => goTo(stepIndex + 1)} cls="h-12 w-full rounded-full">Next <I as={ChevronRight} cls="size-4" /></Btn>
            : <Btn disabled={submitting} onPress={() => void onSubmit()} cls="h-12 w-full rounded-full"><I as={submitting ? LoaderCircle : Send} cls="size-4" />{submitting ? "Submitting" : "Submit intake form"}</Btn>}
        </V>
        <T cls="mt-3 text-center text-xs text-muted-foreground">{saveState === "saving" ? "Saving draft" : saveState === "saved" ? "Draft saved" : saveState === "error" ? "Draft could not be saved. Your answers remain on this screen." : "Automatic saving is on."}</T>
        <ClinicHomeButton onHome={onHome} cls="mt-4" />
      </V>
    </V>
  );
}
