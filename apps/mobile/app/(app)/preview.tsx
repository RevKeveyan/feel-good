import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { BrandLogo, Btn, I, Select, T, V } from "@/components/tw";
import { AppAreaChooser } from "@/components/web/AppAreaChooser";
import { ClinicView } from "@/components/web/ClinicView";
import { SettingsFooter, type ScrollRef } from "@/components/web/common";
import {
  AdminPreview, CARE_HUB_PREVIEW_DEMO, CareHubPreview, ClientUploadsPreview, ClinicIntakePreview, ClinicLibraryPreview,
  ClinicalReviewPreview, HubMonitoringPreview, MonthlyCheckInPreview, SettingsPreview, WearablesPreview,
} from "@/components/web/Previews";
import { ArrowRight } from "@/components/ui/icons";
import { nextMonthlyDate } from "@/lib/clinic/clinic-availability";
import { notify } from "@/lib/notify";
import { alpha, twColors } from "@/lib/tw";

/** Same tab list and ids as web `src/routes/preview.tsx` (id = index - 1). */
const TABS = [
  "App access", "Onboarding, Welcome", "Onboarding, Why", "Onboarding, Goals", "Onboarding, Commitment", "Onboarding, Wheel",
  "Onboarding, Vision", "Onboarding, Letter", "Onboarding, Done", "Today, Dashboard", "21-Day Mindset Rewire", "Check-in History",
  "Day 55, Rewheel", "Challenge Complete", "All days", "Clinic", "Clinic, Intake form", "Clinic, Monthly check-in",
  "Practitioner review", "Administration", "Branded intro", "Clinic, Feel Good Hub", "Your Daily Good Data", "Settings",
  "Clinic, Library", "Check-in monitoring",
] as const;
/** Web display order without the branded intro GIF (its file is not in the mobile bundle). */
const ORDER = [-1, 14, 20, 23, 21, 15, 16, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 11, 12, 22, 17, 24, 18];

/** Challenge pages are already native screens; in preview they open with your own Challenge data. */
const CHALLENGE_SCREENS: Record<number, { label: string; open: () => void }> = {
  0: { label: "Onboarding", open: () => router.push({ pathname: "/(app)/onboarding", params: { edit: "1" } }) },
  8: { label: "Today's dashboard", open: () => router.push("/(app)/today") },
  9: { label: "21-Day Mindset Rewire", open: () => router.push("/(app)/mindset") },
  10: { label: "Check-in History", open: () => router.push("/(app)/progress") },
  11: { label: "Day 55 rewheel", open: () => router.push("/(app)/complete") },
  12: { label: "Challenge Complete", open: () => router.push("/(app)/complete") },
  13: { label: "All days", open: () => router.push("/(app)/overview") },
};

function ChallengeTab({ id }: { id: number }) {
  const screen = CHALLENGE_SCREENS[id] ?? CHALLENGE_SCREENS[0]!;
  return (
    <V cls="p-6">
      <V cls="rounded-3xl bg-card p-6 ring-1 ring-foreground/5 items-center">
        <T cls="font-mono text-[10px] uppercase tracking-widest text-primary text-center">{TABS[id + 1]}</T>
        <T cls="mt-3 text-sm text-muted-foreground text-center">This Challenge page is a native screen on the phone and opens with your own Challenge data. Use Settings › Preview Day 55 or Reset to Day 1 to see each stage.</T>
        <Btn cls="mt-5 min-h-12 w-full rounded-full" onPress={screen.open}>Open {screen.label} <I as={ArrowRight} cls="size-4" /></Btn>
      </V>
    </V>
  );
}

export default function PreviewScreen() {
  const [tab, setTab] = useState(-1);
  const [intakeSubmitted, setIntakeSubmitted] = useState(false);
  const [careManagement, setCareManagement] = useState(false);
  const [careData, setCareData] = useState(CARE_HUB_PREVIEW_DEMO);
  const scrollRef = useRef<NonNullable<ScrollRef["current"]>>(null);
  useEffect(() => { scrollRef.current?.scrollTo({ y: 0, animated: false }); if (tab !== 20) setCareManagement(false); }, [tab]);
  const choose = (i: number) => { setCareManagement(false); setTab(i === 14 && intakeSubmitted ? 20 : i); };

  let content: React.ReactNode;
  if (tab === -1) content = <AppAreaChooser access={{ challenge: "approved", clinic: "approved" }} onEnter={(area) => setTab(area === "clinic" ? (intakeSubmitted ? 20 : 14) : 8)} onRequest={() => notify.message("Preview mode, request not saved.")} onRefresh={() => undefined} />;
  else if (tab === 14) content = <ClinicView displayName="Suzzi Hartery" uploads={<ClientUploadsPreview />} intakeSubmitted={intakeSubmitted} nextCheckInDate={intakeSubmitted ? nextMonthlyDate(new Date().toISOString()) : "2026-12-28"} checkInOpen={false} onOpenIntake={() => setTab(15)} onOpenCheckIn={() => setTab(16)} onOpenCareHub={() => setTab(20)} onAppAccess={() => setTab(-1)} />;
  else if (tab === 15) content = <ClinicIntakePreview scrollRef={scrollRef} initialSubmitted={intakeSubmitted} onReturn={() => setTab(-1)} onHome={() => setTab(20)} onComplete={() => { setIntakeSubmitted(true); setTab(20); }} />;
  else if (tab === 16) content = <MonthlyCheckInPreview scrollRef={scrollRef} onReturn={() => setTab(-1)} onHome={() => setTab(20)} />;
  else if (tab === 17) content = <ClinicalReviewPreview onReturn={() => setTab(-1)} />;
  else if (tab === 18) content = <AdminPreview onManageCare={() => { setCareManagement(true); setTab(20); }} />;
  else if (tab === 20) content = <CareHubPreview data={careData} onDataChange={setCareData} managementOnly={careManagement} onManagementBack={() => { setCareManagement(false); setTab(18); }} onJoinChallenge={() => setTab(-1)} onOpenLibrary={() => setTab(23)} onOpenDailyData={() => setTab(21)} />;
  else if (tab === 21) content = <WearablesPreview onHome={() => setTab(20)} />;
  else if (tab === 22) content = <SettingsPreview onAppAccess={() => setTab(-1)} />;
  else if (tab === 23) content = <ClinicLibraryPreview onBack={() => setTab(20)} />;
  else if (tab === 24) content = <HubMonitoringPreview onHome={() => setTab(20)} />;
  else content = <ChallengeTab id={tab >= 1 && tab <= 7 ? 0 : tab} />;

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: twColors.background }}>
      <V cls="border-b border-border bg-background/95">
        <V cls="mx-auto max-w-5xl flex-row flex-wrap items-center justify-between gap-3 px-6 py-3 sm:py-4">
          <V onPress={() => router.back()}><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">← Back</T></V>
          <V cls="flex-row min-w-0 items-center gap-2">
            <T cls="text-xs text-muted-foreground">Preview</T>
            <Select cls="w-56 min-h-11 min-w-0 rounded-lg border border-border bg-card px-3 py-2 text-base text-foreground md:text-sm" accessibilityLabel="Preview page" value={String(tab)} options={ORDER.map((i) => ({ value: String(i), label: TABS[i + 1] }))} onChange={(v) => choose(Number(v))} />
          </V>
          <T cls="hidden text-xs text-muted-foreground min-[380px]:inline-block">Sample data · local only</T>
          <BrandLogo height={40} />
        </V>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 8, gap: 8 }}>
          {ORDER.map((i) => (
            <Btn key={i} size="sm" variant={tab === i ? "default" : "outline"} onPress={() => choose(i)} cls={`h-10 shrink-0 rounded-full px-3 text-[11px] font-semibold ${tab === i ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground ring-1 ring-foreground/5"}`}>{TABS[i + 1]}</Btn>
          ))}
        </ScrollView>
      </V>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: alpha(twColors.muted!, 0.4) }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView ref={scrollRef as never} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
          <V cls="mx-auto max-w-xl overflow-hidden bg-background ring-1 ring-foreground/5">
            {content}
            {tab !== 22 && <SettingsFooter onPress={() => setTab(22)} />}
          </V>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
