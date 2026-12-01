import { StyleSheet, View } from "react-native";
import { I, T, V } from "@/components/tw";
import { CheckCircle2 } from "@/components/ui/icons";
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from "react-native-svg";
import { colors } from "@/src/theme";

type Props = {
  score: number;
  max?: number;
  habits: number;
  checkInDone: boolean;
  remaining: number;
};

const RING_SIZE = 192;
/** Web arc path in a 36x36 box: circumference is exactly 100 units. */
const ARC = "M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831";

export function ScoreRing({ score, max = 100, habits, checkInDone, remaining }: Props) {
  const pct = Math.max(0, Math.min(1, score / max));
  const dash = `${pct * 100}, 100`;

  return (
    <View style={styles.wrap}>
      <View style={styles.ringBox}>
        <Svg width={RING_SIZE} height={RING_SIZE} viewBox="0 0 36 36" style={styles.svg}>
          <Defs>
            <SvgGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={colors.primary} />
              <Stop offset="100%" stopColor={colors.secondary} />
            </SvgGradient>
          </Defs>
          <Path
            d={ARC}
            stroke={colors.foreground}
            strokeOpacity={0.1}
            strokeWidth={2.5}
            fill="none"
            transform="rotate(-90 18 18)"
          />
          <Path
            d={ARC}
            stroke="url(#scoreGrad)"
            strokeWidth={3}
            strokeDasharray={dash}
            strokeLinecap="round"
            fill="none"
            transform="rotate(-90 18 18)"
          />
        </Svg>
        <View style={styles.center}>
          <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Daily Score</T>
          <T cls="mt-1 font-display text-5xl italic">{score}</T>
          {checkInDone ? (
            <V cls="mt-1 flex-row items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-primary">
              <I as={CheckCircle2} cls="size-3" />
              <T>Day complete</T>
            </V>
          ) : null}
        </View>
      </View>
      <V cls="mt-6 grid w-full grid-cols-3 divide-x divide-border">
        <MetaItem label="Habits" value={`${habits} / 5`} />
        <MetaItem
          label="Check-in"
          value={checkInDone ? "Done" : "Required"}
          muted={!checkInDone}
          accent={checkInDone}
        />
        <MetaItem label="Remaining" value={`${remaining} days`} accent />
      </V>
    </View>
  );
}

function MetaItem({
  label,
  value,
  muted,
  accent,
  style,
}: {
  label: string;
  value: string;
  muted?: boolean;
  accent?: boolean;
  style?: React.ComponentProps<typeof V>["style"];
}) {
  return (
    <V cls="min-w-0 px-1 text-center sm:px-2" style={style}>
      <T cls="font-mono text-[9px] uppercase text-muted-foreground sm:text-[10px]" numberOfLines={1}>{label}</T>
      <T cls={`text-base font-semibold sm:text-lg ${accent ? "text-primary" : muted ? "text-muted-foreground" : "text-foreground"}`} numberOfLines={1}>{value}</T>
    </V>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", width: "100%", alignSelf: "stretch" },
  ringBox: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  svg: { position: "absolute" },
  center: { alignItems: "center" },
});
