import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Share,
  StyleSheet,
  View,
  type TextInputInstance,
} from "react-native";
import { Redirect, router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { Btn, Field, PageLogoRow, T, V } from "@/components/tw";
import {
  APPLE_SIGN_IN_ENABLED,
  GOOGLE_SIGN_IN_ENABLED,
  getLastOAuthRedirectParam,
  getOAuthRedirectTo,
  isEmailAlreadyRegisteredError,
  isEmailNotConfirmedError,
  isPasswordRecoveryPending,
  markPasswordRecoveryPending,
  requestPasswordReset,
  resendSignupConfirmation,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  verifySignupOtp,
} from "@/lib/auth";
import { trackEvent } from "@/lib/analytics";
import { KeyboardScreen } from "@/components/KeyboardScreen";
import { borders, colors, fonts, radius, space, typeScale, withAlpha } from "@/src/theme";

type AuthMode = "signin" | "signup" | "forgot" | "confirm";

export default function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [confirmCode, setConfirmCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<boolean | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmCodeRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (isPasswordRecoveryPending()) {
          setPasswordRecovery(true);
          setSession(!!data.session);
          return;
        }
        setSession(!!data.session);
      })
      .catch((e) => {
        console.warn("[auth] getSession failed", e instanceof Error ? e.message : e);
        setSession(false);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "PASSWORD_RECOVERY" || isPasswordRecoveryPending()) {
        markPasswordRecoveryPending();
        setPasswordRecovery(true);
        setSession(!!next);
        return;
      }
      setSession(!!next);
      if (!next) setPasswordRecovery(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (session === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.foreground} />
      </View>
    );
  }

  if (passwordRecovery || isPasswordRecoveryPending()) {
    return (
      <Redirect
        href={{
          pathname: "/auth/reset",
          params: email.trim() ? { email: email.trim() } : undefined,
        }}
      />
    );
  }
  if (session && mode !== "forgot" && mode !== "confirm") {
    return <Redirect href="/(app)/choose" />;
  }

  async function handleEmail() {
    setLoading(true);
    try {
      if (mode === "forgot") {
        if (!email.trim()) {
          Alert.alert("Email required", "Enter the email for your account.");
          return;
        }
        await requestPasswordReset(email.trim());
        router.push({
          pathname: "/auth/reset",
          params: { email: email.trim() },
        });
        return;
      }
      if (mode === "signup") {
        if (!email.trim() || !password) {
          Alert.alert("Missing details", "Enter your email and password.");
          return;
        }
        const { hasSession } = await signUpWithEmail(email.trim(), password, name.trim());
        if (hasSession) {
          trackEvent("auth_sign_in", { method: "email_signup" });
          router.replace("/(app)/choose");
          return;
        }
        setConfirmCode("");
        setMode("confirm");
        Alert.alert(
          "Check your inbox",
          "We sent a one-time code. Enter it next to confirm your email, or try signing in if your already verified.",
        );
        return;
      }
      await signInWithEmail(email.trim(), password);
      trackEvent("auth_sign_in", { method: "email" });
      router.replace("/(app)/choose");
    } catch (e) {
      if (mode === "signup" && isEmailAlreadyRegisteredError(e)) {
        Alert.alert(
          "Email already in use",
          "An account with this email already exists. Sign in, or reset your password if you forgot it.",
          [
            { text: "Forgot password", onPress: () => setMode("forgot") },
            { text: "Sign in", onPress: () => setMode("signin") },
          ],
        );
        return;
      }
      if (mode === "signin" && isEmailNotConfirmedError(e)) {
        setConfirmCode("");
        setMode("confirm");
        Alert.alert(
          "Confirm your email",
          "Your project still requires email confirmation for sign-in. Enter the code from your inbox, or resend a new one.",
        );
        return;
      }
      Alert.alert("Error", e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmCode() {
    const trimmedEmail = email.trim();
    const trimmedCode = confirmCode.trim();
    if (!trimmedEmail) {
      Alert.alert("Email required", "Enter the email for your account.");
      return;
    }
    if (!trimmedCode) {
      Alert.alert("Code required", "Enter the one-time code from your email.");
      return;
    }
    setLoading(true);
    try {
      await verifySignupOtp(trimmedEmail, trimmedCode);
      trackEvent("auth_sign_in", { method: "email_confirm" });
      router.replace("/(app)/choose");
    } catch (e) {
      Alert.alert("Invalid code", e instanceof Error ? e.message : "Could not verify code");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendConfirm() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      Alert.alert("Email required", "Enter the email for your account.");
      return;
    }
    setLoading(true);
    try {
      await resendSignupConfirmation(trimmedEmail);
      Alert.alert("Code sent", "Check your inbox for a new one-time code.");
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not resend code");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    try {
      await signInWithGoogle();
      trackEvent("auth_sign_in", { method: "google" });
      router.replace("/(app)/choose");
    } catch (e) {
      const message = e instanceof Error ? e.message : "Google sign in failed";
      const redirectTo = getOAuthRedirectTo();
      const redirectParam = getLastOAuthRedirectParam();
      const needsConfigHint =
        message.toLowerCase().includes("path is invalid") ||
        message.toLowerCase().includes("redirect") ||
        message.toLowerCase().includes("site url") ||
        message.toLowerCase().includes("cancelled");
      if (needsConfigHint) {
        Alert.alert(
          "Google OAuth redirect",
          `${message}\n\nSet Site URL to feelgood://auth/callback\nRemove bare https://….supabase.co from Redirect URLs\n\nApp redirectTo:\n${redirectTo}\n\nOAuth redirect_to param:\n${redirectParam ?? "(none)"}`,
          [
            { text: "OK" },
            {
              text: "Share URL",
              onPress: () => {
                void Share.share({
                  message: `Site URL: feelgood://auth/callback\nredirectTo: ${redirectTo}\nredirect_to param: ${redirectParam ?? "(none)"}\nreset: ${redirectTo.replace("/auth/callback", "/auth/reset")}`,
                });
              },
            },
          ],
        );
      } else {
        Alert.alert("Error", message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleApple() {
    setLoading(true);
    try {
      await signInWithApple();
      trackEvent("auth_sign_in", { method: "apple" });
      router.replace("/(app)/choose");
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Apple sign in failed");
    } finally {
      setLoading(false);
    }
  }

  const kicker =
    mode === "forgot"
      ? "We'll email you a one-time code"
      : mode === "confirm"
        ? "Check your inbox"
        : mode === "signin"
          ? "Welcome back"
          : "Join the challenge";


  const webTitle = mode === "forgot" ? "Reset your password" : mode === "confirm" ? "Enter confirm code" : mode === "signin" ? "Sign in" : "Create your account";
  const fieldCls = (name: string) => `min-h-12 w-full rounded-2xl bg-card px-4 py-3 text-base ring-1 ring-foreground/5 ${focusedField === name ? "ring-2 ring-primary/40" : ""}`;

  return (
    <KeyboardScreen style={styles.container} contentContainerStyle={styles.scrollInner}>
      <V cls="px-6 pt-6">
        <PageLogoRow>
          <T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{kicker}</T>
          <T h cls="mt-4 font-display text-3xl italic">{webTitle}</T>
        </PageLogoRow>
      </V>

      <V cls="flex-1 px-6 py-8">
        {mode !== "forgot" && mode !== "confirm" && (GOOGLE_SIGN_IN_ENABLED || (APPLE_SIGN_IN_ENABLED && Platform.OS === "ios")) && (
          <>
            {GOOGLE_SIGN_IN_ENABLED && <Btn onPress={handleGoogle} disabled={loading} cls="h-12 w-full rounded-full border border-input bg-card px-5 py-3 text-sm font-semibold text-foreground">Continue with Google</Btn>}
            {APPLE_SIGN_IN_ENABLED && Platform.OS === "ios" && <Btn onPress={handleApple} disabled={loading} cls={`${GOOGLE_SIGN_IN_ENABLED ? "mt-3 " : ""}h-12 w-full rounded-full border border-input bg-card px-5 py-3 text-sm font-semibold text-foreground`}>Continue with Apple</Btn>}
            <V cls="my-6 flex-row items-center gap-3">
              <V cls="h-px flex-1 bg-border" />
              <T cls="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">or</T>
              <V cls="h-px flex-1 bg-border" />
            </V>
          </>
        )}

        <V cls="space-y-3">
          {mode === "signup" && (
            <Field cls={fieldCls("name")} placeholder="Your name" value={name} onChangeText={setName} autoCapitalize="words" returnKeyType="next" submitBehavior="submit"
              onFocus={() => setFocusedField("name")} onBlur={() => setFocusedField(null)} onSubmitEditing={() => emailRef.current?.focus()} />
          )}
          <Field ref={emailRef} cls={fieldCls("email")} placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"
            editable={mode !== "confirm" || !email} returnKeyType={mode === "forgot" ? "done" : "next"}
            onFocus={() => setFocusedField("email")} onBlur={() => setFocusedField(null)}
            onSubmitEditing={() => { if (mode === "forgot") { void handleEmail(); return; } if (mode === "confirm") { confirmCodeRef.current?.focus(); return; } passwordRef.current?.focus(); }} />
          {mode === "confirm" && (
            <Field ref={confirmCodeRef} cls={fieldCls("confirmCode")} placeholder="One-time code" value={confirmCode} onChangeText={setConfirmCode} autoCapitalize="none" keyboardType="number-pad"
              onFocus={() => setFocusedField("confirmCode")} onBlur={() => setFocusedField(null)} />
          )}
          {mode !== "forgot" && mode !== "confirm" && (
            <Field ref={passwordRef} cls={fieldCls("password")} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry returnKeyType="done"
              onFocus={() => setFocusedField("password")} onBlur={() => setFocusedField(null)} onSubmitEditing={handleEmail} />
          )}
          {mode === "signup" ? <T cls="text-xs text-muted-foreground">By creating an account you confirm you are at least 16 years old and agree to the Terms of Service and Privacy Policy.</T> : null}
          <Btn onPress={mode === "confirm" ? handleConfirmCode : handleEmail} disabled={loading} cls="h-12 w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">
            {loading ? "..." : mode === "confirm" ? "Confirm email" : mode === "forgot" ? "Send reset link" : mode === "signin" ? "Sign in" : "Create account"}
          </Btn>
        </V>

        {mode === "signin" && <Btn variant="link" cls="mt-2 w-full" onPress={() => { setMode("forgot"); setPassword(""); }}>Forgot password?</Btn>}
        {mode === "confirm" && <Btn variant="link" cls="mt-2 w-full" disabled={loading} onPress={handleResendConfirm}>Didn’t get it? Resend code</Btn>}

        <V cls="mt-6 flex-row flex-wrap items-center justify-center">
          <T cls="text-center text-xs text-muted-foreground">{mode === "forgot" ? "Remembered it?" : mode === "confirm" ? "Already confirmed?" : mode === "signin" ? "New here?" : "Already have an account?"} </T>
          <Btn variant="link" cls="h-auto px-1 font-semibold text-primary underline" onPress={() => {
            if (mode === "confirm") { setMode("signin"); setConfirmCode(""); return; }
            setMode(mode === "signin" ? "signup" : "signin");
          }}>{mode === "signin" ? "Create an account" : "Sign in"}</Btn>
        </V>

        <V cls="mt-6 flex-row items-center justify-center gap-2">
          <V onPress={() => router.push("/privacy")}><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Privacy Policy</T></V>
          <T cls="text-xs text-muted-foreground">·</T>
          <V onPress={() => router.push("/terms")}><T cls="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Terms of Service</T></V>
        </V>
      </V>
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  container: {
    backgroundColor: colors.background,
  },
  scrollInner: {
    justifyContent: "flex-start",
  },
  content: {
    paddingHorizontal: space.screenX,
    zIndex: 1,
  },
  headingBlock: { marginTop: space["2xl"], marginBottom: space["2xl"] },
  kicker: {
    textAlign: "center",
    letterSpacing: 2.5,
  },
  title: {
    textAlign: "center",
    marginTop: space.md,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: radius["2xl"],
    paddingHorizontal: space.inputX,
    paddingVertical: space.inputY,
    marginBottom: space.md,
    borderWidth: borders.hairline,
    borderColor: colors.ringHairline,
    fontFamily: fonts.sans,
    color: colors.foreground,
    fontSize: typeScale.input.fontSize,
    lineHeight: typeScale.input.lineHeight,
  },
  inputFocused: {
    borderWidth: 2,
    borderColor: withAlpha(colors.primary, 0.4),
  },
  forgotWrap: { alignSelf: "flex-end", marginBottom: space.xs, marginTop: -4 },
  ageNotice: {
    color: colors.mutedForeground,
    marginBottom: space.sm,
    textAlign: "center",
  },
  forgotLink: {
    color: colors.primary,
    textDecorationLine: "underline",
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    marginVertical: space.p6,
  },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  or: { letterSpacing: typeScale.kicker.letterSpacing },
  switchText: { textAlign: "center", marginTop: space.p6 },
  switchLink: {
    color: colors.primary,
    textDecorationLine: "underline",
    fontSize: typeScale.bodySm.fontSize,
    lineHeight: typeScale.bodySm.lineHeight,
  },
  legalRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: space.sm,
    marginTop: space.xl,
  },
  legalLink: { letterSpacing: typeScale.kicker.letterSpacing },
  legalSep: { color: colors.mutedForeground },
});
