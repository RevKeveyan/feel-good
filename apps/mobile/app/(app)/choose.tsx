import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Btn, I, PageLogoRow, T, V } from "@/components/tw";
import { AppAreaChooser } from "@/components/web/AppAreaChooser";
import { WebPage } from "@/components/web/common";
import { ClipboardCheck, LogOut, Shield } from "@/components/ui/icons";
import { fetchAccessState, requestAreaAccess, type AccessState } from "@/lib/access";
import { signOut } from "@/lib/auth";
import { notify } from "@/lib/notify";
import type { AppArea } from "@/lib/clinic/area-access";

/** Web `/app` (App access). */
export default function AppAccessScreen() {
  const [state, setState] = useState<AccessState | null>(null);
  const [busy, setBusy] = useState(false);
  const [fetching, setFetching] = useState(true);

  const refetch = useCallback(async () => {
    setFetching(true);
    try { setState(await fetchAccessState()); } finally { setFetching(false); }
  }, []);

  useFocusEffect(useCallback(() => { void refetch(); }, [refetch]));

  async function requestAccess(area: AppArea) {
    setBusy(true);
    try { await requestAreaAccess(area); await refetch(); notify.success("Access requested. Your registration is awaiting approval."); }
    catch (error) { notify.error(error instanceof Error ? error.message : "Unable to request access."); }
    finally { setBusy(false); }
  }

  async function onSignOut() {
    setBusy(true);
    await signOut();
    router.replace("/auth");
  }

  function enter(area: AppArea) {
    if (area === "clinic") { router.push("/(app)/clinic"); return; }
    if (state?.profile && !state.profile.onboarding_completed_at) { router.push("/(app)/onboarding"); return; }
    router.push("/(app)/today");
  }

  const refreshApproval = state?.isAdmin ? undefined : () => void refetch();

  return (
    <WebPage fillViewport>
      <V cls="mx-auto max-w-5xl px-6 pt-6 sm:px-8">
        <PageLogoRow>
          <T cls="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">App access</T>
        </PageLogoRow>
        <V cls="mt-2 flex-row flex-wrap items-center gap-2">
          {(state?.isAdmin || state?.isPractitioner) && <Btn variant="outline" size="sm" cls="h-10 rounded-full px-3 text-[11px]" onPress={() => router.push("/(app)/practitioner")}><I as={ClipboardCheck} cls="size-4" />Clinical</Btn>}
          {state?.isAdmin && <Btn variant="outline" size="sm" cls="h-10 rounded-full px-3 text-[11px]" onPress={() => router.push("/(app)/admin")}><I as={Shield} cls="size-4" />Approvals</Btn>}
          <Btn variant="ghost" size="sm" disabled={busy} onPress={() => void onSignOut()} accessibilityLabel="Sign out" cls="ml-auto h-10 rounded-full px-3 text-[11px]">
            <I as={LogOut} cls="size-4" /><T cls="hidden min-[420px]:flex">Sign out</T>
          </Btn>
        </V>
      </V>
      <AppAreaChooser brand={false} access={state?.access ?? {}} onEnter={enter} onRequest={(area) => void requestAccess(area)} onRefresh={refreshApproval} busy={busy || fetching} />
    </WebPage>
  );
}
