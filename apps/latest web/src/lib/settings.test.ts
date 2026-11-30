import { describe, expect, it } from "vitest";
import { passwordChangeSchema, reminderSchema } from "./settings";
import { assertCheckInAvailable, canOpenClinicHub, nextMonthlyDate } from "./clinic-availability";

describe("Clinic form rules", () => {
  it("unlocks the Feel Good Hub only after intake submission", () => {
    expect(canOpenClinicHub(false)).toBe(false);
    expect(canOpenClinicHub(true)).toBe(true);
  });
  it("opens the next check-in one calendar month after submission", () => {
    expect(nextMonthlyDate("2026-11-28T01:00:00Z")).toBe("2026-12-28");
    expect(nextMonthlyDate("2027-01-31T01:00:00Z")).toBe("2027-02-28");
  });
  it("locks a check-in before its due date", () => {
    expect(() => assertCheckInAvailable({ intakeSubmitted: true, nextCheckInDate: "2026-12-28", checkInOpen: false })).toThrow();
    expect(() => assertCheckInAvailable({ intakeSubmitted: true, nextCheckInDate: "2026-11-28", checkInOpen: true })).not.toThrow();
  });
  it("requires a submitted intake before the first check-in", () => {
    expect(() => assertCheckInAvailable({ intakeSubmitted: false, nextCheckInDate: null, checkInOpen: false })).toThrow("Submit your intake");
  });
});
describe("Settings validation", () => {
  it("accepts a daily reminder time and rejects impossible times", () => {
    expect(reminderSchema.safeParse({ daily_enabled: true, reminder_time: "20:00", time_zone: "Australia/Sydney" }).success).toBe(true);
    expect(reminderSchema.safeParse({ daily_enabled: true, reminder_time: "25:99", time_zone: "Australia/Sydney" }).success).toBe(false);
  });
  it("requires the current password and matching new passwords", () => {
    expect(passwordChangeSchema.safeParse({ currentPassword: "", newPassword: "new-example", confirmPassword: "new-example" }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ currentPassword: "old-example", newPassword: "new-example", confirmPassword: "different" }).success).toBe(false);
    expect(passwordChangeSchema.safeParse({ currentPassword: "old-example", newPassword: "new-example", confirmPassword: "new-example" }).success).toBe(true);
  });
});