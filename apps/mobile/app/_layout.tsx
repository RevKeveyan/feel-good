import { Stack, router } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, LogBox, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import * as Linking from "expo-linking";
import {
  useFonts,
  LeagueSpartan_400Regular,
  LeagueSpartan_600SemiBold,
  LeagueSpartan_700Bold,
  LeagueSpartan_800ExtraBold,
} from "@expo-google-fonts/league-spartan";
import {
  Raleway_300Light,
  Raleway_400Regular,
  Raleway_500Medium,
  Raleway_600SemiBold,
  Raleway_700Bold,
} from "@expo-google-fonts/raleway";
import {
  OpenSans_400Regular,
  OpenSans_500Medium,
  OpenSans_600SemiBold,
  OpenSans_700Bold,
} from "@expo-google-fonts/open-sans";
import { initAnalytics } from "@/lib/analytics";
import { completeSessionFromUrl, markPasswordRecoveryPending, parseAuthCallbackUrl } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { colors } from "@/src/theme";
import { BrandedLoadingExperience } from "@/components/BrandedLoadingExperience";
import { Toaster } from "@/components/web/Toaster";

LogBox.ignoreLogs([
  "expo-notifications: Android Push notifications",
  /expo-notifications:.*Expo Go/,
  "Network request failed",
  /TypeError: Network request failed/,
  /AuthRetryableFetchError/,
]);

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const queryClient = new QueryClient();

function hideNativeSplash() {
  SplashScreen.hideAsync().catch(() => undefined);
}

function isAuthCallbackUrl(url: string) {
  const lower = url.toLowerCase();
  return (
    lower.includes("auth/reset") ||
    lower.includes("auth/callback") ||
    parseAuthCallbackUrl(url).access_token != null
  );
}

function pathLooksLikeAuthReset(urlOrPath: string) {
  const lower = urlOrPath.toLowerCase();
  return lower.includes("auth/reset");
}

async function handleAuthUrl(url: string) {
  if (!isAuthCallbackUrl(url)) return;
  const { access_token, refresh_token, type } = parseAuthCallbackUrl(url);
  if (!access_token || !refresh_token) return;
  await completeSessionFromUrl(url);
  if (type === "recovery" || pathLooksLikeAuthReset(url)) {
    markPasswordRecoveryPending();
    router.replace("/auth/reset");
  } else if (url.toLowerCase().includes("auth/callback")) {
    router.replace("/");
  }
}

export default function RootLayout() {
  const [introVisible, setIntroVisible] = useState(true);
  const finishIntro = useCallback(() => setIntroVisible(false), []);
  const [fontsLoaded, fontError] = useFonts({
    LeagueSpartan_400Regular,
    LeagueSpartan_600SemiBold,
    LeagueSpartan_700Bold,
    LeagueSpartan_800ExtraBold,
    Raleway_300Light,
    Raleway_400Regular,
    Raleway_500Medium,
    Raleway_600SemiBold,
    Raleway_700Bold,
    OpenSans_400Regular,
    OpenSans_500Medium,
    OpenSans_600SemiBold,
    OpenSans_700Bold,
    JetBrainsMono_400Regular: require("../../../packages/shared/assets/fonts/JetBrainsMono_400Regular.ttf"),
    JetBrainsMono_500Medium: require("../../../packages/shared/assets/fonts/JetBrainsMono_500Medium.ttf"),
    JetBrainsMono_600SemiBold: require("../../../packages/shared/assets/fonts/JetBrainsMono_600SemiBold.ttf"),
    JetBrainsMono_700Bold: require("../../../packages/shared/assets/fonts/JetBrainsMono_700Bold.ttf"),
  });
  const fontsReady = fontsLoaded || !!fontError;

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    if (fontsReady && !introVisible) hideNativeSplash();
  }, [fontsReady, introVisible]);

  useEffect(() => {
    const timer = setTimeout(hideNativeSplash, 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        markPasswordRecoveryPending();
      }
    });

    void Linking.getInitialURL().then((url) => {
      if (url) void handleAuthUrl(url).catch(() => undefined);
    });
    const linkSub = Linking.addEventListener("url", ({ url }) => {
      void handleAuthUrl(url).catch(() => undefined);
    });

    return () => {
      sub.subscription.unsubscribe();
      linkSub.remove();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <View style={styles.screen}>
        {fontsReady ? (
          <View
            style={styles.screen}
            accessibilityElementsHidden={introVisible}
            importantForAccessibility={introVisible ? "no-hide-descendants" : "auto"}
          >
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="auth" />
              <Stack.Screen name="(app)" />
              <Stack.Screen name="privacy" />
              <Stack.Screen name="terms" />
            </Stack>
            <Toaster />
          </View>
        ) : !introVisible && (
          <View style={styles.fallback}>
            <ActivityIndicator color={colors.foreground} />
          </View>
        )}
        {introVisible && (
          <BrandedLoadingExperience
            appReady={fontsReady}
            onDisplay={hideNativeSplash}
            onComplete={finishIntro}
          />
        )}
      </View>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  fallback: { flex: 1, alignItems: "center", justifyContent: "center" },
});
