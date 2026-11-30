import { createFileRoute, Link, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: () => (
    <div className="min-h-dvh bg-muted/40 text-foreground sm:p-6">
      <div className="mx-auto min-h-dvh w-full max-w-xl overflow-hidden bg-background sm:min-h-[calc(100dvh-3rem)] sm:rounded-[2rem] sm:shadow-sm sm:ring-1 sm:ring-foreground/10">
        <Outlet />
        <SettingsFooter />
      </div>
    </div>
  ),
});

function SettingsFooter() {
  const { pathname } = useLocation();
  if (pathname === "/settings") return null;
  return <div className="flex justify-center px-6 pb-6 pt-3"><Link to="/settings" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-xs font-semibold ring-1 ring-foreground/10"><Settings className="size-4" /> Settings</Link></div>;
}
