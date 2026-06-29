import { useState, useEffect, useMemo } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Vote, Trophy, Megaphone, Mic, Tv, Users, DollarSign, Loader2, Flag, AlertTriangle, X, UserPlus, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { partyColor, opponentColor } from "@/lib/parties";

const GEO_URL = "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json";

// 50 states + DC, with electoral votes (2024 apportionment) and Cook-like baseline lean (-10..+10, + = your party).
// Baseline assumes "you" lean of the campaign's party; we flip if needed at runtime.
const STATE_DATA: Record<string, { ev: number; base: number }> = {
  AL: { ev: 9, base: -7 }, AK: { ev: 3, base: -4 }, AZ: { ev: 11, base: -1 }, AR: { ev: 6, base: -8 },
  CA: { ev: 54, base: 8 }, CO: { ev: 10, base: 3 }, CT: { ev: 7, base: 6 }, DE: { ev: 3, base: 5 },
  FL: { ev: 30, base: -3 }, GA: { ev: 16, base: -1 }, HI: { ev: 4, base: 8 }, ID: { ev: 4, base: -9 },
  IL: { ev: 19, base: 6 }, IN: { ev: 11, base: -6 }, IA: { ev: 6, base: -3 }, KS: { ev: 6, base: -7 },
  KY: { ev: 8, base: -8 }, LA: { ev: 8, base: -7 }, ME: { ev: 4, base: 3 }, MD: { ev: 10, base: 8 },
  MA: { ev: 11, base: 9 }, MI: { ev: 15, base: -1 }, MN: { ev: 10, base: 2 }, MS: { ev: 6, base: -7 },
  MO: { ev: 10, base: -5 }, MT: { ev: 4, base: -6 }, NE: { ev: 5, base: -6 }, NV: { ev: 6, base: 0 },
  NH: { ev: 4, base: 1 }, NJ: { ev: 14, base: 5 }, NM: { ev: 5, base: 3 }, NY: { ev: 28, base: 7 },
  NC: { ev: 16, base: -2 }, ND: { ev: 3, base: -8 }, OH: { ev: 17, base: -4 }, OK: { ev: 7, base: -9 },
  OR: { ev: 8, base: 5 }, PA: { ev: 19, base: -1 }, RI: { ev: 4, base: 7 }, SC: { ev: 9, base: -6 },
  SD: { ev: 3, base: -8 }, TN: { ev: 11, base: -7 }, TX: { ev: 40, base: -3 }, UT: { ev: 6, base: -7 },
  VT: { ev: 3, base: 9 }, VA: { ev: 13, base: 2 }, WA: { ev: 12, base: 6 }, WV: { ev: 4, base: -9 },
  WI: { ev: 10, base: -1 }, WY: { ev: 3, base: -10 }, DC: { ev: 3, base: 10 },
};

const NAME_TO_ABBR: Record<string, string> = {
  Alabama:"AL",Alaska:"AK",Arizona:"AZ",Arkansas:"AR",California:"CA",Colorado:"CO",Connecticut:"CT",Delaware:"DE",Florida:"FL",Georgia:"GA",
  Hawaii:"HI",Idaho:"ID",Illinois:"IL",Indiana:"IN",Iowa:"IA",Kansas:"KS",Kentucky:"KY",Louisiana:"LA",Maine:"ME",Maryland:"MD",
  Massachusetts:"MA",Michigan:"MI",Minnesota:"MN",Mississippi:"MS",Missouri:"MO",Montana:"MT",Nebraska:"NE",Nevada:"NV","New Hampshire":"NH","New Jersey":"NJ",
  "New Mexico":"NM","New York":"NY","North Carolina":"NC","North Dakota":"ND",Ohio:"OH",Oklahoma:"OK",Oregon:"OR",Pennsylvania:"PA","Rhode Island":"RI","South Carolina":"SC",
  "South Dakota":"SD",Tennessee:"TN",Texas:"TX",Utah:"UT",Vermont:"VT",Virginia:"VA",Washington:"WA","West Virginia":"WV",Wisconsin:"WI",Wyoming:"WY",
  "District of Columbia":"DC",
};

type Action = { key: string; label: string; desc: string; icon: any; cost: number; effect: [number, number]; diminishing?: boolean; };

const ACTIONS: Action[] = [
  { key: "fundraise",label: "Fundraiser",       desc: "Free. Earns 1-5 CP based on state control. Max 1/day.", icon: DollarSign,cost: 0, effect: [0, 0] },
  { key: "rally",    label: "Hold Rally",       desc: "Big crowd, huge swing.",                                 icon: Megaphone, cost: 3, effect: [5, 8] },
  { key: "ad",       label: "TV Ad Buy",        desc: "Saturation ads — diminishing returns.",                  icon: Tv,        cost: 2, effect: [2, 5], diminishing: true },
  { key: "townhall", label: "Town Hall",        desc: "Persuades undecideds.",                                  icon: Mic,       cost: 2, effect: [3, 5] },
  { key: "field",    label: "Field Office",     desc: "Slow ground game.",                                      icon: Users,     cost: 1, effect: [1, 3] },
];

type Staff = { key: string; label: string; cost: number; effect: string; bonus: { rally?: number; ad?: number; townhall?: number; field?: number; fundraise?: number } };
const STAFF: Staff[] = [
  { key: "pollster",  label: "Star Pollster",      cost: 4, effect: "+1 to all rally/townhall swings", bonus: { rally: 1, townhall: 1 } },
  { key: "ad_guru",   label: "Ad Guru",            cost: 4, effect: "TV ads no longer diminish",        bonus: { ad: 1 } },
  { key: "field_dir", label: "Field Director",     cost: 3, effect: "+1 swing per field office",       bonus: { field: 1 } },
  { key: "bundler",   label: "Mega-Bundler",       cost: 3, effect: "+2 CP per fundraiser",            bonus: { fundraise: 2 } },
];

type SpecialEvent = { id: string; title: string; body: string; choices: { label: string; cp: number; lean: number; states?: string[] }[]; };
const SPECIALS: SpecialEvent[] = [
  { id: "debate", title: "Debate Night", body: "Your opponent is baiting you on the economy.",
    choices: [
      { label: "Drop the zinger",         cp: 0, lean: 3, states: ["PA","MI","WI"] },
      { label: "Stay statesmanlike",      cp: 1, lean: 1 },
      { label: "Pivot to a personal story",cp: 0, lean: 2, states: ["GA","NC"] },
    ] },
  { id: "gaffe", title: "Hot Mic Gaffe", body: "A network just leaked 12 seconds of footage. It looks bad.",
    choices: [
      { label: "Apologize on camera", cp: 0, lean: -1 },
      { label: "Lean in. Make it a meme.", cp: 0, lean: 2, states: ["NV","AZ"] },
      { label: "Deny and deflect", cp: 0, lean: -3 },
    ] },
  { id: "october", title: "October Surprise", body: "A foreign crisis erupts 10 days out.",
    choices: [
      { label: "Project strength — visit the troops", cp: -1, lean: 4, states: ["NC","GA","AZ"] },
      { label: "Convene a bipartisan response",      cp: 0, lean: 2 },
      { label: "Stay on message",                    cp: 1, lean: 1, states: ["NV"] },
    ] },
];

function leanFill(l: number): string {
  if (l >= 6)  return "hsl(220 80% 35%)";
  if (l >= 3)  return "hsl(218 75% 50%)";
  if (l >= 1)  return "hsl(213 75% 68%)";
  if (l === 0) return "hsl(220 8% 55%)";
  if (l >= -2) return "hsl(0 65% 70%)";
  if (l >= -5) return "hsl(0 72% 50%)";
  return "hsl(0 80% 35%)";
}

// Statehood / EV rules for time-accurate map.
function activeForYear(ab: string, year: number): boolean {
  if ((ab === "AK" || ab === "HI") && year < 1959) return false; // statehood Jan/Aug 1959
  if (ab === "DC" && year < 1961) return false;                  // 23rd Amendment, 1961
  return true;
}

export const ElectionMinigame = ({ campaign, onClose, onChange }: any) => {
  const electionYear: number = (campaign.start_year || 2026) + Math.floor(((campaign.current_week || 1) - 1) / 52);
  const youColor = partyColor(campaign.party);
  const oppColor = opponentColor(campaign.party);
  const [cp, setCp] = useState(0);
  const [day, setDay] = useState(1);
  const maxDays = 14;
  const [states, setStates] = useState<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    const sa = campaign.state_approval || {};
    for (const ab of Object.keys(STATE_DATA)) {
      if (!activeForYear(ab, electionYear)) continue;
      const base = STATE_DATA[ab].base;
      const approvBias = Number.isFinite(sa[ab]) ? Math.round((sa[ab] - 50) / 8) : 0;
      out[ab] = Math.max(-12, Math.min(12, base + approvBias));
    }
    return out;
  });
  const [usage, setUsage] = useState<Record<string, Record<string, number>>>({});
  const [activeState, setActiveState] = useState<string | null>(null);
  const [hqOpen, setHqOpen] = useState(false);
  const [hiredStaff, setHiredStaff] = useState<string[]>([]);
  const [fundraiserDay, setFundraiserDay] = useState(0);
  const [special, setSpecial] = useState<SpecialEvent | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    if (special || done) return;
    const map: Record<number, number> = { 4: 0, 8: 1, 12: 2 };
    if (day in map) setSpecial(SPECIALS[map[day] % SPECIALS.length]);
  }, [day]);

  const { youEV, oppEV, tossupEV, popPct } = useMemo(() => {
    let y = 0, o = 0, t = 0;
    let voteFor = 0, voteAgainst = 0, voteTotal = 0;
    for (const [ab, l] of Object.entries(states)) {
      const ev = STATE_DATA[ab].ev;
      if (l > 0) y += ev; else if (l < 0) o += ev; else t += ev;
      // popular vote: state EV ~ proxy for population. Convert lean to share split.
      const youShare = 50 + l * 2.4; // lean ±12 -> ~21% spread
      const yShareClamped = Math.max(20, Math.min(80, youShare));
      voteFor    += (yShareClamped / 100) * ev;
      voteAgainst+= ((100 - yShareClamped) / 100) * ev;
      voteTotal  += ev;
    }
    return { youEV: y, oppEV: o, tossupEV: t, popPct: voteTotal ? (voteFor / (voteFor + voteAgainst)) * 100 : 50 };
  }, [states]);

  const bonus = useMemo(() => {
    const b: Record<string, number> = {};
    for (const k of hiredStaff) {
      const s = STAFF.find(x => x.key === k);
      if (!s) continue;
      for (const [k2, v] of Object.entries(s.bonus)) b[k2] = (b[k2] || 0) + (v as number);
    }
    return b;
  }, [hiredStaff]);

  const runAction = (a: Action) => {
    if (!activeState) return;
    if (a.key === "fundraise") {
      if (fundraiserDay === day) return toast.error("Already held a fundraiser today.");
      const lean = states[activeState];
      // 1 CP at lean<=-5, scaling up to 5 CP at lean>=+5
      const earned = Math.max(1, Math.min(5, 3 + Math.round(lean / 3))) + (bonus.fundraise || 0);
      setCp(p => p + earned);
      setFundraiserDay(day);
      setLog(l => [`D${day}: Fundraiser in ${activeState} → +${earned} CP`, ...l].slice(0, 8));
    } else {
      if (cp < a.cost) return toast.error(`Need ${a.cost} CP.`);
      const useCount = usage[activeState]?.[a.key] || 0;
      const adGuru = a.key === "ad" && (bonus.ad || 0) > 0;
      const dim = a.diminishing && !adGuru ? Math.max(0.4, 1 - useCount * 0.25) : 1;
      const [lo, hi] = a.effect;
      const extra = bonus[a.key] || 0;
      const roll = Math.round((lo + Math.random() * (hi - lo)) * dim) + extra;
      setStates(prev => ({ ...prev, [activeState]: Math.max(-12, Math.min(12, prev[activeState] + roll)) }));
      setUsage(u => ({ ...u, [activeState]: { ...(u[activeState] || {}), [a.key]: useCount + 1 } }));
      setCp(p => p - a.cost);
      setLog(l => [`D${day}: ${a.label} in ${activeState} → ${roll >= 0 ? "+" : ""}${roll}`, ...l].slice(0, 8));
    }
    setDay(d => d + 1);
    setActiveState(null);
    if (day + 1 > maxDays) setDone(true);
  };

  const hireStaff = (s: Staff) => {
    if (hiredStaff.includes(s.key)) return;
    if (cp < s.cost) return toast.error(`Need ${s.cost} CP.`);
    setCp(p => p - s.cost);
    setHiredStaff(prev => [...prev, s.key]);
    setLog(l => [`D${day}: Hired ${s.label}`, ...l].slice(0, 8));
    toast.success(`${s.label} joins your campaign.`);
  };

  const resolveSpecial = (c: SpecialEvent["choices"][number]) => {
    setCp(p => Math.max(0, p + c.cp));
    setStates(prev => {
      const out = { ...prev };
      const targets = c.states && c.states.length ? c.states : Object.keys(out);
      for (const ab of targets) out[ab] = Math.max(-12, Math.min(12, out[ab] + c.lean));
      return out;
    });
    setLog(l => [`D${day}: ${special!.title} → ${c.label}`, ...l].slice(0, 8));
    setSpecial(null);
  };

  const finalize = async () => {
    setBusy(true);
    const margin = youEV - oppEV;
    const approvalDelta = Math.max(-6, Math.min(10, Math.round(margin / 30)));
    const newApproval = Math.max(0, Math.min(100, (campaign.approval ?? 50) + approvalDelta));
    const stateApproval = { ...(campaign.state_approval || {}) };
    for (const [ab, l] of Object.entries(states)) {
      stateApproval[ab] = Math.max(0, Math.min(100, (stateApproval[ab] ?? 50) + l));
    }
    const { error } = await supabase.from("campaigns")
      .update({ approval: newApproval, state_approval: stateApproval, election_minigame_played: true } as any)
      .eq("id", campaign.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Final EV: ${youEV}-${oppEV}. Approval ${approvalDelta >= 0 ? "+" : ""}${approvalDelta}.`);
    onChange?.(); onClose?.();
  };

  const fundraiserUsedToday = fundraiserDay === day;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-5xl p-0 border-0 bg-transparent shadow-none">
        <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-[hsl(220_85%_18%)] via-[hsl(220_60%_25%)] to-[hsl(0_75%_35%)] p-[2px] shadow-2xl">
          <div className="rounded-[14px] bg-gradient-to-b from-[hsl(220_35%_10%)] to-[hsl(220_30%_6%)] text-white relative overflow-hidden max-h-[92vh] overflow-y-auto">
            {/* HUD */}
            <div className="relative px-6 pt-5 pb-4 border-b border-white/10 bg-gradient-to-r from-[hsl(220_70%_15%)]/60 via-transparent to-[hsl(0_60%_30%)]/40">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  <Vote className="w-8 h-8 text-[hsl(42_90%_55%)] drop-shadow-[0_0_12px_hsl(42_90%_50%)]" />
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[0.4em] text-white/60">Final Push · 14-Day Sprint</div>
                    <h2 className="serif text-2xl font-black bg-gradient-to-r from-blue-200 via-white to-red-200 bg-clip-text text-transparent">
                      The Road to {campaign.term_length ? 270 : 270} Electoral Votes
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Stat label="You (EV)" value={youEV} tone="blue" color={youColor.primary} />
                  <Stat label="Tossup" value={tossupEV} tone="gray" />
                  <Stat label="Opp (EV)" value={oppEV} tone="red" color={oppColor.primary} />
                </div>
              </div>

              {/* Popular vote bar */}
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 paper-dark rounded-lg p-2 bg-white/5 border border-white/10">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-white/60 mb-1">
                    <span>National Popular Vote (projected)</span>
                    <span><span className="font-bold" style={{ color: youColor.light }}>{popPct.toFixed(1)}%</span> vs <span className="font-bold" style={{ color: oppColor.light }}>{(100 - popPct).toFixed(1)}%</span></span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden flex" style={{ background: `${oppColor.primary}55` }}>
                    <div className="h-full transition-all" style={{ width: `${popPct}%`, background: `linear-gradient(90deg, ${youColor.dark}, ${youColor.primary})` }} />
                  </div>
                </div>
                <div className="paper-dark rounded-lg p-2 bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-white/60">Campaign Points</div>
                    <div className="text-2xl font-black text-[hsl(42_90%_60%)] leading-none">{cp}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] uppercase tracking-wider text-white/60">Day</div>
                    <div className="text-sm font-bold">{day} / {maxDays}</div>
                  </div>
                  <Button size="sm" variant="outline" className="bg-white/5 border-white/20 text-white hover:bg-white/10" onClick={() => setHqOpen(true)}>
                    <Briefcase className="w-3.5 h-3.5 mr-1" /> HQ
                  </Button>
                </div>
              </div>
            </div>

            {/* Body */}
            {!done ? (
              <div className="relative p-4 sm:p-6 space-y-4">
                {/* MAP */}
                <div className="rounded-lg bg-black/30 border border-white/10 p-2">
                  <div className="flex items-center justify-between px-2 py-1 mb-1 rounded bg-white/5 text-[10px] tracking-[0.3em] uppercase text-white/70">
                    <span>Electoral Map · {electionYear}</span>
                    <span className="text-white/40 italic normal-case tracking-normal">
                      {electionYear < 1959 ? "Pre-statehood: AK & HI not on the board" : electionYear < 1961 ? "DC has no electors until 1961" : "50 states + DC"}
                    </span>
                  </div>
                  <ComposableMap projection="geoAlbersUsa" width={900} height={520} style={{ width: "100%", height: "auto" }}>
                    <Geographies geography={GEO_URL}>
                      {({ geographies }) =>
                        geographies.map((geo) => {
                          const name = geo.properties.name as string;
                          const ab = NAME_TO_ABBR[name];
                          const isActive = ab ? activeForYear(ab, electionYear) : false;
                          const lean = ab && isActive ? states[ab] : 0;
                          const fill = isActive ? leanFill(lean) : "hsl(220 8% 22%)";
                          const sel = ab && activeState === ab;
                          return (
                            <Geography
                              key={geo.rsmKey}
                              geography={geo}
                              fill={fill}
                              stroke={sel ? "hsl(42 90% 60%)" : "hsl(0 0% 0% / 0.45)"}
                              strokeWidth={sel ? 2 : 0.6}
                              onClick={() => ab && isActive && setActiveState(ab)}
                              style={{
                                default: { outline: "none", cursor: isActive ? "pointer" : "not-allowed", opacity: isActive ? 1 : 0.35 },
                                hover:   { outline: "none", opacity: isActive ? 0.85 : 0.35, filter: isActive ? "brightness(1.15)" : "none" },
                                pressed: { outline: "none" },
                              }}
                            >
                              <title>
                                {ab
                                  ? isActive
                                    ? `${name} (${ab}) · ${STATE_DATA[ab].ev} EV · lean ${lean > 0 ? "+" : ""}${lean}`
                                    : `${name} — not a state in ${electionYear}`
                                  : name}
                              </title>
                            </Geography>
                          );
                        })
                      }
                    </Geographies>
                  </ComposableMap>
                  <div className="flex items-center justify-center gap-2 mt-1 text-[10px] text-white/60 flex-wrap">
                    <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: leanFill(8) }} /> strong you</span>
                    <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: leanFill(3) }} /> lean you</span>
                    <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: leanFill(0) }} /> tossup</span>
                    <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: leanFill(-3) }} /> lean opp</span>
                    <span className="flex items-center gap-1"><span className="inline-block w-3 h-3 rounded" style={{ background: leanFill(-8) }} /> strong opp</span>
                  </div>
                </div>

                {/* Action drawer */}
                {activeState && (
                  <div className="rounded-lg p-4 bg-gradient-to-br from-blue-950/60 via-zinc-900/80 to-red-950/60 border border-white/15 animate-fade-in">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.3em] text-white/60">Operations in</div>
                        <div className="serif text-lg font-bold">{activeState} <span className="text-white/50">· {STATE_DATA[activeState].ev} EV · lean {states[activeState] >= 0 ? "+" : ""}{states[activeState]}</span></div>
                      </div>
                      <button onClick={() => setActiveState(null)} className="text-white/50 hover:text-white"><X className="w-4 h-4" /></button>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {ACTIONS.map(a => {
                        const Icon = a.icon;
                        const used = usage[activeState]?.[a.key] || 0;
                        const isFund = a.key === "fundraise";
                        const disabled = isFund ? fundraiserUsedToday : cp < a.cost;
                        const earnedPreview = isFund ? Math.max(1, Math.min(5, 3 + Math.round(states[activeState] / 3))) + (bonus.fundraise || 0) : null;
                        return (
                          <button key={a.key} disabled={disabled} onClick={() => runAction(a)}
                            className={`text-left p-3 rounded-md border transition-all ${!disabled ? "bg-white/5 border-white/15 hover:border-[hsl(42_90%_55%)] hover:bg-white/10" : "bg-white/[0.02] border-white/5 opacity-50 cursor-not-allowed"}`}>
                            <div className="flex items-center gap-2 mb-1">
                              <Icon className="w-3.5 h-3.5 text-[hsl(42_90%_60%)]" />
                              <span className="text-sm font-semibold">{a.label}</span>
                              <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-[hsl(42_90%_50%)]/20 text-[hsl(42_90%_70%)] font-bold">
                                {isFund ? `+${earnedPreview} CP` : `${a.cost} CP`}
                              </span>
                            </div>
                            <div className="text-[11px] text-white/60 leading-snug">{a.desc}</div>
                            {used > 0 && <div className="text-[10px] text-white/40 mt-1">Used {used}× here{a.diminishing && !bonus.ad ? " (diminishing)" : ""}</div>}
                            {isFund && fundraiserUsedToday && <div className="text-[10px] text-amber-300/80 mt-1">Already used today</div>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Log */}
                {log.length > 0 && (
                  <div className="rounded-lg p-3 bg-black/30 border border-white/10">
                    <div className="text-[10px] uppercase tracking-[0.3em] text-white/50 mb-1">Field Report</div>
                    <ul className="space-y-0.5 text-[11px] font-mono text-white/70">
                      {log.map((l, i) => <li key={i}>› {l}</li>)}
                    </ul>
                  </div>
                )}

                <div className="flex gap-2 pt-1 flex-wrap">
                  <Button
                    onClick={() => { setActiveState(null); setDay(d => d + 1); if (day + 1 > maxDays) setDone(true); setLog(l => [`D${day}: Quiet day on the trail`, ...l].slice(0, 8)); }}
                    variant="outline"
                    className="bg-white/5 border-white/20 text-white hover:bg-white/10"
                  >
                    Rest — skip the day
                  </Button>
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
                    Final EV: <span className={`font-bold ${youEV > oppEV ? "text-blue-300" : youEV < oppEV ? "text-red-300" : "text-white"}`}>{youEV} – {oppEV}</span>
                    {" · "}Popular: <span className="text-blue-300 font-bold">{popPct.toFixed(1)}%</span>
                  </div>
                </div>
                <Button onClick={finalize} disabled={busy} className="w-full bg-gradient-to-r from-blue-700 via-white to-red-700 text-zinc-900 font-bold shadow-2xl hover:opacity-95">
                  {busy ? <><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Locking in…</> : <><Flag className="w-4 h-4 mr-2"/>Lock In Results</>}
                </Button>
              </div>
            )}

            {/* HQ overlay */}
            {hqOpen && (
              <div className="absolute inset-0 z-10 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in" onClick={() => setHqOpen(false)}>
                <div className="max-w-lg w-full rounded-2xl bg-gradient-to-br from-[hsl(220_70%_15%)] to-[hsl(220_60%_8%)] border-2 border-[hsl(42_90%_55%)]/50 p-5 shadow-2xl" onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-5 h-5 text-[hsl(42_90%_60%)]" />
                      <h3 className="serif text-xl font-black text-white">Campaign HQ</h3>
                    </div>
                    <button onClick={() => setHqOpen(false)} className="text-white/50 hover:text-white"><X className="w-4 h-4" /></button>
                  </div>
                  <p className="text-xs text-white/60 mb-3">Spend CP to hire staff. Permanent boosts for the rest of the sprint.</p>
                  <div className="space-y-2">
                    {STAFF.map(s => {
                      const hired = hiredStaff.includes(s.key);
                      return (
                        <button key={s.key} disabled={hired || cp < s.cost} onClick={() => hireStaff(s)}
                          className={`w-full text-left p-3 rounded-md border transition-all ${hired ? "bg-emerald-900/30 border-emerald-500/40" : cp < s.cost ? "bg-white/[0.02] border-white/5 opacity-50 cursor-not-allowed" : "bg-white/5 border-white/15 hover:border-[hsl(42_90%_55%)] hover:bg-white/10"}`}>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{s.label}</span>
                            <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-[hsl(42_90%_50%)]/20 text-[hsl(42_90%_70%)] font-bold">
                              {hired ? "Hired" : `${s.cost} CP`}
                            </span>
                          </div>
                          <div className="text-[11px] text-white/60 mt-1">{s.effect}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Special event overlay */}
            {special && (
              <div className="absolute inset-0 z-20 bg-black/80 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
                <div className="max-w-md w-full rounded-2xl bg-gradient-to-br from-[hsl(220_70%_15%)] via-[hsl(220_60%_12%)] to-[hsl(0_60%_20%)] border-2 border-[hsl(42_90%_55%)]/50 p-5 shadow-2xl">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-[hsl(42_90%_60%)] mb-2">
                    <AlertTriangle className="w-3.5 h-3.5 animate-pulse" /> Breaking — Day {day}
                  </div>
                  <h3 className="serif text-2xl font-black text-white">{special.title}</h3>
                  <p className="text-sm text-white/80 mt-2 italic">{special.body}</p>
                  <div className="mt-4 space-y-2">
                    {special.choices.map((c, i) => (
                      <button key={i} onClick={() => resolveSpecial(c)}
                        className="w-full text-left p-3 rounded-md bg-white/5 border border-white/15 hover:border-[hsl(42_90%_55%)] hover:bg-white/10 transition-all">
                        <div className="text-sm font-semibold text-white">{c.label}</div>
                        <div className="text-[10px] text-white/60 mt-0.5">
                          {c.cp !== 0 && <span className="mr-2">{c.cp > 0 ? `+${c.cp}` : c.cp} CP</span>}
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

const Stat = ({ label, value, tone, color }: { label: string; value: number; tone: "blue" | "red" | "gray"; color?: string }) => {
  if (color) {
    return (
      <div className="text-center px-3 py-1.5 rounded-lg border" style={{ background: `${color}26`, borderColor: `${color}66`, color: "#fff" }}>
        <div className="text-[9px] uppercase tracking-wider opacity-80">{label}</div>
        <div className="text-xl font-black">{value}</div>
      </div>
    );
  }
  const cls = tone === "blue" ? "bg-blue-900/40 border-blue-400/30 text-blue-100"
    : tone === "red" ? "bg-red-900/40 border-red-400/30 text-red-100"
    : "bg-zinc-800/60 border-zinc-500/30 text-zinc-200";
  return (
    <div className={`text-center px-3 py-1.5 rounded-lg border ${cls}`}>
      <div className="text-[9px] uppercase tracking-wider opacity-80">{label}</div>
      <div className="text-xl font-black">{value}</div>
    </div>
  );
};
