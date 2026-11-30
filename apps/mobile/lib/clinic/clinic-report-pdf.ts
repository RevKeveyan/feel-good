/**
 * Mobile port of web `src/lib/clinic-report-pdf.ts`: identical page size, margins, font sizes,
 * colours and pagination. The file is written to the cache and handed to the share sheet,
 * which is the phone equivalent of the web's download / `navigator.share`.
 */
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Asset } from "expo-asset";
import { decode, encode } from "base64-arraybuffer";
import type { ClinicReport } from "@/lib/clinic/clinic-reports";

const FONT = require("@expo-google-fonts/open-sans/400Regular/OpenSans_400Regular.ttf");
const LOGO = require("../../assets/brand/tfgs-wordmark.png");
// Wordmark bounds inside the 1200×1200 artwork (see components/tw.tsx BrandLogo).
const LOGO_BOX = { x: 50, y: 345, w: 1060, h: 495, full: 1200 };

async function assetBytes(module: number): Promise<ArrayBuffer> {
  const asset = Asset.fromModule(module);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  return decode(base64);
}

/** Returns a local file URI of the generated PDF. */
export async function createClinicReportPdf(report: ClinicReport): Promise<string> {
  const [{ PDFDocument, rgb }, fontkit] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit")]);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit((fontkit as unknown as { default?: unknown }).default as never ?? (fontkit as never));
  let font: import("pdf-lib").PDFFont;
  try { font = await pdf.embedFont(await assetBytes(FONT), { subset: true }); }
  catch { throw new Error("Unable to load the PDF font. Please try again."); }
  const supported = new Set(font.getCharacterSet());
  const text = (value: string) => Array.from(value.replace(/\r\n?/g, "\n")).map((char) => char === "\n" || supported.has(char.codePointAt(0) ?? 0) ? char : "?").join("");
  // Web theme tokens: --foreground #000, --brand-red #E00B10, --muted-foreground #4D4D4D.
  const ink = rgb(0, 0, 0), accent = rgb(224 / 255, 11 / 255, 16 / 255), muted = rgb(77 / 255, 77 / 255, 77 / 255);
  let logo: import("pdf-lib").PDFImage;
  try { logo = await pdf.embedPng(await assetBytes(LOGO)); }
  catch { throw new Error("Unable to load the report logo. Please try again."); }
  const width = 595.28, height = 841.89, margin = 42, bottom = 52;
  const contentWidth = width - margin * 2;
  let page = pdf.addPage([width, height]), y = 0;
  const logoScale = 52 / LOGO_BOX.h;
  const logoWidth = LOGO_BOX.w * logoScale;
  function newPage(first = false) {
    if (!first) page = pdf.addPage([width, height]);
    const x = width - margin - logoWidth, top = height - margin;
    page.drawImage(logo!, { x: x - LOGO_BOX.x * logoScale, y: top - (LOGO_BOX.full - LOGO_BOX.y) * logoScale, width: LOGO_BOX.full * logoScale, height: LOGO_BOX.full * logoScale });
    page.drawText(text(first ? report.title : "Clinical report, continued"), { x: margin, y: height - margin - 14, size: first ? 15 : 12, font, color: accent });
    y = height - margin - 40;
    for (const line of wrap(report.subtitle, 10, contentWidth - 100)) {
      page.drawText(line, { x: margin, y, size: 10, font, color: muted });
      y -= 14;
    }
    y -= 30;
  }
  function wrap(value: string, size: number, maxWidth = contentWidth): string[] {
    const lines: string[] = [];
    for (const paragraph of text(value).split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        if (line && font!.widthOfTextAtSize(`${line} ${word}`, size) > maxWidth) { lines.push(line); line = ""; }
        if (font!.widthOfTextAtSize(word, size) > maxWidth) {
          if (line) { lines.push(line); line = ""; }
          for (const char of Array.from(word)) {
            if (line && font!.widthOfTextAtSize(line + char, size) > maxWidth) { lines.push(line); line = ""; }
            line += char;
          }
        } else line = line ? `${line} ${word}` : word;
      }
      lines.push(line);
    }
    return lines;
  }
  function ensure(space: number) { if (y - space < bottom) newPage(); }
  newPage(true);
  for (const section of report.sections) {
    const heading = wrap(section.title, 12);
    const entryHeight = (entry: { label: string; value: string }) => wrap(entry.label, 9).length * 13 + wrap(entry.value, 10).length * 15 + 9;
    const firstEntry = section.entries[0];
    const firstSpace = firstEntry ? Math.min(180, entryHeight(firstEntry)) : 0;
    const shortGroup = section.entries.length <= 3 ? section.entries.reduce((sum, entry) => sum + entryHeight(entry), 0) : 0;
    ensure(heading.length * 17 + 8 + (shortGroup && shortGroup < 180 ? shortGroup : firstSpace));
    for (const line of heading) { page.drawText(line, { x: margin, y, size: 12, font, color: accent }); y -= 17; }
    y -= 8;
    const continuedPage = (space: number) => {
      if (y - space >= bottom) return;
      newPage();
      for (const line of wrap(`${section.title} (continued)`, 12)) { page.drawText(line, { x: margin, y, size: 12, font, color: accent }); y -= 17; }
      y -= 8;
    };
    for (const [index, entry] of section.entries.entries()) {
      const tail = section.entries.slice(index);
      if (tail.length <= 3) {
        const tailHeight = tail.reduce((sum, item) => sum + entryHeight(item), 0);
        if (tailHeight < 180) continuedPage(tailHeight);
      }
      const labels = wrap(entry.label, 9);
      continuedPage(Math.min(180, entryHeight(entry)));
      for (const line of labels) { page.drawText(line, { x: margin, y, size: 9, font, color: muted }); y -= 13; }
      for (const line of wrap(entry.value, 10)) {
        continuedPage(15);
        page.drawText(line, { x: margin, y, size: 10, font, color: ink });
        y -= 15;
      }
      y -= 9;
    }
    y -= 10;
  }
  const pages = pdf.getPages();
  pages.forEach((sheet, index) => {
    sheet.drawText("Private clinical information", { x: margin, y: 28, size: 8, font, color: muted });
    sheet.drawText(`${index + 1} / ${pages.length}`, { x: width - margin - 35, y: 28, size: 8, font, color: muted });
  });
  pdf.setTitle(report.title);
  pdf.setAuthor("The Feel Good Society");
  const bytes = await pdf.save();
  const uri = `${FileSystem.cacheDirectory}${report.filename.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  await FileSystem.writeAsStringAsync(uri, encode(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer), { encoding: FileSystem.EncodingType.Base64 });
  return uri;
}

export async function deliverClinicPdf(uri: string, filename: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error("Sharing is not available on this device.");
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: filename, UTI: "com.adobe.pdf" });
}
