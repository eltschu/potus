import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Shield, Skull, Bandage, AlertTriangle } from "lucide-react";
import type { AssassinationRoll } from "@/lib/liveEvents";
import { persistStats } from "@/lib/liveEvents";
import { useState } from "react";
import { toast } from "sonner";

// Presented immediately after week advance when a roll triggers.
// Player picks the follow-through — each choice permanently changes stats.

interface Choice {
  key: string;
  label: string;
  desc: string;
  apply: (stats: any, camp: any) => { statsPatch: Record<string, any>; approval_delta: number; toast: string };
}

const foiledChoices: Choice[] = [
  {
    key: "credit_ss",
    label: "Publicly credit the Secret Service",
    desc: "Praise the detail. Ask Congress for more security funding.",
    apply: (s) => ({ statsPatch: { security_detail: Math.min(100, (s.security_detail ?? 55) + 10) }, approval_delta: 3, toast: "The nation exhales. Your detail earns a raise." }),
  },
  {
    key: "hard_line",
    label: "Blame political extremists, demand crackdown",
    desc: "Weaponize the moment. Democracy health takes a hit; base loves it.",
    apply: (s) => ({ statsPatch: { democracy_health: Math.max(0, (s.democracy_health ?? 90) - 6), unrest: Math.min(100, (s.unrest ?? 25) + 8) }, approval_delta: 5, toast: "You channeled fear into fury. Some worry about where it leads." }),
  },
  {
    key: "unity",
    label: "Call for national unity",
    desc: "Sober speech. Everyone respects it. Little else changes.",
    apply: () => ({ statsPatch: {}, approval_delta: 6, toast: "The nation stood still for a moment." }),
  },
];
const woundedChoices: Choice[] = [
  {
    key: "recover_public",
    label: "Wave from the hospital steps within days",
    desc: "Iconic photo. Massive sympathy bump. Doctors are horrified.",
    apply: () => ({ statsPatch: {}, approval_delta: 12, toast: "The photo will live forever. Your approval soared." }),
  },
  {
    key: "recover_quiet",
    label: "Recover quietly, delegate to the VP",
    desc: "Responsible. Muted political effect but stabilizes governance.",
    apply: () => ({ statsPatch: { party_stability: undefined }, approval_delta: 5, toast: "You focused on healing. The country waited patiently." }),
  },
  {
    key: "rally_martyr",
    label: "Return to the campaign trail with a bandage",
    desc: "\"Fight, fight, fight!\" Rally-around effect. Rivals furious.",
    apply: (s) => ({ statsPatch: { party_stability: Math.min(100, (s.party_stability ?? 70) + 8) }, approval_delta: 10, toast: "You turned a bullet into a movement." }),
  },
];

export function AssassinationDialog({ campaign, roll, onClose, onChange }: { campaign: any; roll: AssassinationRoll; onClose: () => void; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  const killed = roll.outcome === "killed";
  const wounded = roll.outcome === "wounded";
  const choices = killed ? [] : wounded ? woundedChoices : foiledChoices;
  const Icon = killed ? Skull : wounded ? Bandage : Shield;
  const tint = killed ? "hsl(0 70% 30%)" : wounded ? "hsl(30 80% 45%)" : "hsl(200 80% 45%)";

  async function pick(c: Choice) {
    if (busy) return;
    setBusy(true);
    try {
      const s = campaign.stats || {};
      const res = c.apply(s, campaign);
      const attempts = (s.assassination_attempts ?? 0) + 1;
      const nextApproval = Math.max(0, Math.min(100, (campaign.approval || 50) + res.approval_delta));
      await persistStats(campaign.id, {
        ...res.statsPatch,
        assassination_attempts: attempts,
        last_assassination_week: campaign.current_week || 1,
      }, { approval: nextApproval });
      toast.success(res.toast);
      onChange();
      onClose();
    } finally { setBusy(false); }
  }

  async function acceptDeath() {
    setBusy(true);
    try {
      await persistStats(campaign.id, {
        assassination_attempts: (campaign.stats?.assassination_attempts ?? 0) + 1,
        last_assassination_week: campaign.current_week || 1,
      }, { game_status: "assassinated" });
      toast.error("The president is dead. The Republic mourns.");
      onChange();
      onClose();
    } finally { setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !killed) onClose(); }}>
      <DialogContent className="max-w-2xl border-2" style={{ borderColor: tint }}>
        <DialogHeader>
          <DialogTitle className="serif text-2xl flex items-center gap-3">
            <div className="w-11 h-11 rounded-full flex items-center justify-center" style={{ background: tint }}>
              <Icon className="w-6 h-6 text-white" />
            </div>
            <div>
              <div>{killed ? "ASSASSINATED" : wounded ? "Shots Fired — Wounded" : "Attempt Foiled"}</div>
              <div className="text-[11px] font-normal uppercase tracking-widest text-muted-foreground mt-1">
                <AlertTriangle className="w-3 h-3 inline mr-1" /> Secret Service Bulletin
              </div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="paper rounded p-4 space-y-2 text-sm">
          <p><b>Attacker:</b> {roll.attacker}</p>
          <p><b>Motive:</b> {roll.motive}</p>
          <p><b>Location:</b> {roll.location}</p>
          <p className="text-xs text-muted-foreground">Protective detail effectiveness at time of attack: {roll.detail_level}/100</p>
        </div>

        {killed ? (
          <div className="mt-4">
            <p className="serif text-lg mb-3">
              The country stands still. Networks cut to somber anchors. Your term ends here.
            </p>
            <Button variant="destructive" className="w-full" disabled={busy} onClick={acceptDeath}>
              End the campaign
            </Button>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Choose your response</div>
            {choices.map(c => (
              <button
                key={c.key}
                disabled={busy}
                onClick={() => pick(c)}
                className="w-full text-left p-3 rounded border-2 hover:border-accent transition-all disabled:opacity-50"
              >
                <div className="font-semibold text-sm">{c.label}</div>
                <div className="text-xs text-muted-foreground mt-1">{c.desc}</div>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
