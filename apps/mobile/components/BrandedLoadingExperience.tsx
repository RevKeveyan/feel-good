import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, AppState, Easing, StyleSheet } from "react-native";
import { useEventListener } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import { colors } from "@/src/theme";

// The original GIF's 11 frames, at 200 ms each, encoded for native playback completion events.
const introVideo = require("../assets/brand/feel-good-loading.mp4");

type Props = {
  appReady: boolean;
  onDisplay: () => Promise<void>;
  onComplete: () => void;
};

export function BrandedLoadingExperience({ appReady, onDisplay, onComplete }: Props) {
  const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
  const [firstFrameRendered, setFirstFrameRendered] = useState(false);
  const [splashDismissed, setSplashDismissed] = useState(false);
  const [playbackFinished, setPlaybackFinished] = useState(false);
  const [inForeground, setInForeground] = useState(() => AppState.currentState !== "background" && AppState.currentState !== "inactive");
  const opacity = useRef(new Animated.Value(1)).current;
  const player = useVideoPlayer(introVideo, (video) => {
    video.loop = false;
    video.muted = true;
  });

  useEventListener(player, "playToEnd", () => setPlaybackFinished(true));
  useEventListener(player, "statusChange", ({ status }) => {
    if (status === "error") onComplete();
  });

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
    if (firstFrameRendered) return;
    const timeout = setTimeout(onComplete, 10000);
    return () => clearTimeout(timeout);
  }, [firstFrameRendered, onComplete]);

  useEffect(() => {
    if (!firstFrameRendered) return;
    let active = true;
    void onDisplay().then(() => { if (active) setSplashDismissed(true); });
    return () => { active = false; };
  }, [firstFrameRendered, onDisplay]);

  useEffect(() => {
    if (!splashDismissed || reduceMotion === null || playbackFinished) return;
    if (!inForeground) {
      player.pause();
      return;
    }
    if (reduceMotion) {
      const timeout = setTimeout(() => setPlaybackFinished(true), 500);
      return () => clearTimeout(timeout);
    }
    const frame = requestAnimationFrame(() => player.play());
    return () => cancelAnimationFrame(frame);
  }, [inForeground, playbackFinished, player, reduceMotion, splashDismissed]);

  useEffect(() => {
    if (!playbackFinished || !appReady) return;
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: reduceMotion ? 600 : 1200,
      easing: Easing.bezier(0, 0, 0.2, 1),
      useNativeDriver: true,
    });
    fade.start(({ finished }) => { if (finished) onComplete(); });
    return () => fade.stop();
  }, [appReady, onComplete, opacity, playbackFinished, reduceMotion]);

  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="The Feel Good Society is loading"
      style={[styles.overlay, { opacity }]}
    >
      <VideoView
        player={player}
        style={styles.image}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
        accessible={false}
        onFirstFrameRender={() => setFirstFrameRendered(true)}
      />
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
