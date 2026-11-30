import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HubMonitoringView } from "@/components/HubMonitoringView";
import { getHubMonitoring } from "@/lib/hub-monitoring.functions";

const monitoringQuery = queryOptions({ queryKey: ["hub-monitoring"], queryFn: () => getHubMonitoring() });
export const Route = createFileRoute("/_authenticated/clinic_/monitoring")({
  loader: ({ context }) => context.queryClient.ensureQueryData(monitoringQuery),
  head: () => ({ meta: [{ title: "Check-in monitoring, The Feel Good Society" }, { name: "description", content: "Review client Feel Good Hub habits and supplement activity by client and date." }, { property: "og:title", content: "Check-in monitoring, The Feel Good Society" }, { property: "og:description", content: "Review client Feel Good Hub habits and supplement activity by client and date." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: MonitoringPage,
  errorComponent: ({ error }: ErrorComponentProps) => <div className="p-6 text-sm">{error instanceof Error ? error.message : "Unable to load monitoring."}</div>,
  notFoundComponent: () => <div className="p-6 text-sm">Not found.</div>,
});
function MonitoringPage() {
  const { data } = useSuspenseQuery(monitoringQuery);
  return <HubMonitoringView clients={data.clients} today={new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Sydney" })} back={<Button asChild variant="ghost"><Link to="/admin"><ChevronLeft /> Administration</Link></Button>} />;
}
