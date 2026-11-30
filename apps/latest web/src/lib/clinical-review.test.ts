import { describe, expect, it } from "vitest";
import { canReviewClinicalRecord } from "./clinical-review";

describe("clinical review separation of duties", () => {
  it("blocks practitioners and administrators from reviewing their own submissions", () => {
    const accountId = "538e7c33-bce9-42d4-b3f3-1bce9ff630bd";
    expect(canReviewClinicalRecord(accountId, accountId)).toBe(false);
  });

  it("allows a reviewer to assess a different assigned client", () => {
    expect(canReviewClinicalRecord("1965161b-e53c-46d5-8ff3-55e4971f3c8a", "538e7c33-bce9-42d4-b3f3-1bce9ff630bd")).toBe(true);
  });
});
