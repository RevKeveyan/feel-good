import { describe, expect, it } from "vitest";
import { buildClinicalReport, buildHabitReport, formatReportAnswer } from "./clinic-reports";
import type { MonitoredClient } from "./hub-monitoring";

describe("Clinic PDF report data", () => {
  it("exports original intake answers including medication rows and zero values", () => {
    const report = buildClinicalReport({ recordType: "intake", clientName: "Alex", status: "submitted", submittedAt: "2026-11-28T00:00:00Z", responses: { first_name: "Alex", last_name: "Example" } });
    expect(report.sections.flatMap((section) => section.entries).find((entry) => entry.label === "First name")?.value).toBe("Alex");
    expect(formatReportAnswer([{ name: "Example pod", dose: "1" }])).toBe("name: Example pod; dose: 1");
    expect(formatReportAnswer(0)).toBe("0");
  });
  it("exports every monthly answer without adding private reviewer notes", () => {
    const report = buildClinicalReport({ recordType: "monthly_check_in", clientName: "Alex", status: "submitted", reportingMonth: "2026-11", responses: { overall_wellbeing: 0, biggest_win: "Walking daily", reviewer_notes: "Private" } });
    const answers = report.sections.flatMap((section) => section.entries);
    expect(answers.some((entry) => entry.value === "Walking daily")).toBe(true);
    expect(answers.some((entry) => entry.value === "0")).toBe(true);
    expect(answers.some((entry) => entry.value === "Private")).toBe(false);
  });
  it("exports only supplied clients and both date endpoints with individual tick states", () => {
    const client: MonitoredClient = { id: "a", name: "Alex", habitCount: 1, supplementCount: 1, habitNames: ["Walk"], supplementNames: ["Pod"], habitTicks: [{ habit_index: 0, completed_on: "2026-11-27" }], doseTicks: [{ supplement_index: 0, completed_on: "2026-11-28" }], customHabits: [{ id: "h", title: "Stretch", createdOn: "2026-11-28", completedDates: ["2026-11-28"] }] };
    const report = buildHabitReport([client], "2026-11-27", "2026-11-28");
    expect(report.sections.map((section) => section.title)).toEqual(["Alex", "Alex | 2026-11-27", "Alex | 2026-11-28"]);
    expect(report.sections[1]?.entries).toEqual([{ label: "Habit: Walk", value: "Ticked" }, { label: "Pod or powder: Pod", value: "Not taken" }]);
    expect(report.sections[2]?.entries).toEqual([{ label: "Habit: Walk", value: "Missed" }, { label: "Habit: Stretch", value: "Ticked" }, { label: "Pod or powder: Pod", value: "Taken" }]);
    expect(buildHabitReport([], "2026-11-27", "2026-11-28").sections).toEqual([]);
  });

  it("includes only the clients selected for a monitoring PDF", () => {
    const alex: MonitoredClient = { id: "alex", name: "Alex", habitCount: 1, supplementCount: 0, habitNames: ["Walk"], habitTicks: [{ habit_index: 0, completed_on: "2026-11-28" }], doseTicks: [] };
    const mia: MonitoredClient = { id: "mia", name: "Mia", habitCount: 1, supplementCount: 0, habitNames: ["Stretch"], habitTicks: [], doseTicks: [] };
    const report = buildHabitReport([mia], "2026-11-28", "2026-11-28");
    expect(report.sections.map((section) => section.title)).toEqual(["Mia", "Mia | 2026-11-28"]);
    expect(report.sections.flatMap((section) => section.entries).some((entry) => entry.label === "Habit: Walk")).toBe(false);
    expect(buildHabitReport([alex, mia], "2026-11-28", "2026-11-28").sections.some((section) => section.title === "Alex")).toBe(true);
  });
});