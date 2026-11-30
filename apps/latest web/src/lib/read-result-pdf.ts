/** Browser-only extraction. The original report never leaves the device here. */
export async function readResultPdf(file: File): Promise<string> {
  if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) throw new Error("Choose a PDF under 10 MB.");
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const pdf = await task.promise;
  try {
    if (pdf.numPages > 50) throw new Error("Use a report with 50 pages or fewer.");
    const pages: string[] = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const content = await (await pdf.getPage(p)).getTextContent();
      const lines: Map<number, Array<{ x: number; text: string }>> = new Map();
      for (const item of content.items) {
        if (!("str" in item)) continue;
        const y = Math.round((item.transform[5] ?? 0) / 3) * 3;
        const line = lines.get(y) ?? [];
        line.push({ x: item.transform[4] ?? 0, text: item.str }); lines.set(y, line);
      }
      pages.push([...lines.entries()].sort(([a], [b]) => b - a).map(([, line]) => line.sort((a, b) => a.x - b.x).map((i) => i.text).join(" ")).join("\n"));
    }
    const text = pages.join("\n");
    if (!text.trim()) throw new Error("This PDF is a scan without readable text. Use a text-based PDF or enter results from the report manually.");
    return text;
  } finally { await task.destroy(); }
}