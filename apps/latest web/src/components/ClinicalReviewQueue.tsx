import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { CheckCircle2, ChevronLeft, ClipboardCheck, FileText, LoaderCircle, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ClientListFilters } from "@/components/ClientListFilters";
import { ClinicPdfDownload } from "@/components/ClinicPdfDownload";
import { buildClinicalReport } from "@/lib/clinic-reports";
import { matchesClientSearch, matchesDateRange } from "@/lib/client-list-filters";
import { PageLogoRow } from "@/components/BrandLogo";
import { getClinicalReviewQueue, submitClinicalReview } from "@/lib/clinical-review.functions";
import { ALL_INTAKE_FIELDS, buildIntakeSummary, getIntakeSafetyFlags, isIntakeFieldVisible, type IntakeResponses } from "@/lib/clinical-intake";
import { MONTHLY_CHECK_IN_QUESTIONS, getMonthlyCheckInFlags, type MonthlyCheckInResponses } from "@/lib/monthly-check-in";

export const clinicalReviewQuery = queryOptions({
  queryKey: ["clinical-review-queue"],
  queryFn: () => getClinicalReviewQueue(),
  staleTime: 0,
});

type RecordType = "intake" | "monthly_check_in";
type QueueRecord = {
  id: string;
  userId: string;
  recordType: RecordType;
  responses: Record<string, unknown>;
  submittedAt: string;
  reportingMonth?: string;
};

function formatAnswer(value: unknown): string {
  if (value === undefined || value === null || value === "") return "Not provided";
  if (Array.isArray(value)) {
    if (value.length === 0) return "None selected";
    return value.map((item) => {
      if (item && typeof item === "object" && !Array.isArray(item)) {
        return Object.entries(item).filter(([, cell]) => typeof cell === "string" && cell.trim()).map(([key, cell]) => `${key}: ${String(cell)}`).join("; ");
      }
      return String(item);
    }).filter(Boolean).join(" | ");
  }
  return String(value);
}

function AnswerList({ record }: { record: QueueRecord }) {
  if (record.recordType === "intake") {
    const responses = record.responses as IntakeResponses;
    return (
      <dl className="space-y-4">
        {ALL_INTAKE_FIELDS.filter((field) => isIntakeFieldVisible(field, responses)).map((field) => (
          <div key={field.id} className="grid gap-1 border-b border-border pb-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:gap-4">
            <dt className="text-xs font-semibold text-muted-foreground">{field.label.replace(/\*$/, "")}</dt>
            <dd className="whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{formatAnswer(responses[field.id])}</dd>
          </div>
        ))}
      </dl>
    );
  }
  const responses = record.responses as Partial<MonthlyCheckInResponses>;
  const labels: Array<[keyof MonthlyCheckInResponses, string]> = [
    ["overall_wellbeing", MONTHLY_CHECK_IN_QUESTIONS.overall_wellbeing],
    ["energy", MONTHLY_CHECK_IN_QUESTIONS.energy],
    ["sleep_quality", MONTHLY_CHECK_IN_QUESTIONS.sleep_quality],
    ["stress", MONTHLY_CHECK_IN_QUESTIONS.stress],
    ["symptom_change", MONTHLY_CHECK_IN_QUESTIONS.symptom_change],
    ["changed_areas", MONTHLY_CHECK_IN_QUESTIONS.changed_areas],
    ["symptom_details", MONTHLY_CHECK_IN_QUESTIONS.symptom_details],
    ["adherence", MONTHLY_CHECK_IN_QUESTIONS.adherence],
    ["medication_changes", "Medication or supplement changes"],
    ["medication_change_details", "Medication or supplement change details"],
    ["unwanted_effects", "Unwanted effects"],
    ["unwanted_effect_details", "Unwanted effect details"],
    ["biggest_win", MONTHLY_CHECK_IN_QUESTIONS.biggest_win],
    ["concerns", MONTHLY_CHECK_IN_QUESTIONS.concerns],
    ["support_request", MONTHLY_CHECK_IN_QUESTIONS.support_request],
  ];
  return <dl className="space-y-4">{labels.map(([key, label]) => <div key={key} className="grid gap-1 border-b border-border pb-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:gap-4"><dt className="text-xs font-semibold text-muted-foreground">{label}</dt><dd className="whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere]">{formatAnswer(responses[key])}</dd></div>)}</dl>;
}

export function ClinicalReviewQueue() {
  const { data, refetch } = useSuspenseQuery(clinicalReviewQuery);
  const review = useServerFn(submitClinicalReview);
  return <ClinicalReviewQueueView data={data} refetch={refetch} review={review} />;
}

export function ClinicalReviewQueueView({ data, refetch, review, onReturn }: {
  data: Awaited<ReturnType<typeof getClinicalReviewQueue>>;
  refetch: () => Promise<unknown>;
  review: (input: { data: { recordType: RecordType; recordId: string; summary: string; safetyFlags: string[] } }) => Promise<unknown>;
  onReturn?: () => void;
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
    ...data.intakes.flatMap((item) => item.status === "submitted" && item.submitted_at ? [{ id: item.id, userId: item.user_id, recordType: "intake" as const, responses: item.responses as Record<string, unknown>, submittedAt: item.submitted_at }] : []),
    ...data.checkIns.flatMap((item) => item.status === "submitted" && item.submitted_at ? [{ id: item.id, userId: item.user_id, recordType: "monthly_check_in" as const, responses: item.responses as Record<string, unknown>, submittedAt: item.submitted_at, reportingMonth: item.reporting_month }] : []),
  ].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)), [data.intakes, data.checkIns]);

  const selectedFlags = selected ? selected.recordType === "intake" ? getIntakeSafetyFlags(selected.responses) : getMonthlyCheckInFlags(selected.responses as Partial<MonthlyCheckInResponses>) : [];
  const selectedSummary = selected?.recordType === "intake" ? buildIntakeSummary(selected.responses) : [];

  const filteredRecords = records.filter((record) => matchesClientSearch(query, profiles.get(record.userId)) && matchesDateRange(record.submittedAt, from, to));

  function openRecord(record: QueueRecord) {
    setSelected(record);
    setSummary("");
  }

  async function saveReview() {
    if (!selected || !summary.trim()) return;
    setSaving(true);
    try {
      await review({ data: { recordType: selected.recordType, recordId: selected.id, summary: summary.trim(), safetyFlags: selectedFlags } });
      await refetch();
      setSummary("");
      toast.success("Clinical review saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save the review.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-background pb-16 text-foreground">
      <header className="mx-auto max-w-5xl px-6 pt-6 sm:px-8">
        <PageLogoRow><div>
          {onReturn ? <Button variant="ghost" onClick={onReturn}><ChevronLeft className="size-3" /> App areas</Button> : <Link to="/app" className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"><ChevronLeft className="size-3" /> App areas</Link>}
          <div className="mt-4 flex items-start gap-3"><span className="hidden size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground sm:grid"><ClipboardCheck className="size-5" /></span><div className="min-w-0"><p className="font-mono text-[10px] uppercase tracking-widest text-primary">Practitioner workspace</p><h1 className="mt-1 font-display text-2xl italic sm:text-3xl">Clinical review queue</h1></div></div>
        </div></PageLogoRow>
        <p className="mt-3 text-sm text-muted-foreground">Review submitted intakes and monthly check-ins for your assigned clients.</p>
        {!onReturn && <Link to="/practitioner/care" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Manage client care plans</Link>}
      </header>
      <main className="mx-auto max-w-5xl px-6 sm:px-8">
        <ClientListFilters query={query} onQuery={setQuery} dates={{ from, to, onFrom: setFrom, onTo: setTo, label: "Submission date" }} />
        {filteredRecords.length === 0 ? <div className="mt-8 rounded-3xl bg-card p-8 text-center ring-1 ring-foreground/10"><FileText className="mx-auto size-6 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">{records.length ? "No submissions match your search or dates." : "No submitted forms are waiting for review."}</p></div> : <div className="mt-8 grid gap-3">{filteredRecords.map((record) => <button key={`${record.recordType}-${record.id}`} type="button" onClick={() => openRecord(record)} className="grid min-h-20 grid-cols-1 items-center gap-3 rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/10 transition hover:ring-primary/40 min-[420px]:grid-cols-[minmax(0,1fr)_auto]"><span className="min-w-0"><span className="block truncate text-sm font-semibold">{profiles.get(record.userId)}</span><span className="mt-1 block text-xs text-muted-foreground">{record.recordType === "intake" ? "Health & Wellness Intake" : `Monthly Check-In, ${record.reportingMonth?.slice(0, 7)}`} · {new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeStyle: "short" }).format(new Date(record.submittedAt))}</span></span><span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold ${reviewedIds.has(record.id) ? "bg-secondary text-foreground" : "bg-primary text-primary-foreground"}`}>{reviewedIds.has(record.id) ? <CheckCircle2 className="size-3" /> : <ShieldAlert className="size-3" />}{reviewedIds.has(record.id) ? "Reviewed" : "Needs review"}</span></button>)}</div>}
      </main>

      {selected && <div className="fixed inset-0 z-50 overflow-y-auto bg-foreground/40 p-0 backdrop-blur-sm sm:p-4" role="dialog" aria-modal="true" aria-label="Clinical submission review"><div className="mx-auto min-h-dvh max-w-4xl bg-background p-5 shadow-2xl sm:my-6 sm:min-h-0 sm:rounded-3xl sm:p-8"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4"><div><p className="font-mono text-[10px] uppercase tracking-widest text-primary">{selected.recordType === "intake" ? "Intake submission" : "Monthly check-in"}</p><h2 className="mt-1 font-display text-3xl italic">{profiles.get(selected.userId)}</h2></div><Button variant="outline" onClick={() => setSelected(null)}>Close</Button></div>
        <div className="mt-4"><ClinicPdfDownload report={buildClinicalReport({ recordType: selected.recordType, clientName: profiles.get(selected.userId) ?? "Client", responses: selected.responses, status: "submitted", submittedAt: selected.submittedAt, ...(selected.reportingMonth ? { reportingMonth: selected.reportingMonth } : {}) })} /></div>
        {selectedFlags.length > 0 && <section className="mt-6 rounded-2xl bg-primary/10 p-4"><h3 className="flex items-center gap-2 text-sm font-semibold text-primary"><ShieldAlert className="size-4" /> Review flags</h3><ul className="mt-2 list-disc pl-5 text-sm text-primary">{selectedFlags.map((flag) => <li key={flag}>{flag}</li>)}</ul></section>}
        {selectedSummary.length > 0 && <section className="mt-6 rounded-2xl bg-secondary/35 p-4"><h3 className="text-sm font-semibold">Structured clinical summary</h3><ul className="mt-2 space-y-1 text-sm">{selectedSummary.map((line) => <li key={line}>{line}</li>)}</ul></section>}
        <section className="mt-8"><h3 className="font-display text-2xl italic">Complete original responses</h3><div className="mt-4"><AnswerList record={selected} /></div></section>
        <section className="mt-8 rounded-3xl bg-card p-5 ring-1 ring-foreground/10"><label className="text-sm font-semibold">Practitioner review notes<textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={6} maxLength={10000} placeholder="Record your review, follow-up or approved next steps." className="mt-2 min-h-36 w-full rounded-2xl bg-background px-4 py-3 text-base ring-1 ring-foreground/10 outline-none focus:ring-2 focus:ring-primary/40 sm:text-sm" /></label><p className="mt-2 text-xs leading-5 text-muted-foreground">These notes are visible to authorised reviewers only, not the client.</p><Button onClick={saveReview} disabled={saving || !summary.trim()} className="mt-4 min-h-12 w-full rounded-full sm:w-auto">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}{saving ? "Saving" : "Save clinical review"}</Button></section>
      </div></div>}
    </div>
  );
}
