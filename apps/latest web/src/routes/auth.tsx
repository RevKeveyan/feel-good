import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { PageLogoRow } from "@/components/BrandLogo";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in, The Feel Good Society App" },
      { name: "description", content: "Sign in to access your Challenge and Clinic Clients areas." },
      { property: "og:title", content: "Sign in, The Feel Good Society App" },
      { property: "og:description", content: "Sign in to access your Challenge and Clinic Clients areas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery" || window.sessionStorage.getItem("feel-good-password-recovery") === "active") {
      void navigate({ to: "/reset-password", replace: true });
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/app", replace: true });
    });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setResetSent(true);
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name },
          },
        });
        if (error) throw error;
        toast.success("Welcome, check your inbox to confirm your email.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/app", replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      toast.error(result.error.message);
      setLoading(false);
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/app", replace: true });
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="mx-auto w-full max-w-5xl px-6 pt-6">
        <PageLogoRow>
          <div>
            <Link to="/" className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">← Home</Link>
            <h1 className="mt-4 font-display text-3xl italic">{mode === "forgot" ? "Reset your password" : mode === "signin" ? "Sign in" : "Create your account"}</h1>
          </div>
        </PageLogoRow>
      </header>

      <main className="flex-1 px-6 py-8">
        <div className="mx-auto w-full max-w-sm animate-entrance">

          {mode !== "forgot" && <><Button
            onClick={handleGoogle}
            disabled={loading}
            className="h-12 w-full rounded-full border border-input bg-card px-5 py-3 text-sm font-semibold hover:bg-muted disabled:opacity-50"
          >
            Continue with Google
          </Button>

          <div className="my-6 flex items-center gap-3 text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            or
            <div className="h-px flex-1 bg-border" />
          </div></>}

          {resetSent && mode === "forgot" ? <div className="space-y-4 text-center"><p role="status" className="text-sm text-muted-foreground">Check your email for a password-reset link. If you don’t see it, check your spam folder.</p><Link to="/reset-password" className="text-sm text-primary underline">Enter a recovery code</Link></div> :
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" && (
              <input
                type="text"
                required
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-12 w-full rounded-2xl bg-card px-4 py-3 text-base ring-1 ring-foreground/5 focus:outline-none focus:ring-2 focus:ring-primary/40 sm:text-sm"
              />
            )}
            <input
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-12 w-full rounded-2xl bg-card px-4 py-3 text-base ring-1 ring-foreground/5 focus:outline-none focus:ring-2 focus:ring-primary/40 sm:text-sm"
            />
            {mode !== "forgot" && <input
              type="password"
              required
              minLength={6}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-12 w-full rounded-2xl bg-card px-4 py-3 text-base ring-1 ring-foreground/5 focus:outline-none focus:ring-2 focus:ring-primary/40 sm:text-sm"
            />}
            <Button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "..." : mode === "forgot" ? "Send reset link" : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>}

          {mode === "signin" && <Button variant="link" className="mt-2 w-full" onClick={() => { setMode("forgot"); setPassword(""); setResetSent(false); }}>Forgot password?</Button>}

          <Button asChild variant="outline" className="mt-6 w-full rounded-full"><Link to="/preview">Preview all app pages</Link></Button>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            {mode === "forgot" ? "" : mode === "signin" ? "New here?" : "Already have an account?"}{" "}
            <Button variant="link"
              onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setResetSent(false); }}
              className="font-semibold text-primary underline underline-offset-2"
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </Button>
          </p>
        </div>
      </main>
    </div>
  );
}
