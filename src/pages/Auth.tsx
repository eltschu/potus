import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { PresidentialSeal } from "@/components/PresidentialSeal";

export default function Auth() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return null;
  if (user) return <Navigate to="/" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const code = accessCode.trim().toUpperCase();
        if (!code) throw new Error("Access code required.");
        // Pre-validate
        const { data: valid, error: vErr } = await supabase.rpc("validate_access_code", { _code: code });
        if (vErr) throw vErr;
        if (!valid) throw new Error("Invalid or already-used access code.");

        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;

        // Redeem (requires session; works if email confirmation disabled)
        const { data: redeemed, error: rErr } = await supabase.rpc("redeem_access_code", { _code: code });
        if (rErr || !redeemed) {
          // Sign out and warn — code couldn't be tied to this account (likely email confirmation pending)
          await supabase.auth.signOut();
          throw new Error("Account created but code could not be redeemed. Confirm your email then sign in, or ask the admin for a new code.");
        }
        toast.success("Account created. You're in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate("/");
    } catch (e: any) {
      toast.error(e.message ?? "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      <section className="hidden lg:flex presidential-bg flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" aria-hidden>
          <div className="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-accent blur-3xl" />
          <div className="absolute bottom-0 -left-20 w-96 h-96 rounded-full bg-primary-foreground blur-3xl" />
        </div>
        <div className="relative">
          <PresidentialSeal className="w-20 h-20" />
          <h1 className="serif text-5xl font-bold mt-8 text-primary-foreground leading-tight">
            The Oval<br />Office
          </h1>
          <p className="text-primary-foreground/70 mt-4 max-w-md">
            An AI-driven simulation of the American presidency. Govern. Tweet. Survive.
          </p>
        </div>
        <blockquote className="relative serif text-xl italic text-primary-foreground/80 max-w-md">
          "The buck stops here."
          <footer className="text-sm not-italic mt-2 text-primary-foreground/60">— Harry S. Truman</footer>
        </blockquote>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <Card className="w-full max-w-md p-8 paper">
          <div className="lg:hidden flex justify-center mb-4">
            <PresidentialSeal className="w-14 h-14" />
          </div>
          <h2 className="serif text-3xl font-bold text-center">
            {mode === "signup" ? "Take the Oath" : "Return to the West Wing"}
          </h2>
          <p className="text-muted-foreground text-center mt-2 mb-6 text-sm">
            {mode === "signup" ? "Create your presidential account." : "Sign in to continue your administration."}
          </p>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="potus@whitehouse.gov" />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            {mode === "signup" && (
              <div>
                <Label htmlFor="accessCode">Access Code</Label>
                <Input
                  id="accessCode"
                  required
                  value={accessCode}
                  onChange={e => setAccessCode(e.target.value.toUpperCase())}
                  placeholder="One-time code from admin"
                  className="font-mono tracking-widest"
                />
                <p className="text-[11px] text-muted-foreground mt-1">Required. Issued by an administrator.</p>
              </div>
            )}
            <Button type="submit" disabled={busy} className="w-full bg-gradient-presidential text-primary-foreground shadow-presidential">
              {busy ? "Working..." : mode === "signup" ? "Create account" : "Sign in"}
            </Button>
          </form>
          <p className="text-sm text-center text-muted-foreground mt-6">
            {mode === "signup" ? "Already serving?" : "New to office?"}{" "}
            <button type="button" onClick={() => setMode(mode === "signup" ? "signin" : "signup")} className="text-primary font-semibold hover:underline">
              {mode === "signup" ? "Sign in" : "Create account"}
            </button>
          </p>
        </Card>
      </section>
    </main>
  );
}
