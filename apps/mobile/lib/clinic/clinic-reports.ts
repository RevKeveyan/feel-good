import { INTAKE_STEPS } from "@/lib/clinic/clinical-intake-definition";
import { isIntakeFieldVisible } from "@/lib/clinic/clinical-intake";
import { MONTHLY_CHECK_IN_QUESTIONS } from "@/lib/clinic/monthly-check-in";
import { clientDayDetail, filterMonitoring, type MonitoredClient } from "@/lib/clinic/hub-monitoring";

export type ReportSection = { title: string; entries: { label: string; value: string }[] };
export type ClinicReport = { title: string; subtitle: string; filename: string; sections: ReportSection[] };

export function formatReportAnswer(value: unknown): string {
  if (value === undefined || value === null || value === "") return "Not provided";
  if (Array.isArray(value)) return value.length ? value.map(formatReportAnswer).join("\n") : "None selected";
  if (typeof value === "object") return Object.entries(value).map(([key, cell]) => `${key}: ${formatReportAnswer(cell)}`).join("; ");
  return String(value);
}

const monthlyLabels = {
  overall_wellbeing: MONTHLY_CHECK_IN_QUESTIONS.overall_wellbeing,
  energy: MONTHLY_CHECK_IN_QUESTIONS.energy,
  sleep_quality: MONTHLY_CHECK_IN_QUESTIONS.sleep_quality,
  stress: MONTHLY_CHECK_IN_QUESTIONS.stress,
  symptom_change: MONTHLY_CHECK_IN_QUESTIONS.symptom_change,
  changed_areas: MONTHLY_CHECK_IN_QUESTIONS.changed_areas,
  symptom_details: MONTHLY_CHECK_IN_QUESTIONS.symptom_details,
  adherence: MONTHLY_CHECK_IN_QUESTIONS.adherence,
  medication_changes: "Medication or supplement changes",
  medication_change_details: "Medication or supplement change details",
  unwanted_effects: "Unwanted effects",
  unwanted_effect_details: "Unwanted effect details",
  biggest_win: MONTHLY_CHECK_IN_QUESTIONS.biggest_win,
  concerns: MONTHLY_CHECK_IN_QUESTIONS.concerns,
  support_request: MONTHLY_CHECK_IN_QUESTIONS.support_request,
};

function filenamePart(value: string) { return value.replace(/[^a-zA-Z0-9-]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "client"; }
function submittedDate(value: string) {
  return new Intl.DateTimeFormat("en-AU", { dateStyle: "medium", timeStyle: "short", timeZone: "Australia/Sydney" }).format(new Date(value));
}

/** Export only the form responses already authorised and loaded by the caller, never private review notes. */
export function buildClinicalReport(input: {
  recordType: "intake" | "monthly_check_in";
  clientName: string;
  responses: Record<string, unknown>;
  status: "draft" | "submitted";
  submittedAt?: string | null;
  reportingMonth?: string;
  formVersion?: string;
}): ClinicReport {
  const title = input.recordType === "intake" ? "Health & Wellness Intake" : "Monthly Health Check-In";
  const metadata = [
    { label: "Client", value: input.clientName },
    { label: "Status", value: input.status === "submitted" ? "Submitted, read-only" : "Draft, not submitted" },
    ...(input.submittedAt ? [{ label: "Submitted (Sydney time)", value: submittedDate(input.submittedAt) }] : []),
    ...(input.reportingMonth ? [{ label: "Reporting month", value: input.reportingMonth.slice(0, 7) }] : []),
    ...(input.formVersion ? [{ label: "Form version", value: input.formVersion }] : []),
  ];
  const answers: ReportSection[] = input.recordType === "intake"
    ? INTAKE_STEPS.flatMap((step) => step.sections.map((section) => ({
      title: section.title,
      entries: section.fields.filter((field) => isIntakeFieldVisible(field, input.responses)).map((field) => ({ label: field.label.replace(/\*$/, ""), value: formatReportAnswer(input.responses[field.id]) })),
    })).filter((section) => section.entries.length))
    : [{ title: "Original responses", entries: Object.entries(monthlyLabels).map(([key, label]) => ({ label, value: formatReportAnswer(input.responses[key]) })) }];
  return {
    title, subtitle: input.clientName,
    filename: `${input.recordType}-${filenamePart(input.clientName)}-${input.reportingMonth?.slice(0, 7) ?? input.submittedAt?.slice(0, 10) ?? "draft"}.pdf`,
    sections: [{ title: "Form details", entries: metadata }, ...answers],
  };
}

/** Keep the exported client list and inclusive date window identical to the visible monitoring filters. */
export function buildHabitReport(clients: MonitoredClient[], from: string, to: string): ClinicReport {
  const rows = filterMonitoring(clients, "", from, to);
  return {
    title: "Feel Good Hub Habit Report", subtitle: `${from} to ${to}`,
    filename: `clinic-habits-${from}-to-${to}.pdf`,
    sections: rows.flatMap((row) => {
      const client = clients.find((item) => item.id === row.id);
      if (!client) return [];
      return [
        { title: row.name, entries: [{ label: "Date range", value: `${from} to ${to} (inclusive)` }, { label: "Habit completion", value: `${row.habitPercent}%` }, { label: "Pod and powder completion", value: `${row.dosePercent}%` }] },
        ...row.days.map((day) => {
          const detail = clientDayDetail(client, day.date);
          return { title: `${row.name} | ${day.date}`, entries: [
            ...detail.habits.map((habit) => ({ label: `Habit: ${habit.name}`, value: habit.done ? "Ticked" : "Missed" })),
            ...detail.supplements.map((dose) => ({ label: `Pod or powder: ${dose.name}`, value: dose.done ? "Taken" : "Not taken" })),
            ...(!detail.habits.length && !detail.supplements.length ? [{ label: "Activity", value: "No habits or products listed for this day" }] : []),
          ] };
        }),
      ];
    }),
  };
}