import { expect, it } from "vitest";
import { canUploadLibrary, validateLibraryPdf } from "./clinic-library";
it("only administrators upload shared Library PDFs", () => {
  expect(canUploadLibrary(true)).toBe(true);
  expect(canUploadLibrary(false)).toBe(false);
});
it("Library accepts PDFs only", () => {
  expect(validateLibraryPdf({ name: "guide.pdf", size: 100, type: "application/pdf" })).toBeNull();
  expect(validateLibraryPdf({ name: "photo.jpg", size: 100, type: "image/jpeg" })).not.toBeNull();
});
it("rejects empty or oversized Library PDFs", () => {
  expect(validateLibraryPdf({ name: "guide.pdf", size: 20 * 1024 * 1024, type: "application/pdf" })).toBeNull();
  expect(validateLibraryPdf({ name: "guide.pdf", size: 20 * 1024 * 1024 + 1, type: "application/pdf" })).not.toBeNull();
  expect(validateLibraryPdf({ name: "guide.pdf", size: 0, type: "application/pdf" })).not.toBeNull();
});