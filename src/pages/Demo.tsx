import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import { ArrowLeft, Eye, Twitter, Users, BarChart3, Globe, Building2, FastForward, FileText, Megaphone, Crosshair, Landmark, Vote, Mail, Globe2, Lock, Send } from "lucide-react";

// Static read-only demo modeled on Trump's current (2026) administration.
const DEMO = {
  president: "Donald J. Trump",
  party: "Republican",
  home_state: "Florida",
  term_number: 2,
  current_week: 47,
  year: 2026,
  approval: 44,
  stats: { gdp_growth: 2.6, unemployment: 4.1, inflation: 3.2, market_index: 6.4 },
  cabinet: [
    { role: "Vice President", name: "JD Vance", party: "Republican", bio: "Ohio senator turned VP. Populist wing, Yale Law pedigree, and a sharp media touch." },
    { role: "Secretary of State", name: "Marco Rubio", party: "Republican", bio: "Florida senator and longtime China hawk. Quiet diplomat, loud on Cuba and Venezuela." },
    { role: "Secretary of Defense", name: "Pete Hegseth", party: "Republican", bio: "Former Fox host and Army National Guard major. Loyalist with a 'warrior ethos' platform." },
    { role: "Secretary of the Treasury", name: "Scott Bessent", party: "Republican", bio: "Hedge-fund veteran. Architect of the '3-3-3' growth-and-deficit plan." },
    { role: "Attorney General", name: "Pam Bondi", party: "Republican", bio: "Former Florida AG. Movement loyalist, anti-cartel posture." },
    { role: "DHS Secretary", name: "Kristi Noem", party: "Republican", bio: "Ex-governor of South Dakota. Border enforcement-first, deportation-heavy." },
    { role: "Chief of Staff", name: "Susie Wiles", party: "Republican", bio: "The 'Ice Maiden' who ran the 2024 campaign. Runs the West Wing tight." },
  ],
  relations: { China: 28, Russia: 42, "United Kingdom": 74, France: 58, Germany: 55, Japan: 78, Israel: 88, "Saudi Arabia": 75, Mexico: 48, Canada: 52, Ukraine: 40, "European Union": 50 },
  events: [
    { title: "Ukraine Peace Push", desc: "White House pressing Kyiv and Moscow toward a ceasefire framework. Europeans uneasy." },
    { title: "Tariff Wave", desc: "Reciprocal tariffs trigger retaliation from Brazil and the EU. Markets jittery." },
  ],
  tweets: [
    "DEAL OR NO DEAL. Europe must pay its fair share. SAD!",
    "Lowest border crossings in DECADES. Promises made, promises kept!",
    "Fake news media is in TOTAL meltdown. Ratings RECORD lows!",
  ],
};

const noop = () => toast.info("Demo mode — view only. Sign up to actually run the country.");

type DemoModal = null | "statement" | "policy" | "situation" | "twitter" | "cabinet";

function LockedFooter() {
  return (
    <div className="flex items-center gap-2 text-[11px] text-muted-foreground border-t pt-3 mt-3">
      <Lock className="w-3 h-3" /> Read-only preview · <Link to="/auth" className="underline text-accent">Sign up to submit</Link>
    </div>
  );
}

export default function Demo() {
  const [modal, setModal] = useState<DemoModal>(null);
  return (
    <main className="min-h-screen pb-24 bg-background">
      <header className="presidential-bg border-b border-accent/30 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="text-primary-foreground/70 hover:text-primary-foreground shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <PresidentialSeal className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <h1 className="serif text-lg sm:text-xl font-bold text-primary-foreground truncate">President {DEMO.president}</h1>
              <p className="text-xs text-primary-foreground/60 truncate">{DEMO.party} · {DEMO.home_state} · Term {DEMO.term_number} · Week {DEMO.current_week}, {DEMO.year}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-2xl sm:text-3xl serif font-bold text-accent">{DEMO.approval}%</div>
              <div className="text-[10px] uppercase tracking-wider text-primary-foreground/60">Approval</div>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-r from-[hsl(220_85%_30%)] via-white/20 to-[hsl(0_75%_45%)] text-primary-foreground text-center text-[11px] font-bold uppercase tracking-widest py-1.5 flex items-center justify-center gap-2">
          <Eye className="w-3 h-3" /> Demo Mode — read-only preview. Nothing is saved.
          <Link to="/auth" className="ml-2 underline hover:no-underline">Play for real →</Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { k: "GDP Growth", v: `${DEMO.stats.gdp_growth}%`, c: "text-emerald-600" },
            { k: "Unemployment", v: `${DEMO.stats.unemployment}%`, c: "text-amber-600" },
            { k: "Inflation", v: `${DEMO.stats.inflation}%`, c: "text-rose-600" },
            { k: "Market YTD", v: `+${DEMO.stats.market_index}%`, c: "text-emerald-600" },
          ].map(s => (
            <Card key={s.k} className="paper p-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.k}</div>
              <div className={`serif text-2xl font-bold ${s.c}`}>{s.v}</div>
            </Card>
          ))}
        </div>

        {/* Active crises */}
        <div className="space-y-2">
          {DEMO.events.map(e => (
            <Card key={e.title} className="paper p-4 border-l-4 border-destructive">
              <div className="font-bold serif">{e.title}</div>
              <div className="text-sm text-muted-foreground">{e.desc}</div>
              <Button size="sm" variant="ghost" className="mt-2 text-xs" onClick={noop}>Respond →</Button>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 space-y-4">
            <div>
              <h2 className="serif text-2xl font-bold mb-1">The Resolute Desk</h2>
              <p className="text-sm text-muted-foreground">Click anything — it'll show you what it does, but nothing executes in demo.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {[
                { i: FileText, l: "Issue Policy", d: "Sign an EO or push legislation.", k: "policy" as const },
                { i: Megaphone, l: "Address the Nation", d: "Statement or press corps.", k: "statement" as const },
                { i: Twitter, l: "Twitter / X", d: "Tweet and read replies.", k: "twitter" as const },
                { i: Users, l: "Cabinet & Staff", d: "Chat with VP, SecState, Joint Chiefs.", k: "cabinet" as const },
                { i: Landmark, l: "Congress", d: "Seats, approval, State of the Union." },
                { i: BarChart3, l: "Economy & Stats", d: "GDP, debt, inflation, polling." },
                { i: Globe, l: "Foreign Relations", d: "Chat with world heads of state." },
                { i: Globe2, l: "United Nations", d: "Sponsor resolutions, UN votes." },
                { i: Mail, l: "Inbox", d: "Messages from officials and leaders." },
                { i: Crosshair, l: "Situation Room", d: "Order military action.", hl: true, k: "situation" as const },
                { i: Vote, l: "Campaign HQ", d: "Hire staff, hold rallies.", hl: true },
              ].map(t => (
                <button key={t.l} onClick={() => t.k ? setModal(t.k) : noop()} className={`text-left paper p-4 rounded-md hover:shadow-presidential transition-all hover:-translate-y-0.5 ${t.hl ? "seal-border" : ""}`}>
                  <t.i className={`w-5 h-5 mb-2 ${t.hl ? "text-accent" : "text-primary"}`} />
                  <div className="font-semibold text-sm">{t.l}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t.d}</div>
                </button>
              ))}
            </div>

            {/* Cabinet preview */}
            <Card className="paper p-5">
              <h3 className="serif text-lg font-bold mb-3 flex items-center gap-2"><Users className="w-4 h-4 text-accent" /> The Cabinet</h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {DEMO.cabinet.map(m => (
                  <button key={m.role} onClick={noop} className="text-left p-3 rounded-md border border-border hover:border-accent/60 hover:bg-accent/5 transition-all">
                    <div className="text-[10px] uppercase tracking-wider text-accent font-bold">{m.role}</div>
                    <div className="serif font-bold">{m.name}</div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{m.bio}</p>
                  </button>
                ))}
              </div>
            </Card>

            {/* Tweets */}
            <Card className="paper p-5">
              <h3 className="serif text-lg font-bold mb-3 flex items-center gap-2"><Twitter className="w-4 h-4 text-accent" /> @realDonaldTrump</h3>
              <ul className="space-y-2">
                {DEMO.tweets.map((t, i) => (
                  <li key={i} className="p-3 rounded-md bg-muted/40 text-sm">{t}</li>
                ))}
              </ul>
            </Card>
          </section>

          <aside className="space-y-4">
            <Card className="paper p-5">
              <div className="text-sm font-semibold mb-2">Week {DEMO.current_week}, {DEMO.year}</div>
              <Button onClick={noop} className="w-full bg-gradient-gold text-accent-foreground shadow-gold">
                <FastForward className="w-4 h-4 mr-2" /> Advance 1 Week
              </Button>
              <p className="text-[10px] text-muted-foreground mt-2 text-center">Locked in demo.</p>
            </Card>

            <Card className="paper p-5">
              <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Globe className="w-4 h-4 text-accent" /> Relations Map</h3>
              <div className="space-y-1.5">
                {Object.entries(DEMO.relations).map(([country, rel]) => {
                  const r = rel as number;
                  const color = r >= 70 ? "bg-emerald-500" : r >= 50 ? "bg-amber-500" : r >= 30 ? "bg-orange-500" : "bg-rose-600";
                  return (
                    <button key={country} onClick={noop} className="w-full flex items-center gap-2 text-xs hover:bg-accent/5 rounded px-1 py-0.5">
                      <span className="w-32 truncate text-left">{country}</span>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className={`h-full ${color}`} style={{ width: `${r}%` }} />
                      </div>
                      <span className="w-8 text-right tabular-nums">{r}</span>
                    </button>
                  );
                })}
              </div>
            </Card>

            <Card className="paper p-5 border-2 border-accent/30 bg-gradient-to-br from-accent/5 to-transparent">
              <Building2 className="w-5 h-5 text-accent mb-2" />
              <div className="serif font-bold">Like what you see?</div>
              <p className="text-xs text-muted-foreground mt-1 mb-3">Sign up to run your own administration — real or historical.</p>
              <Button asChild className="w-full bg-gradient-to-r from-[hsl(220_85%_45%)] via-white to-[hsl(0_75%_50%)] text-[hsl(220_85%_15%)] font-bold">
                <Link to="/auth">Take the Oath →</Link>
              </Button>
            </Card>
          </aside>
        </div>
      </div>
    </main>
  );
}
