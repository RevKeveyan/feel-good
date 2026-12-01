import fontUrl from "@fontsource/open-sans/files/open-sans-latin-400-normal.woff?url";
import { logoBounds, logoUrl } from "@/lib/brand-logo";
import type { ClinicReport } from "@/lib/clinic-reports";

/** Called from a browser event only. PDF dependencies and document contents never run server-side. */
export async function createClinicReportPdf(report: ClinicReport): Promise<Blob> {
  const [{ PDFDocument, rgb }, fontkit] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit")]);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit.default);
  const fontResponse = await fetch(fontUrl);
  if (!fontResponse.ok) throw new Error("Unable to load the PDF font. Please try again.");
  const font = await pdf.embedFont(await fontResponse.arrayBuffer(), { subset: true });
  const supported = new Set(font.getCharacterSet());
  const text = (value: string) => Array.from(value.replace(/\r\n?/g, "\n")).map((char) => char === "\n" || supported.has(char.codePointAt(0) ?? 0) ? char : "?").join("");
  const token = (name: string) => {
    const element = document.createElement("span");
    element.style.color = `var(${name})`;
    document.body.appendChild(element);
    const color = getComputedStyle(element).color;
    element.remove();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Unable to prepare PDF colours.");
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    const pixel = context.getImageData(0, 0, 1, 1).data;
    return rgb((pixel[0] ?? 0) / 255, (pixel[1] ?? 0) / 255, (pixel[2] ?? 0) / 255);
  };
  const ink = token("--foreground"), accent = token("--brand-red"), muted = token("--muted-foreground");
  const logoResponse = await fetch(logoUrl);
  if (!logoResponse.ok) throw new Error("Unable to load the report logo. Please try again.");
  const logo = await pdf.embedPng(await logoResponse.arrayBuffer());
  const width = 595.28, height = 841.89, margin = 42, bottom = 52;
  const contentWidth = width - margin * 2;
  const logoScale = 52 / logoBounds.height;
  const logoSize = logoBounds.imageSize * logoScale;
  let page = pdf.addPage([width, height]), y = 0;
  function newPage(first = false) {
    if (!first) page = pdf.addPage([width, height]);
    page.drawImage(logo, {
      x: width - margin - (logoBounds.width + logoBounds.x) * logoScale,
      y: height - margin - (logoBounds.imageSize - logoBounds.y) * logoScale,
      width: logoSize,
      height: logoSize,
    });
    page.drawText(text(first ? report.title : "Clinical report, continued"), { x: margin, y: height - margin - 14, size: first ? 15 : 12, font, color: accent });
    y = height - margin - 40;
    // The subtitle may itself be longer than a line.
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
        if (line && font.widthOfTextAtSize(`${line} ${word}`, size) > maxWidth) { lines.push(line); line = ""; }
        if (font.widthOfTextAtSize(word, size) > maxWidth) {
          if (line) { lines.push(line); line = ""; }
          for (const char of Array.from(word)) {
            if (line && font.widthOfTextAtSize(line + char, size) > maxWidth) { lines.push(line); line = ""; }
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
      // Keep a short final group (for example name, signature and date) together.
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
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

export async function deliverClinicPdf(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: "application/pdf" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (error) { if (error instanceof DOMException && error.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
