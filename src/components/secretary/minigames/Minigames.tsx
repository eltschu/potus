import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Loader2, Trophy, Timer, Crown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { DeptConfig } from "@/lib/departments";

export type Ctx = { year: number; actors: { name: string; title: string; country: string | null; relation: number }[]; conflicts: { enemy: string; theater: string | null }[] };
export type GameResult = { score: number; title: string; summary: string; stat_impact: Record<string, number> };
export type GameDef = { id: string; name: string; tagline: string; challenge: string; Comp: (p: { onDone: (r: GameResult) => void; ctx?: Ctx }) => JSX.Element };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v));

/* ---------------- DEFENSE ---------------- */
const THEATERS = [
  { k: "Europe", threat: 0 }, { k: "Indo-Pacific", threat: 0 }, { k: "Middle East", threat: 0 }, { k: "Homeland", threat: 0 },
];
function ForceAllocation({ onDone, ctx }: { onDone: (r: GameResult) => void; ctx?: Ctx }) {
  const threats = useMemo(() => ERA_THEATERS[era(ctx?.year)].map(k => ({ k, threat: Math.round(rand(10, 45) + ((ctx?.conflicts || []).some(c => c.theater && (c.theater.includes(k) || k.includes(c.theater))) ? 25 : 0)) })), [ctx]);
  const [alloc, setAlloc] = useState<number[]>([25, 25, 25, 25]);
  const BUDGET = 100;
  const used = alloc.reduce((a, b) => a + b, 0);
  const set = (i: number, v: number) => setAlloc(a => a.map((x, j) => (j === i ? v : x)));
  const finish = () => {
    const totalThreat = threats.reduce((a, t) => a + t.threat, 0);
    let err = 0;
    threats.forEach((t, i) => { err += Math.abs(alloc[i] / BUDGET - t.threat / totalThreat); });
    const score = Math.round(clamp(100 - err * 120));
    onDone({ score, title: "Global force posture set", summary: threats.map((t, i) => `${t.k}: ${alloc[i]} units vs threat ${t.threat}`).join("; "),
      stat_impact: { readiness: Math.round((score - 50) / 8), morale: Math.round((score - 55) / 12) } });
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Intel has scored the threat in each theater. Spread 100 brigades to match the danger. Over-commit anywhere and the other fronts are exposed.</p>
      {threats.map((t, i) => (
        <div key={t.k} className="paper p-3 rounded-md">
          <div className="flex justify-between text-sm font-semibold mb-2"><span>{t.k}</span><span className="text-destructive">Threat {t.threat}</span></div>
          <Slider value={[alloc[i]]} max={100} step={5} onValueChange={([v]) => set(i, v)} />
          <div className="text-xs text-muted-foreground mt-1">{alloc[i]} brigades</div>
        </div>
      ))}
      <div className={`text-sm font-bold ${used > BUDGET ? "text-destructive" : ""}`}>Committed: {used}/{BUDGET}</div>
      <Button disabled={used > BUDGET} onClick={finish} className="w-full bg-gradient-gold text-accent-foreground">Issue deployment orders</Button>
    </div>
  );
}

const CRISES = [
  { t: "Destroyer harassed by fast-attack boats in the Strait of Hormuz", best: ["Navy", "Defensive"], },
  { t: "Drone swarm spotted over a NATO airbase in Poland", best: ["Air", "Defensive"] },
  { t: "Hostages taken at a US embassy compound", best: ["Special Ops", "Proportional"] },
  { t: "Ballistic missile launch detected toward Guam", best: ["Missile Defense", "Defensive"] },
];
function CrisisClock({ onDone, ctx }: { onDone: (r: GameResult) => void; ctx?: Ctx }) {
  const crisis = useMemo(() => {
    const c = ctx?.conflicts?.[Math.floor(Math.random() * (ctx?.conflicts?.length || 1))];
    if (c && Math.random() < 0.7) { const opts = [
      { t: `${c.enemy} forces shell a US forward base${c.theater ? ` in ${c.theater}` : ""}`, best: ["Air", "Proportional"] },
      { t: `${c.enemy} fast boats swarm a US convoy${c.theater ? ` near ${c.theater}` : ""}`, best: ["Navy", "Defensive"] },
      { t: `${c.enemy} missile launch detected toward allied cities`, best: ["Missile Defense", "Defensive"] },
      { t: `US pilots captured behind ${c.enemy} lines`, best: ["Special Ops", "Proportional"] } ];
      return opts[Math.floor(Math.random() * opts.length)]; }
    return CRISES[Math.floor(Math.random() * CRISES.length)];
  }, [ctx]);
  const [time, setTime] = useState(20);
  const [asset, setAsset] = useState<string | null>(null);
  const [roe, setRoe] = useState<string | null>(null);
  const done = useRef(false);
  const finish = (timeout = false) => {
    if (done.current) return; done.current = true;
    let score = timeout ? 10 : 20;
    if (asset === crisis.best[0]) score += 45;
    if (roe === crisis.best[1]) score += 25;
    score += Math.round(time / 2);
    score = clamp(score);
    onDone({ score, title: `Crisis response: ${crisis.t}`, summary: timeout ? "Response was too slow." : `Sent ${asset} under ${roe} rules of engagement with ${time}s to spare.`,
      stat_impact: { readiness: Math.round((score - 50) / 10), morale: Math.round((score - 50) / 10) } });
  };
  useEffect(() => {
    const id = setInterval(() => setTime(t => { if (t <= 1) { clearInterval(id); setTimeout(() => finish(true)); return 0; } return t - 1; }), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line
  }, []);
  return (
    <div className="space-y-4">
      <div className="paper p-3 rounded-md border-l-4 border-destructive">
        <div className="text-[10px] uppercase tracking-widest text-destructive font-bold">Flash traffic</div>
        <div className="font-semibold">{crisis.t}</div>
      </div>
      <div className="flex items-center gap-2"><Timer className="w-4 h-4" /><Progress value={time * 5} className="flex-1" /><span className="font-mono font-bold w-8">{time}s</span></div>
      <div><div className="text-xs font-semibold mb-1">Asset</div><div className="grid grid-cols-2 gap-2">
        {["Navy", "Air", "Special Ops", "Missile Defense"].map(a => <Button key={a} variant={asset === a ? "default" : "outline"} onClick={() => setAsset(a)}>{a}</Button>)}
      </div></div>
      <div><div className="text-xs font-semibold mb-1">Rules of engagement</div><div className="grid grid-cols-3 gap-2">
        {["Defensive", "Proportional", "Overwhelming"].map(a => <Button key={a} size="sm" variant={roe === a ? "default" : "outline"} onClick={() => setRoe(a)}>{a}</Button>)}
      </div></div>
      <Button disabled={!asset || !roe} onClick={() => finish()} className="w-full bg-gradient-gold text-accent-foreground">Execute</Button>
    </div>
  );
}

/* ---------------- STATE ---------------- */
const MOVES = [
  { k: "Offer concession", trust: 12, gain: -8 },
  { k: "Hold firm", trust: -4, gain: 6 },
  { k: "Appeal to shared interest", trust: 8, gain: 2 },
  { k: "Threaten sanctions", trust: -15, gain: 12 },
];
function NegotiationTable({ onDone, ctx }: { onDone: (r: GameResult) => void; ctx?: Ctx }) {
  const actor = useMemo(() => { const a = (ctx?.actors || []).filter(x => x.country); return a.length ? a[Math.floor(Math.random() * a.length)] : null; }, [ctx]);
  const counterpart = actor ? `${actor.name} (${actor.title}${actor.country ? `, ${actor.country}` : ""})` : "Foreign Minister";
  const startTrust = actor ? clamp(50 + actor.relation / 3, 15, 85) : 50;
  const redLine = useMemo(() => Math.round(rand(20, 35) + (actor && actor.relation < 0 ? 8 : 0)), [actor]);
  const [trust, setTrust] = useState(startTrust);
  const [deal, setDeal] = useState(50);
  const [round, setRound] = useState(1);
  const [over, setOver] = useState(false);
  const [log, setLog] = useState<string[]>([`${counterpart} takes a seat. "Let us see what America offers."`]);
  const play = (m: typeof MOVES[number]) => {
    if (over) return;
    const t = clamp(trust + m.trust + Math.round(rand(-4, 4)));
    const d = clamp(deal + m.gain + Math.round(rand(-3, 3)));
    setTrust(t); setDeal(d);
    const reply = m.trust > 0 ? "nods slowly — the mood warms." : "stiffens. \"That is not helpful.\"";
    setLog(l => [...l, `You: ${m.k}. They ${reply}`]);
    if (t < redLine) return end(false, t, d, "They walked out — you crossed a red line.");
    if (round >= 5) return end(true, t, d);
    setRound(r => r + 1);
  };
  const end = (ok: boolean, t: number, d: number, why?: string) => {
    setOver(true);
    const score = ok ? Math.round(clamp(d * 0.6 + t * 0.4)) : 15;
    onDone({ score, title: ok ? `Agreement with the ${counterpart}` : `Talks collapsed with the ${counterpart}`, summary: (why || `Deal value ${d}, trust ${t} after 5 rounds.`) + ` Counterpart: ${counterpart}.`,
      stat_impact: { soft_power: Math.round((score - 50) / 8), treaty_progress: ok ? Math.round(d / 10) : -3, alliance_cohesion: Math.round((t - 50) / 10) } });
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div><div className="flex justify-between"><span>Trust</span><span>red line ~?</span></div><Progress value={trust} /></div>
        <div><div className="flex justify-between"><span>Deal for the US</span><span>{deal}</span></div><Progress value={deal} /></div>
      </div>
      <div className="paper p-3 rounded-md h-40 overflow-y-auto text-sm space-y-1">{log.map((l, i) => <div key={i}>{l}</div>)}</div>
      <div className="text-xs text-muted-foreground">Round {round}/5. Push too hard and they leave.</div>
      <div className="grid grid-cols-2 gap-2">{MOVES.map(m => <Button key={m.k} variant="outline" onClick={() => play(m)} className="h-auto py-2 whitespace-normal">{m.k}</Button>)}</div>
    </div>
  );
}

const CABLES = ["Protest outside embassy in Cairo", "Journalist detained in Tehran", "Ally requests arms shipment", "Coup rumours in West Africa", "Trade envoy insulted at summit", "Refugee surge at Turkish border", "Consulate power outage in Lagos", "Leaked memo embarrasses ambassador"];
function EmbassyCrisis({ onDone, ctx }: { onDone: (r: GameResult) => void; ctx?: Ctx }) {
  const cables = useMemo(() => [...ERA_CABLES[era(ctx?.year)]].sort(() => Math.random() - 0.5).slice(0, 6).map(t => ({ t, sev: Math.ceil(rand(0, 5)) })), [ctx]);
  const [picked, setPicked] = useState<number[]>([]);
  const toggle = (i: number) => setPicked(p => p.includes(i) ? p.filter(x => x !== i) : p.length < 3 ? [...p, i] : p);
  const finish = () => {
    const best = [...cables].map(c => c.sev).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0);
    const got = picked.reduce((a, i) => a + cables[i].sev, 0);
    const score = Math.round(clamp((got / best) * 100));
    onDone({ score, title: "Embassy cable triage", summary: `Handled: ${picked.map(i => cables[i].t).join(", ")}.`, stat_impact: { soft_power: Math.round((score - 60) / 8), alliance_cohesion: Math.round((score - 60) / 10) } });
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Six cables, attention for three. Severity is hidden — read between the lines. The rest go unanswered.</p>
      {cables.map((c, i) => (
        <button key={i} onClick={() => toggle(i)} className={`w-full text-left paper p-3 rounded-md border-2 ${picked.includes(i) ? "border-accent" : "border-transparent"}`}>
          <div className="text-sm font-semibold">{c.t}</div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{"■".repeat(Math.max(1, c.sev + Math.round(rand(-1, 1))))} est. priority</div>
        </button>
      ))}
      <Button disabled={picked.length !== 3} onClick={finish} className="w-full bg-gradient-gold text-accent-foreground">Respond to selected ({picked.length}/3)</Button>
    </div>
  );
}

/* ---------------- TREASURY ---------------- */
function BudgetBalancer({ onDone, ctx }: { onDone: (r: GameResult) => void; ctx?: Ctx }) {
  const y = ctx?.year || 2025; const gdpT = y < 1960 ? 0.5 : y < 1980 ? 2 : y < 2000 ? 8 : y < 2015 ? 16 : 28;
  const [tax, setTax] = useState(50), [spend, setSpend] = useState(50), [defense, setDefense] = useState(50), [welfare, setWelfare] = useState(50);
  const deficit = +(4 + (spend - tax) * 0.12 + (defense - 50) * 0.05 + (welfare - 50) * 0.06).toFixed(1);
  const growth = +(2 + (spend - 50) * 0.02 - (tax - 50) * 0.03).toFixed(1);
  const approval = Math.round(50 - (tax - 50) * 0.4 + (welfare - 50) * 0.3);
  const finish = () => {
    const score = Math.round(clamp(50 + (4 - deficit) * 10 + (growth - 2) * 8 + (approval - 50) * 0.5));
    onDone({ score, title: "Budget proposal submitted", summary: `Deficit ${deficit}% GDP, growth ${growth}%, public approval ${approval}. Challenge: cut deficit without losing approval.`,
      stat_impact: { revenue_growth: +((growth - 2) / 2).toFixed(1), dollar_strength: Math.round((4 - deficit) * 1.5) } });
  };
  const row = (l: string, v: number, s: (n: number) => void) => (<div><div className="flex justify-between text-xs"><span>{l}</span><span>{v}</span></div><Slider value={[v]} max={100} onValueChange={([n]) => s(n)} /></div>);
  return (
    <div className="space-y-4">
      {row("Tax rates", tax, setTax)}{row("Discretionary spending", spend, setSpend)}{row("Defense", defense, setDefense)}{row("Social programs", welfare, setWelfare)}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="paper p-2 rounded"><div className="text-[10px] uppercase">Deficit</div><div className={`font-bold ${deficit > 4 ? "text-destructive" : "text-success"}`}>{deficit}%</div><div className="text-[10px] text-muted-foreground">${Math.round(gdpT * deficit * 10)}B</div></div>
        <div className="paper p-2 rounded"><div className="text-[10px] uppercase">Growth</div><div className="font-bold">{growth}%</div></div>
        <div className="paper p-2 rounded"><div className="text-[10px] uppercase">Approval</div><div className="font-bold">{approval}</div></div>
      </div>
      <Button onClick={finish} className="w-full bg-gradient-gold text-accent-foreground">Send budget to the President</Button>
    </div>
  );
}

function MarketPanic({ onDone, ctx }: { onDone: (r: GameResult) => void; ctx?: Ctx }) {
  const [price, setPrice] = useState(100);
  const [hist, setHist] = useState<number[]>([100]);
  const [tick, setTick] = useState(0);
  const [calm, setCalm] = useState(0);
  const [cash, setCash] = useState(3);
  const done = useRef(false);
  const priceRef = useRef(100);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 900);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (tick === 0 || done.current) return;
    setPrice(p => {
      const n = +(p + rand(-6, 2) + calm).toFixed(1);
      setHist(h => [...h.slice(-19), n]);
      priceRef.current = n;
      return n;
    });
    setCalm(c => c * 0.6);
    if (tick >= 15) {
      done.current = true;
      setTimeout(() => {
        const fp = priceRef.current;
        const score = Math.round(clamp(50 + (fp - 85) * 2 + cash * 5));
        onDone({ score, title: "Market crash response", summary: `Index closed at ${fp.toFixed(0)} with ${3 - cash} interventions used.`, stat_impact: { dollar_strength: Math.round((score - 50) / 8), revenue_growth: +((score - 50) / 50).toFixed(1) } });
      });
    }
    // eslint-disable-next-line
  }, [tick]);
  const act = (k: string) => {
    if (k === "calm") setCalm(c => c + 2);
    if (k === "inject" && cash > 0) { setCash(c => c - 1); setCalm(c => c + 6); }
  };
  const max = Math.max(...hist, 110), min = Math.min(...hist, 60);
  return (
    <div className="space-y-3">
      <div className="paper p-3 rounded-md">
        <div className="flex justify-between text-sm font-mono"><span>{(ctx?.year || 2025) < 1957 ? "DOW JONES INDUSTRIALS" : "S&P 500"} · {ctx?.year || ""}</span><span className={price < 100 ? "text-destructive" : "text-success"}>{price.toFixed(1)}</span></div>
        <svg viewBox="0 0 200 60" className="w-full h-24"><polyline fill="none" stroke="currentColor" strokeWidth="2" className="text-accent"
          points={hist.map((v, i) => `${(i / 19) * 200},${60 - ((v - min) / (max - min)) * 60}`).join(" ")} /></svg>
        <div className="text-xs text-muted-foreground">Session {Math.min(tick, 15)}/15</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => act("calm")}>Calming statement</Button>
        <Button variant="outline" disabled={cash === 0} onClick={() => act("inject")}>Liquidity injection ({cash})</Button>
      </div>
      <p className="text-xs text-muted-foreground">Unused interventions count in your favor. Spend them only when it really matters.</p>
    </div>
  );
}

/* ---------------- NEW GAMES ---------------- */
const HEARING_QS = [
  { q: "Senator: Why does this fighter cost $110M per unit?", a: [{ t: "Cite threat from peer adversaries", s: 3 }, { t: "Blame the contractor", s: 1 }, { t: "Promise a full audit and cost cap", s: 2 }] },
  { q: "Senator: The Pentagon failed its last six audits. Why trust you?", a: [{ t: "Admit it and present a reform timeline", s: 3 }, { t: "Audits are a bureaucratic distraction", s: 0 }, { t: "Point to improvements in some branches", s: 2 }] },
  { q: "Senator: Jobs in my state depend on the old tank line. Will you cut it?", a: [{ t: "Offer retooling contracts in their state", s: 3 }, { t: "Yes, the Army doesn't want it", s: 1 }, { t: "No, we'll keep it running", s: 1 }] },
  { q: "Senator: How does this budget deter China?", a: [{ t: "Shipbuilding and long-range missiles", s: 3 }, { t: "More ground troops in Europe", s: 1 }, { t: "That's classified", s: 0 }] },
];
function ProcurementHearing({ onDone }: { onDone: (r: GameResult) => void }) {
  const [i, setI] = useState(0); const [pts, setPts] = useState(0); const [mood, setMood] = useState(50);
  const pick = (s: number) => {
    const np = pts + s; const nm = clamp(mood + (s - 1.5) * 12);
    setPts(np); setMood(nm);
    if (i + 1 >= HEARING_QS.length) {
      const score = Math.round(clamp((np / 12) * 80 + nm * 0.2));
      onDone({ score, title: "Defense budget hearing", summary: `Committee mood ended at ${Math.round(nm)}/100.`, stat_impact: { readiness: Math.round((score - 50) / 10), recruitment: Math.round((score - 50) / 12) } });
    } else setI(i + 1);
  };
  const cur = HEARING_QS[i];
  return (
    <div className="space-y-3">
      <div className="text-xs flex justify-between"><span>Question {i + 1}/{HEARING_QS.length}</span><span>Committee mood</span></div>
      <Progress value={mood} />
      <div className="paper p-3 rounded-md font-semibold serif">{cur.q}</div>
      {cur.a.map(a => <Button key={a.t} variant="outline" className="w-full h-auto py-2 whitespace-normal justify-start text-left" onClick={() => pick(a.s)}>{a.t}</Button>)}
    </div>
  );
}

const DELEGATES = ["Israel", "Iran", "India", "Pakistan", "Russia", "Ukraine"];
const RIVALS: [string, string][] = [["Israel", "Iran"], ["India", "Pakistan"], ["Russia", "Ukraine"]];
function SummitSeating({ onDone }: { onDone: (r: GameResult) => void }) {
  const [seats, setSeats] = useState<string[]>(() => [...DELEGATES].sort(() => Math.random() - 0.5));
  const [sel, setSel] = useState<number | null>(null);
  const tap = (i: number) => {
    if (sel === null) return setSel(i);
    const n = [...seats]; [n[sel], n[i]] = [n[i], n[sel]]; setSeats(n); setSel(null);
  };
  const clashes = seats.filter((s, i) => { const nx = seats[(i + 1) % seats.length]; return RIVALS.some(([a, b]) => (a === s && b === nx) || (b === s && a === nx)); }).length;
  const finish = () => {
    const score = clamp(100 - clashes * 35);
    onDone({ score, title: "Peace summit seating", summary: clashes ? `${clashes} rival pair(s) sat side by side. Tempers flared.` : "No rivals seated together. Talks went smoothly.", stat_impact: { alliance_cohesion: Math.round((score - 50) / 10), soft_power: Math.round((score - 50) / 10) } });
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Round table. Tap two seats to swap them. Keep rivals from sitting next to each other (the last seat wraps around to the first).</p>
      <div className="grid grid-cols-3 gap-2">
        {seats.map((s, i) => <Button key={s} variant={sel === i ? "default" : "outline"} onClick={() => tap(i)}>{i + 1}. {s}</Button>)}
      </div>
      <div className={`text-sm font-bold ${clashes ? "text-destructive" : "text-success"}`}>Rivals side by side: {clashes}</div>
      <Button onClick={finish} className="w-full bg-gradient-gold text-accent-foreground">Open the summit</Button>
    </div>
  );
}

const TARGETS = [
  { k: "Oligarch assets", pressure: 2, cost: 0 }, { k: "Central bank reserves", pressure: 4, cost: 2 }, { k: "Oil exports", pressure: 5, cost: 4 },
  { k: "Tech export ban", pressure: 3, cost: 2 }, { k: "SWIFT exclusion", pressure: 5, cost: 3 }, { k: "Shipping insurers", pressure: 2, cost: 1 },
];

const era = (y?: number) => !y ? "modern" : y < 1990 ? "coldwar" : y < 2001 ? "nineties" : "modern";
const ERA_THEATERS: Record<string, string[]> = {
  coldwar: ["West Germany", "Korean DMZ", "Southeast Asia", "Caribbean"],
  nineties: ["Persian Gulf", "Balkans", "Korean Peninsula", "Homeland"],
  modern: ["Europe", "Indo-Pacific", "Middle East", "Homeland"],
};
const ERA_CABLES: Record<string, string[]> = {
  coldwar: ["Soviet diplomat seeks asylum in Vienna", "Riots outside embassy in Tehran", "Ally requests arms shipment", "Coup rumours in Latin America", "KGB bug found in Moscow embassy", "Refugee boats leaving Cuba", "Non-aligned summit snubs US envoy", "Leaked cable embarrasses ambassador"],
  nineties: ["Ethnic cleansing reports from Bosnia", "Peacekeepers ambushed in Somalia", "Ally requests arms shipment", "Coup attempt in Moscow", "Embassy bombing threat in East Africa", "Refugee surge from Haiti", "North Korea expels inspectors", "Leaked cable embarrasses ambassador"],
  modern: CABLES,
};
const ERA_TARGETS: Record<string, { k: string; pressure: number; cost: number }[]> = {
  coldwar: [{ k: "Grain export embargo", pressure: 3, cost: 3 }, { k: "Technology export controls (CoCom)", pressure: 3, cost: 1 }, { k: "Olympic boycott", pressure: 1, cost: 0 }, { k: "Freeze state assets", pressure: 2, cost: 1 }, { k: "Oil and gas pipeline ban", pressure: 4, cost: 4 }, { k: "Shipping and port access ban", pressure: 2, cost: 1 }],
  nineties: [{ k: "UN arms embargo", pressure: 2, cost: 0 }, { k: "Oil-for-food restrictions", pressure: 4, cost: 2 }, { k: "Freeze leadership assets", pressure: 2, cost: 0 }, { k: "No-fly zone enforcement", pressure: 3, cost: 3 }, { k: "Trade embargo", pressure: 4, cost: 3 }, { k: "Ban on dual-use tech", pressure: 2, cost: 1 }],
  modern: TARGETS,
};
function SanctionsDesigner({ onDone, ctx }: { onDone: (r: GameResult) => void; ctx?: Ctx }) {
  const TARGETS = ERA_TARGETS[era(ctx?.year)];
  const adversary = ctx?.conflicts?.[0]?.enemy || [...(ctx?.actors || [])].sort((a, b) => a.relation - b.relation)[0]?.country || "the adversary";
  const [on, setOn] = useState<number[]>([]);
  const pressure = on.reduce((a, i) => a + TARGETS[i].pressure, 0);
  const cost = on.reduce((a, i) => a + TARGETS[i].cost, 0);
  const finish = () => {
    const score = Math.round(clamp(pressure * 7 - Math.max(0, cost - 5) * 12 + 20));
    onDone({ score, title: `Sanctions on ${adversary}`, summary: `Pressure ${pressure}, cost to US economy ${cost}. Targets: ${on.map(i => TARGETS[i].k).join(", ") || "none"}.`,
      stat_impact: { sanctions_in_force: on.length * 40, dollar_strength: -Math.max(0, cost - 5), revenue_growth: +(-cost * 0.05).toFixed(2) } });
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Target: <b>{adversary}</b>. Squeeze them as hard as you can. Push the cost to the US economy past 5 and markets punish you.</p>
      {TARGETS.map((t, i) => (
        <button key={t.k} onClick={() => setOn(o => o.includes(i) ? o.filter(x => x !== i) : [...o, i])}
          className={`w-full flex justify-between paper p-3 rounded-md border-2 text-sm ${on.includes(i) ? "border-accent" : "border-transparent"}`}>
          <span className="font-semibold">{t.k}</span><span className="text-xs text-muted-foreground">pressure {t.pressure} · cost {t.cost}</span>
        </button>
      ))}
      <div className="grid grid-cols-2 gap-2 text-center text-sm">
        <div className="paper p-2 rounded">Pressure <b>{pressure}</b></div>
        <div className={`paper p-2 rounded ${cost > 5 ? "text-destructive" : ""}`}>US cost <b>{cost}</b>/5</div>
      </div>
      <Button onClick={finish} className="w-full bg-gradient-gold text-accent-foreground">Announce sanctions</Button>
    </div>
  );
}

export const DEPT_GAMES: Record<string, GameDef[]> = {
  SECDEF: [
    { id: "force", name: "Force Allocation", tagline: "Spread brigades across global theaters.", challenge: "Match the threat map within 10%.", Comp: ForceAllocation },
    { id: "crisis", name: "Crisis Clock", tagline: "20 seconds to respond to a live incident.", challenge: "Pick the right asset and rules of engagement.", Comp: CrisisClock },
    { id: "hearing", name: "Procurement Hearing", tagline: "Defend your budget before hostile senators.", challenge: "Keep the committee on your side.", Comp: ProcurementHearing },
  ],
  SECSTATE: [
    { id: "negotiate", name: "Negotiation Table", tagline: "Five rounds with a foreign minister.", challenge: "Land a deal without crossing their red line.", Comp: NegotiationTable },
    { id: "cables", name: "Embassy Crisis", tagline: "Triage cables with limited attention.", challenge: "Handle the three most severe cables.", Comp: EmbassyCrisis },
    { id: "summit", name: "Summit Seating", tagline: "Arrange a round table of rivals.", challenge: "Zero rivals side by side.", Comp: SummitSeating },
  ],
  SECTREAS: [
    { id: "budget", name: "Budget Balancer", tagline: "Taxes, spending, deficit, live.", challenge: "Cut the deficit without losing approval.", Comp: BudgetBalancer },
    { id: "panic", name: "Market Panic", tagline: "Ride out a crash on a live ticker.", challenge: "Close above 85 and save your ammunition.", Comp: MarketPanic },
    { id: "sanctions", name: "Sanctions Designer", tagline: "Build a sanctions package.", challenge: "Maximum pressure, US cost at 5 or less.", Comp: SanctionsDesigner },
  ],
};

export function MinigameDialog({ campaign, dept, game, onClose }: { campaign: any; dept: DeptConfig; game: GameDef; onClose: () => void }) {
  const [result, setResult] = useState<GameResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [presDelta, setPresDelta] = useState(0);
  const [ctx, setCtx] = useState<Ctx | null>(null);
  useEffect(() => {
    Promise.all([
      supabase.from("world_actors").select("name,title,country,relation").eq("campaign_id", campaign.id).eq("kind", "country").limit(40),
      supabase.from("conflicts").select("enemy,theater").eq("campaign_id", campaign.id).eq("status", "active"),
    ]).then(([a, c]) => setCtx({ year: (campaign.start_year || 2025) + Math.floor((campaign.current_week || 1) / 52), actors: (a.data as any) || [], conflicts: (c.data as any) || [] }));
  }, [campaign.id]);

  const apply = async (r: GameResult) => {
    setResult(r); setSaving(true);
    const delta = Math.round((r.score - 55) / 6);
    setPresDelta(delta);
    try {
      const stats = { ...(campaign.dept_stats || {}) };
      Object.entries(r.stat_impact).forEach(([k, v]) => { stats[k] = +((Number(stats[k]) || 0) + v).toFixed(1); });
      const pres = clamp(Number(campaign.presidential_approval ?? 60) + delta);
      const r1 = await supabase.from("campaigns").update({ dept_stats: stats, presidential_approval: pres }).eq("id", campaign.id);
      if (r1.error) throw r1.error;
      await supabase.from("dept_actions").insert({
        campaign_id: campaign.id, week: campaign.current_week, department: dept.key, action_type: `minigame:${game.id}`,
        title: r.title, details: r.summary, outcome: `Score ${r.score}/100`, stat_impact: r.stat_impact, approval_delta: 0, presidential_delta: delta, payload: { score: r.score },
      });
      await supabase.from("inbox_messages").insert({
        campaign_id: campaign.id, week: campaign.current_week, sender_kind: "cabinet", sender_id: campaign.id,
        sender_name: campaign.player_name || dept.short, sender_role: dept.role, urgency: r.score < 35 ? "high" : "normal",
        subject: `${game.name}: ${r.title}`, body: `${r.summary}\n\nPerformance: ${r.score}/100.`,
      });
    } catch (e: any) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-xl w-[calc(100vw-1rem)] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="serif text-2xl">{game.name}</DialogTitle>
          <p className="text-xs text-muted-foreground"><Trophy className="w-3 h-3 inline mr-1" />Challenge: {game.challenge}</p>
        </DialogHeader>
        {!result ? (ctx ? <game.Comp onDone={apply} ctx={ctx} /> : <Loader2 className="w-5 h-5 animate-spin mx-auto my-8" />) : (
          <div className="space-y-3 text-center py-4">
            <div className="text-5xl font-bold serif">{result.score}<span className="text-lg text-muted-foreground">/100</span></div>
            <Badge variant="outline">{result.score >= 75 ? "Outstanding" : result.score >= 50 ? "Solid" : result.score >= 30 ? "Shaky" : "Disaster"}</Badge>
            <p className="text-sm">{result.summary}</p>
            <div className="text-sm flex items-center justify-center gap-1"><Crown className="w-4 h-4" /> President's trust {presDelta >= 0 ? "+" : ""}{presDelta}</div>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : <Button onClick={onClose} className="bg-gradient-gold text-accent-foreground">Report filed. Close</Button>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
