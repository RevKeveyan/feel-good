import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { queryOptions } from "@tanstack/react-query";
import { useState } from "react";
import { FileText, LayoutGrid } from "lucide-react";
import { toast } from "sonner";
import { PageLogoRow } from "@/components/BrandLogo";
import { ContactUsCard } from "@/components/ContactUsCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { requireAreaApproval } from "@/lib/area-access.guard";
import { getMyClinicDocuments, getMyClinicFormStatus } from "@/lib/clinic-availability.functions";

const clinicStatusQuery = queryOptions({ queryKey: ["clinic-form-status"], queryFn: () => getMyClinicFormStatus(), staleTime: 0 });

export const Route = createFileRoute("/_authenticated/clinic")({
  ssr: false,
  beforeLoad: () => requireAreaApproval("clinic"),
  loader: async ({ context }) => {
    const status = await context.queryClient.fetchQuery(clinicStatusQuery);
    if (status === null) return { documents: await getMyClinicDocuments() };
    throw redirect({ to: status.intakeSubmitted ? "/clinic/care" : "/clinic/forms" });
  },
  head: () => ({
    meta: [
      { title: "Clinic, The Feel Good Society" },
      { name: "description", content: "Your health forms, results, treatment plan and personalised product details all in one place." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClinicDocumentsPage,
});

function ClinicDocumentsPage() {
  const { documents } = Route.useLoaderData();
  const [opening, setOpening] = useState<string | null>(null);

  async function openDocument(path: string) {
    setOpening(path);
    try {
      const { data, error } = await supabase.storage.from("clinic-docs").createSignedUrl(path, 120);
      if (error || !data?.signedUrl) throw new Error("Unable to open this document.");
      window.location.assign(data.signedUrl);
    } catch {
      toast.error("Unable to open this document.");
    } finally {
      setOpening(null);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-4 p-6">
      <PageLogoRow><h1 className="font-display text-2xl">Clinic</h1></PageLogoRow>
      <p className="text-sm text-muted-foreground">Clinic forms are currently unavailable. You can still open your Clinic PDFs.</p>
      {documents === null && <p role="alert" className="text-sm text-destructive">Unable to load your Clinic documents.</p>}
      {documents?.map(({ kind, title, path }) => (
        <Button
          key={kind}
          variant="outline"
          className="h-auto min-h-12 w-full justify-start whitespace-normal rounded-full text-left"
          disabled={!path || opening !== null}
          onClick={() => { if (path) void openDocument(path); }}
        >
          <FileText aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block">{path && opening === path ? "Opening…" : title}</span>
            {!path && <span className="block text-xs font-normal">Not uploaded</span>}
          </span>
        </Button>
      ))}
      <ContactUsCard className="mt-6" />
      <Button asChild variant="outline" className="min-h-12 w-full rounded-full">
        <Link to="/app"><LayoutGrid /> App areas</Link>
      </Button>
    </div>
  );
}
