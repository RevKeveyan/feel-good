import { describe, expect, it } from "vitest";
import { clientDayDetail, filterMonitoring, summariseActivity, type MonitoredClient } from "./hub-monitoring";

describe("Feel Good Hub check-in monitoring", () => {
  it("includes added habits only from their creation day and reads their ticks", () => {
    const client = { id: "a", name: "A", habitCount: 0, supplementCount: 0, habitTicks: [], doseTicks: [], customHabits: [{ id: "h", title: "Stretch", createdOn: "2026-11-28", completedDates: ["2026-11-28"] }] };
    expect(clientDayDetail(client, "2026-11-27").habits).toEqual([]);
    expect(clientDayDetail(client, "2026-11-28").habits).toEqual([{ name: "Stretch", done: true }]);
    expect(filterMonitoring([client], "a", "2026-11-27", "2026-11-28")[0]?.habitPercent).toBe(100);
  });
  const clients: MonitoredClient[] = [
    { id: "a", name: "Suzzi", habitCount: 1, supplementCount: 1, habitTicks: [{ habit_index: 0, completed_on: "2026-11-26" }, { habit_index: 0, completed_on: "2026-11-27" }], doseTicks: [{ completed_on: "2026-11-28", supplement_index: 0 }] },
    { id: "b", name: "Mia", habitCount: 1, supplementCount: 1, habitTicks: [], doseTicks: [] },
  ];

  it("client filter includes only the selected client", () => {
    expect(filterMonitoring(clients, "a", "2026-11-27", "2026-11-28").map((r) => r.id)).toEqual(["a"]);
    expect(filterMonitoring(clients, "", "2026-11-27", "2026-11-28").map((r) => r.id)).toEqual(["b", "a"]);
    expect(filterMonitoring(clients, "unknown", "2026-11-27", "2026-11-28")).toEqual([]);
  });

  it("date filter includes both endpoints and excludes earlier ticks from totals", () => {
    const row = filterMonitoring(clients, "a", "2026-11-27", "2026-11-28")[0];
    expect(row?.days).toEqual([{ date: "2026-11-27", ticks: 1, possible: 2 }, { date: "2026-11-28", ticks: 1, possible: 2 }]);
    expect(row?.habitPercent).toBe(50);
    expect(row?.dosePercent).toBe(50);
  });

  it("allows reviewing a single day even when nothing was ticked", () => {
    const row = filterMonitoring(clients, "b", "2026-11-28", "2026-11-28")[0];
    expect(row?.days).toEqual([{ date: "2026-11-28", ticks: 0, possible: 2 }]);
    expect(row?.habitPercent).toBe(0);
  });

  it("rejects reversed and missing date ranges", () => {
    expect(filterMonitoring(clients, "", "2026-11-28", "2026-11-27")).toEqual([]);
    expect(filterMonitoring(clients, "", "", "2026-11-28")).toEqual([]);
  });
  it("counts habit and dose ticks only within the last 7 days", () => {
    const r = summariseActivity({ id: "a", name: "A", habitCount: 2, supplementCount: 1,
      habitTicks: [{ habit_index: 0, completed_on: "2026-11-28" }, { habit_index: 1, completed_on: "2026-11-27" }, { habit_index: 0, completed_on: "2026-11-01" }],
      doseTicks: [{ completed_on: "2026-11-28" }] }, "2026-11-28");
    expect(r.habitPercent).toBe(14); // 2 of 14
    expect(r.dosePercent).toBe(14); // 1 of 7
    expect(r.days.at(-1)).toEqual({ date: "2026-11-28", ticks: 2, possible: 3 });
    expect(r.lastActive).toBe("2026-11-28");
  });

  it("lists each habit and pod by name with ticked or missed for one day", () => {
    const detail = clientDayDetail({
      id: "a", name: "A", habitCount: 2, supplementCount: 2,
      habitNames: ["Move 30 minutes", "Hydrate well"], supplementNames: ["Personalised Precision Pod", "Personalised Precision Powder"],
      habitTicks: [{ habit_index: 0, completed_on: "2026-11-28" }],
      doseTicks: [{ completed_on: "2026-11-28", supplement_index: 1 }],
    }, "2026-11-28");
    expect(detail.habits).toEqual([
      { name: "Move 30 minutes", done: true },
      { name: "Hydrate well", done: false },
    ]);
    expect(detail.supplements).toEqual([
      { name: "Personalised Precision Pod", done: false },
      { name: "Personalised Precision Powder", done: true },
    ]);
  });

  it("shows every habit and pod as missed on a day with no ticks", () => {
    const detail = clientDayDetail({
      id: "a", name: "A", habitCount: 1, supplementCount: 1,
      habitNames: ["Move 30 minutes"], supplementNames: ["Personalised Precision Pod"],
      habitTicks: [{ habit_index: 0, completed_on: "2026-11-27" }],
      doseTicks: [{ completed_on: "2026-11-27", supplement_index: 0 }],
    }, "2026-11-28");
    expect(detail.habits[0]).toEqual({ name: "Move 30 minutes", done: false });
    expect(detail.supplements[0]).toEqual({ name: "Personalised Precision Pod", done: false });
  });
});
