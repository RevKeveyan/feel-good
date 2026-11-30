import { useState } from "react";
import { Download, FileDown, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ClinicReport } from "@/lib/clinic-reports";
import { cn } from "@/lib/utils";

export function ClinicPdfDownload({ report, disabled = false, className }: { report: ClinicReport; disabled?: boolean; className?: string }) {
  const [ready, setReady] = useState<{ key: string; blob: Blob; deliver: (blob: Blob, filename: string) => Promise<void> } | null>(null);
  const [busy, setBusy] = useState(false);
  const key = JSON.stringify(report);
  const file = ready?.key === key ? ready.blob : null;
  async function act() {
    if (disabled || busy) return;
    setBusy(true);
    try {
      if (file && ready) await ready.deliver(file, report.filename);
      else {
        const { createClinicReportPdf, deliverClinicPdf } = await import("@/lib/clinic-report-pdf");
        setReady({ key, blob: await createClinicReportPdf(report), deliver: deliverClinicPdf });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to prepare the PDF. Please try again.");
    } finally { setBusy(false); }
  }
  return <Button type="button" variant="outline" size="sm" className={cn("min-h-11 max-w-full", className)} disabled={disabled || busy} onClick={act}>
    {busy ? <LoaderCircle className="size-4 animate-spin" /> : file ? <Download className="size-4" /> : <FileDown className="size-4" />}
    {busy ? "Preparing PDF" : file ? "Download PDF" : "Prepare PDF"}
  </Button>;
}