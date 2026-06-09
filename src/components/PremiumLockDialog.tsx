import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Lock, Sparkles, Crown, Check, Star } from "lucide-react";
import { toast } from "sonner";

const PREMIUM_PERKS = [
  "Unlock historical eras: 1945, 1963, 1991, 2001",
  "Play as real presidents: Trump, Obama, Bush, Reagan, JFK, FDR, Clinton",
  "5 active careers (free tier: 3)",
  "15 week advances per 24h (3× the free cap)",
  "Premium AI model on every decision (smarter sims)",
  "God Mode — edit your own stats live",
  "Premium scenarios: Brink of WWIII, Cyber Pearl Harbor, Planet Killer, Second Civil War",
  "Custom presidential seal & gold UI accents",
  "Premium-only achievements & end-of-term legacy report",
];

const ULTIMATE_PERKS = [
  "Everything in Premium — included",
  "♾️ Unlimited active careers",
  "25 week advances per 24h",
  "Space Agency Command — NASA admin, lunar base, Mars",
  "Write your OWN starting scenario (AI applies it)",
  "Custom highlight color across all screens",
  "Purple-gradient ULTIMATE skin & glow accents",
  "Early access to every shipping feature",
  "Priority support",
];

const PremiumCard = ({ featured = false }: { featured?: boolean }) => (
  <div className={`relative rounded-xl overflow-hidden ${featured ? "ring-2 ring-[hsl(42_90%_55%)]/60 shadow-[0_0_30px_-6px_hsl(42_90%_55%/0.5)]" : ""}`}>
    <div className="relative p-5 bg-gradient-to-br from-[hsl(45_95%_94%)] via-[hsl(38_85%_88%)] to-[hsl(35_75%_75%)] dark:from-[hsl(38_50%_15%)] dark:via-[hsl(35_45%_18%)] dark:to-[hsl(30_55%_22%)] border-2 border-[hsl(42_90%_50%)]/40">
      <div className="flex items-center gap-2 mb-3">
        <div className="relative">
          <div className="absolute inset-0 bg-[hsl(42_95%_55%)] blur-md opacity-60 rounded-full" />
          <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-[hsl(48_100%_70%)] via-[hsl(42_95%_55%)] to-[hsl(35_90%_45%)] flex items-center justify-center shadow-lg">
            <Crown className="w-5 h-5 text-white" strokeWidth={2} />
          </div>
        </div>
        <div>
          <div className="text-[10px] font-black uppercase tracking-[0.3em] text-[hsl(35_90%_35%)] dark:text-[hsl(45_95%_70%)]">Premium</div>
          <div className="serif text-2xl font-black leading-none text-[hsl(35_90%_25%)] dark:text-[hsl(45_95%_85%)]">$5.99<span className="text-xs font-normal opacity-70">/mo</span></div>
        </div>
        {featured && <span className="ml-auto text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-[hsl(42_90%_50%)] text-white">Recommended</span>}
      </div>
      <ul className="space-y-1 text-xs">
        {PREMIUM_PERKS.map((p, i) => (
          <li key={i} className="flex items-start gap-1.5">
            <Check className="w-3.5 h-3.5 text-[hsl(140_60%_40%)] shrink-0 mt-0.5" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <Button
        className="w-full mt-4 bg-gradient-to-r from-[hsl(48_100%_60%)] via-[hsl(42_95%_50%)] to-[hsl(35_90%_45%)] hover:brightness-110 text-white font-bold shadow-lg border border-white/20"
        onClick={() => toast.info("Premium checkout opens shortly — payments rolling out this week.")}
      >
        <Crown className="w-4 h-4 mr-2" /> Go Premium · $5.99/mo
      </Button>
    </div>
  </div>
);

const UltimateCard = ({ featured = false }: { featured?: boolean }) => (
  <div className={`relative rounded-xl overflow-hidden ${featured ? "ring-2 ring-[hsl(280_90%_65%)] shadow-[0_0_40px_-6px_hsl(270_80%_55%/0.7)]" : ""}`}>
    <div className="relative p-5 bg-gradient-to-br from-[hsl(270_70%_18%)] via-[hsl(250_70%_25%)] to-[hsl(220_75%_28%)] text-white border-2 border-[hsl(280_90%_65%)]/60">
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
        backgroundImage: "radial-gradient(circle at 20% 30%, white 1px, transparent 2px), radial-gradient(circle at 80% 60%, white 1px, transparent 2px)",
        backgroundSize: "60px 60px, 80px 80px",
      }} />
      <div className="relative flex items-center gap-2 mb-3">
        <div className="relative">
          <div className="absolute inset-0 bg-[hsl(280_100%_65%)] blur-md opacity-70 rounded-full animate-glow-pulse" />
          <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-[hsl(290_100%_75%)] via-[hsl(270_85%_55%)] to-[hsl(220_85%_50%)] flex items-center justify-center shadow-lg">
            <Sparkles className="w-5 h-5 text-white" strokeWidth={2} />
          </div>
        </div>
        <div>
          <div className="text-[10px] font-black uppercase tracking-[0.3em] text-[hsl(280_100%_85%)]">✦ Ultimate</div>
          <div className="serif text-2xl font-black leading-none bg-gradient-to-r from-[hsl(280_100%_85%)] via-white to-[hsl(220_100%_85%)] bg-clip-text text-transparent">$9.99<span className="text-xs font-normal opacity-70 text-white">/mo</span></div>
        </div>
        {featured && <span className="relative ml-auto text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-white text-[hsl(270_80%_30%)]">Required</span>}
      </div>
      <ul className="relative space-y-1 text-xs">
        {ULTIMATE_PERKS.map((p, i) => (
          <li key={i} className="flex items-start gap-1.5">
            <Check className="w-3.5 h-3.5 text-[hsl(280_100%_80%)] shrink-0 mt-0.5" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <Button
        className="relative w-full mt-4 bg-white text-[hsl(270_80%_30%)] hover:bg-white/90 font-bold border-2 border-[hsl(280_90%_70%)]/60"
        onClick={() => toast.info("Ultimate tier checkout opens shortly.")}
      >
        <Sparkles className="w-4 h-4 mr-2" /> Go Ultimate · $9.99/mo
      </Button>
    </div>
  </div>
);

export const PremiumLockDialog = ({ feature, onClose, tier = "premium" }: { feature: string; onClose: () => void; tier?: "premium" | "ultimate" }) => {
  const isUltimateFeature = tier === "ultimate";
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 border-0 bg-transparent shadow-none">
        <div className={`relative rounded-2xl overflow-hidden p-[3px] ${isUltimateFeature
          ? "bg-gradient-to-br from-[hsl(280_90%_55%)] via-[hsl(250_85%_55%)] to-[hsl(220_85%_50%)]"
          : "bg-gradient-to-br from-[hsl(220_85%_20%)] via-[hsl(0_0%_98%)] to-[hsl(0_75%_45%)]"}`}>
          <div className="rounded-[14px] bg-[hsl(38_32%_97%)] dark:bg-[hsl(220_30%_12%)] relative overflow-hidden">
            <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full blur-3xl animate-glow-pulse"
              style={{ background: isUltimateFeature ? "hsl(280 90% 55% / 0.25)" : "hsl(0 75% 45% / 0.2)" }} />

            <div className="relative p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="relative">
                  <div className={`absolute inset-0 blur-xl animate-glow-pulse rounded-full ${isUltimateFeature ? "bg-[hsl(280_100%_65%)]" : "bg-[hsl(42_90%_55%)]"}`} />
                  {isUltimateFeature
                    ? <Sparkles className="relative w-9 h-9 text-[hsl(280_90%_60%)]" strokeWidth={1.5} />
                    : <Crown className="relative w-9 h-9 text-[hsl(42_90%_45%)]" strokeWidth={1.5} />}
                </div>
                <div className={`text-[10px] font-bold uppercase tracking-[0.4em] ${isUltimateFeature ? "text-[hsl(280_90%_50%)] dark:text-[hsl(280_100%_75%)]" : "text-[hsl(0_75%_45%)]"}`}>
                  {isUltimateFeature ? "Ultimate Tier" : "Premium Edition"}
                </div>
              </div>

              <h2 className="serif text-3xl sm:text-4xl font-black leading-tight tracking-tight">
                <span className={`block bg-clip-text text-transparent ${isUltimateFeature
                  ? "bg-gradient-to-r from-[hsl(280_90%_45%)] via-[hsl(250_85%_50%)] to-[hsl(220_85%_45%)]"
                  : "bg-gradient-to-r from-[hsl(220_85%_25%)] via-[hsl(0_75%_45%)] to-[hsl(220_85%_25%)]"}`}>
                  Unlock the Full Presidency.
                </span>
              </h2>

              <div className="flex items-center gap-2 mt-3">
                <Lock className={`w-4 h-4 ${isUltimateFeature ? "text-[hsl(280_90%_55%)]" : "text-[hsl(0_75%_45%)]"}`} />
                <p className="text-sm text-muted-foreground italic">
                  <span className="font-semibold not-italic text-foreground">{feature}</span> requires {isUltimateFeature ? "the Ultimate tier" : "Premium"}.
                </p>
              </div>

              <div className="mt-6 grid sm:grid-cols-2 gap-4">
                {isUltimateFeature ? (
                  <>
                    <UltimateCard featured />
                    <PremiumCard />
                  </>
                ) : (
                  <>
                    <PremiumCard featured />
                    <UltimateCard />
                  </>
                )}
              </div>

              <button
                onClick={onClose}
                className="mt-5 text-xs text-muted-foreground hover:text-foreground w-full text-center"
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
