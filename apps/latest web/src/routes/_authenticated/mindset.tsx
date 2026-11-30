import { createFileRoute } from "@tanstack/react-router";
import { MindsetLibrary } from "@/components/MindsetLibrary";
import { requireAreaApproval } from "@/lib/area-access.guard";

export const Route = createFileRoute("/_authenticated/mindset")({
  beforeLoad: () => requireAreaApproval("challenge"),
  head: () => ({
    meta: [
      { title: "21-Day Mindset Rewire, The Feel Good Challenge" },
      {
        name: "description",
        content:
          "Guided tracks designed to strengthen confidence, nurture emotional wellbeing and cultivate calm.",
      },
      { property: "og:title", content: "21-Day Mindset Rewire, The Feel Good Challenge" },
      { property: "og:description", content: "Guided tracks designed to strengthen confidence, nurture emotional wellbeing and cultivate calm." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MindsetPage,
});

function MindsetPage() {
  return (
    <div className="min-h-screen bg-background pb-24 max-w-md mx-auto">
      <MindsetLibrary />
    </div>
  );
}
