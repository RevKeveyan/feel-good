import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { colors } from "@/src/theme";

const introImage = require("../../../packages/shared/assets/feel-good-loading-original.gif");

type Props = {
  appReady: boolean;
  onDisplay: () => void;
  onComplete: () => void;
};

export function BrandedLoadingExperience({ appReady, onDisplay, onComplete }: Props) {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [displayed, setDisplayed] = useState(false);
  const [holdElapsed, setHoldElapsed] = useState(false);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => { if (active) setReduceMotion(enabled); },
      () => { if (active) setReduceMotion(false); },
    );
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (displayed) return;
    const timeout = setTimeout(onComplete, 2500);
    return () => clearTimeout(timeout);
  }, [displayed, onComplete]);

  useEffect(() => {
    if (!displayed) return;
    const timeout = setTimeout(() => setHoldElapsed(true), reduceMotion ? 500 : 2200);
    return () => clearTimeout(timeout);
  }, [displayed, reduceMotion]);

  useEffect(() => {
    if (!holdElapsed || !appReady) return;
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: reduceMotion ? 600 : 1200,
      easing: Easing.bezier(0, 0, 0.2, 1),
      useNativeDriver: true,
    });
    fade.start(({ finished }) => { if (finished) onComplete(); });
    return () => fade.stop();
  }, [appReady, holdElapsed, onComplete, opacity, reduceMotion]);

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="The Feel Good Society is loading"
      style={[styles.overlay, { opacity }]}
    >
      {reduceMotion !== null && (
        <Image
          source={introImage}
          style={styles.image}
          contentFit="cover"
          cachePolicy="memory-disk"
          priority="high"
          autoplay={!reduceMotion}
          accessible={false}
          onDisplay={() => { setDisplayed(true); onDisplay(); }}
          onError={onComplete}
        />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: colors.muted,
  },
  image: {
    width: "100%",
    maxWidth: 528,
    aspectRatio: 390 / 591,
  },
});
