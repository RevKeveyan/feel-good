import { createFileRoute } from "@tanstack/react-router";
import { MonthlyCheckInForm, monthlyCheckInsQuery } from "@/components/MonthlyCheckInForm";
import { requireAreaApproval } from "@/lib/area-access.guard";

export const Route = createFileRoute("/_authenticated/clinic_/check-in")({
  beforeLoad: () => requireAreaApproval("clinic"),
  loader: ({ context }) => context.queryClient.ensureQueryData(monthlyCheckInsQuery),
  head: () => ({
    meta: [
      { title: "Monthly Health Check-In, The Feel Good Society" },
      { name: "description", content: "Complete your monthly health review and track your progress with your practitioner." },
      { property: "og:title", content: "Monthly Health Check-In, The Feel Good Society" },
      { property: "og:description", content: "Your private monthly health review and progress history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: MonthlyCheckInForm,
});
