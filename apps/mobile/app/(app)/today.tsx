import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  Flame,
  Heart,
  LayoutGrid,
  Lock,
  Settings,
  X,
} from "@/components/ui/icons";
import {
  CHALLENGE_LENGTH,
  MOVE_TYPES,
  MINDSET_TYPES,
  completedDaysCount,
  computeStreak,
  currentDay,
  currentWeek,
  dailyScore,
  daysRemaining,
  formatDate,
  habitsComplete,
  isCheckInComplete,
  isDayComplete,
  missedYesterday,
  todayISO,
  type DailyEntry,
  type Profile,
  quoteForDate,
} from "@feelgood/shared";
import { supabase } from "@/lib/supabase";
import { alertMediaPermissionNeeded } from "@/lib/media-permissions";
import { enqueueUpsert, flushOfflineQueue } from "@/lib/offline-queue";
import { cacheBustUrl, formatUploadError, uploadLocalImage } from "@/lib/upload-image";
import { StruggleSheet } from "@/components/StruggleSheet";
import { MindsetLibrary } from "@/components/MindsetLibrary";
import { Btn, I, PageLogoRow, T, V } from "@/components/tw";
import { ChallengeReturnButtons, PersonalGreeting, SettingsFooter } from "@/components/web/common";
import {
  Body,
  BrandWordmark,
  DisplayTitle,
  HabitToggle,
  HydrateCard,
  Kicker,
  Label,
  PillTab,
  PrimaryButton,
  ProgressBar,
  ScoreRing,
  Screen,
  SoftOrb,
} from "@/components/ui";
import {
  borders,
  colors,
  fonts,
  iconSizes,
  radius,
  space,
  typeScale,
  withAlpha,
} from "@/src/theme";

const HYDRATE_POINTS = 36;

export default function TodayScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [entry, setEntry] = useState<DailyEntry | null>(null);
  const [allEntries, setAllEntries] = useState<DailyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [showMove, setShowMove] = useState(false);
  const [showMindset, setShowMindset] = useState(false);
  const [showStruggle, setShowStruggle] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoStoragePath, setPhotoStoragePath] = useState<string | null>(null);
  const [photoCreatedAt, setPhotoCreatedAt] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [moveMinutes, setMoveMinutes] = useState("30");
  const [tab, setTab] = useState("Today");

  const today = todayISO();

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

    const profileRow = p as Profile | null;
    if (profileRow && !profileRow.onboarding_completed_at) {
      setLoading(false);
      router.replace("/(app)/onboarding");
      return;
    }

    setProfile(profileRow);
    const rows = (entries ?? []) as DailyEntry[];
    setAllEntries(rows);
    setEntry(rows.find((r) => r.entry_date === today) ?? null);

    if (profileRow) {
      const week = currentWeek(profileRow.challenge_start_date);
      const { data: photo } = await supabase
        .from("weekly_photos")
        .select("*")
        .eq("user_id", uid)
        .eq("week_number", week)
        .maybeSingle();
      if (photo?.storage_path) {
        setPhotoStoragePath(photo.storage_path);
        setPhotoCreatedAt(
          typeof photo.created_at === "string" ? photo.created_at : null,
        );
        const { data: signed } = await supabase.storage
          .from("weekly-photos")
          .createSignedUrl(photo.storage_path, 3600);
        setPhotoUrl(cacheBustUrl(signed?.signedUrl) ?? null);
      } else {
        setPhotoStoragePath(null);
        setPhotoCreatedAt(null);
        setPhotoUrl(null);
      }
    }
    setLoading(false);
  }, [today]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function upsertEntry(patch: Partial<DailyEntry>) {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const uid = auth.user.id;
    const merged = {
      user_id: uid,
      entry_date: today,
      nourish: false,
      fuel: false,
      move_done: false,
      mindset: false,
      water_ml: 0,
      ...entry,
      ...patch,
    };

    const { data, error } = await supabase
      .from("daily_entries")
      .upsert(merged, { onConflict: "user_id,entry_date" })
      .select()
      .single();

    if (error) {
      await enqueueUpsert(merged);
      setEntry(merged as DailyEntry);
      Alert.alert("Saved offline", "Will sync when you're back online.");
      return;
    }

    void Haptics.selectionAsync();
    const updated = data as DailyEntry;
    setEntry(updated);
    setAllEntries((prev) => [updated, ...prev.filter((r) => r.entry_date !== updated.entry_date)]);
  }

  async function uploadWeeklyPhoto() {
    if (!profile || uploadingPhoto) return;

    Alert.alert("Weekly progress photo", "Choose a source", [
      { text: "Cancel", style: "cancel" },
      { text: "Take photo", onPress: () => void pickAndUploadWeekly("camera") },
      { text: "Choose from library", onPress: () => void pickAndUploadWeekly("library") },
    ]);
  }

  async function pickAndUploadWeekly(source: "camera" | "library") {
    if (!profile || uploadingPhoto) return;
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;

    if (source === "camera") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        alertMediaPermissionNeeded("Camera access is required for weekly photos.");
        return;
      }
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        alertMediaPermissionNeeded("Photo library access is required for weekly photos.");
        return;
      }
    }

    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({ quality: 0.8, allowsEditing: true })
        : await ImagePicker.launchImageLibraryAsync({
            quality: 0.8,
            allowsEditing: true,
            mediaTypes: ["images"],
          });
    if (result.canceled || !result.assets[0]) return;

    setUploadingPhoto(true);
    try {
      const weekNum = currentWeek(profile.challenge_start_date);
      const asset = result.assets[0];
      const path = `${auth.user.id}/week-${weekNum}-${Date.now()}.jpg`;
      await uploadLocalImage({
        bucket: "weekly-photos",
        path,
        uri: asset.uri,
        contentType: "image/jpeg",
        upsert: true,
      });

      if (photoStoragePath && photoStoragePath !== path) {
        await supabase.storage.from("weekly-photos").remove([photoStoragePath]);
      }

      const { error } = await supabase.from("weekly_photos").upsert(
        { user_id: auth.user.id, week_number: weekNum, storage_path: path },
        { onConflict: "user_id,week_number" },
      );
      if (error) throw new Error(error.message || "Could not save weekly photo");

      setPhotoStoragePath(path);
      setPhotoCreatedAt(new Date().toISOString());
      const { data: signed } = await supabase.storage.from("weekly-photos").createSignedUrl(path, 3600);
      setPhotoUrl(cacheBustUrl(signed?.signedUrl) ?? null);
      Alert.alert("Saved", `Week ${weekNum} photo saved`);
    } catch (e) {
      Alert.alert("Upload failed", formatUploadError(e));
    } finally {
      setUploadingPhoto(false);
    }
  }

  const target = profile?.water_target_ml ?? 2500;
  const score = dailyScore(entry, target);
  const habits = habitsComplete(entry, target);
  const day = profile ? currentDay(profile.challenge_start_date) : 1;
  const week = profile ? currentWeek(profile.challenge_start_date) : 1;
  const remaining = profile ? daysRemaining(profile.challenge_start_date) : CHALLENGE_LENGTH;
  const streak = useMemo(() => computeStreak(allEntries), [allEntries]);
  const journeyPct = useMemo(
    () => Math.round((completedDaysCount(allEntries) / CHALLENGE_LENGTH) * 100),
    [allEntries],
  );
  const missedYest = useMemo(
    () => (profile ? missedYesterday(allEntries, profile.challenge_start_date) : false),
    [allEntries, profile],
  );
  const quote = quoteForDate(today);
  const checkInDone = isCheckInComplete(entry);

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
    <>
      <Screen edges={["top"]}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <V cls="pb-6">
            <PageLogoRow>
              <V cls="flex-row items-center justify-between gap-3 pr-2">
                <V cls="min-w-0 flex-1">
                  <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-1">{formatDate(today)}</T>
                  <T h cls="font-mono text-[10px]! font-normal uppercase leading-normal! tracking-normal! text-muted-foreground">Day {day} of {CHALLENGE_LENGTH}</T>
                </V>
                <Btn variant="outline" size="sm" cls="shrink-0 rounded-full px-2 text-[11px]" onPress={() => router.push("/(app)/overview")}><I as={CalendarDays} size={16} /> All days</Btn>
              </V>
            </PageLogoRow>
            <PersonalGreeting name={profile?.display_name ?? ""} />
            <V cls="mt-4 flex-row items-center gap-2">
              <Btn
                variant="ghost"
                size="icon"
                cls="size-10 rounded-full bg-card ring-1 ring-foreground/10"
                accessibilityLabel="App areas"
                onPress={() => router.push("/(app)/choose")}
              >
                <I as={LayoutGrid} cls="text-muted-foreground" />
              </Btn>
              <Btn
                variant="ghost"
                size="icon"
                cls="size-10 rounded-full bg-card ring-1 ring-foreground/10"
                accessibilityLabel="Settings"
                onPress={() => router.push("/(app)/settings")}
              >
                <I as={Settings} cls="text-muted-foreground" />
              </Btn>
            </V>
          </V>

          {day >= CHALLENGE_LENGTH && (
            <V cls="mb-4">
              <V onPress={() => router.push("/(app)/complete")} cls="w-full flex-row rounded-2xl bg-linear-to-br from-primary to-primary/80 text-primary-foreground p-5 items-center justify-between ring-1 ring-primary/20">
                <V cls="flex-1">
                  <T cls="font-mono text-[10px] uppercase tracking-widest opacity-80">Day 55 · Unlocked</T>
                  <T cls="font-display italic text-xl mt-1">Reveal your transformation</T>
                </V>
                <T cls="text-2xl">→</T>
              </V>
            </V>
          )}

          {missedYest && (
            <V cls="mb-4">
              <V cls="flex-row rounded-2xl bg-accent/10 ring-1 ring-accent/30 p-4 gap-3">
                <V cls="mt-0.5"><I as={Heart} cls="size-5 text-accent shrink-0" /></V>
                <V cls="flex-1">
                  <T cls="text-sm font-semibold text-foreground">You missed yesterday.</T>
                  <T cls="text-xs text-muted-foreground mt-0.5">Your streak is paused, not lost. Complete today's challenge to continue your transformation.</T>
                </V>
              </V>
            </V>
          )}

          <V cls="mb-6">
            <V cls="rounded-3xl bg-card ring-1 ring-foreground/5 p-5">
              <T cls="font-mono text-[10px] uppercase tracking-widest text-primary mb-3">Today's Mindset Motivation</T>
              <T cls="font-display italic text-lg leading-snug text-foreground">"{quote.text}"</T>
              {quote.author ? <T cls="mt-3 text-xs text-muted-foreground">- {quote.author}</T> : null}
            </V>
          </V>

          <View style={styles.viewTabs}>
            <PillTab tabs={["Today", "Mindset"]} active={tab} onChange={setTab} />
          </View>

          {tab === "Mindset" ? (
            <MindsetLibrary compact />
          ) : (
            <>
          <V cls="mb-6 grid grid-cols-2 gap-3">
            <V cls="rounded-2xl p-4 ring-1 ring-destructive/30 bg-linear-to-br from-destructive/25 to-accent/25">
              <V cls="mb-1 flex-row items-center gap-2">
                <I as={Flame} cls="size-4 text-destructive" />
                <T cls="font-mono text-[10px] uppercase tracking-widest text-foreground/70">Streak</T>
              </V>
              <T cls="font-display text-2xl italic">{streak}<T cls="font-sans text-xs not-italic text-muted-foreground">{streak === 1 ? " day" : " days"}</T></T>
              <T cls="mt-1 text-[11px] text-muted-foreground">{streak === 0 ? "Complete today to start" : "Keep it going"}</T>
            </V>
            <V cls="rounded-2xl p-4 ring-1 ring-lime/50 bg-linear-to-br from-lime/30 to-card" onPress={() => router.push("/(app)/overview")}>
              <T cls="mb-1 font-mono text-[10px] uppercase tracking-widest text-foreground/70">Journey</T>
              <T cls="font-display text-2xl italic">{journeyPct}<T cls="font-sans text-xs not-italic text-muted-foreground"> %</T></T>
              <ProgressBar progress={journeyPct} />
              <T cls="mt-1 text-[11px] text-muted-foreground">{completedDaysCount(allEntries)} of {CHALLENGE_LENGTH} days complete</T>
            </V>
          </V>

          <V cls="relative mb-8 flex-col items-center overflow-hidden rounded-3xl bg-linear-to-br from-card via-lime/10 to-destructive/15 p-5 ring-1 ring-foreground/5 sm:p-8">
            <SoftOrb size={192} blur={64} color={colors.accent} opacity={0.25} bottom={-64} left={-64} />
            <ScoreRing
              score={score}
              habits={habits}
              checkInDone={checkInDone}
              remaining={remaining}
            />
          </V>

          <V cls="mb-4 flex-row items-baseline justify-between">
            <T cls="font-display text-xl italic">The Feel Good Five</T>
            <T cls="font-mono text-[10px] text-muted-foreground">{habits} of 5 done</T>
          </V>

          <View style={styles.habitStack}>
          <HabitToggle
            title="Nourish"
            done={!!entry?.nourish}
            subtitle={entry?.nourish ? "Personalised plan followed" : "Follow your nutrition plan"}
            onPress={() => upsertEntry({ nourish: !entry?.nourish })}
            points={16}
          />
          <HabitToggle
            title="Fuel"
            done={!!entry?.fuel}
            subtitle={entry?.fuel ? "Pods & powders taken" : "Take your pods & powders"}
            onPress={() => upsertEntry({ fuel: !entry?.fuel })}
            points={16}
          />
          <HabitToggle
            title="Move"
            done={!!entry?.move_done}
            subtitle={
              entry?.move_done && entry.move_type
                ? `${entry.move_type} · ${entry.move_minutes ?? 0}m`
                : "Move for 30 mins + 5,000 steps"
            }
            onPress={() => {
              setMoveMinutes(String(entry?.move_minutes ?? 30));
              setShowMove(true);
            }}
            trailing={
              <Pressable
                style={styles.habitLogBtn}
                onPress={() => {
                  setMoveMinutes(String(entry?.move_minutes ?? 30));
                  setShowMove(true);
                }}
              >
                <Text style={styles.habitLogText}>{entry?.move_done ? "Edit" : "Log"}</Text>
              </Pressable>
            }
          />
          <HabitToggle
            title="Mindset"
            done={!!entry?.mindset}
            subtitle={entry?.mindset_type ?? "5-10 mins of mindset practice"}
            onPress={() => setShowMindset(true)}
            trailing={
              <Pressable style={styles.habitLogBtn} onPress={() => setShowMindset(true)}>
                <Text style={styles.habitLogText}>{entry?.mindset ? "Edit" : "Log"}</Text>
              </Pressable>
            }
          />

          <HydrateCard
            waterMl={entry?.water_ml ?? 0}
            targetMl={target}
            points={HYDRATE_POINTS}
            onChange={(ml) => void upsertEntry({ water_ml: ml })}
          />
          </View>

          <V
            cls={`relative mb-8 w-full overflow-hidden rounded-3xl p-6 ring-1 ${checkInDone ? "bg-card ring-foreground/5" : "bg-primary text-primary-foreground ring-primary"}`}
            onPress={() => setShowCheckIn(true)}
          >
            <V cls="mb-1 flex-row items-center gap-2">
              {checkInDone ? (
                <I as={CheckCircle2} cls="size-3.5 text-primary" />
              ) : (
                <Lock
                  size={iconSizes.xs}
                  color={withAlpha(colors.primaryForeground, 0.8)}
                  strokeWidth={2}
                />
              )}
              <T cls="font-mono text-[10px] uppercase tracking-widest opacity-80">
                {checkInDone ? "Daily check-in complete" : "Required to complete today"}
              </T>
            </V>
            <T cls="mb-2 mt-1 font-display text-2xl italic">
              {checkInDone ? "Update today's reflection" : "How are you today?"}
            </T>
            <T cls={`text-sm leading-relaxed ${checkInDone ? "text-muted-foreground" : "opacity-80"}`}>
              Energy, mood, stress, motivation, the daily check-in is what marks Day {day} as
              complete and keeps your streak alive.
            </T>
            <View style={[styles.checkInOrb, checkInDone && styles.checkInOrbDone]} />
          </V>

          <V cls="rounded-3xl bg-card p-6 ring-1 ring-foreground/5">
            <V cls="mb-4 flex-row items-center justify-between">
              <V>
                <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Week {week} of 8</T>
                <T cls="mt-1 font-display text-xl italic">Weekly progress photo</T>
              </V>
              <I as={Camera} cls="size-5 text-primary" />
            </V>
            {photoUrl ? (
              <V cls="relative mb-4 aspect-[4/5] overflow-hidden rounded-2xl bg-muted">
                <Image source={{ uri: photoUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                <T cls="absolute left-3 top-3 rounded-full bg-foreground/50 px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-primary-foreground">Week {week}</T>
              </V>
            ) : (
              <V cls="mb-4 aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/30 text-center" onPress={uploadWeeklyPhoto}>
                <I as={Camera} cls="size-8 text-primary/60" />
                <T cls="text-sm font-semibold">Add your Week {week} photo</T>
                <T cls="max-w-[220px] text-xs text-muted-foreground">Same pose, same light. Future you will thank you.</T>
              </V>
            )}
            <V cls={`w-full rounded-full bg-primary py-3 text-center text-sm font-semibold text-primary-foreground ${uploadingPhoto ? "opacity-60" : ""}`} onPress={uploadWeeklyPhoto} disabled={uploadingPhoto}>
              <T>{uploadingPhoto ? "Uploading…" : photoUrl ? "Replace photo" : "Upload photo"}</T>
            </V>
            {photoUrl && photoCreatedAt ? (
              <T cls="mt-3 text-center text-[11px] text-muted-foreground">
                Saved {new Date(photoCreatedAt).toLocaleDateString()}
              </T>
            ) : null}
          </V>

          {isDayComplete(entry) && <Label style={styles.completeBadge}>Day complete</Label>}
            </>
          )}
          <V cls="-mx-6">
            <ChallengeReturnButtons hideAppAccess />
            <SettingsFooter />
          </V>
        </ScrollView>
      </Screen>

      {!showCheckIn && !showMove && !showMindset && !showStruggle ? (
        <Pressable style={styles.struggleBtn} onPress={() => setShowStruggle(true)}>
          <Label style={styles.struggleBtnText}>I&apos;m struggling</Label>
        </Pressable>
      ) : null}

      <StruggleSheet visible={showStruggle} onClose={() => setShowStruggle(false)} />

      <MoveModal
        visible={showMove}
        initialType={entry?.move_type ?? MOVE_TYPES[0]}
        minutes={moveMinutes}
        onMinutesChange={setMoveMinutes}
        options={MOVE_TYPES}
        onSave={(type) => {
          const mins = Math.max(1, parseInt(moveMinutes, 10) || 30);
          return upsertEntry({ move_type: type, move_minutes: mins, move_done: true }).then(() =>
            setShowMove(false),
          );
        }}
        onClose={() => setShowMove(false)}
      />
      <PickerModal
        visible={showMindset}
        title="Log mindset"
        options={MINDSET_TYPES}
        onPick={(type) =>
          upsertEntry({ mindset_type: type, mindset: true }).then(() => setShowMindset(false))
        }
        onClear={() =>
          upsertEntry({ mindset: false, mindset_type: null }).then(() => setShowMindset(false))
        }
        onClose={() => setShowMindset(false)}
      />

      <CheckInModal
        visible={showCheckIn}
        entry={entry}
        onClose={() => setShowCheckIn(false)}
        onSave={(patch) => upsertEntry(patch).then(() => setShowCheckIn(false))}
      />
    </>
  );
}

function MoveModal({
  visible,
  initialType,
  minutes,
  onMinutesChange,
  options,
  onSave,
  onClose,
}: {
  visible: boolean;
  initialType: string;
  minutes: string;
  onMinutesChange: (v: string) => void;
  options: readonly string[];
  onSave: (type: string) => void | Promise<void>;
  onClose: () => void;
}) {
  const [selectedType, setSelectedType] = useState(initialType);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setSelectedType(initialType);
      setSaving(false);
    }
  }, [visible, initialType]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onSave(selectedType);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <Pressable style={styles.modalDismiss} onPress={onClose} />
        <ScrollView
          style={styles.modalSheet}
          contentContainerStyle={styles.modalCardInner}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        >
          <View style={styles.moveHeader}>
            <DisplayTitle size="sm" style={styles.moveTitle}>
              Log movement
            </DisplayTitle>
            <Pressable onPress={onClose} style={styles.moveClose} hitSlop={8}>
              <X size={16} color={colors.foreground} strokeWidth={2} />
            </Pressable>
          </View>

          <View style={styles.moveGrid}>
            {options.map((o) => {
              const selected = o === selectedType;
              return (
                <Pressable
                  key={o}
                  onPress={() => setSelectedType(o)}
                  style={[styles.movePill, selected && styles.movePillSelected]}
                >
                  <Text style={[styles.movePillText, selected && styles.movePillTextSelected]}>
                    {o}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Kicker style={styles.moveDurationLabel}>Duration (minutes)</Kicker>
          <TextInput
            style={styles.moveMinutesInput}
            keyboardType="number-pad"
            value={minutes}
            onChangeText={onMinutesChange}
            placeholder="30"
            placeholderTextColor={colors.mutedForeground}
          />

          <PrimaryButton
            label="Save"
            onPress={handleSave}
            loading={saving}
            style={styles.moveSave}
          />
        </ScrollView>
      </View>
    </Modal>
  );
}

function PickerModal({
  visible,
  title,
  options,
  onPick,
  onClear,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: readonly string[];
  onPick: (v: string) => void;
  onClear?: () => void;
  onClose: () => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.moveHeader}>
            <DisplayTitle size="sm" style={styles.moveTitle}>
              {title}
            </DisplayTitle>
            <Pressable onPress={onClose} style={styles.moveClose} hitSlop={8}>
              <X size={16} color={colors.foreground} strokeWidth={2} />
            </Pressable>
          </View>
          {options.map((o) => (
            <Pressable key={o} style={styles.modalOption} onPress={() => onPick(o)}>
              <Body style={styles.modalOptionText}>{o}</Body>
            </Pressable>
          ))}
          {onClear ? (
            <Pressable onPress={onClear} style={{ marginTop: 8 }}>
              <Body style={styles.modalClear}>Clear</Body>
            </Pressable>
          ) : null}
          <Pressable onPress={onClose}>
            <Body style={styles.modalCancel}>Cancel</Body>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function CheckInModal({
  visible,
  entry,
  onClose,
  onSave,
}: {
  visible: boolean;
  entry: DailyEntry | null;
  onClose: () => void;
  onSave: (patch: Partial<DailyEntry>) => Promise<void>;
}) {
  const [energy, setEnergy] = useState<number | null>(entry?.energy ?? null);
  const [mood, setMood] = useState<number | null>(entry?.mood ?? null);
  const [stress, setStress] = useState<number | null>(entry?.stress ?? null);
  const [motivation, setMotivation] = useState<number | null>(entry?.motivation ?? null);
  const [sleep, setSleep] = useState<number | null>(entry?.sleep_quality ?? null);
  const [notes, setNotes] = useState(entry?.notes ?? "");

  useEffect(() => {
    setEnergy(entry?.energy ?? null);
    setMood(entry?.mood ?? null);
    setStress(entry?.stress ?? null);
    setMotivation(entry?.motivation ?? null);
    setSleep(entry?.sleep_quality ?? null);
    setNotes(entry?.notes ?? "");
  }, [entry, visible]);

  const ready = energy != null && mood != null && stress != null && motivation != null;
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent>
      <View style={styles.checkInOverlay}>
        <ScrollView
          style={styles.checkInSheet}
          contentContainerStyle={[
            styles.checkInModalInner,
            {
              paddingTop: Math.max(insets.top, space.sm) + space.sm,
              paddingBottom: Math.max(insets.bottom, space.sm) + space.p6,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        >
          <BrandWordmark size="modal" style={styles.checkInLogo} />
          <View style={styles.checkInHeader}>
            <DisplayTitle size="sm" style={styles.moveTitle}>
              Daily check-in
            </DisplayTitle>
            <Pressable onPress={onClose} style={styles.moveClose} hitSlop={8}>
              <X size={16} color={colors.foreground} strokeWidth={2} />
            </Pressable>
          </View>
          <Body size="sm" style={styles.modalIntro}>
            Energy, mood, stress and motivation are required to complete the day.
          </Body>
          <Scale label="Energy" value={energy} onChange={setEnergy} />
          <Scale label="Mood" value={mood} onChange={setMood} />
          <Scale label="Stress" value={stress} onChange={setStress} />
          <Scale label="Motivation" value={motivation} onChange={setMotivation} />
          <Scale label="Sleep quality (optional)" value={sleep} onChange={setSleep} />
          <Kicker style={styles.reflectionLabel}>Reflection</Kicker>
          <TextInput
            style={styles.notesInput}
            placeholder="One thing you noticed today…"
            placeholderTextColor={colors.mutedForeground}
            value={notes}
            onChangeText={setNotes}
            multiline
          />
          <PrimaryButton
            label="Submit now"
            disabled={!ready}
            style={styles.modalSubmit}
            onPress={() =>
              onSave({
                energy,
                mood,
                stress,
                motivation,
                sleep_quality: sleep,
                notes: notes || null,
              })
            }
          />
          <Pressable onPress={onClose}>
            <Body style={styles.modalCancel}>Cancel</Body>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Scale({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (n: number) => void;
}) {
  return (
    <View style={styles.scaleBlock}>
      <View style={styles.scaleHeader}>
        <Label style={styles.scaleLabel}>{label}</Label>
        <Text style={styles.scaleValue}>{value ?? "-"}/10</Text>
      </View>
      <View style={styles.scaleRow}>
        {Array.from({ length: 10 }).map((_, i) => {
          const n = i + 1;
          return (
            <Pressable
              key={n}
              style={[styles.scaleDot, value != null && n <= value && styles.scaleDotActive]}
              onPress={() => onChange(n)}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingBottom: 40, paddingTop: space.xl },
  viewTabs: { marginBottom: space.p6 },
  header: {
    gap: space.sm,
    marginBottom: space.p6,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: space.md,
  },
  headerBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
  },
  headerCopy: { flex: 1, minWidth: 0 },
  headerLogo: { flexShrink: 0 },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    flexShrink: 0,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: borders.hairline,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  habitLogBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  habitLogText: {
    fontFamily: fonts.sansSemi,
    fontSize: 11,
    lineHeight: 14,
    color: colors.primaryForeground,
  },
  headerDate: { marginTop: space.sm },
  dayRow: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "baseline",
    gap: space.sm,
    flexWrap: "nowrap",
  },
  dayTitle: {
    fontSize: typeScale.display2xl.fontSize,
    lineHeight: typeScale.display2xl.lineHeight,
    letterSpacing: typeScale.display2xl.letterSpacing,
  },
  dayMuted: {
    fontSize: typeScale.bodyLg.fontSize,
    fontStyle: "normal",
    lineHeight: typeScale.display2xl.lineHeight,
    color: colors.mutedForeground,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: withAlpha(colors.primary, 0.1),
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: borders.hairline,
    borderColor: withAlpha(colors.primary, 0.2),
  },
  avatarImage: {
    width: 40,
    height: 40,
  },
  avatarText: {
    fontFamily: fonts.sansSemi,
    color: colors.primary,
    fontSize: typeScale.bodySm.fontSize,
  },
  revealCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.lg,
    borderRadius: radius["2xl"],
    padding: space.p5,
    borderWidth: borders.hairline,
    borderColor: withAlpha(colors.primary, 0.2),
    marginBottom: space.lg,
  },
  revealCopy: { flex: 1 },
  revealKicker: { color: withAlpha(colors.primaryForeground, 0.8) },
  revealTitle: {
    color: colors.primaryForeground,
    marginTop: space.xs,
  },
  revealArrow: {
    fontFamily: fonts.sans,
    fontSize: typeScale.quote.fontSize,
    lineHeight: typeScale.quote.lineHeight,
    color: colors.primaryForeground,
  },
  banner: {
    marginBottom: space.lg,
    backgroundColor: withAlpha(colors.accent, 0.1),
    borderColor: withAlpha(colors.accent, 0.3),
    borderRadius: radius["2xl"],
    padding: space.p4,
  },
  bannerRow: { alignItems: "flex-start", gap: space.md },
  bannerCopy: { flex: 1 },
  bannerTitle: { marginBottom: 2 },
  quoteCard: {
    marginBottom: space.p6,
    padding: space.p6,
  },
  quoteKicker: {
    marginBottom: space.md,
    color: colors.primary,
  },
  quoteText: {
    fontSize: typeScale.bodyLg.fontSize,
    lineHeight: 25,
    letterSpacing: typeScale.displayLg.letterSpacing,
    flexShrink: 1,
    includeFontPadding: false,
  },
  quoteAuthor: { marginTop: space.md },
  habitStack: { gap: space.md, marginBottom: space["2xl"] },
  checkInOrb: {
    position: "absolute",
    right: -29,
    bottom: -29,
    width: 102,
    height: 102,
    borderRadius: radius.full,
    backgroundColor: colors.primaryForeground,
    opacity: 0.1,
  },
  checkInOrbDone: { backgroundColor: colors.foreground },
  reflectionLabel: { marginBottom: space.sm },
  linkRow: { marginTop: space.lg, paddingVertical: 16, alignItems: "center" },
  linkText: { letterSpacing: 2 },
  completeBadge: {
    textAlign: "center",
    marginTop: 8,
  },
  struggleBtn: {
    position: "absolute",
    bottom: 28,
    right: 20,
    height: 38,
    justifyContent: "center",
    backgroundColor: colors.card,
    borderRadius: radius.full,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.ringHairline,
  },
  struggleBtnText: {
    fontSize: typeScale.bodySm.fontSize,
    lineHeight: typeScale.bodySm.lineHeight,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: withAlpha(colors.pureBlack, 0.4),
    justifyContent: "flex-end",
  },
  modalDismiss: { ...StyleSheet.absoluteFill },
  modalSheet: {
    maxHeight: "90%",
    backgroundColor: colors.background,
    borderTopLeftRadius: radius["3xl"],
    borderTopRightRadius: radius["3xl"],
    zIndex: 1,
  },
  modalCard: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius["3xl"],
    borderTopRightRadius: radius["3xl"],
    padding: space.p6,
    maxHeight: "90%",
  },
  checkInOverlay: {
    flex: 1,
    backgroundColor: colors.background,
  },
  checkInSheet: {
    flex: 1,
    backgroundColor: colors.background,
    zIndex: 1,
  },
  checkInModalInner: {
    paddingHorizontal: space.p6,
    flexGrow: 1,
  },
  checkInLogo: {
    alignSelf: "center",
    marginBottom: space.xs,
  },
  checkInHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: space.md,
  },
  modalCardInner: {
    padding: space.p6,
  },
  moveHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: space.xl,
  },
  moveTitle: { flex: 1, paddingRight: space.md },
  moveClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  moveGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: space.sm,
    marginBottom: space.xl,
  },
  movePill: {
    width: "31%",
    borderRadius: radius.xl,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.ringHairline,
    alignItems: "center",
    justifyContent: "center",
  },
  movePillSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  movePillText: {
    fontFamily: fonts.sansSemi,
    fontSize: typeScale.bodySm.fontSize,
    lineHeight: typeScale.bodySm.lineHeight,
    color: colors.foreground,
    textAlign: "center",
  },
  movePillTextSelected: {
    color: colors.primaryForeground,
  },
  moveDurationLabel: {
    marginBottom: space.sm,
  },
  moveMinutesInput: {
    backgroundColor: colors.card,
    borderRadius: radius["2xl"],
    paddingHorizontal: space.inputX,
    paddingVertical: space.md,
    fontFamily: fonts.sans,
    fontSize: typeScale.input.fontSize,
    lineHeight: typeScale.input.lineHeight,
    color: colors.foreground,
    borderWidth: 1,
    borderColor: colors.ringHairline,
  },
  moveSave: {
    marginTop: space.xl,
  },
  modalOption: {
    paddingVertical: space.inputY,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalOptionText: { color: colors.foreground },
  modalCancel: {
    textAlign: "center",
    marginTop: 16,
  },
  modalClear: {
    textAlign: "center",
    marginTop: 8,
    color: colors.destructive,
  },
  modalIntro: { marginBottom: space.p5 },
  modalSubmit: { paddingVertical: space.md },
  scaleBlock: { marginBottom: space.p5 },
  scaleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: space.md,
    marginBottom: space.sm,
  },
  scaleLabel: { flex: 1, marginBottom: space.sm },
  scaleValue: {
    fontFamily: fonts.kicker,
    fontSize: typeScale.bodySm.fontSize,
    color: colors.mutedForeground,
  },
  scaleRow: { flexDirection: "row", gap: space.xs },
  scaleDot: {
    flex: 1,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.muted,
  },
  scaleDotActive: { backgroundColor: colors.primary },
  notesInput: {
    backgroundColor: colors.card,
    borderRadius: radius["2xl"],
    paddingHorizontal: space.inputX,
    paddingVertical: space.md,
    minHeight: 80,
    marginBottom: space.p6,
    fontFamily: fonts.sans,
    fontSize: typeScale.input.fontSize,
    lineHeight: typeScale.input.lineHeight,
    color: colors.foreground,
    borderWidth: 1,
    borderColor: colors.ringHairline,
  },
});
