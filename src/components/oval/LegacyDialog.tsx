import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Award, BookOpen, Landmark } from "lucide-react";
import { computeLegacyScore } from "@/lib/liveEvents";

export function LegacyDialog({ campaign, onClose }: { campaign: any; onClose: () => void }) {
  const score = computeLegacyScore(campaign);
  const gold = "hsl(42 90% 55%)";
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 gap-0 border-2" style={{ borderColor: gold }}>
        <div className="relative overflow-hidden px-6 pt-6 pb-5 bg-gradient-to-br from-[hsl(220_60%_18%)] via-[hsl(220_70%_22%)] to-[hsl(0_60%_28%)]">
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(circle_at_30%_20%,hsl(42_90%_55%/0.6),transparent_55%)]" />
          <DialogHeader className="relative">
            <DialogTitle className="serif text-3xl flex items-center gap-3 text-white">
              <div className="w-14 h-14 rounded-full flex items-center justify-center shadow-[0_0_30px_hsl(42_90%_55%/0.7)]" style={{ background: gold }}>
                <Award className="w-8 h-8 text-[hsl(220_60%_18%)]" />
              </div>
              <div>
                <div className="leading-tight">The Presidential Library</div>
                <div className="text-[11px] font-normal uppercase tracking-[0.3em] text-white/70 mt-1 not-italic">
                  <BookOpen className="w-3 h-3 inline mr-1" /> Final legacy assessment
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>
        </div>

        <div className="px-6 pb-6 pt-5">
          <div className="text-center paper p-5 rounded-lg">
            <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Legacy Score</div>
            <div className="serif font-black text-7xl tabular-nums leading-none my-2" style={{ color: gold }}>{score.total}</div>
            <div className="flex items-center justify-center gap-3">
              <span className="text-2xl serif font-bold">{score.grade}</span>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">·</span>
              <span className="text-sm font-semibold">{score.bucket}</span>
            </div>
            <p className="serif italic text-sm text-muted-foreground mt-3">{score.quote}</p>
          </div>

          <div className="mt-4 grid gap-2">
            {score.breakdown.map(b => (
              <div key={b.label} className="paper rounded p-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="text-sm font-semibold">{b.label}</div>
                  <div className="tabular-nums text-sm" style={{ color: gold }}>{b.value}/{b.max}</div>
                </div>
                <div className="h-1.5 bg-muted rounded overflow-hidden">
                  <div className="h-full transition-all" style={{ width: `${(b.value / b.max) * 100}%`, background: gold }} />
                </div>
                <div className="text-[11px] text-muted-foreground mt-1">{b.note}</div>
              </div>
            ))}
          </div>

          <div className="paper rounded p-3 mt-4 border-l-4 flex items-start gap-2" style={{ borderColor: gold }}>
            <Landmark className="w-4 h-4 mt-0.5" style={{ color: gold }} />
            <div className="text-sm">{score.ranking}</div>
          </div>

          <Button onClick={onClose} className="w-full mt-5">Close the archive</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
