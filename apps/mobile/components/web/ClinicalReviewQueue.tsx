import { useMemo, useState } from "react";
import { Modal, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Btn, Field, I, PageLogoRow, T, V } from "@/components/tw";
import { ClientListFilters, ClinicPdfDownload } from "@/components/web/common";
import { CheckCircle2, ChevronLeft, FileText, LoaderCircle, ShieldAlert } from "@/components/ui/icons";
import { buildClinicalReport } from "@/lib/clinic/clinic-reports";
import { matchesClientSearch, matchesDateRange } from "@/lib/clinic/client-list-filters";
import { ALL_INTAKE_FIELDS, buildIntakeSummary, getIntakeSafetyFlags, isIntakeFieldVisible, type IntakeResponses } from "@/lib/clinic/clinical-intake";
import { MONTHLY_CHECK_IN_QUESTIONS, getMonthlyCheckInFlags, type MonthlyCheckInResponses } from "@/lib/clinic/monthly-check-in";
import type { ReviewQueue } from "@/lib/clinic/api";
import { notify } from "@/lib/notify";
import { twColors } from "@/lib/tw";

type RecordType = "intake" | "monthly_check_in";
type QueueRecord = { id: string; userId: string; recordType: RecordType; responses: Record<string, unknown>; submittedAt: string; reportingMonth?: string };

function formatAnswer(value: unknown): string {
  if (value === undefined || value === null || value === "") return "Not provided";
  if (Array.isArray(value)) {
    if (value.length === 0) return "None selected";
    return value.map((item) => {
      if (item && typeof item === "object" && !Array.isArray(item)) return Object.entries(item).filter(([, cell]) => typeof cell === "string" && cell.trim()).map(([key, cell]) => `${key}: ${String(cell)}`).join("; ");
      return String(item);
    }).filter(Boolean).join(" | ");
  }
  return String(value);
}

function AnswerRow({ label, value, last }: { label: string; value: string; last: boolean }) {
  return (
    <V cls={`grid gap-1 pb-3 ${last ? "" : "border-b border-border"}`}>
      <T cls="text-xs font-semibold text-muted-foreground">{label}</T>
      <T cls="text-sm">{value}</T>
    </V>
  );
}

function AnswerList({ record }: { record: QueueRecord }) {
  if (record.recordType === "intake") {
    const responses = record.responses as IntakeResponses;
    const fields = ALL_INTAKE_FIELDS.filter((field) => isIntakeFieldVisible(field, responses));
    return <V cls="space-y-4">{fields.map((field, i) => <AnswerRow key={field.id} label={field.label.replace(/\*$/, "")} value={formatAnswer(responses[field.id])} last={i === fields.length - 1} />)}</V>;
  }
  const responses = record.responses as Partial<MonthlyCheckInResponses>;
  const labels: Array<[keyof MonthlyCheckInResponses, string]> = [
    ["overall_wellbeing", MONTHLY_CHECK_IN_QUESTIONS.overall_wellbeing], ["energy", MONTHLY_CHECK_IN_QUESTIONS.energy],
    ["sleep_quality", MONTHLY_CHECK_IN_QUESTIONS.sleep_quality], ["stress", MONTHLY_CHECK_IN_QUESTIONS.stress],
    ["symptom_change", MONTHLY_CHECK_IN_QUESTIONS.symptom_change], ["changed_areas", MONTHLY_CHECK_IN_QUESTIONS.changed_areas],
    ["symptom_details", MONTHLY_CHECK_IN_QUESTIONS.symptom_details], ["adherence", MONTHLY_CHECK_IN_QUESTIONS.adherence],
    ["medication_changes", "Medication or supplement changes"], ["medication_change_details", "Medication or supplement change details"],
    ["unwanted_effects", "Unwanted effects"], ["unwanted_effect_details", "Unwanted effect details"],
    ["biggest_win", MONTHLY_CHECK_IN_QUESTIONS.biggest_win], ["concerns", MONTHLY_CHECK_IN_QUESTIONS.concerns],
    ["support_request", MONTHLY_CHECK_IN_QUESTIONS.support_request],
  ];
  return <V cls="space-y-4">{labels.map(([key, label], i) => <AnswerRow key={key} label={label} value={formatAnswer(responses[key])} last={i === labels.length - 1} />)}</V>;
}

/** Web `ClinicalReviewQueueView`. */
export function ClinicalReviewQueueView({ data, refetch, review, onReturn, onCarePlans }: {
  data: ReviewQueue;
  refetch: () => Promise<unknown>;
  review: (input: { recordType: RecordType; recordId: string; summary: string; safetyFlags: string[] }) => Promise<unknown>;
  onReturn?: () => void;
  onCarePlans?: () => void;
}) {
  const [selected, setSelected] = useState<QueueRecord | null>(null);
  const [summary, setSummary] = useState("");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const profiles = useMemo(() => new Map(data.profiles.map((profile) => [profile.id, profile.display_name ?? "Unnamed client"])), [data.profiles]);
  const reviewedIds = useMemo(() => new Set(data.reviews.map((item) => item.record_id)), [data.reviews]);
  const records = useMemo<QueueRecord[]>(() => [
    ...data.intakes.flatMap((item) => item.status === "submitted" && item.submitted_at ? [{ id: item.id, userId: item.user_id, recordType: "intake" as const, responses: item.responses, submittedAt: item.submitted_at }] : []),
    ...data.checkIns.flatMap((item) => item.status === "submitted" && item.submitted_at ? [{ id: item.id, userId: item.user_id, recordType: "monthly_check_in" as const, responses: item.responses, submittedAt: item.submitted_at, reportingMonth: item.reporting_month }] : []),
  ].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)), [data.intakes, data.checkIns]);
  const selectedFlags = selected ? selected.recordType === "intake" ? getIntakeSafetyFlags(selected.responses) : getMonthlyCheckInFlags(selected.responses as Partial<MonthlyCheckInResponses>) : [];
  const selectedSummary = selected?.recordType === "intake" ? buildIntakeSummary(selected.responses) : [];
  const filteredRecords = records.filter((record) => matchesClientSearch(query, profiles.get(record.userId)) && matchesDateRange(record.submittedAt, from, to));

  async function saveReview() {
    if (!selected || !summary.trim()) return;
    setSaving(true);
    try {
      await review({ recordType: selected.recordType, recordId: selected.id, summary: summary.trim(), safetyFlags: selectedFlags });
      await refetch();
      setSummary("");
      notify.success("Clinical review saved.");
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Unable to save the review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <V cls="pb-16">
      <V cls="px-6 pt-6">
        <PageLogoRow>
          {onReturn
            ? <V cls="flex-row"><Btn variant="ghost" onPress={onReturn}><I as={ChevronLeft} cls="size-3" /> App areas</Btn></V>
            : <V cls="flex-row items-center gap-1" onPress={() => router.push("/(app)/choose")}><I as={ChevronLeft} cls="size-3 text-muted-foreground" /><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">App areas</T></V>}
          <V cls="mt-4 flex-row items-start gap-3">
            <V cls="min-w-0 flex-1"><T cls="font-mono text-[10px] uppercase tracking-widest text-primary">Practitioner workspace</T><T h cls="mt-1 font-display text-2xl italic">Clinical review queue</T></V>
          </V>
        </PageLogoRow>
        <T cls="mt-3 text-sm text-muted-foreground">Review submitted intakes and monthly check-ins for your assigned clients.</T>
        {!onReturn && <V cls="mt-4 flex-row"><V cls="min-h-11 items-center justify-center rounded-full bg-primary px-5" onPress={onCarePlans ?? (() => router.push("/(app)/practitioner/care"))}><T cls="text-sm font-semibold text-primary-foreground">Manage client care plans</T></V></V>}
      </V>
      <V cls="px-6">
        <ClientListFilters query={query} onQuery={setQuery} dates={{ from, to, onFrom: setFrom, onTo: setTo, label: "Submission date" }} />
        {filteredRecords.length === 0 ? (
          <V cls="mt-8 rounded-3xl bg-card p-8 items-center ring-1 ring-foreground/10"><I as={FileText} cls="size-6 text-muted-foreground" /><T cls="mt-3 text-sm text-muted-foreground text-center">{records.length ? "No submissions match your search or dates." : "No submitted forms are waiting for review."}</T></V>
        ) : (
          <V cls="mt-8 grid gap-3">
            {filteredRecords.map((record) => (
              <V key={`${record.recordType}-${record.id}`} onPress={() => { setSelected(record); setSummary(""); }} cls={`grid min-h-20 grid-cols-1 items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10 min-[420px]:grid-cols-[minmax(0,1fr)_auto]`}>
                <V cls="min-w-0">
                  <T cls="text-sm font-semibold" numberOfLines={1}>{profiles.get(record.userId)}</T>
                  <T cls="mt-1 text-xs text-muted-foreground">{record.recordType === "intake" ? "Health & Wellness Intake" : `Monthly Check-In, ${record.reportingMonth?.slice(0, 7)}`} · {new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeStyle: "short" }).format(new Date(record.submittedAt))}</T>
                </V>
                <V cls="flex-row">
                  <V cls={`flex-row items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold ${reviewedIds.has(record.id) ? "bg-secondary text-foreground" : "bg-primary text-primary-foreground"}`}>
                    <I as={reviewedIds.has(record.id) ? CheckCircle2 : ShieldAlert} cls="size-3" />
                    <T>{reviewedIds.has(record.id) ? "Reviewed" : "Needs review"}</T>
                  </V>
                </V>
              </V>
            ))}
          </V>
        )}
      </V>

      <Modal visible={!!selected} animationType="slide" onRequestClose={() => setSelected(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: twColors.background }}>
          {selected && (
            <ScrollView keyboardShouldPersistTaps="handled">
              <V cls="p-5">
                <V cls="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
                  <V><T cls="font-mono text-[10px] uppercase tracking-widest text-primary">{selected.recordType === "intake" ? "Intake submission" : "Monthly check-in"}</T><T cls="mt-1 font-display text-3xl italic">{profiles.get(selected.userId)}</T></V>
                  <Btn variant="outline" onPress={() => setSelected(null)}>Close</Btn>
                </V>
                <V cls="mt-4 flex-row"><ClinicPdfDownload report={buildClinicalReport({ recordType: selected.recordType, clientName: profiles.get(selected.userId) ?? "Client", responses: selected.responses, status: "submitted", submittedAt: selected.submittedAt, ...(selected.reportingMonth ? { reportingMonth: selected.reportingMonth } : {}) })} /></V>
                {selectedFlags.length > 0 && (
                  <V cls="mt-6 rounded-2xl bg-primary/10 p-4">
                    <V cls="flex-row items-center gap-2"><I as={ShieldAlert} cls="size-4 text-primary" /><T cls="text-sm font-semibold text-primary">Review flags</T></V>
                    <V cls="mt-2 pl-5">{selectedFlags.map((flag) => <T key={flag} cls="text-sm text-primary">{"•"} {flag}</T>)}</V>
                  </V>
                )}
                {selectedSummary.length > 0 && (
                  <V cls="mt-6 rounded-2xl bg-secondary/35 p-4">
                    <T cls="text-sm font-semibold">Structured clinical summary</T>
                    <V cls="mt-2 space-y-1">{selectedSummary.map((line) => <T key={line} cls="text-sm">{line}</T>)}</V>
                  </V>
                )}
                <V cls="mt-8"><T cls="font-display text-2xl italic">Complete original responses</T><V cls="mt-4"><AnswerList record={selected} /></V></V>
                <V cls="mt-8 rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
                  <T cls="text-sm font-semibold">Practitioner review notes</T>
                  <Field multiline value={summary} onChangeText={setSummary} maxLength={10000} placeholder="Record your review, follow-up or approved next steps." cls="mt-2 min-h-36 w-full rounded-2xl bg-background px-4 py-3 text-base ring-1 ring-foreground/10" />
                  <T cls="mt-2 text-xs leading-5 text-muted-foreground">These notes are visible to authorised reviewers only, not the client.</T>
                  <Btn onPress={() => void saveReview()} disabled={saving || !summary.trim()} cls="mt-4 min-h-12 w-full rounded-full"><I as={saving ? LoaderCircle : CheckCircle2} cls="size-4" />{saving ? "Saving" : "Save clinical review"}</Btn>
                </V>
              </V>
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </V>
  );
}
