import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import { useAuth } from "@/contexts/AuthContext";
import {
  Play, Eye, Sparkles, Crown, Globe2, Users, Vote, Shield, Newspaper,
  Landmark, Twitter, Crosshair, ChevronDown, Check, Star,
} from "lucide-react";

const QUOTES = [
  { t: "The buck stops here.", a: "Harry S. Truman" },
  { t: "Ask not what your country can do for you — ask what you can do for your country.", a: "John F. Kennedy" },
  { t: "Speak softly and carry a big stick.", a: "Theodore Roosevelt" },
  { t: "The only thing we have to fear is fear itself.", a: "Franklin D. Roosevelt" },
  { t: "Mr. Gorbachev, tear down this wall!", a: "Ronald Reagan" },
];

const FEATURES = [
  { i: Crown, t: "Be POTUS or PM", d: "Sign executive orders, address the nation, veto Congress, run the West Wing — or 10 Downing Street." },
  { i: Users, t: "Build a Cabinet", d: "Every seat matters. Chat with your VP, SecState, Joint Chiefs — each with a personality that remembers." },
  { i: Globe2, t: "Global Diplomacy", d: "Every world leader in every era. Alliances shift. Sanctions bite. Wars start over a single sentence." },
  { i: Landmark, t: "Congress & Courts", d: "Whip your party, veto bills, appoint justices, or storm the Capitol and become something worse." },
  { i: Newspaper, t: "Live News Cycle", d: "Three partisan papers cover you weekly — the left cheers, the right roasts, the center scores." },
  { i: Twitter, t: "X / Twitter Sim", d: "150+ personalities with checkmarks, followers, replies. Your tweets move markets and polls." },
  { i: Crosshair, t: "Situation Room", d: "Command real militaries. Deploy air, sea, land. Every strike costs stockpile. Every op has fallout." },
  { i: Vote, t: "Win Re-election", d: "State-by-state map, campaign points, fundraisers, staff hires, debates, October surprises." },
];

const ERAS = [
  { y: "1789", t: "Washington", d: "Set the precedent." },
  { y: "1861", t: "Lincoln", d: "Hold the Union." },
  { y: "1933", t: "FDR", d: "New Deal & world war." },
  { y: "1961", t: "JFK", d: "Missiles in Cuba." },
  { y: "1981", t: "Reagan", d: "End the Cold War." },
  { y: "2009", t: "Obama", d: "Bailouts & the ACA." },
  { y: "2017", t: "Trump", d: "Disrupt everything." },
  { y: "20XX", t: "You", d: "Build your own era." },
];

const TESTIMONIALS = [
  { q: "Started as JFK, accidentally caused WWIII in week 14. 10/10.", a: "@ovalofficefan" },
  { q: "The partisan newspapers are unreal. My scandals got dragged for weeks.", a: "@potusmain" },
  { q: "First game where I actually cared about the Fed chair.", a: "@commanderbeta" },
];

const FAQS = [
  { q: "Is this a real political statement?", a: "No. The Oval Office is a work of fiction and satire, inspired by American and British political history. All figures are fictionalised portrayals or era-accurate archetypes for gameplay purposes." },
  { q: "How does the AI work?", a: "Every leader, cabinet member, journalist, and citizen you interact with is powered by a large language model trained to respond in-character. Nothing is scripted — every playthrough is different." },
  { q: "Do I need an access code?", a: "Yes. Accounts are gated behind one-time access codes issued by an administrator. This keeps the community small and the servers responsive." },
  { q: "What are Premium and Ultimate?", a: "Free accounts get the core game. Premium unlocks Chaos and cosmetic upgrades. Ultimate unlocks Alt-History, Paranormal, Space Agency, custom party creation, and custom avatars/banners." },
  { q: "Is my data safe?", a: "We only store your email, campaign saves, and gameplay progress. We do not sell data. See our Privacy Policy for details." },
];

export default function Landing() {
  const { user, loading } = useAuth();
  const [qi, setQi] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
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

      {/* Nav */}
      <header className="relative max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <PresidentialSeal className="w-10 h-10" />
          <span className="serif text-xl font-bold tracking-tight">The Oval Office</span>
        </div>
        <nav className="hidden md:flex items-center gap-7 text-sm text-primary-foreground/70">
          <a href="#features" className="hover:text-primary-foreground transition">Features</a>
          <a href="#eras" className="hover:text-primary-foreground transition">Eras</a>
          <a href="#pricing" className="hover:text-primary-foreground transition">Access</a>
          <a href="#faq" className="hover:text-primary-foreground transition">FAQ</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" className="text-primary-foreground hover:bg-white/10"><Link to="/auth">Sign in</Link></Button>
          <Button asChild className="bg-gradient-to-r from-[hsl(220_85%_45%)] via-white to-[hsl(0_75%_50%)] text-[hsl(220_85%_15%)] font-bold shadow-lg hover:opacity-90"><Link to="/auth">Play</Link></Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative max-w-5xl mx-auto px-6 pt-12 pb-20 text-center">
        <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-[hsl(42_90%_70%)] mb-5 animate-fade-in">
          <Sparkles className="w-3 h-3 animate-glow-pulse" />
          An AI-driven presidential simulator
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
            <Link to="/auth"><Play className="w-5 h-5 mr-2" /> Take the Oath</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-14 px-8 text-base font-bold bg-white/5 border-white/30 text-primary-foreground hover:bg-white/10 backdrop-blur rounded-full">
            <Link to="/demo"><Eye className="w-5 h-5 mr-2" /> View Live Demo</Link>
          </Button>
        </div>
        <p className="text-xs text-primary-foreground/50 mt-3">Read-only preview of a current administration. No sign-up needed.</p>

        {/* Trust chips */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] uppercase tracking-widest text-primary-foreground/50">
          <span className="flex items-center gap-1.5"><Shield className="w-3 h-3 text-[hsl(42_90%_70%)]" /> Invite-only</span>
          <span className="flex items-center gap-1.5"><Check className="w-3 h-3 text-[hsl(42_90%_70%)]" /> Every era, 1789 – today</span>
          <span className="flex items-center gap-1.5"><Star className="w-3 h-3 text-[hsl(42_90%_70%)]" /> Powered by frontier AI</span>
        </div>

        {/* Rotating quote */}
        <div key={qi} className="mt-14 max-w-xl mx-auto min-h-[100px] animate-quote-in">
          <div className="text-[hsl(42_90%_70%/0.6)] text-5xl serif leading-none mb-2">"</div>
          <blockquote className="serif italic text-lg text-primary-foreground/85">{q.t}</blockquote>
          <footer className="text-xs uppercase tracking-[0.3em] text-[hsl(42_90%_70%/0.8)] mt-3">— {q.a}</footer>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative max-w-6xl mx-auto px-6 pb-24">
        <div className="text-center mb-12">
          <div className="text-[10px] font-bold uppercase tracking-[0.4em] text-[hsl(42_90%_70%)] mb-3">The Full Presidency</div>
          <h2 className="serif text-4xl sm:text-5xl font-black">Every lever of power.</h2>
          <p className="text-primary-foreground/60 max-w-2xl mx-auto mt-3">Not a text adventure. A living, reactive simulation where every decision echoes through the news, the markets, the courts, and the world.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FEATURES.map((f, i) => (
            <div key={f.t} className="relative paper text-foreground p-5 rounded-xl border border-white/10 backdrop-blur bg-white/95 hover:-translate-y-1 transition-transform animate-fade-in" style={{ animationDelay: `${i * 60}ms` }}>
              <f.i className="w-6 h-6 text-accent mb-2" />
              <div className="font-bold serif">{f.t}</div>
              <div className="text-xs text-muted-foreground mt-1">{f.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Eras */}
      <section id="eras" className="relative max-w-6xl mx-auto px-6 pb-24">
        <div className="text-center mb-12">
          <div className="text-[10px] font-bold uppercase tracking-[0.4em] text-[hsl(42_90%_70%)] mb-3">Pick your century</div>
          <h2 className="serif text-4xl sm:text-5xl font-black">Any era. Any leader. Any timeline.</h2>
          <p className="text-primary-foreground/60 max-w-2xl mx-auto mt-3">Historically accurate cabinets, world leaders, borders, and crises — from the founding through today. Or roll your own president.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {ERAS.map((e, i) => (
            <div key={e.t} className="relative rounded-xl border border-white/10 bg-white/5 backdrop-blur p-5 hover:bg-white/10 transition animate-fade-in" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="text-[hsl(42_90%_70%)] text-xs font-bold tracking-widest">{e.y}</div>
              <div className="serif text-xl font-bold mt-1">{e.t}</div>
              <div className="text-xs text-primary-foreground/60 mt-1">{e.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="relative max-w-6xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-3 gap-4">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="rounded-xl border border-white/10 bg-white/5 backdrop-blur p-6 animate-fade-in" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="flex gap-0.5 mb-3">{[0,1,2,3,4].map(s => <Star key={s} className="w-3.5 h-3.5 fill-[hsl(42_90%_65%)] text-[hsl(42_90%_65%)]" />)}</div>
              <p className="serif italic text-primary-foreground/85">"{t.q}"</p>
              <div className="text-xs text-[hsl(42_90%_70%/0.8)] mt-3">{t.a}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Access tiers */}
      <section id="pricing" className="relative max-w-6xl mx-auto px-6 pb-24">
        <div className="text-center mb-12">
          <div className="text-[10px] font-bold uppercase tracking-[0.4em] text-[hsl(42_90%_70%)] mb-3">Access tiers</div>
          <h2 className="serif text-4xl sm:text-5xl font-black">Start free. Go deeper.</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {[
            { name: "Standard", price: "Free", desc: "The full core simulator.", perks: ["Every historical era", "Full cabinet & world leaders", "Live news & X sim", "Situation Room & Congress"], cta: "Get access code" },
            { name: "Premium", price: "$4.99/mo", desc: "For the chaos-hungry.", perks: ["Everything in Standard", "Chaos Mode weekly curveballs", "Premium visual skin", "Extra POTUS avatars"], cta: "Go Premium", highlight: true },
            { name: "Ultimate", price: "$9.99/mo", desc: "Unlimited timeline.", perks: ["Everything in Premium", "Alt-History & Paranormal", "Space Agency mod", "Create custom parties", "Custom avatar & banner"], cta: "Go Ultimate" },
          ].map(p => (
            <div key={p.name} className={`relative rounded-2xl p-6 border backdrop-blur transition ${p.highlight ? "border-[hsl(42_90%_60%)] bg-gradient-to-b from-[hsl(42_90%_60%/0.15)] to-white/5 shadow-[0_10px_40px_-10px_hsl(42_90%_50%/0.5)]" : "border-white/10 bg-white/5"}`}>
              {p.highlight && <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-bold uppercase tracking-widest bg-[hsl(42_90%_55%)] text-[hsl(220_85%_15%)] px-3 py-1 rounded-full">Most popular</div>}
              <div className="serif text-2xl font-bold">{p.name}</div>
              <div className="text-3xl font-black mt-1">{p.price}</div>
              <div className="text-xs text-primary-foreground/60 mt-1">{p.desc}</div>
              <ul className="mt-5 space-y-2 text-sm">
                {p.perks.map(x => <li key={x} className="flex items-start gap-2"><Check className="w-4 h-4 mt-0.5 text-[hsl(42_90%_65%)] shrink-0" /> <span className="text-primary-foreground/85">{x}</span></li>)}
              </ul>
              <Button asChild className="w-full mt-6 bg-white/10 hover:bg-white/20 border border-white/20 text-primary-foreground"><Link to="/auth">{p.cta}</Link></Button>
            </div>
          ))}
        </div>
        <p className="text-center text-[11px] text-primary-foreground/40 mt-6">Payments processed securely. Cancel any time. Access-code required for account creation.</p>
      </section>

      {/* FAQ */}
      <section id="faq" className="relative max-w-3xl mx-auto px-6 pb-24">
        <div className="text-center mb-10">
          <div className="text-[10px] font-bold uppercase tracking-[0.4em] text-[hsl(42_90%_70%)] mb-3">FAQ</div>
          <h2 className="serif text-4xl sm:text-5xl font-black">Questions from the briefing room.</h2>
        </div>
        <div className="space-y-2">
          {FAQS.map((f, i) => (
            <button key={i} onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full text-left rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition p-5">
              <div className="flex items-center justify-between gap-4">
                <div className="font-bold serif">{f.q}</div>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === i ? "rotate-180" : ""}`} />
              </div>
              {openFaq === i && <p className="text-sm text-primary-foreground/70 mt-3 animate-fade-in">{f.a}</p>}
            </button>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative max-w-4xl mx-auto px-6 pb-24 text-center">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[hsl(220_85%_25%/0.6)] to-[hsl(0_75%_45%/0.4)] p-10 backdrop-blur">
          <h3 className="serif text-3xl sm:text-4xl font-black">The desk is empty. History is watching.</h3>
          <p className="text-primary-foreground/75 mt-3 max-w-xl mx-auto">Sign in with your access code. Your first crisis is 30 seconds away.</p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Button asChild size="lg" className="h-12 px-8 font-bold bg-gradient-to-r from-[hsl(220_85%_45%)] via-white to-[hsl(0_75%_50%)] text-[hsl(220_85%_15%)] shadow-2xl rounded-full"><Link to="/auth"><Play className="w-4 h-4 mr-2" /> Take the Oath</Link></Button>
            <Button asChild size="lg" variant="outline" className="h-12 px-8 font-bold bg-white/5 border-white/30 text-primary-foreground hover:bg-white/10 rounded-full"><Link to="/demo"><Eye className="w-4 h-4 mr-2" /> Try the Demo</Link></Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative border-t border-white/10 bg-black/30 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 py-10 grid md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2">
              <PresidentialSeal className="w-7 h-7" />
              <span className="serif font-bold">The Oval Office</span>
            </div>
            <p className="text-xs text-primary-foreground/50 mt-3 max-w-xs">An AI-driven simulator of the American presidency and British premiership. Fiction and satire for entertainment purposes.</p>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-[hsl(42_90%_70%)] mb-3">Product</div>
            <ul className="space-y-2 text-primary-foreground/70">
              <li><a href="#features" className="hover:text-primary-foreground">Features</a></li>
              <li><a href="#eras" className="hover:text-primary-foreground">Eras</a></li>
              <li><a href="#pricing" className="hover:text-primary-foreground">Access</a></li>
              <li><Link to="/demo" className="hover:text-primary-foreground">Live demo</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-[hsl(42_90%_70%)] mb-3">Account</div>
            <ul className="space-y-2 text-primary-foreground/70">
              <li><Link to="/auth" className="hover:text-primary-foreground">Sign in</Link></li>
              <li><Link to="/auth" className="hover:text-primary-foreground">Take the oath</Link></li>
            </ul>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-[hsl(42_90%_70%)] mb-3">Legal</div>
            <ul className="space-y-2 text-primary-foreground/70">
              <li><Link to="/terms" className="hover:text-primary-foreground">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-primary-foreground">Privacy Policy</Link></li>
              <li className="text-primary-foreground/40 text-xs pt-2">A work of fiction. Not affiliated with any government or public official.</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/5 py-5 text-center text-[11px] text-primary-foreground/40">
          © {new Date().getFullYear()} The Oval Office Simulator · All rights reserved.
        </div>
      </footer>
    </main>
  );
}
