import { expect, it } from "vitest";
import { validateClientFile } from "./client-uploads";
it("accepts client PDFs and photos but rejects unsafe types and oversized files", () => {
  expect(validateClientFile({ name: "report.pdf", type: "application/pdf", size: 100 })).toBeNull();
  expect(validateClientFile({ name: "photo.jpg", type: "image/jpeg", size: 100 })).toBeNull();
  expect(validateClientFile({ name: "script.svg", type: "image/svg+xml", size: 100 })).not.toBeNull();
  expect(validateClientFile({ name: "report.pdf", type: "application/pdf", size: 21 * 1024 * 1024 })).not.toBeNull();
});