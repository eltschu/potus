import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Flame, ScrollText } from "lucide-react";
import { persistStats, type ScandalTrigger } from "@/lib/liveEvents";
import { useState } from "react";
import { toast } from "sonner";

// Player response to a breaking scandal. Each option trades one stat for another.

interface Opt {
  key: string; label: string; desc: string;
  approval_delta: number; scandal_delta: number; democracy_delta: number; party_delta: number;
  msg: string;
}

const OPTIONS: Opt[] = [
  {
    key: "deny",
    label: "Deny everything, attack the press",
    desc: "Base rallies. Independents recoil. Story lingers.",
    approval_delta: -3, scandal_delta: -15, democracy_delta: -3, party_delta: 4,
    msg: "\"Fake news.\" Your loyalists roared. The story didn't die.",
  },
  {
    key: "admit",
    label: "Full press-conference confession & apology",
    desc: "Contrite. Big short-term hit, cleans the slate.",
    approval_delta: -8, scandal_delta: -60, democracy_delta: 4, party_delta: -6,
    msg: "You took the hit. Editorials called it 'the right thing.'",
  },
  {
    key: "scapegoat",
    label: "Fire a senior aide, blame them",
    desc: "Sacrifice a staffer. Cabinet furious. Meter drops fast.",
    approval_delta: -2, scandal_delta: -35, democracy_delta: -1, party_delta: -3,
    msg: "The aide walked out with a check and a book deal.",
  },
  {
    key: "stonewall",
    label: "Refuse to comply with the investigation",
    desc: "Dangerous. Meter stays hot. Congressional support cratered.",
    approval_delta: -5, scandal_delta: 5, democracy_delta: -8, party_delta: -10,
    msg: "\"Executive privilege.\" Subpoenas are stacking up.",
  },
];

export function ScandalDialog({ campaign, trigger, onClose, onChange }: { campaign: any; trigger: ScandalTrigger; onClose: () => void; onChange: () => void }) {
  const [busy, setBusy] = useState(false);

  async function pick(o: Opt) {
    if (busy) return;
    setBusy(true);
    try {
      const s = campaign.stats || {};
      const nextMeter = Math.max(0, Math.min(100, trigger.meter + o.scandal_delta));
      const dem = Math.max(0, Math.min(100, (s.democracy_health ?? 90) + o.democracy_delta));
      const ps = Math.max(0, Math.min(100, (campaign.party_stability ?? 70) + o.party_delta));
      const nextApproval = Math.max(0, Math.min(100, (campaign.approval || 50) + o.approval_delta));
      await persistStats(campaign.id, {
        scandal_meter: nextMeter,
        democracy_health: dem,
        last_scandal_week: campaign.current_week || 1,
      }, { approval: nextApproval, party_stability: ps });
      toast.message("Scandal response filed", { description: o.msg });
      onChange();
      onClose();
    } finally { setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl border-2 border-rose-600/60">
        <DialogHeader>
          <DialogTitle className="serif text-2xl flex items-center gap-3">
            <div className="w-11 h-11 rounded-md flex items-center justify-center bg-gradient-to-br from-rose-600 to-amber-500">
              <Flame className="w-6 h-6 text-white" />
            </div>
            <div>
              <div>SCANDAL BREAKS</div>
              <div className="text-[11px] font-normal uppercase tracking-widest text-muted-foreground mt-1">
                <ScrollText className="w-3 h-3 inline mr-1" /> Scandal meter {Math.round(trigger.meter)}/100
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="paper rounded p-4 border-l-4 border-rose-600">
          <div className="text-[10px] uppercase tracking-widest text-rose-600 font-black">Front page</div>
          <div className="serif text-lg font-bold mt-1">{trigger.headline}</div>
        </div>

        <div className="mt-4 space-y-2">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Choose your response</div>
          {OPTIONS.map(o => (
            <button
              key={o.key}
              disabled={busy}
              onClick={() => pick(o)}
              className="w-full text-left p-3 rounded border-2 hover:border-accent transition-all disabled:opacity-50"
            >
              <div className="font-semibold text-sm">{o.label}</div>
              <div className="text-xs text-muted-foreground mt-1">{o.desc}</div>
              <div className="mt-2 flex gap-3 text-[10px] tabular-nums">
                <span className={o.approval_delta >= 0 ? "text-emerald-500" : "text-rose-500"}>Approval {o.approval_delta >= 0 ? "+" : ""}{o.approval_delta}</span>
                <span className={o.scandal_delta <= 0 ? "text-emerald-500" : "text-rose-500"}>Scandal {o.scandal_delta >= 0 ? "+" : ""}{o.scandal_delta}</span>
                <span className={o.democracy_delta >= 0 ? "text-emerald-500" : "text-rose-500"}>Democracy {o.democracy_delta >= 0 ? "+" : ""}{o.democracy_delta}</span>
                <span className={o.party_delta >= 0 ? "text-emerald-500" : "text-rose-500"}>Party {o.party_delta >= 0 ? "+" : ""}{o.party_delta}</span>
              </div>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
