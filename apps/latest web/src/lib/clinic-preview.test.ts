import { describe, expect, it } from "vitest";
import { createPreviewIntakeResponses, createPreviewReviewData, previewMonthlyRecord, PREVIEW_MONTHLY_RESPONSES } from "@/lib/clinic-preview";
import { validateCompleteIntake } from "@/lib/clinical-intake";
import { validateMonthlyCheckIn } from "@/lib/monthly-check-in";

describe("local clinical preview", () => {
  it("provides valid intake answers for a complete preview submission", () => {
    expect(validateCompleteIntake(createPreviewIntakeResponses())).toEqual([]);
  });
  it("provides valid monthly sample answers", () => {
    expect(validateMonthlyCheckIn(PREVIEW_MONTHLY_RESPONSES)).toEqual([]);
  });
  it("creates fresh review collections so local reviews cannot leak between previews", () => {
    const first = createPreviewReviewData();
    first.intakes.length = 0;
    expect(createPreviewReviewData().intakes).toHaveLength(1);
  });
  it("keeps a local draft separate from a submitted monthly record", () => {
    const draft = previewMonthlyRecord("2026-11", {}, "draft");
    expect(draft.status).toBe("draft");
    expect(draft.submitted_at).toBeNull();
    expect(previewMonthlyRecord("2026-11", PREVIEW_MONTHLY_RESPONSES).status).toBe("submitted");
  });
});