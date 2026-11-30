import { Redirect, Stack, usePathname, useSegments } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { isPasswordRecoveryPending } from "@/lib/auth";
import { fetchAccessState, type AccessState } from "@/lib/access";
import { supabase } from "@/lib/supabase";
import { colors } from "@/src/theme";

/** Same gates as the web: `_authenticated` sign-in, `requireAreaApproval(area)` per area. */
const OPEN_ROUTES = new Set(["choose", "settings", "preview", "practitioner"]);
const ADMIN_ROUTES = new Set(["admin"]);
const CLINIC_ROUTES = new Set(["clinic"]);
const CHALLENGE_ROUTES = new Set(["overview", "today", "day", "onboarding", "mindset", "complete", "progress"]);

export default function AppLayout() {
  const pathname = usePathname();
  const segments = useSegments();
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [state, setState] = useState<AccessState | null>(null);

  const refreshAccess = useCallback(async () => {
    setState(await fetchAccessState());
  }, []);

  useEffect(() => {
    void supabase.auth
      .getSession()
      .then(async ({ data }) => {
        const hasSession = !!data.session;
        setAuthed(hasSession);
        setRecovery(isPasswordRecoveryPending());
        if (hasSession) await refreshAccess();
      })
      .catch((e) => {
        console.warn("[auth] getSession failed", e instanceof Error ? e.message : e);
        setAuthed(false);
      })
      .finally(() => setReady(true));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setAuthed(!!session);
      setRecovery(isPasswordRecoveryPending());
      if (session) void refreshAccess();
      else setState(null);
    });
    return () => sub.subscription.unsubscribe();
  }, [refreshAccess]);

  useEffect(() => {
    if (authed) void refreshAccess();
  }, [pathname, authed, refreshAccess]);

  if (!ready || (authed && !state)) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.foreground} />
      </View>
    );
  }

  if (!authed) return <Redirect href="/auth" />;
  if (recovery) return <Redirect href="/auth/reset" />;

  const routeKey = String((segments as string[])[1] ?? "choose");
  const subRoute = String((segments as string[])[2] ?? "");
  const isAdmin = state?.isAdmin ?? false;
  const clinicOk = state?.access.clinic === "approved";
  const challengeOk = state?.access.challenge === "approved";

  if (OPEN_ROUTES.has(routeKey)) {
    // Screens check their own role (practitioner/admin) like the web server functions do.
  } else if (ADMIN_ROUTES.has(routeKey) && !isAdmin) {
    return <Redirect href="/(app)/choose" />;
  } else if (CLINIC_ROUTES.has(routeKey)) {
    // Library and monitoring are also open to administrators (and monitoring to practitioners).
    const staffRoute = (subRoute === "library" && isAdmin) || (subRoute === "monitoring" && (isAdmin || state?.isPractitioner));
    if (!clinicOk && !staffRoute) return <Redirect href="/(app)/choose" />;
  } else if (CHALLENGE_ROUTES.has(routeKey) && !challengeOk) {
    return <Redirect href="/(app)/choose" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="choose" />
      <Stack.Screen name="overview" />
      <Stack.Screen name="today" />
      <Stack.Screen name="day/[day]" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="mindset" />
      <Stack.Screen name="complete" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="progress" />
      <Stack.Screen name="clinic/index" />
      <Stack.Screen name="clinic/forms" />
      <Stack.Screen name="clinic/care" />
      <Stack.Screen name="clinic/intake" />
      <Stack.Screen name="clinic/check-in" />
      <Stack.Screen name="clinic/library" />
      <Stack.Screen name="clinic/monitoring" />
      <Stack.Screen name="practitioner/index" />
      <Stack.Screen name="practitioner/care" />
      <Stack.Screen name="admin" />
      <Stack.Screen name="preview" />
    </Stack>
  );
}
