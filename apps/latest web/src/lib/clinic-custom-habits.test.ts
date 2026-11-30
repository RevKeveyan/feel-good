import { describe, expect, it } from "vitest";
import { canAddCustomHabit, customHabitTitle } from "./clinic-custom-habits";
describe("Clinic custom habits", () => {
  it("allows Clinic-approved clients to add their own habits", () => {
    expect(canAddCustomHabit("client", "client", true, false)).toBe(true);
    expect(canAddCustomHabit("client", "client", false, true)).toBe(false);
  });
  it("allows assigned practitioners to add client habits, not unassigned practitioners", () => {
    expect(canAddCustomHabit("practitioner", "client", false, true)).toBe(true);
    expect(canAddCustomHabit("practitioner", "client", true, false)).toBe(false);
  });
  it("saves the entered habit trimmed and rejects empty habits", () => {
    expect(customHabitTitle.parse(" Stretch for 10 minutes ")).toBe("Stretch for 10 minutes");
    expect(customHabitTitle.safeParse("   ").success).toBe(false);
  });
});
