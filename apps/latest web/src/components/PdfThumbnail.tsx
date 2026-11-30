import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";

/** Renders the first page of a PDF as a small preview image. */
export function PdfThumbnail({ load }: { load: () => Promise<string> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const url = await load();
        const pdfjs = await import("pdfjs-dist");
        const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        const data = new Uint8Array(await (await fetch(url)).arrayBuffer());
        const task = pdfjs.getDocument({ data });
        const doc = await task.promise;
        const page = await doc.getPage(1);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 240 / base.width });
        const c = canvas.current;
        if (cancelled || !c) { await task.destroy(); return; }
        c.width = viewport.width; c.height = viewport.height;
        await page.render({ canvas: c, viewport }).promise;
        await task.destroy();
        if (!cancelled) setState("ready");
      } catch { if (!cancelled) setState("error"); }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-md bg-background ring-1 ring-foreground/10" aria-label="PDF preview" role="img">
    <canvas ref={canvas} className={`h-full w-full object-cover object-top ${state === "ready" ? "" : "hidden"}`} />
    {state !== "ready" && <div className="flex h-full items-center justify-center"><FileText className={`size-6 text-primary ${state === "loading" ? "motion-safe:animate-pulse" : ""}`} /></div>}
  </div>;
}
