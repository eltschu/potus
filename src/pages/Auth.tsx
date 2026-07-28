import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import { Sparkles, AlertTriangle, X } from "lucide-react";

function friendlyAuthError(msg: string): { title: string; detail: string } {
  const m = (msg || "").toLowerCase();
  if (m.includes("invalid login") || m.includes("invalid credentials")) return { title: "Wrong email or password", detail: "Double-check your credentials and try again." };
  if (m.includes("email not confirmed")) return { title: "Confirm your email first", detail: "Check your inbox for a confirmation link, then sign in." };
  if (m.includes("already registered") || m.includes("already been registered") || m.includes("user already")) return { title: "Account already exists", detail: "Try signing in instead, or reset your password." };
  if (m.includes("access code")) return { title: "Access code problem", detail: msg };
  if (m.includes("password")) return { title: "Password issue", detail: msg };
  if (m.includes("rate") || m.includes("too many")) return { title: "Too many attempts", detail: "Wait a moment before trying again." };
  if (m.includes("network") || m.includes("fetch")) return { title: "Network error", detail: "Check your connection and try again." };
  return { title: "Authentication failed", detail: msg || "Something went wrong. Please try again." };
}

const QUOTES: { text: string; author: string }[] = [
  { text: "The buck stops here.", author: "Harry S. Truman" },
  { text: "Ask not what your country can do for you — ask what you can do for your country.", author: "John F. Kennedy" },
  { text: "Speak softly and carry a big stick.", author: "Theodore Roosevelt" },
  { text: "Government of the people, by the people, for the people, shall not perish from the earth.", author: "Abraham Lincoln" },
  { text: "The only thing we have to fear is fear itself.", author: "Franklin D. Roosevelt" },
  { text: "Mr. Gorbachev, tear down this wall!", author: "Ronald Reagan" },
  { text: "Yes we can.", author: "Barack Obama" },
  { text: "A house divided against itself cannot stand.", author: "Abraham Lincoln" },
  { text: "Peace cannot be kept by force; it can only be achieved by understanding.", author: "Dwight D. Eisenhower" },
  { text: "I am not a crook.", author: "Richard Nixon" },
];

export default function Auth() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errBanner, setErrBanner] = useState<{ title: string; detail: string } | null>(null);
  const [quoteIdx, setQuoteIdx] = useState(() => Math.floor(Math.random() * QUOTES.length));

  useEffect(() => {
    const t = setInterval(() => setQuoteIdx(i => (i + 1) % QUOTES.length), 6000);
    return () => clearInterval(t);
  }, []);

  if (loading) return null;
  if (user) return <Navigate to="/campaigns" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrBanner(null);
    try {
      // Honor "remember me" — sessionStorage clears on tab close, localStorage persists.
      try {
        const target = remember ? window.localStorage : window.sessionStorage;
        const other = remember ? window.sessionStorage : window.localStorage;
        // Migrate any existing token to the chosen store so persistence sticks.
        for (let i = 0; i < other.length; i++) {
          const k = other.key(i);
          if (k && k.startsWith("sb-") && k.endsWith("-auth-token")) {
            const v = other.getItem(k);
            if (v) target.setItem(k, v);
            other.removeItem(k);
          }
        }
      } catch {}

      if (mode === "signup") {
        const code = accessCode.trim().toUpperCase();
        if (!code) throw new Error("Access code required.");
        const { data: valid, error: vErr } = await supabase.rpc("validate_access_code", { _code: code });
        if (vErr) throw vErr;
        if (!valid) throw new Error("Invalid or already-used access code.");
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;
        const { data: redeemed, error: rErr } = await supabase.rpc("redeem_access_code", { _code: code });
        if (rErr || !redeemed) {
          await supabase.auth.signOut();
          throw new Error("Account created but code could not be redeemed. Confirm your email then sign in, or ask the admin for a new code.");
        }
        toast.success("Account created. You're in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate("/campaigns");
    } catch (e: any) {
      setErrBanner(friendlyAuthError(e?.message ?? ""));
    } finally {
      setBusy(false);
    }
  };

  const q = QUOTES[quoteIdx];

  return (
    <main className="min-h-screen grid lg:grid-cols-2 relative overflow-hidden">
      {/* Animated background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-accent/20 blur-3xl animate-glow-pulse" />
        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] rounded-full bg-primary/20 blur-3xl animate-glow-pulse" style={{ animationDelay: "2s" }} />
        <div className="absolute bottom-0 left-1/3 w-[400px] h-[400px] rounded-full bg-destructive/10 blur-3xl animate-drift" />
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, hsl(var(--foreground)) 1px, transparent 0)", backgroundSize: "32px 32px" }} />
      </div>

      {/* Hero panel */}
      <section className="hidden lg:flex presidential-bg flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" aria-hidden>
          <div className="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-accent blur-3xl animate-glow-pulse" />
          <div className="absolute bottom-0 -left-20 w-96 h-96 rounded-full bg-primary-foreground blur-3xl animate-glow-pulse" style={{ animationDelay: "1.5s" }} />
        </div>
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.06] pointer-events-none">
          <PresidentialSeal className="w-[520px] h-[520px] animate-spin-slow" />
        </div>

        <div className="relative animate-slide-up">
          <div className="animate-float inline-block">
            <PresidentialSeal className="w-16 h-16 drop-shadow-[0_0_24px_hsl(42_90%_60%/0.4)]" />
          </div>
          {/* Majestic title — same treatment as career selection */}
          <div className="relative mt-8">
            <div className="pointer-events-none absolute inset-0 -top-6 -left-10">
              <div className="w-[420px] h-[180px] bg-accent/20 blur-3xl rounded-full animate-glow-pulse" />
            </div>
            <div className="relative inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.4em] text-accent mb-4">
              <span className="h-px w-10 bg-accent/60" />
              <Sparkles className="w-3 h-3 animate-glow-pulse" />
              Lead the Free World
              <Sparkles className="w-3 h-3 animate-glow-pulse" />
              <span className="h-px w-10 bg-accent/60" />
            </div>
            <h1 className="relative serif text-6xl xl:text-7xl font-black leading-[0.95] tracking-tight">
              <span className="block bg-[linear-gradient(90deg,hsl(38_32%_96%),hsl(42_90%_70%),hsl(38_32%_96%))] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer drop-shadow">
                The Oval
              </span>
              <span className="block italic bg-[linear-gradient(90deg,hsl(42_90%_70%),hsl(0_75%_55%),hsl(42_90%_70%))] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer" style={{ animationDelay: "1s" }}>
                Office.
              </span>
            </h1>
            <div className="flex items-center gap-3 mt-5">
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-accent/60" />
              <p className="text-sm text-primary-foreground/70 italic serif">An AI-driven simulation of the American presidency.</p>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-accent/60" />
            </div>
          </div>
        </div>

        {/* Rotating presidential quote */}
        <div className="relative max-w-md min-h-[140px]">
          <div key={quoteIdx} className="animate-quote-in">
            <div className="text-accent/70 text-4xl serif leading-none mb-2">“</div>
            <blockquote className="serif text-xl italic text-primary-foreground/85">
              {q.text}
            </blockquote>
            <footer className="text-sm not-italic mt-3 text-primary-foreground/60 flex items-center gap-2">
              <span className="h-px w-8 bg-accent/50" />
              {q.author}
            </footer>
          </div>
          <div className="flex gap-1.5 mt-6">
            {QUOTES.map((_, i) => (
              <button
                key={i}
                onClick={() => setQuoteIdx(i)}
                className={`h-1 rounded-full transition-all ${i === quoteIdx ? "w-8 bg-accent" : "w-1.5 bg-primary-foreground/30 hover:bg-primary-foreground/60"}`}
                aria-label={`Quote ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center p-6 sm:p-12 relative">
        <Card className="w-full max-w-md p-8 paper relative seal-border animate-scale-in rounded-2xl overflow-hidden">
          {/* Top gold accent bar */}
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-accent to-transparent" />
          <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-accent/10 blur-3xl pointer-events-none" />

          <div className="lg:hidden flex justify-center mb-4">
            <div className="animate-float">
              <PresidentialSeal className="w-14 h-14" />
            </div>
          </div>

          {/* Mode toggle pills */}
          <div className="flex p-1 mb-6 rounded-full bg-secondary/70 border border-border/60 relative">
            <div
              className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-gradient-presidential shadow-presidential transition-transform duration-300 ease-out"
              style={{ transform: mode === "signup" ? "translateX(calc(100% + 0px))" : "translateX(0)" }}
            />
            {(["signin", "signup"] as const).map(m => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`relative z-10 flex-1 h-9 text-xs font-bold uppercase tracking-wider transition-colors ${mode === m ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {m === "signin" ? "Sign In" : "Take Oath"}
              </button>
            ))}
          </div>

          <h2 className="serif text-3xl font-bold text-center">
            {mode === "signup" ? "Take the Oath" : "Return to the West Wing"}
          </h2>
          <p className="text-muted-foreground text-center mt-2 mb-6 text-sm">
            {mode === "signup" ? "Create your presidential account." : "Sign in to continue your administration."}
          </p>

          {errBanner && (
            <div
              role="alert"
              className="mb-4 relative overflow-hidden rounded-lg border border-destructive/40 bg-destructive/10 text-destructive shadow-[0_0_0_1px_hsl(var(--destructive)/0.15),0_8px_24px_-12px_hsl(var(--destructive)/0.5)] animate-scale-in"
            >
              <div className="absolute inset-y-0 left-0 w-1 bg-destructive" />
              <button
                type="button"
                onClick={() => setErrBanner(null)}
                aria-label="Dismiss"
                className="absolute top-2 right-2 opacity-60 hover:opacity-100 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="flex items-start gap-3 p-3 pl-4 pr-8">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-widest leading-none">{errBanner.title}</p>
                  <p className="text-xs mt-1 leading-snug text-destructive/90">{errBanner.detail}</p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="email" className="text-[11px] uppercase tracking-widest font-bold text-muted-foreground">Email</Label>
              <Input id="email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="potus@whitehouse.gov" className="mt-1.5 rounded-lg h-11 focus-visible:ring-accent focus-visible:border-accent transition-all" />
            </div>
            <div>
              <Label htmlFor="password" className="text-[11px] uppercase tracking-widest font-bold text-muted-foreground">Password</Label>
              <Input id="password" type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} className="mt-1.5 rounded-lg h-11 focus-visible:ring-accent focus-visible:border-accent transition-all" />
            </div>
            {mode === "signup" && (
              <div className="animate-fade-in">
                <Label htmlFor="accessCode" className="text-[11px] uppercase tracking-widest font-bold text-muted-foreground">Access Code</Label>
                <Input
                  id="accessCode"
                  required
                  value={accessCode}
                  onChange={e => setAccessCode(e.target.value.toUpperCase())}
                  placeholder="One-time code from admin"
                  className="mt-1.5 font-mono tracking-widest rounded-lg h-11 focus-visible:ring-accent focus-visible:border-accent"
                />
                <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-accent" /> Required. Issued by an administrator.
                </p>
              </div>
            )}
            <label className="flex items-center gap-2 cursor-pointer select-none text-[11px] uppercase tracking-widest font-bold text-muted-foreground">
              <input
                type="checkbox"
                checked={remember}
                onChange={e => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-[hsl(var(--accent))] cursor-pointer"
              />
              Keep me signed in
            </label>
            <Button type="submit" disabled={busy} className="w-full h-11 bg-gradient-presidential text-primary-foreground shadow-presidential hover:shadow-gold transition-all hover:-translate-y-0.5 rounded-lg font-bold text-sm tracking-wide">
              {busy ? (
                <span className="flex items-center gap-2"><span className="w-4 h-4 rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground animate-spin" />Working…</span>
              ) : mode === "signup" ? "Take the Oath" : "Enter the West Wing"}
            </Button>
          </form>

          <div className="lg:hidden mt-6 pt-6 border-t text-center min-h-[80px]">
            <div key={`m-${quoteIdx}`} className="animate-quote-in">
              <p className="serif italic text-sm text-muted-foreground">"{q.text}"</p>
              <p className="text-[11px] uppercase tracking-wider text-accent/80 mt-1">— {q.author}</p>
            </div>
          </div>
        </Card>
      </section>
    </main>
  );
}

