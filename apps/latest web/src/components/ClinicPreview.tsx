import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageLogoRow } from "@/components/BrandLogo";
import { ClinicIntakeFormView } from "@/components/ClinicIntakeForm";
import { MonthlyCheckInFormView } from "@/components/MonthlyCheckInForm";
import { ClinicalReviewQueueView } from "@/components/ClinicalReviewQueue";
import { AdminAreaApprovalsView } from "@/components/AdminAreaApprovals";
import { createPreviewIntakeResponses, createPreviewReviewData, previewIntake, previewMonthlyRecord, PREVIEW_CLIENT_ID, PREVIEW_DATE, PREVIEW_MONTHLY_RESPONSES, type PreviewIntakeData, type PreviewMonthlyData } from "@/lib/clinic-preview";
import type { AccessStatus, AppArea } from "@/lib/area-access";
import { ClinicLibraryPreview } from "@/components/ClinicLibraryPreview";

const localRefresh = async () => undefined;

export function ClinicIntakePreview({ onReturn, onComplete, onHome, initialSubmitted = false }: { onReturn: () => void; onComplete?: () => void; onHome?: () => void; initialSubmitted?: boolean }) {
  const [data, setData] = useState<PreviewIntakeData>({ displayName: "Suzzi Hartery", intake: initialSubmitted ? previewIntake(createPreviewIntakeResponses(), "submitted", 8) : null });
  const [revision, setRevision] = useState(0);
  return <>
    <div className="flex flex-wrap gap-2 border-b border-border px-6 py-4">
      <Button variant="outline" size="sm" onClick={() => { setData({ displayName: "Suzzi Hartery", intake: previewIntake(createPreviewIntakeResponses()) }); setRevision((value) => value + 1); }}>Use sample answers</Button>
      <Button variant="ghost" size="sm" onClick={() => { setData({ displayName: "Suzzi Hartery", intake: null }); setRevision((value) => value + 1); }}>Start blank</Button>
    </div>
    <ClinicIntakeFormView key={revision} data={data} preview onReturn={onReturn} onComplete={onComplete} onHome={onHome} refetch={localRefresh}
      saveDraft={async ({ data: input }) => { setData({ displayName: "Suzzi Hartery", intake: previewIntake(input.responses, "draft", input.currentStep) }); }}
      submit={async ({ data: input }) => { setData({ displayName: "Suzzi Hartery", intake: previewIntake(input.responses, "submitted", 8) }); }} />
  </>;
}

export function MonthlyCheckInPreview({ onReturn, onHome }: { onReturn: () => void; onHome?: () => void }) {
  const [data, setData] = useState<PreviewMonthlyData>({ displayName: "Suzzi Hartery", availability: { intakeSubmitted: true, nextCheckInDate: "2026-11-01", checkInOpen: true }, records: [
    previewMonthlyRecord("2026-09", { ...PREVIEW_MONTHLY_RESPONSES, overall_wellbeing: 5, energy: 4, sleep_quality: 4, stress: 7 }),
    previewMonthlyRecord("2026-10", { ...PREVIEW_MONTHLY_RESPONSES, overall_wellbeing: 6, energy: 6, sleep_quality: 5, stress: 5 }),
  ].reverse() });
  return <MonthlyCheckInFormView data={data} onReturn={onReturn} onHome={onHome} refetch={localRefresh}
    saveDraft={async ({ data: input }) => { setData((previous) => ({ ...previous, records: [previewMonthlyRecord(input.reportingMonth, input.responses, "draft"), ...previous.records.filter((item) => item.reporting_month !== `${input.reportingMonth}-01`)] })); }}
    submit={async ({ data: input }) => { setData((previous) => ({ ...previous, availability: { intakeSubmitted: true, nextCheckInDate: "2026-12-28", checkInOpen: false }, records: [previewMonthlyRecord(input.reportingMonth, input.responses), ...previous.records.filter((item) => item.reporting_month !== `${input.reportingMonth}-01`)] })); }} />;
}

export function ClinicalReviewPreview({ onReturn }: { onReturn: () => void }) {
  const [data, setData] = useState(createPreviewReviewData);
  return <ClinicalReviewQueueView data={data} onReturn={onReturn} refetch={localRefresh}
    review={async ({ data: input }) => { setData((previous) => ({ ...previous, reviews: [{ id: `preview-review-${previous.reviews.length}`, client_id: PREVIEW_CLIENT_ID, reviewer_id: "preview-practitioner", record_type: input.recordType, record_id: input.recordId, summary: input.summary, safety_flags: input.safetyFlags, created_at: PREVIEW_DATE }, ...previous.reviews] })); }} />;
}

export function AdminPreview({ onManageCare }: { onManageCare: () => void }) {
  const [library, setLibrary] = useState(false);
  const [access, setAccess] = useState<Array<{ user_id: string; area: AppArea; status: AccessStatus; requested_at: string; reviewed_at: string | null }>>([
    { user_id: PREVIEW_CLIENT_ID, area: "clinic", status: "pending", requested_at: PREVIEW_DATE, reviewed_at: null },
    { user_id: PREVIEW_CLIENT_ID, area: "challenge", status: "approved", requested_at: PREVIEW_DATE, reviewed_at: PREVIEW_DATE },
  ]);
  const list = useCallback(async () => ({ profiles: [{ id: PREVIEW_CLIENT_ID, display_name: "Suzzi Hartery", email: "member@example.test" }], access }), [access]);
  if (library) return <ClinicLibraryPreview administration onBack={() => setLibrary(false)} />;
  return <div className="px-6 pb-8 pt-6 sm:px-8">
    <PageLogoRow><h1 className="font-display text-3xl">Administration</h1></PageLogoRow>
    <div className="mb-8" />
    <Button variant="outline" className="mb-5 min-h-12 w-full rounded-full" onClick={onManageCare}>Manage client care plans</Button>
    <Button variant="outline" className="mb-5 min-h-12 w-full rounded-full" onClick={() => setLibrary(true)}>Manage Library PDFs</Button>
    <AdminAreaApprovalsView list={list} review={async ({ data: input }) => { setAccess((previous) => previous.map((item) => item.area === input.area ? { ...item, status: input.status } : item)); }} />
  </div>;
}
