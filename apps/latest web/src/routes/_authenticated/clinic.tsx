import { createFileRoute, redirect } from "@tanstack/react-router";
import { queryOptions } from "@tanstack/react-query";
import { requireAreaApproval } from "@/lib/area-access.guard";
import { getMyClinicFormStatus } from "@/lib/clinic-availability.functions";

const clinicStatusQuery = queryOptions({ queryKey: ["clinic-form-status"], queryFn: () => getMyClinicFormStatus(), staleTime: 0 });

export const Route = createFileRoute("/_authenticated/clinic")({
  ssr: false,
  beforeLoad: () => requireAreaApproval("clinic"),
  loader: async ({ context }) => {
    const status = await context.queryClient.ensureQueryData(clinicStatusQuery);
    throw redirect({ to: status.intakeSubmitted ? "/clinic/care" : "/clinic/forms" });
  },
  head: () => ({
    meta: [
      { title: "Clinic, The Feel Good Society" },
      { name: "description", content: "Your health forms, results, treatment plan and personalised product details all in one place." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => null,
});
