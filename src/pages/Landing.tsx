import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import { useAuth } from "@/contexts/AuthContext";
import { Play, Eye, Sparkles, Crown, Globe2, Users, Vote } from "lucide-react";

const QUOTES = [
  { t: "The buck stops here.", a: "Harry S. Truman" },
  { t: "Ask not what your country can do for you — ask what you can do for your country.", a: "John F. Kennedy" },
  { t: "Speak softly and carry a big stick.", a: "Theodore Roosevelt" },
  { t: "The only thing we have to fear is fear itself.", a: "Franklin D. Roosevelt" },
  { t: "Mr. Gorbachev, tear down this wall!", a: "Ronald Reagan" },
];

export default function Landing() {
  const { user, loading } = useAuth();
  const [qi, setQi] = useState(0);
  useEffect(() => { const t = setInterval(() => setQi(i => (i + 1) % QUOTES.length), 5500); return () => clearInterval(t); }, []);
  if (loading) return null;
  if (user) return <Navigate to="/campaigns" replace />;
  const q = QUOTES[qi];

  return (
    <main className="min-h-screen relative overflow-hidden text-primary-foreground" style={{ background: "radial-gradient(ellipse at top, hsl(220 85% 22%) 0%, hsl(220 85% 12%) 60%, hsl(220 85% 8%) 100%)" }}>
      {/* Animated backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 w-[700px] h-[700px] rounded-full bg-[hsl(220_95%_55%/0.25)] blur-3xl animate-glow-pulse" />
        <div className="absolute top-1/3 -right-40 w-[600px] h-[600px] rounded-full bg-[hsl(0_75%_55%/0.18)] blur-3xl animate-glow-pulse" style={{ animationDelay: "2s" }} />
        <div className="absolute bottom-0 left-1/3 w-[500px] h-[500px] rounded-full bg-[hsl(42_90%_60%/0.12)] blur-3xl animate-drift" />
        <div className="absolute inset-0 opacity-[0.06]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)", backgroundSize: "32px 32px" }} />
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.05]">
          <PresidentialSeal className="w-[640px] h-[640px] animate-spin-slow" />
        </div>
      </div>

      <header className="relative max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <PresidentialSeal className="w-10 h-10" />
          <span className="serif text-xl font-bold tracking-tight">The Oval Office</span>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" className="text-primary-foreground hover:bg-white/10"><Link to="/auth">Sign in</Link></Button>
          <Button asChild className="bg-gradient-to-r from-[hsl(220_85%_45%)] via-white to-[hsl(0_75%_50%)] text-[hsl(220_85%_15%)] font-bold shadow-lg hover:opacity-90"><Link to="/auth">Play</Link></Button>
        </div>
      </header>

      <section className="relative max-w-5xl mx-auto px-6 pt-12 pb-16 text-center">
        <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-[hsl(42_90%_70%)] mb-5 animate-fade-in">
          <Sparkles className="w-3 h-3 animate-glow-pulse" />
          An AI-driven simulation of the American presidency
          <Sparkles className="w-3 h-3 animate-glow-pulse" />
        </div>
        <h1 className="serif font-black leading-[0.92] tracking-tight text-6xl sm:text-8xl animate-slide-up">
          <span className="block bg-[linear-gradient(90deg,hsl(220_95%_75%),white,hsl(0_85%_70%))] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer">Lead the</span>
          <span className="block italic bg-[linear-gradient(90deg,white,hsl(42_90%_70%),white)] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer" style={{ animationDelay: "0.8s" }}>Free World.</span>
        </h1>
        <p className="mt-8 text-lg sm:text-xl text-primary-foreground/75 max-w-2xl mx-auto serif italic animate-fade-in" style={{ animationDelay: "200ms" }}>
          Take the oath. Build a cabinet. Face crises. Negotiate with world leaders. Win re-election — or get crushed. Every week is a story.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 animate-fade-in" style={{ animationDelay: "300ms" }}>
          <Button asChild size="lg" className="h-14 px-8 text-base font-bold bg-gradient-to-r from-[hsl(220_85%_45%)] via-white to-[hsl(0_75%_50%)] text-[hsl(220_85%_15%)] shadow-2xl hover:scale-[1.03] transition-transform rounded-full">
            <Link to="/auth"><Play className="w-5 h-5 mr-2" /> Play</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-14 px-8 text-base font-bold bg-white/5 border-white/30 text-primary-foreground hover:bg-white/10 backdrop-blur rounded-full">
            <Link to="/demo"><Eye className="w-5 h-5 mr-2" /> View Demo</Link>
          </Button>
        </div>
        <p className="text-xs text-primary-foreground/50 mt-3">Demo = read-only preview of Trump's current administration.</p>

        {/* Rotating quote */}
        <div key={qi} className="mt-14 max-w-xl mx-auto min-h-[100px] animate-quote-in">
          <div className="text-[hsl(42_90%_70%/0.6)] text-5xl serif leading-none mb-2">"</div>
          <blockquote className="serif italic text-lg text-primary-foreground/85">{q.t}</blockquote>
          <footer className="text-xs uppercase tracking-[0.3em] text-[hsl(42_90%_70%/0.8)] mt-3">— {q.a}</footer>
        </div>
      </section>

      {/* Feature strip */}
      <section className="relative max-w-6xl mx-auto px-6 pb-20 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { i: Crown, t: "Be POTUS", d: "Issue policy, sign EOs, address the nation." },
          { i: Users, t: "Run a Cabinet", d: "Chat with VP, SecState, Joint Chiefs." },
          { i: Globe2, t: "Talk to the World", d: "Every world leader. Every relation matters." },
          { i: Vote, t: "Win Re-election", d: "Rallies, ads, swing states, debates." },
        ].map((f, i) => (
          <div key={f.t} className="relative paper text-foreground p-5 rounded-xl border border-white/10 backdrop-blur bg-white/95 hover:-translate-y-0.5 transition-transform animate-fade-in" style={{ animationDelay: `${i * 80 + 400}ms` }}>
            <f.i className="w-6 h-6 text-accent mb-2" />
            <div className="font-bold serif">{f.t}</div>
            <div className="text-xs text-muted-foreground mt-1">{f.d}</div>
          </div>
        ))}
      </section>

      <footer className="relative text-center pb-8 text-xs text-primary-foreground/50">
        © The Oval Office Simulator · A work of fiction.
      </footer>
    </main>
  );
}
