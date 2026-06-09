import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Vote, MapPin, Trophy, Megaphone, Mic, Tv, Users, DollarSign, Sparkles, Loader2, Flag, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

type Action = {
  key: string;
  label: string;
  desc: string;
  icon: any;
  cost: number;           // action points
  effect: [number, number]; // min/max swing
  diminishing?: boolean;  // repeated use loses value
};

const ACTIONS: Action[] = [
  { key: "rally",    label: "Hold Rally",       desc: "Big stadium, huge energy. Eats a day.", icon: Megaphone, cost: 3, effect: [5, 8] },
  { key: "ad",       label: "TV Ad Buy",        desc: "Saturation ads — works everywhere.",   icon: Tv,        cost: 2, effect: [2, 5], diminishing: true },
  { key: "townhall", label: "Town Hall",        desc: "Intimate, persuades undecideds.",      icon: Mic,       cost: 2, effect: [3, 5] },
  { key: "field",    label: "Field Office",     desc: "Boots on the ground. Builds slow.",    icon: Users,     cost: 1, effect: [1, 3] },
  { key: "fundraise",label: "Fundraiser",       desc: "Trade a day for +3 AP back.",          icon: DollarSign,cost: 1, effect: [0, 0] }, // refunds AP +4 net
];

type State = { name: string; ev: number; lean: number };

const SWING: State[] = [
  { name: "Pennsylvania",   ev: 19, lean: -2 },
  { name: "Michigan",       ev: 15, lean: -1 },
  { name: "Wisconsin",      ev: 10, lean: -3 },
  { name: "Georgia",        ev: 16, lean: -1 },
  { name: "Arizona",        ev: 11, lean: -4 },
  { name: "Nevada",         ev:  6, lean:  0 },
  { name: "North Carolina", ev: 16, lean: -5 },
];

type SpecialEvent = {
  id: string;
  title: string;
  body: string;
  choices: { label: string; ap: number; lean: number; states?: string[] }[];
};

const SPECIALS: SpecialEvent[] = [
  { id: "debate", title: "Debate Night", body: "Your opponent is baiting you on the economy. The room goes quiet.",
    choices: [
      { label: "Drop the zinger", ap: 0, lean: 3, states: ["Pennsylvania","Michigan","Wisconsin"] },
      { label: "Stay statesmanlike", ap: 1, lean: 1 },
      { label: "Pivot to a personal story", ap: 0, lean: 2, states: ["Georgia","North Carolina"] },
    ] },
  { id: "gaffe", title: "Hot Mic Gaffe", body: "A network just leaked 12 seconds of footage. It looks bad.",
    choices: [
      { label: "Apologize on camera", ap: -1, lean: -1 },
      { label: "Lean in. Make it a meme.", ap: 0, lean: 2, states: ["Nevada","Arizona"] },
      { label: "Deny and deflect", ap: 0, lean: -3 },
    ] },
  { id: "october", title: "October Surprise", body: "A foreign crisis erupts 10 days out. Cameras want a reaction.",
    choices: [
      { label: "Project strength — visit the troops", ap: -2, lean: 4, states: ["North Carolina","Georgia","Arizona"] },
      { label: "Convene a bipartisan response", ap: -1, lean: 2 },
      { label: "Stay on message", ap: 0, lean: 1, states: ["Nevada"] },
    ] },
  { id: "endorsement", title: "Surprise Endorsement", body: "A rival primary opponent offers to endorse — for a price.",
    choices: [
      { label: "Promise them a cabinet seat", ap: 0, lean: 3 },
      { label: "Accept publicly, owe nothing", ap: 0, lean: 1 },
      { label: "Decline. You don't deal.", ap: 1, lean: 0 },
    ] },
];

export const ElectionMinigame = ({ campaign, onClose, onChange }: any) => {
  const [ap, setAp] = useState(12);
  const [day, setDay] = useState(1);
  const [maxDays] = useState(14);
  const [states, setStates] = useState<State[]>(() => SWING.map(s => ({ ...s })));
  const [usage, setUsage] = useState<Record<string, Record<string, number>>>({}); // state -> action -> count
  const [activeState, setActiveState] = useState<string | null>(null);
  const [special, setSpecial] = useState<SpecialEvent | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  // Trigger special events at day 4, 8, 12
  useEffect(() => {
    if (special || done) return;
    const triggerDays: Record<number, number> = { 4: 0, 8: 1, 12: 2 };
    if (day in triggerDays) {
      const idx = (triggerDays[day] + Math.floor(Math.random() * 2)) % SPECIALS.length;
      setSpecial(SPECIALS[idx]);
    }
  }, [day]);

  const totalEV = useMemo(() => states.reduce((acc, s) => acc + (s.lean > 0 ? s.ev : 0), 0), [states]);
  const oppEV = useMemo(() => states.reduce((acc, s) => acc + (s.lean < 0 ? s.ev : 0), 0), [states]);
  const tossupEV = useMemo(() => states.reduce((acc, s) => acc + (s.lean === 0 ? s.ev : 0), 0), [states]);

  const runAction = (a: Action) => {
    if (!activeState) return;
    if (ap < a.cost) { toast.error("Not enough action points."); return; }
    const useCount = usage[activeState]?.[a.key] || 0;
    const dim = a.diminishing ? Math.max(0.4, 1 - useCount * 0.25) : 1;
    const [lo, hi] = a.effect;
    const roll = Math.round((lo + Math.random() * (hi - lo)) * dim);
    setStates(prev => prev.map(s => s.name === activeState ? { ...s, lean: Math.max(-12, Math.min(12, s.lean + roll)) } : s));
    setUsage(u => ({ ...u, [activeState]: { ...(u[activeState] || {}), [a.key]: useCount + 1 } }));
    let apDelta = -a.cost;
    if (a.key === "fundraise") apDelta = -1 + 4; // refund
    setAp(p => p + apDelta);
    setDay(d => d + 1);
    setLog(l => [`Day ${day}: ${a.label} in ${activeState} → ${roll >= 0 ? "+" : ""}${roll}`, ...l].slice(0, 8));
    setActiveState(null);
    if (day + 1 > maxDays) setDone(true);
  };

  const resolveSpecial = (c: SpecialEvent["choices"][number]) => {
    setAp(p => Math.max(0, p + c.ap));
    if (c.states && c.states.length) {
      setStates(prev => prev.map(s => c.states!.includes(s.name) ? { ...s, lean: Math.max(-12, Math.min(12, s.lean + c.lean)) } : s));
    } else {
      setStates(prev => prev.map(s => ({ ...s, lean: Math.max(-12, Math.min(12, s.lean + Math.round(c.lean / 2))) })));
    }
    setLog(l => [`Day ${day}: ${special!.title} → ${c.label}`, ...l].slice(0, 8));
    setSpecial(null);
  };

  const finalize = async () => {
    setBusy(true);
    const margin = totalEV - oppEV;
    const approvalDelta = Math.max(-6, Math.min(10, Math.round(margin / 6)));
    const newApproval = Math.max(0, Math.min(100, (campaign.approval ?? 50) + approvalDelta));
    const stateApproval = { ...(campaign.state_approval || {}) };
    for (const s of states) {
      stateApproval[s.name] = Math.max(0, Math.min(100, (stateApproval[s.name] ?? 50) + s.lean * 2));
    }
    const { error } = await supabase
      .from("campaigns")
      .update({ approval: newApproval, state_approval: stateApproval, election_minigame_played: true } as any)
      .eq("id", campaign.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Campaign tour: ${approvalDelta >= 0 ? "+" : ""}${approvalDelta} approval. Map reshaped.`);
    onChange?.();
    onClose?.();
  };

  const leanColor = (lean: number) => {
    if (lean >= 4) return "from-blue-700 to-blue-500 text-white";
    if (lean >= 1) return "from-blue-500/70 to-blue-400/70 text-white";
    if (lean === 0) return "from-zinc-500 to-zinc-400 text-white";
    if (lean >= -3) return "from-red-400/70 to-red-500/70 text-white";
    return "from-red-500 to-red-700 text-white";
  };

  const active = activeState ? states.find(s => s.name === activeState)! : null;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl p-0 border-0 bg-transparent shadow-none">
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[hsl(220_85%_18%)] via-[hsl(220_60%_25%)] to-[hsl(0_75%_35%)] p-[2px] shadow-2xl">
          <div className="rounded-[14px] bg-gradient-to-b from-[hsl(220_35%_10%)] via-[hsl(220_30%_8%)] to-[hsl(220_30%_6%)] text-white relative overflow-hidden max-h-[92vh] overflow-y-auto">
            {/* Star field */}
            <div className="absolute inset-0 opacity-[0.07] pointer-events-none" style={{
              backgroundImage: "radial-gradient(circle at 20% 20%, white 1px, transparent 2px), radial-gradient(circle at 70% 60%, white 1px, transparent 2px), radial-gradient(circle at 40% 85%, white 1px, transparent 2px)",
              backgroundSize: "70px 70px, 110px 110px, 90px 90px",
            }} />
            <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[hsl(0_75%_45%)]/20 blur-3xl animate-glow-pulse" />
            <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-[hsl(220_85%_30%)]/30 blur-3xl animate-glow-pulse" style={{ animationDelay: "1.5s" }} />

            {/* HUD bar */}
            <div className="relative px-6 pt-6 pb-4 border-b border-white/10 bg-gradient-to-r from-[hsl(220_70%_15%)]/60 via-transparent to-[hsl(0_60%_30%)]/40">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative">
                    <div className="absolute inset-0 bg-[hsl(42_90%_50%)] blur-xl animate-glow-pulse rounded-full" />
                    <Vote className="relative w-8 h-8 text-[hsl(42_90%_55%)]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[0.4em] text-white/60">// War Room — Final Push</div>
                    <h2 className="serif text-2xl font-black truncate bg-gradient-to-r from-blue-200 via-white to-red-200 bg-clip-text text-transparent">Swing-State Sprint</h2>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-center px-3 py-1.5 rounded-lg bg-blue-900/40 border border-blue-400/30">
                    <div className="text-[9px] uppercase tracking-wider text-blue-200/80">You (EV)</div>
                    <div className="text-xl font-black text-blue-100">{totalEV}</div>
                  </div>
                  <div className="text-center px-3 py-1.5 rounded-lg bg-zinc-800/60 border border-zinc-500/30">
                    <div className="text-[9px] uppercase tracking-wider text-zinc-300">Tossup</div>
                    <div className="text-xl font-black text-zinc-200">{tossupEV}</div>
                  </div>
                  <div className="text-center px-3 py-1.5 rounded-lg bg-red-900/40 border border-red-400/30">
                    <div className="text-[9px] uppercase tracking-wider text-red-200/80">Opp</div>
                    <div className="text-xl font-black text-red-100">{oppEV}</div>
                  </div>
                </div>
              </div>

              {/* AP + Day */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="paper-dark rounded-lg p-2 bg-white/5 border border-white/10">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-white/60">
                    <span>Action Points</span><span className="font-bold text-[hsl(42_90%_60%)]">{ap}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-[hsl(42_90%_60%)] to-[hsl(42_90%_45%)] transition-all" style={{ width: `${Math.min(100, (ap / 16) * 100)}%` }} />
                  </div>
                </div>
                <div className="paper-dark rounded-lg p-2 bg-white/5 border border-white/10">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-white/60">
                    <span>Day {day} of {maxDays}</span><span>Until Election</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-400 via-white to-red-400 transition-all" style={{ width: `${(day / maxDays) * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Body */}
            {!done ? (
              <div className="relative p-6 space-y-4">
                {/* State map / grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {states.map(s => {
                    const sel = activeState === s.name;
                    return (
                      <button
                        key={s.name}
                        onClick={() => setActiveState(s.name)}
                        className={`relative text-left p-3 rounded-lg bg-gradient-to-br ${leanColor(s.lean)} shadow-lg transition-all border-2 ${sel ? "border-[hsl(42_90%_55%)] -translate-y-1 scale-[1.03]" : "border-white/10 hover:-translate-y-0.5"}`}
                      >
                        <div className="flex items-start justify-between">
                          <MapPin className="w-3.5 h-3.5 opacity-80" />
                          <span className="text-[10px] font-black opacity-90">{s.ev} EV</span>
                        </div>
                        <div className="mt-1 text-xs font-bold leading-tight">{s.name}</div>
                        <div className="mt-1 text-[10px] uppercase tracking-wider opacity-90">
                          {s.lean > 0 ? `+${s.lean} you` : s.lean < 0 ? `${s.lean} opp` : "tossup"}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Action drawer */}
                {active && (
                  <div className="rounded-lg p-4 bg-gradient-to-br from-blue-950/60 via-zinc-900/80 to-red-950/60 border border-white/15 animate-fade-in">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.3em] text-white/60">Operations in</div>
                        <div className="serif text-lg font-bold">{active.name} <span className="text-white/50">· {active.ev} EV · lean {active.lean >= 0 ? "+" : ""}{active.lean}</span></div>
                      </div>
                      <button onClick={() => setActiveState(null)} className="text-[10px] text-white/50 hover:text-white">close ✕</button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {ACTIONS.map(a => {
                        const Icon = a.icon;
                        const used = usage[active.name]?.[a.key] || 0;
                        const canAfford = ap >= a.cost;
                        return (
                          <button
                            key={a.key}
                            disabled={!canAfford}
                            onClick={() => runAction(a)}
                            className={`text-left p-3 rounded-md border transition-all ${canAfford ? "bg-white/5 border-white/15 hover:border-[hsl(42_90%_55%)] hover:bg-white/10" : "bg-white/[0.02] border-white/5 opacity-50 cursor-not-allowed"}`}
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <Icon className="w-3.5 h-3.5 text-[hsl(42_90%_60%)]" />
                              <span className="text-sm font-semibold">{a.label}</span>
                              <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-[hsl(42_90%_50%)]/20 text-[hsl(42_90%_70%)] font-bold">{a.cost} AP</span>
                            </div>
                            <div className="text-[11px] text-white/60 leading-snug">{a.desc}</div>
                            {used > 0 && <div className="text-[10px] text-white/40 mt-1">Used {used}× here{a.diminishing && " (diminishing)"}</div>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Activity log */}
                {log.length > 0 && (
                  <div className="rounded-lg p-3 bg-black/30 border border-white/10">
                    <div className="text-[10px] uppercase tracking-[0.3em] text-white/50 mb-1">// Field Report</div>
                    <ul className="space-y-0.5 text-[11px] font-mono text-white/70">
                      {log.map((l, i) => <li key={i}>› {l}</li>)}
                    </ul>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <Button onClick={() => setDone(true)} variant="outline" className="bg-white/5 border-white/20 text-white hover:bg-white/10">
                    Call it early — lock in the map
                  </Button>
                </div>
              </div>
            ) : (
              <div className="relative p-6 space-y-4 animate-fade-in">
                <div className="text-center py-4">
                  <Trophy className="w-12 h-12 mx-auto text-[hsl(42_90%_55%)] mb-2 drop-shadow-[0_0_15px_hsl(42_90%_50%)]" />
                  <div className="serif text-3xl font-black bg-gradient-to-r from-blue-200 via-white to-red-200 bg-clip-text text-transparent">Campaign Tour Complete</div>
                  <div className="text-sm text-white/60 mt-2">
                    Final margin: <span className={`font-bold ${totalEV > oppEV ? "text-blue-300" : totalEV < oppEV ? "text-red-300" : "text-white"}`}>{totalEV} – {oppEV}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {states.map(s => (
                    <div key={s.name} className={`p-2 rounded bg-gradient-to-br ${leanColor(s.lean)} border border-white/10`}>
                      <div className="text-[10px] font-bold">{s.name}</div>
                      <div className="text-[10px] opacity-90">{s.ev} EV · {s.lean >= 0 ? "+" : ""}{s.lean}</div>
                    </div>
                  ))}
                </div>
                <Button onClick={finalize} disabled={busy} className="w-full bg-gradient-to-r from-blue-700 via-white to-red-700 text-zinc-900 font-bold shadow-2xl hover:opacity-95">
                  {busy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Locking in…</> : <><Flag className="w-4 h-4 mr-2"/>Lock In Results</>}
                </Button>
              </div>
            )}

            {/* Special event overlay */}
            {special && (
              <div className="absolute inset-0 z-10 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
                <div className="max-w-md w-full rounded-2xl bg-gradient-to-br from-[hsl(220_70%_15%)] via-[hsl(220_60%_12%)] to-[hsl(0_60%_20%)] border-2 border-[hsl(42_90%_55%)]/50 p-5 shadow-2xl">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-[hsl(42_90%_60%)] mb-2">
                    <AlertTriangle className="w-3.5 h-3.5 animate-pulse" /> Breaking — Day {day}
                  </div>
                  <h3 className="serif text-2xl font-black text-white">{special.title}</h3>
                  <p className="text-sm text-white/80 mt-2 italic">{special.body}</p>
                  <div className="mt-4 space-y-2">
                    {special.choices.map((c, i) => (
                      <button
                        key={i}
                        onClick={() => resolveSpecial(c)}
                        className="w-full text-left p-3 rounded-md bg-white/5 border border-white/15 hover:border-[hsl(42_90%_55%)] hover:bg-white/10 transition-all"
                      >
                        <div className="text-sm font-semibold text-white">{c.label}</div>
                        <div className="text-[10px] text-white/60 mt-0.5">
                          {c.ap !== 0 && <span className="mr-2">{c.ap > 0 ? `+${c.ap}` : c.ap} AP</span>}
                          {c.states ? `Plays in: ${c.states.join(", ")}` : "National impact"}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
