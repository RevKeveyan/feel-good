import { expect, it } from "vitest";
import { greetingForHour } from "./greeting";
it("greets clients for the current time of day", () => {
  expect(greetingForHour(8)).toBe("Good morning");
  expect(greetingForHour(14)).toBe("Good afternoon");
  expect(greetingForHour(20)).toBe("Good evening");
});