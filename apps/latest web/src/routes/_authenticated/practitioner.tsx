import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { ClinicalReviewQueue, clinicalReviewQuery } from "@/components/ClinicalReviewQueue";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/practitioner")({
  loader: ({ context }) => context.queryClient.ensureQueryData(clinicalReviewQuery),
  head: () => ({
    meta: [
      { title: "Practitioner Review, The Feel Good Society" },
      { name: "description", content: "Review assigned client intake forms and monthly health check-ins." },
      { property: "og:title", content: "Practitioner Review, The Feel Good Society" },
      { property: "og:description", content: "Private clinical submissions and practitioner reviews." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClinicalReviewQueue,
  errorComponent: ({ error }) => {
    const message = error instanceof Error ? error.message : String(error);
    const forbidden = message.includes("Forbidden");
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 py-16 text-foreground">
        <section className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto mb-5 h-10 w-10 text-primary" aria-hidden="true" />
          <h1 className="font-heading text-2xl font-semibold">{forbidden ? "Practitioner access required" : "Unable to open the review queue"}</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {forbidden ? "This workspace is only available to authorised practitioners and administrators." : "Please try again. If the problem continues, return to your app areas."}
          </p>
          <Button asChild className="mt-6 rounded-full"><Link to="/app">Back to app areas</Link></Button>
        </section>
      </main>
    );
  },
});
