import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, ClipboardCheck, Lock, Minus } from "@/components/ui/icons";
import {
  CHALLENGE_LENGTH,
  dayAvailability,
  type DailyEntry,
  type DayAvailability,
  type Profile,
} from "@feelgood/shared";
import { T, V } from "@/components/tw";
import { colors, space, withAlpha } from "@/src/theme";

const DAYS = Array.from({ length: CHALLENGE_LENGTH }, (_, i) => i + 1);
const WEEK_LENGTH = 7;
const CELL_BASE = "aspect-square w-full items-center justify-center rounded-2xl";
const CELL_TODAY = "bg-secondary text-foreground ring-2 ring-primary";
const CELL_LOCKED = "bg-card/60 ring-1 ring-foreground/5";

const WEEKS: number[][] = [];
for (let i = 0; i < DAYS.length; i += WEEK_LENGTH) WEEKS.push(DAYS.slice(i, i + WEEK_LENGTH));

type GridProps = {
  profile: Profile | null;
  entries: DailyEntry[];
  currentDay: number;
  onPressDay: (day: number, status: DayAvailability) => void;
  onPressFinalCheckIn?: () => void;
};

export function ChallengeGrid({
  profile,
  entries,
  currentDay,
  onPressDay,
  onPressFinalCheckIn,
}: GridProps) {
  const statuses = useMemo(
    () =>
      DAYS.map((n) =>
        profile
          ? dayAvailability(n, currentDay, entries, profile.challenge_start_date)
          : n === 1
            ? "today"
            : "future",
      ),
    [profile, entries, currentDay],
  );

  const finalUnlocked = currentDay >= CHALLENGE_LENGTH;

  return (
    <View style={styles.weeks}>
      {WEEKS.map((weekDays, weekIndex) => (
        <View key={weekIndex}>
          <T cls="mb-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Week {weekIndex + 1}</T>
          <View style={styles.grid}>
            {weekDays.map((n) => {
              const status = statuses[n - 1];
              return (
                <Pressable
                  key={n}
                  onPress={() => onPressDay(n, status)}
                  style={styles.dayButton}
                  accessibilityLabel={labelForStatus(n, status)}
                >
                  <V cls={`${CELL_BASE} ${cellStyle(status)}`}>
                    {status === "past_complete" ? (
                      <Check size={16} color={colors.primaryForeground} strokeWidth={2} />
                    ) : status === "future" ? (
                      <Lock
                        size={14}
                        color={withAlpha(colors.mutedForeground, 0.6)}
                        strokeWidth={2}
                      />
                    ) : status === "past_incomplete" || status === "past_empty" ? (
                      <Minus size={16} color={colors.mutedForeground} strokeWidth={2} />
                    ) : (
                      <T cls="text-sm font-semibold">{n}</T>
                    )}
                  </V>
                </Pressable>
              );
            })}
            {weekIndex === WEEKS.length - 1 && weekDays.length < WEEK_LENGTH ? (
              <Pressable
                onPress={() => {
                  if (!finalUnlocked) return;
                  onPressFinalCheckIn?.();
                }}
                style={styles.dayButton}
                accessibilityLabel={
                  finalUnlocked ? "Final check-in form" : "Final check-in form locked until Day 55"
                }
              >
                <V cls={`${CELL_BASE} ${finalUnlocked ? CELL_TODAY : CELL_LOCKED}`}>
                  {finalUnlocked ? (
                    <ClipboardCheck size={16} color={colors.foreground} strokeWidth={2} />
                  ) : (
                    <Lock
                      size={14}
                      color={withAlpha(colors.mutedForeground, 0.6)}
                      strokeWidth={2}
                    />
                  )}
                </V>
              </Pressable>
            ) : weekDays.length < WEEK_LENGTH ? (
              Array.from({ length: WEEK_LENGTH - weekDays.length }).map((_, i) => (
                <View key={`pad-${i}`} style={styles.cellPad} />
              ))
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

function cellStyle(status: DayAvailability) {
  switch (status) {
    case "today":
      return CELL_TODAY;
    case "past_complete":
      return "bg-primary text-primary-foreground shadow-sm shadow-primary/20";
    case "past_incomplete":
    case "past_empty":
      return "bg-card ring-1 ring-foreground/10";
    default:
      return CELL_LOCKED;
  }
}

function labelForStatus(n: number, status: DayAvailability) {
  switch (status) {
    case "today":
      return `Day ${n}, today`;
    case "past_complete":
      return `Day ${n}, complete`;
    case "past_incomplete":
      return `Day ${n}, incomplete`;
    case "past_empty":
      return `Day ${n}, no entry`;
    default:
      return `Day ${n}, locked`;
  }
}

const styles = StyleSheet.create({
  weeks: { gap: space.p5 },
  grid: { flexDirection: "row", gap: space.xs },
  dayButton: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: "center" },
  cellPad: { flex: 1, aspectRatio: 1 },
});
