export const LIBRARY_MAX_BYTES = 20 * 1024 * 1024;
export function validateLibraryPdf(file: { name: string; size: number; type: string }): string | null {
  if (file.type !== "application/pdf" || !/\.pdf$/i.test(file.name)) return "Choose a PDF file.";
  if (!file.name || file.name.length > 255) return "Use a filename under 256 characters.";
  if (file.size < 1 || file.size > LIBRARY_MAX_BYTES) return "PDFs must be between 1 byte and 20 MB.";
  return null;
}
export function canUploadLibrary(isAdmin: boolean) { return isAdmin; }