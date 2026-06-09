import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Lock, Sparkles, Crown, Check, Star } from "lucide-react";
import { toast } from "sonner";

const PERKS = [
  "Unlock historical eras: 1945, 1963, 1991, 2001",
  "Play as real presidents: Trump, Obama, Bush, Reagan, JFK, FDR, Clinton",
  "5 active careers (free tier: 3)",
  "15 week advances per 24h (3× the free cap)",
  "Premium AI model on every decision (smarter sims)",
  "God Mode — edit your own stats live",
  "Iron Will & Speedrun gameplay mods",
  "Premium scenarios: Brink of WWIII, Cyber Pearl Harbor, Planet Killer, Second Civil War",
  "Run for a third term — constitutional amendment unlocked",
  "Multi-language ambassador chats",
  "Custom presidential seal & gold UI accents",
  "Priority support + early-access features",
  "Premium-only achievements & end-of-term legacy report",
  "Press conference replays + downloadable transcripts",
  "Hidden character archetypes (Defector, Mole, Whistleblower)",
  "Election Sprint bonus events & extra action points",
  "Hidden scandals, leaks, and whistleblower storylines",
  "Custom intro splash with your presidential anthem",
];

export const PremiumLockDialog = ({ feature, onClose }: { feature: string; onClose: () => void }) => {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 border-0 bg-transparent shadow-none">
        {/* American gradient backdrop */}
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[hsl(220_85%_20%)] via-[hsl(0_0%_98%)] to-[hsl(0_75%_45%)] p-[3px]">
          <div className="rounded-[14px] bg-[hsl(38_32%_97%)] dark:bg-[hsl(220_30%_12%)] relative overflow-hidden">
            {/* Star field */}
            <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
              backgroundImage: "radial-gradient(circle at 20% 30%, white 1px, transparent 2px), radial-gradient(circle at 80% 60%, white 1px, transparent 2px), radial-gradient(circle at 40% 80%, white 1px, transparent 2px)",
              backgroundSize: "60px 60px, 80px 80px, 100px 100px",
            }} />
            <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[hsl(0_75%_45%)]/20 blur-3xl animate-glow-pulse" />
            <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-[hsl(220_85%_30%)]/20 blur-3xl animate-glow-pulse" style={{ animationDelay: "1.5s" }} />

            <div className="relative p-8 sm:p-10">
              <div className="flex items-center gap-3 mb-2">
                <div className="relative">
                  <div className="absolute inset-0 bg-[hsl(42_90%_55%)] blur-xl animate-glow-pulse rounded-full" />
                  <Crown className="relative w-10 h-10 text-[hsl(42_90%_45%)]" strokeWidth={1.5} />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-[0.4em] text-[hsl(0_75%_45%)]">Premium Edition</div>
              </div>

              <h2 className="serif text-5xl sm:text-6xl font-black leading-[0.95] tracking-tight">
                <span className="block bg-[linear-gradient(90deg,hsl(220_85%_25%),hsl(0_75%_45%),hsl(220_85%_25%))] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer">
                  Unlock the
                </span>
                <span className="block italic bg-[linear-gradient(90deg,hsl(0_75%_45%),hsl(42_90%_45%),hsl(0_75%_45%))] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer" style={{ animationDelay: "1s" }}>
                  Full Presidency.
                </span>
              </h2>

              <div className="flex items-center gap-3 mt-4">
                <Lock className="w-4 h-4 text-[hsl(0_75%_45%)]" />
                <p className="text-sm text-muted-foreground italic">
                  <span className="font-semibold not-italic text-foreground">{feature}</span> is reserved for Premium commanders-in-chief.
                </p>
              </div>

              {/* Perks grid */}
              <div className="mt-6 grid sm:grid-cols-2 gap-2 max-h-[42vh] overflow-y-auto pr-2">
                {PERKS.map((p, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 p-2.5 rounded-lg bg-background/60 backdrop-blur-sm border border-[hsl(220_85%_25%)]/10 hover:border-[hsl(0_75%_45%)]/40 transition-all animate-fade-in"
                    style={{ animationDelay: `${i * 30}ms` }}
                  >
                    <Check className="w-4 h-4 text-[hsl(140_60%_40%)] shrink-0 mt-0.5" />
                    <span className="text-xs leading-relaxed">{p}</span>
                  </div>
                ))}
              </div>

              {/* Price + CTA */}
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-xl bg-gradient-to-r from-[hsl(220_85%_20%)] via-[hsl(220_60%_30%)] to-[hsl(0_75%_45%)] text-white shadow-2xl">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.3em] opacity-80 flex items-center gap-1.5">
                    <Star className="w-3 h-3 fill-white" /> Founding Citizen Pricing
                  </div>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="serif text-5xl font-black">$9.99</span>
                    <span className="text-sm opacity-80">/ month</span>
                  </div>
                  <div className="text-xs opacity-70 mt-1">Cancel any time. No tariffs.</div>
                </div>
                <Button
                  size="lg"
                  className="bg-[hsl(42_90%_50%)] hover:bg-[hsl(42_90%_55%)] text-[hsl(220_85%_15%)] font-bold shadow-gold hover-scale border-2 border-white/20"
                  onClick={() => toast.info("Premium checkout opens shortly — payments rolling out this week.")}
                >
                  <Sparkles className="w-4 h-4 mr-2" /> Go Premium
                </Button>
              </div>

              {/* ULTIMATE upsell — second, top tier */}
              <div className="mt-6 rounded-xl overflow-hidden border-2 border-[hsl(280_90%_65%)]/40 bg-gradient-to-br from-[hsl(270_70%_18%)] via-[hsl(250_70%_25%)] to-[hsl(220_75%_28%)] text-white p-5 shadow-[0_0_40px_-10px_hsl(270_80%_50%/0.6)]">
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.35em] text-[hsl(280_100%_85%)] mb-2">
                  <Sparkles className="w-3 h-3" /> Or go all the way · ULTIMATE tier
                </div>
                <div className="serif text-2xl font-black mb-2 bg-gradient-to-r from-[hsl(280_100%_85%)] via-white to-[hsl(220_100%_80%)] bg-clip-text text-transparent">
                  Everything in Premium — plus the keys to the universe.
                </div>
                <ul className="grid sm:grid-cols-2 gap-1.5 text-xs">
                  {[
                    "♾️ Unlimited active careers (Premium: 5)",
                    "25 week advances per 24h (Premium: 15)",
                    "Space Agency command center — satellites, Moon base, Mars",
                    "God Mode mod always unlocked",
                    "Custom UI color — top bar, accents, your seal",
                    "Purple-gradient ULTIMATE skin",
                    "Priority everything",
                  ].map((p, i) => (
                    <li key={i} className="flex items-start gap-2"><Check className="w-3.5 h-3.5 text-[hsl(280_100%_80%)] shrink-0 mt-0.5" />{p}</li>
                  ))}
                </ul>

                {/* Early-access feature list — exclusive preview */}
                <div className="mt-4 p-3 rounded-lg bg-black/30 border border-[hsl(280_90%_65%)]/30">
                  <div className="text-[10px] uppercase tracking-[0.3em] text-[hsl(280_100%_85%)] mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3" /> Early Access — shipping next for Ultimate
                  </div>
                  <ul className="grid sm:grid-cols-2 gap-1 text-[11px] text-white/85">
                    {[
                      "Lunar Base sim & Mars colony arc",
                      "Custom presidential anthem on intro",
                      "Multi-language ambassador chats",
                      "AI press-conference replays + transcripts",
                      "Third-term constitutional amendment",
                      "Hidden archetypes: Defector, Mole, Whistleblower",
                      "Live world-leader voice notes",
                      "Cabinet ‘leak’ system & burn-book",
                    ].map((p, i) => (
                      <li key={i} className="flex items-start gap-1.5"><span className="text-[hsl(280_100%_75%)]">▸</span>{p}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex items-center justify-between mt-4 gap-3 flex-wrap">
                  <div>
                    <div className="serif text-3xl font-black">$14.99<span className="text-sm font-normal opacity-80">/mo</span></div>
                    <div className="text-[10px] uppercase tracking-widest opacity-70">ULTIMATE · Includes Premium</div>
                  </div>
                  <Button
                    size="lg"
                    className="bg-white text-[hsl(270_80%_30%)] hover:bg-white/90 font-bold border-2 border-[hsl(280_90%_70%)]/50"
                    onClick={() => toast.info("Ultimate tier checkout opens shortly.")}
                  >
                    <Sparkles className="w-4 h-4 mr-2" /> Go Ultimate
                  </Button>
                </div>
              </div>

              <button
                onClick={onClose}
                className="mt-4 text-xs text-muted-foreground hover:text-foreground w-full text-center"
              >
                Maybe later — return to my desk
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
