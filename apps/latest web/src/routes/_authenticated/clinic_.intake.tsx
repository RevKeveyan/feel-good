import { createFileRoute } from "@tanstack/react-router";
import { ClinicIntakeForm, clinicIntakeQuery } from "@/components/ClinicIntakeForm";
import { requireAreaApproval } from "@/lib/area-access.guard";

export const Route = createFileRoute("/_authenticated/clinic_/intake")({
  beforeLoad: () => requireAreaApproval("clinic"),
  loader: ({ context }) => context.queryClient.ensureQueryData(clinicIntakeQuery),
  head: () => ({
    meta: [
      { title: "Health & Wellness Intake, The Feel Good Society" },
      { name: "description", content: "Complete your private eight-step health and wellness intake form." },
      { property: "og:title", content: "Health & Wellness Intake, The Feel Good Society" },
      { property: "og:description", content: "Your private health history, current concerns and goals in one secure form." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClinicIntakeForm,
});
