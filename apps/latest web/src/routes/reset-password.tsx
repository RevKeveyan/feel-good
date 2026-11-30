import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { PageLogoRow } from "@/components/BrandLogo";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Reset password, The Feel Good Society" },
    { name: "description", content: "Securely choose a new password for your Feel Good Society account." },
    { property: "og:title", content: "Reset password, The Feel Good Society" },
    { property: "og:description", content: "Securely choose a new password for your Feel Good Society account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ResetPassword,
});

function ResetPassword() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "recovery" });
      if (error) throw error;
      if (!data.session) throw new Error("Unable to verify your code. Request a new reset email.");
      window.sessionStorage.setItem("feel-good-password-recovery", "active");
      setCode(""); setReady(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to verify code."); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const isRecovery = hash.get("type") === "recovery" || window.sessionStorage.getItem("feel-good-password-recovery") === "active";
    if (hash.has("error")) setError("This reset link has expired or has already been used. Request a new reset email and open only the latest link.");
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && event === "PASSWORD_RECOVERY") setReady(true);
    });
    if (isRecovery) void supabase.auth.getUser().then(({ data }) => { if (data.user) setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) { setError("Passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      window.sessionStorage.removeItem("feel-good-password-recovery");
      setPassword(""); setConfirm(""); setDone(true);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update password."); }
    finally { setBusy(false); }
  }
  return <div className="flex min-h-screen flex-col bg-background text-foreground">
    <header className="mx-auto w-full max-w-5xl px-6 pt-6">
      <PageLogoRow><div>
        <Link to="/auth" className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">← Sign in</Link>
        <h1 className="mt-4 font-display text-3xl">{done ? "Password updated" : "Set new password"}</h1>
      </div></PageLogoRow>
    </header>
    <main className="flex flex-1 px-6 py-8">
    <div className="mx-auto w-full max-w-sm">
      {done ? <Link to="/app" className="text-primary underline">Open your app</Link> : ready ?
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">New password<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-input bg-card p-3 text-base sm:text-sm" /></label>
          <label className="block text-sm">Confirm password<input type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-input bg-card p-3 text-base sm:text-sm" /></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-full">{busy ? "Saving…" : "Save new password"}</Button>
        </form> : <form onSubmit={verifyCode} className="space-y-4">
          <label className="block text-sm">Email<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-input bg-card p-3 text-base sm:text-sm" /></label>
          <label className="block text-sm">Recovery code<input type="text" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]+" value={code} onChange={e => setCode(e.target.value)} className="mt-2 min-h-12 w-full rounded-2xl border border-input bg-card p-3 text-base sm:text-sm" /></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-full">{busy ? "Verifying…" : "Verify code"}</Button>
          <Link to="/auth" className="block text-sm text-primary underline">Request a reset email</Link>
        </form>}
    </div>
    </main>
  </div>;
}