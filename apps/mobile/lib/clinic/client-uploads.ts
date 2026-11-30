export const CLIENT_UPLOAD_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
export const CLIENT_UPLOAD_MAX_BYTES = 20 * 1024 * 1024;
export function validateClientFile(file: { name: string; size: number; type: string }): string | null {
  if (!file.name || file.name.length > 255) return "Use a filename under 256 characters.";
  if (!CLIENT_UPLOAD_MIME_TYPES.includes(file.type)) return "Choose a PDF or a JPG, PNG, WebP or HEIC photo.";
  if (file.size === 0 || file.size > CLIENT_UPLOAD_MAX_BYTES) return "Each file must be between 1 byte and 20 MB.";
  return null;
}