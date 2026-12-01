import { type ReactNode } from "react";
import { T, V } from "@/components/tw";

type Props = {
  title: string;
  done: boolean;
  subtitle?: string;
  onPress?: () => void;
  disabled?: boolean;
  trailing?: ReactNode;
  points?: number;
};

/** 24px status dot shared by every habit row. */
export function HabitStatusDot({ done, showPartial = false }: { done: boolean; showPartial?: boolean }) {
  return (
    <V cls={`size-6 shrink-0 items-center justify-center rounded-full border-2 ${done ? "border-primary bg-primary" : "border-primary/30"}`}>
      {(done || showPartial) && <V cls={`size-1.5 rounded-full ${done ? "bg-primary-foreground" : "bg-primary/20"}`} />}
    </V>
  );
}

/** Trailing points badge shared by every habit row. */
export function HabitPoints({ points, done }: { points: number; done: boolean }) {
  return (
    <T cls="shrink-0 font-mono text-[10px] text-primary">
      {done ? `+${points} pts` : `${points} pts`}
    </T>
  );
}

/** Title and subtitle block shared by every habit row. */
export function HabitCopy({
  title,
  subtitle,
  done,
}: {
  title: string;
  subtitle?: string;
  done: boolean;
}) {
  return (
    <V cls="flex-1">
      <T cls={`text-sm font-semibold ${done ? "text-muted-foreground/60 line-through" : ""}`}>{title}</T>
      {subtitle ? <T cls="text-xs text-muted-foreground">{subtitle}</T> : null}
    </V>
  );
}

/** Web habit row: `bg-card rounded-2xl p-4 ring-1` with a 24px status dot. */
export function HabitToggle({ title, done, subtitle, onPress, disabled, trailing, points }: Props) {
  return (
    <V
      cls={`flex-row items-center gap-4 rounded-2xl bg-card p-4 ring-1 ${done ? "ring-foreground/5" : "ring-primary/30"}`}
      onPress={onPress}
      disabled={disabled || !onPress}
    >
      <HabitStatusDot done={done} />
      <HabitCopy title={title} subtitle={subtitle} done={done} />
      {points != null ? <HabitPoints points={points} done={done} /> : null}
      {trailing}
    </V>
  );
}
