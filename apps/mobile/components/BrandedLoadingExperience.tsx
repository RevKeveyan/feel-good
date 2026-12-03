import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, Easing, Image, StyleSheet, View } from "react-native";
import { colors } from "@/src/theme";

// The original GIF's frames, in order from left to right and then top to bottom.
const introFrames = require("../assets/brand/feel-good-loading-frames.jpg");
const brandLogo = require("../assets/brand/tfgs-wordmark.png");
const FRAME_COLUMNS = 4;
const FRAME_ROWS = 3;
const FRAME_ASPECT_RATIO = 540 / 960;
const FRAME_DURATION_MS = 200;
const LAST_FRAME = 10;
const IMAGE_LOAD_TIMEOUT_MS = 10_000;

type Props = {
  appReady: boolean;
  onDisplay: () => Promise<void>;
  onComplete: () => void;
};

export function BrandedLoadingExperience({ appReady, onDisplay, onComplete }: Props) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const [mediaSize, setMediaSize] = useState<{ width: number; height: number } | null>(null);
  const [sheetStatus, setSheetStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [frame, setFrame] = useState(0);
  const [playedAllFrames, setPlayedAllFrames] = useState(false);
  const [splashDismissed, setSplashDismissed] = useState(false);
  const [inForeground, setInForeground] = useState(() => AppState.currentState !== "background" && AppState.currentState !== "inactive");
  const opacity = useRef(new Animated.Value(1)).current;
  const mediaLaidOut = mediaSize !== null;
  const introFinished = playedAllFrames || sheetStatus === "failed";

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (enabled) => { if (active) setReduceMotion(enabled); },
      () => { if (active) setReduceMotion(false); },
    );
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setInForeground(state === "active"));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!mediaLaidOut) return;
    let active = true;
    void onDisplay().then(() => { if (active) setSplashDismissed(true); });
    return () => { active = false; };
  }, [mediaLaidOut, onDisplay]);

  useEffect(() => {
    if (!splashDismissed || !inForeground || sheetStatus !== "loading") return;
    const timeout = setTimeout(() => {
      setSheetStatus((status) => status === "loading" ? "failed" : status);
    }, IMAGE_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [inForeground, sheetStatus, splashDismissed]);

  useEffect(() => {
    if (!splashDismissed || !inForeground || sheetStatus !== "ready" || playedAllFrames) return;
    // Give every frame its own display time, including the logo at the end.
    const timeout = setTimeout(() => {
      if (frame === LAST_FRAME) setPlayedAllFrames(true);
      else setFrame(frame + 1);
    }, FRAME_DURATION_MS);
    return () => clearTimeout(timeout);
  }, [frame, inForeground, playedAllFrames, sheetStatus, splashDismissed]);

  useEffect(() => {
    if (!introFinished || !splashDismissed || !appReady) return;
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: reduceMotion ? 0 : 200,
      easing: Easing.bezier(0, 0, 0.2, 1),
      useNativeDriver: true,
    });
    fade.start(({ finished }) => { if (finished) onComplete(); });
    return () => fade.stop();
  }, [appReady, introFinished, onComplete, opacity, reduceMotion, splashDismissed]);

  const frameWidth = mediaSize?.width ?? 0;
  const frameHeight = frameWidth / FRAME_ASPECT_RATIO;

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="The Feel Good Society is loading"
      style={[styles.overlay, { opacity }]}
    >
      <View
        style={styles.media}
        onLayout={({ nativeEvent: { layout: { width, height } } }) => {
          if (width > 0 && height > 0) setMediaSize({ width, height });
        }}
      >
        {sheetStatus !== "ready" && (
          <Image source={brandLogo} style={styles.logo} resizeMode="contain" fadeDuration={0} accessible={false} />
        )}
        {mediaSize && sheetStatus !== "failed" && (
          <Image
            source={introFrames}
            style={[styles.sheet, {
              width: frameWidth * FRAME_COLUMNS,
              height: frameHeight * FRAME_ROWS,
              left: -(frame % FRAME_COLUMNS) * frameWidth,
              top: (mediaSize.height - frameHeight) / 2 - Math.floor(frame / FRAME_COLUMNS) * frameHeight,
              opacity: sheetStatus === "ready" ? 1 : 0,
            }]}
            resizeMode="stretch"
            resizeMethod="scale"
            fadeDuration={0}
            onLoad={() => setSheetStatus("ready")}
            onError={() => setSheetStatus("failed")}
            accessible={false}
          />
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: colors.background,
  },
  media: {
    width: "100%",
    maxWidth: 528,
    aspectRatio: 390 / 591,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  sheet: { position: "absolute" },
  logo: {
    width: "66%",
    height: "66%",
  },
});
