import { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import {
  CHALLENGE_LENGTH,
  completedDaysCount,
  computeStreak,
  currentDay,
  type DailyEntry,
  type DayAvailability,
  type Profile,
} from "@feelgood/shared";
import { supabase } from "@/lib/supabase";
import { flushOfflineQueue } from "@/lib/offline-queue";
import { ChallengeGrid } from "@/components/ChallengeGrid";
import { VisionBoardGrid } from "@/components/VisionBoardGrid";
import { Body, Screen } from "@/components/ui";
import { PageLogoRow, T, V } from "@/components/tw";
import { ChallengeReturnButtons, ContactUsCard, SettingsFooter } from "@/components/web/common";
import { layout, space } from "@/src/theme";

export default function OverviewScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [allEntries, setAllEntries] = useState<DailyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { width } = useWindowDimensions();

  const load = useCallback(async () => {
    setLoading(true);
    await flushOfflineQueue();
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id;
    if (!uid) {
      setLoading(false);
      return;
    }

    const [{ data: p }, { data: entries }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      supabase
        .from("daily_entries")
        .select("*")
        .eq("user_id", uid)
        .order("entry_date", { ascending: false })
        .limit(CHALLENGE_LENGTH + 5),
    ]);

    const profileRow = p
      ? ({
          ...(p as Profile),
          challenge_status: (p as Profile).challenge_status ?? "awaiting",
          clinic_status: (p as Profile).clinic_status ?? "awaiting",
        } as Profile)
      : null;
    if (profileRow && !profileRow.onboarding_completed_at) {
      setLoading(false);
      router.replace("/(app)/onboarding");
      return;
    }

    setProfile(profileRow);
    setAllEntries((entries ?? []) as DailyEntry[]);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const day = profile ? currentDay(profile.challenge_start_date) : 1;
  const streak = useMemo(() => computeStreak(allEntries), [allEntries]);
  const completed = useMemo(() => completedDaysCount(allEntries), [allEntries]);

  function onPressDay(n: number, status: DayAvailability) {
    if (status === "future") {
      Alert.alert("Not yet", "This day unlocks when you reach it.");
      return;
    }
    if (status === "today") {
      router.push("/(app)/today");
      return;
    }
    router.push({ pathname: "/(app)/day/[day]", params: { day: String(n) } });
  }

  if (loading) {
    return (
      <Screen>
        <View style={styles.center}>
          <Body>Loading…</Body>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={["top"]} style={{ paddingHorizontal: 0 }}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <V cls="px-6 pb-6 pt-6">
          <PageLogoRow>
            <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-1">The Feel Good Challenge</T>
            <T h cls="font-display text-4xl italic tracking-tight">All days</T>
          </PageLogoRow>
          <T cls="mt-3 text-sm text-muted-foreground leading-relaxed">Day {day} of {CHALLENGE_LENGTH}. Open today to log, or look back at a day you have already reached.</T>
        </V>

        <V cls="px-6 mb-4 grid grid-cols-2 gap-3">
          <V cls="rounded-3xl bg-card p-4 ring-1 ring-foreground/5">
            <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Streak</T>
            <T cls="mt-1 text-2xl font-display italic">{streak} <T cls="text-sm font-sans not-italic font-normal text-muted-foreground">days</T></T>
          </V>
          <V cls="rounded-3xl bg-card p-4 ring-1 ring-foreground/5">
            <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Complete</T>
            <T cls="mt-1 text-2xl font-display italic">{completed} <T cls="text-sm font-sans not-italic font-normal text-muted-foreground">of {CHALLENGE_LENGTH}</T></T>
          </V>
        </V>

        <V cls="px-6 mb-8">
          <V onPress={() => router.push("/(app)/today")} cls="w-full items-center rounded-full bg-foreground py-4 shadow-lg shadow-foreground/10">
            <T cls="text-sm font-semibold uppercase tracking-widest text-background">Open today</T>
          </V>
        </V>

        <V cls="px-6">
          <ChallengeGrid
            profile={profile}
            entries={allEntries}
            currentDay={day}
            onPressDay={onPressDay}
            onPressFinalCheckIn={() => router.push("/(app)/complete")}
          />
        </V>

        {profile && (
          <V cls="mb-6 mt-5 px-6">
            <T cls="mb-4 font-display text-xl italic">Your vision board</T>
            <VisionBoardGrid userId={profile.id} contentWidth={Math.min(width - 2 * space.screenX, layout.contentMaxWidth)} />
          </V>
        )}

        <ContactUsCard />
        <ChallengeReturnButtons hideFeelGoodHub appAccessLabel="Area access" />
        <SettingsFooter />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
});
