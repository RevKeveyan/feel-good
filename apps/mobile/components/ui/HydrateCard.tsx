import { Pressable } from "react-native";
import { T, V } from "@/components/tw";
import { HabitCopy, HabitPoints, HabitStatusDot } from "./HabitToggle";

const WATER_INCREMENT = 250;
const DOT_HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };

type Props = {
  waterMl: number;
  targetMl: number;
  points: number;
  /** Omit to render a read-only row without the stepper or tap-to-complete. */
  onChange?: (waterMl: number) => void;
};

export function HydrateCard({ waterMl, targetMl, points, onChange }: Props) {
  const hasTarget = targetMl > 0;
  const done = hasTarget && waterMl >= targetMl;
  const progress = hasTarget ? Math.min(100, (waterMl / targetMl) * 100) : 0;
  const canComplete = !!onChange && hasTarget && !done;

  return (
    <V cls="rounded-2xl bg-card p-4 ring-1 ring-foreground/5">
      <V cls="mb-4 flex-row items-center gap-4">
        <Pressable
          onPress={canComplete ? () => onChange(targetMl) : undefined}
          disabled={!canComplete}
          hitSlop={DOT_HIT_SLOP}
          accessibilityRole="checkbox"
          accessibilityLabel="Hydrate"
          accessibilityState={{ checked: done, disabled: !canComplete }}
        >
          <HabitStatusDot done={done} showPartial />
        </Pressable>
        <HabitCopy
          title="Hydrate"
          subtitle={`${waterMl / 1000}L of ${targetMl / 1000}L`}
          done={done}
        />
        {!onChange && <HabitPoints points={points} done={done} />}
        {onChange ? (
          <V cls="flex-row shrink-0 gap-2">
            <V
              cls="size-10 items-center justify-center rounded-full bg-muted text-sm"
              onPress={() => onChange(Math.max(0, waterMl - WATER_INCREMENT))}
              disabled={waterMl <= 0}
              accessibilityLabel="Remove water"
            >
              <T>−</T>
            </V>
            <V
              cls="size-10 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground"
              onPress={() => onChange(waterMl + WATER_INCREMENT)}
              accessibilityLabel="Add water"
            >
              <T>+</T>
            </V>
          </V>
        ) : null}
      </V>
      <V cls="h-1.5 overflow-hidden rounded-full bg-primary/10">
        <V cls="h-full bg-primary" style={{ width: `${progress}%` }} />
      </V>
    </V>
  );
}
