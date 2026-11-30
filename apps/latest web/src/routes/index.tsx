import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/app", replace: true });
  },
  head: () => ({
    meta: [
      { title: "The Feel Good Society App" },
      { name: "description", content: "Open The Feel Good Society app for your Challenge and personalised Clinic care." },
      { property: "og:title", content: "The Feel Good Society App" },
      { property: "og:description", content: "Your daily habits, health forms and personalised care in one app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
