/** Mobile ports of small shared web components. Class strings are copied from the web files. */
import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { KeyboardAvoidingView, Linking, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Btn, Field, I, Input, T, V } from "@/components/tw";
import { WhatsAppGlyph } from "@/components/ui/WhatsAppGlyph";
import {
  CalendarDays,
  Download,
  FileDown,
  Home,
  LayoutGrid,
  LoaderCircle,
  RotateCcw,
  Search,
  Settings,
} from "@/components/ui/icons";
import { greetingForHour } from "@/lib/clinic/greeting";
import { twColors } from "@/lib/tw";
import { EMAIL_LINK, WHATSAPP_LINK } from "@/lib/contact";
import type { ClinicReport } from "@/lib/clinic/clinic-reports";
import { notify } from "@/lib/notify";

export type ScrollRef = RefObject<{ scrollTo: (options: { y: number; animated?: boolean }) => void } | null>;

/** `_authenticated` layout on a phone: full-width `bg-background` page plus the Settings pill footer. */
export function WebPage({ children, hideSettings = false, onSettings, scroll = true, scrollRef, fillViewport = false }: { children?: ReactNode; hideSettings?: boolean; onSettings?: () => void; scroll?: boolean; scrollRef?: ScrollRef; fillViewport?: boolean }) {
  const [viewportHeight, setViewportHeight] = useState(0);
  const footer = hideSettings ? null : <SettingsFooter onPress={onSettings} />;
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: twColors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {scroll ? (
          <ScrollView ref={scrollRef as never} keyboardShouldPersistTaps="handled" onLayout={fillViewport ? (event) => setViewportHeight(event.nativeEvent.layout.height) : undefined} showsVerticalScrollIndicator={false}>
            {fillViewport ? <View style={{ minHeight: viewportHeight }}>{children}</View> : children}
            {footer}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>{children}{footer}</View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function SettingsFooter({ onPress }: { onPress?: () => void }) {
  return (
    <V cls="flex-row justify-center px-6 pb-6 pt-3">
      <V cls="flex-row min-h-11 items-center gap-2 rounded-full bg-card px-4 text-xs font-semibold ring-1 ring-foreground/10" onPress={onPress ?? (() => router.push("/(app)/settings"))} accessibilityLabel="Settings">
        <I as={Settings} cls="size-4" /> Settings
      </V>
    </V>
  );
}

export function PersonalGreeting({ name, heading = false }: { name: string; heading?: boolean }) {
  const [greeting, setGreeting] = useState("Welcome");
  useEffect(() => {
    const update = () => setGreeting(greetingForHour(new Date().getHours()));
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, []);
  const first = name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : "";
  if (heading) return <T h cls="mt-1 font-display text-3xl italic tracking-tight">{greeting}{first}</T>;
  return <T cls="mt-3 text-sm text-muted-foreground">{greeting}{first}.</T>;
}

export function ContactUsCard({ cls = "px-6 mt-12" }: { cls?: string }) {
  return (
    <V cls={cls}>
      <V cls="rounded-3xl bg-card p-6 ring-1 ring-foreground/5 items-center">
        <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground text-center">Here to help</T>
        <T cls="mt-3 text-sm text-muted-foreground text-center">Have a question, feeling stuck or have a win to share? We'd love to hear from you.</T>
        <V cls="mt-5 w-full items-center gap-3">
          <V cls="flex-row w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3.5 text-xs font-semibold uppercase tracking-widest text-background" onPress={() => void Linking.openURL(WHATSAPP_LINK)}>
            <WhatsAppGlyph size={16} color={twColors.background} />
            Message us
          </V>
          <V cls="flex-row w-full items-center justify-center gap-2 rounded-full border border-border bg-card px-5 py-3.5 text-xs font-semibold uppercase tracking-widest" onPress={() => void Linking.openURL(EMAIL_LINK)}>
            Email us
          </V>
        </V>
        <T cls="mt-4 text-[11px] leading-relaxed text-muted-foreground text-center">We reply between 9am and 5pm AEST, usually within 12-24 hours.</T>
      </V>
    </V>
  );
}

/** Bottom "home" control shared by every Clinic screen. */
export function ClinicHomeButton({ onHome, cls = "" }: { onHome?: () => void; cls?: string }) {
  return (
    <V cls={cls}>
      <Btn variant="outline" cls="min-h-12 w-full rounded-full" onPress={onHome ?? (() => router.push("/(app)/clinic/care"))}>
        <I as={Home} cls="size-4" /> Feel Good Hub
      </Btn>
    </V>
  );
}

export type ChallengeReturnButtonsProps = {
  onAppAccess?: () => void;
  onFeelGoodHub?: () => void;
  hideAppAccess?: boolean;
  hideFeelGoodHub?: boolean;
  appAccessLabel?: string;
};

export function ChallengeReturnButtons({ onAppAccess, onFeelGoodHub, hideAppAccess = false, hideFeelGoodHub = false, appAccessLabel = "App access" }: ChallengeReturnButtonsProps) {
  const classes = "w-full rounded-full text-xs font-semibold";
  return (
    <V cls="grid gap-3 px-6 pb-2 pt-6">
      {!hideAppAccess && <Btn variant="outline" cls={classes} onPress={onAppAccess ?? (() => router.push("/(app)/choose"))}><I as={LayoutGrid} size={16} /> {appAccessLabel}</Btn>}
      {!hideFeelGoodHub && <Btn variant="outline" cls={classes} onPress={onFeelGoodHub ?? (() => router.push("/(app)/clinic"))}><I as={Home} size={16} /> Feel Good Hub</Btn>}
    </V>
  );
}

export function ChallengeNavigationButton({ destination, onPress }: { destination: "all-days" | "today" | "app"; onPress?: () => void }) {
  const label = destination === "all-days" ? "All days" : destination === "today" ? "Today's dashboard" : "App access";
  const Icon = destination === "all-days" ? CalendarDays : destination === "today" ? Home : LayoutGrid;
  const go = onPress ?? (() => router.push(destination === "all-days" ? "/(app)/overview" : destination === "today" ? "/(app)/today" : "/(app)/choose"));
  return <Btn variant="outline" cls="w-full rounded-full text-xs font-semibold" onPress={go}><I as={Icon} size={16} />{label}</Btn>;
}

/** Native date field standing in for <input type="date"> (value stays YYYY-MM-DD like the web). */
export function DateInput({ value, onChange, cls = "", accessibilityLabel }: { value: string; onChange: (value: string) => void; cls?: string; accessibilityLabel?: string }) {
  return (
    <Input
      cls={cls}
      value={value}
      onChangeText={(text) => onChange(formatDateTyping(text))}
      placeholder="YYYY-MM-DD"
      keyboardType="numbers-and-punctuation"
      maxLength={10}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

function formatDateTyping(text: string) {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

export function ClientListFilters({ query, onQuery, dates, searchPlaceholder = "Type a client name" }: {
  query: string;
  onQuery: (value: string) => void;
  searchPlaceholder?: string;
  dates?: { from: string; to: string; onFrom: (value: string) => void; onTo: (value: string) => void; label: string };
}) {
  const [dateWidth, setDateWidth] = useState(0);
  const invalid = Boolean(dates?.from && dates.to && dates.from > dates.to);
  return (
    <V cls="my-4 min-w-0 space-y-3">
      <V cls="space-y-1.5">
        <T cls="text-xs font-semibold">Search clients</T>
        <View style={{ position: "relative", justifyContent: "center" }}>
          <View style={{ position: "absolute", left: 12, zIndex: 1 }} pointerEvents="none"><I as={Search} cls="size-4 text-muted-foreground" /></View>
          <Input cls="bg-card pl-9" value={query} onChangeText={onQuery} placeholder={searchPlaceholder} returnKeyType="search" accessibilityLabel="Search clients" />
        </View>
      </V>
      {dates && (
        <V onLayout={(event) => setDateWidth(event.nativeEvent.layout.width)}>
          <T cls="mb-2 text-xs font-semibold">{dates.label}</T>
          <V cls="grid grid-cols-1 gap-3 @min-[320px]:grid-cols-2" containerWidth={dateWidth}>
            <V cls="min-w-0 space-y-1.5"><T cls="text-xs text-muted-foreground">From date</T><DateInput cls="min-w-0 bg-card" value={dates.from} onChange={dates.onFrom} accessibilityLabel="From date" /></V>
            <V cls="min-w-0 space-y-1.5"><T cls="text-xs text-muted-foreground">To date</T><DateInput cls="min-w-0 bg-card" value={dates.to} onChange={dates.onTo} accessibilityLabel="To date" /></V>
          </V>
        </V>
      )}
      {invalid && <T cls="text-sm text-destructive">From date must be on or before To date.</T>}
      <V cls="flex-row justify-end">
        <Btn variant="ghost" size="sm" disabled={!query && !dates?.from && !dates?.to} onPress={() => { onQuery(""); dates?.onFrom(""); dates?.onTo(""); }}><I as={RotateCcw} size={16} />Clear search</Btn>
      </V>
    </V>
  );
}

export function ClinicPdfDownload({ report, disabled = false, cls = "" }: { report: ClinicReport; disabled?: boolean; cls?: string }) {
  const [ready, setReady] = useState<{ key: string; uri: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const key = JSON.stringify(report);
  const file = ready?.key === key ? ready.uri : null;
  async function act() {
    if (disabled || busy) return;
    setBusy(true);
    try {
      const { createClinicReportPdf, deliverClinicPdf } = await import("@/lib/clinic/clinic-report-pdf");
      if (file) await deliverClinicPdf(file, report.filename);
      else setReady({ key, uri: await createClinicReportPdf(report) });
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Unable to prepare the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Btn variant="outline" size="sm" cls={`min-h-11 ${cls}`} disabled={disabled || busy} onPress={() => void act()}>
      <I as={busy ? LoaderCircle : file ? Download : FileDown} cls="size-4" />
      {busy ? "Preparing PDF" : file ? "Download PDF" : "Prepare PDF"}
    </Btn>
  );
}

export { Field };
