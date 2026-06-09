import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Vote, MapPin, Trophy, Megaphone } from "lucide-react";
import { toast } from "sonner";

type Choice = { label: string; swing: number; states: string[] };
type Round = { id: string; title: string; setup: string; choices: Choice[] };

const SWING = ["Pennsylvania", "Michigan", "Wisconsin", "Georgia", "Arizona", "Nevada", "North Carolina"];

const ROUNDS: Round[] = [
  {
    id: "debate", title: "Round 1 — The Debate Moment", setup: "Your opponent baits you on inflation. How do you swing?",
    choices: [
      { label: "Hit back hard with the unemployment numbers", swing: 3, states: ["Pennsylvania", "Michigan"] },
      { label: "Pivot to a personal story about a small-town diner", swing: 2, states: ["Wisconsin", "Georgia", "Nevada"] },
      { label: "Drop a meme-ready zinger about their billionaire donors", swing: 4, states: ["Arizona", "Nevada"] },
      { label: "Stay statesmanlike and ignore the bait", swing: 1, states: ["North Carolina"] },
    ],
  },
  {
    id: "ad", title: "Round 2 — $80M Ad Buy", setup: "You have one closing argument to put on every screen.",
    choices: [
      { label: "Border security + economic populism", swing: 3, states: ["Arizona", "Nevada", "Georgia"] },
      { label: "Abortion rights + healthcare", swing: 3, states: ["Pennsylvania", "Michigan", "Wisconsin"] },
      { label: "Manufacturing renaissance / China tough", swing: 4, states: ["Michigan", "Pennsylvania", "North Carolina"] },
      { label: "Hope, decency, 'soul of the nation'", swing: 2, states: ["Wisconsin", "Georgia"] },
    ],
  },
  {
    id: "rally", title: "Round 3 — Final-Weekend Rally", setup: "Three days to go. You can only stop in one state.",
    choices: [
      { label: "Philadelphia — flood the suburbs", swing: 5, states: ["Pennsylvania"] },
      { label: "Detroit — UAW endorsement event", swing: 5, states: ["Michigan"] },
      { label: "Atlanta — Black church mobilization", swing: 5, states: ["Georgia"] },
      { label: "Phoenix — Latino voter outreach", swing: 5, states: ["Arizona"] },
    ],
  },
  {
    id: "gaffe", title: "Round 4 — The Gaffe", setup: "A hot mic catches you saying something… ambiguous.",
    choices: [
      { label: "Apologize on camera. Quickly and humbly.", swing: 2, states: ["Wisconsin", "Pennsylvania"] },
      { label: "Lean in. Make it a meme.", swing: 3, states: ["Nevada", "Arizona"] },
      { label: "Deny, deflect, blame the press", swing: -2, states: ["Georgia", "North Carolina"] },
      { label: "Have a surrogate handle it", swing: 1, states: ["Michigan"] },
    ],
  },
  {
    id: "october", title: "Round 5 — October Surprise", setup: "A foreign crisis erupts 10 days before Election Day.",
    choices: [
      { label: "Project strength — visit the troops", swing: 4, states: ["North Carolina", "Georgia", "Arizona"] },
      { label: "Convene a bipartisan response from the Oval", swing: 3, states: ["Pennsylvania", "Michigan", "Wisconsin"] },
      { label: "Stay on message. Don't take the bait.", swing: 1, states: ["Nevada"] },
      { label: "Blame your opponent for the underlying mess", swing: 2, states: ["Arizona", "Georgia"] },
    ],
  },
];

export const ElectionMinigame = ({ campaign, onClose, onChange }: any) => {
  const [round, setRound] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(SWING.map((s) => [s, 0])));
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const pick = (c: Choice) => {
    setScores((s) => {
      const n = { ...s };
      for (const st of c.states) n[st] = (n[st] || 0) + c.swing;
      return n;
    });
    if (round + 1 < ROUNDS.length) setRound(round + 1);
    else setDone(true);
  };

  const finalize = async () => {
    setBusy(true);
    const won = Object.values(scores).reduce((a, b) => a + b, 0);
    const swingDelta = Math.max(-8, Math.min(12, Math.round(won / 3)));
    const newApproval = Math.max(0, Math.min(100, (campaign.approval ?? 50) + swingDelta));
    const stateApproval = { ...(campaign.state_approval || {}) };
    for (const [st, val] of Object.entries(scores)) {
      stateApproval[st] = Math.max(0, Math.min(100, (stateApproval[st] ?? 50) + val));
    }
    const { error } = await supabase
      .from("campaigns")
      .update({ approval: newApproval, state_approval: stateApproval, election_minigame_played: true } as any)
      .eq("id", campaign.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Campaign tour banked +${swingDelta} approval and reshaped the map.`);
    onChange?.();
    onClose?.();
  };

  const r = ROUNDS[round];
  const won = Object.values(scores).reduce((a, b) => a + b, 0);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="serif text-2xl flex items-center gap-2">
            <Vote className="w-6 h-6 text-accent" /> Swing-State Sprint
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Five fast decisions. Each shapes the map heading into Election Day.
          </p>
        </DialogHeader>

        {!done ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-wider">
              <span className="font-bold text-accent">Round {round + 1} of {ROUNDS.length}</span>
              <span className="text-muted-foreground">Bank: {won >= 0 ? "+" : ""}{won}</span>
            </div>
            <div className="h-1.5 bg-muted rounded overflow-hidden">
              <div className="h-full bg-gradient-gold transition-all" style={{ width: `${((round) / ROUNDS.length) * 100}%` }} />
            </div>
            <Card className="paper p-5 animate-fade-in">
              <div className="flex items-center gap-2 mb-1">
                <Megaphone className="w-4 h-4 text-accent" />
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">{r.title}</span>
              </div>
              <p className="text-sm mb-4 italic">{r.setup}</p>
              <div className="grid gap-2">
                {r.choices.map((c, i) => (
                  <button
                    key={i}
                    onClick={() => pick(c)}
                    className="text-left paper p-3 rounded hover:shadow-presidential hover:-translate-y-0.5 transition-all border border-transparent hover:border-accent/50"
                  >
                    <div className="text-sm font-semibold">{c.label}</div>
                    <div className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Plays in: {c.states.join(", ")}
                    </div>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        ) : (
          <div className="space-y-4 animate-fade-in">
            <Card className="paper p-5 text-center">
              <Trophy className="w-10 h-10 mx-auto text-accent mb-2" />
              <div className="serif text-2xl font-bold">Campaign tour complete</div>
              <div className="text-xs text-muted-foreground mt-1">Net swing-state bank: {won >= 0 ? "+" : ""}{won}</div>
            </Card>
            <div className="grid grid-cols-2 gap-2">
              {SWING.map((st) => (
                <div key={st} className="flex items-center justify-between text-xs paper p-2 rounded">
                  <span className="font-semibold">{st}</span>
                  <span className={`tabular-nums font-bold ${scores[st] > 0 ? "text-success" : scores[st] < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                    {scores[st] > 0 ? "+" : ""}{scores[st]}
                  </span>
                </div>
              ))}
            </div>
            <Button onClick={finalize} disabled={busy} className="w-full bg-gradient-presidential text-primary-foreground">
              Lock in results
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
