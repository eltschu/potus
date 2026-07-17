// Client-side triggers that plug into the weekly advance flow.
// Covers assassination attempts, scandal investigations, and legacy scoring.

import { supabase } from "@/integrations/supabase/client";

// ---------- Assassination ----------

export type AssassinationOutcome = "foiled" | "wounded" | "killed";

export interface AssassinationRoll {
  triggered: boolean;
  outcome?: AssassinationOutcome;
  attacker: string;
  motive: string;
  location: string;
  detail_level: number; // 0-100 security level in play
}

const ATTACKERS = [
  { who: "a lone gunman with a homemade rifle", motive: "personal grievance" },
  { who: "a fringe militia cell", motive: "revenge for a domestic crackdown" },
  { who: "a foreign intelligence asset", motive: "geopolitical retaliation" },
  { who: "a radicalized former staffer", motive: "ideological betrayal claim" },
  { who: "a bomb-laden drone", motive: "cartel/terrorist strike" },
  { who: "a knife-wielding zealot", motive: "religious fanaticism" },
];
const LOCATIONS = ["a Pennsylvania rally", "the South Lawn", "a motorcade stop", "a Rose Garden press event", "the airport tarmac", "a fundraiser dinner"];
const UK_LOCATIONS = ["a Manchester town-hall event", "Downing Street's front door", "a Commons doorstep", "a rain-soaked Blackpool rally", "a Northern Ireland walkabout", "a party conference floor"];

/** Weekly roll. Higher risk when unpopular, unrest is high, or the regime
 *  is authoritarian / on an ideology extreme. Cooldown enforced afterward. */
export function rollAssassination(campaign: any): AssassinationRoll {
  const s = campaign.stats || {};
  const week = campaign.current_week || 1;
  const lastAt = s.last_assassination_week ?? -50;
  const cooldown = week - lastAt < 20;
  const detail = clamp(s.security_detail ?? 55, 0, 100);
  const approval = campaign.approval || 50;
  const unrest = s.unrest ?? 25;
  const ideologyExt = Math.abs(s.ideology_lean ?? 0);
  const regime = String(s.regime || "democracy");
  // Base weekly probability in %:
  let p = 0.35; // ~1 attempt per ~285 wk baseline
  if (approval < 35) p += 0.5;
  if (approval < 20) p += 0.7;
  if (unrest > 55) p += 0.6;
  if (unrest > 75) p += 0.8;
  if (ideologyExt > 60) p += 0.5;
  if (regime !== "democracy") p += 1.2;
  if (cooldown) p *= 0.15;
  const triggered = Math.random() * 100 < p;
  if (!triggered) {
    return { triggered: false, attacker: "", motive: "", location: "", detail_level: detail };
  }
  const uk = campaign.country === "UK";
  const a = ATTACKERS[Math.floor(Math.random() * ATTACKERS.length)];
  const loc = (uk ? UK_LOCATIONS : LOCATIONS)[Math.floor(Math.random() * LOCATIONS.length)];
  // Success curve: baseline 25% killed / 30% wounded / 45% foiled at detail=50.
  // Every +10 detail shifts 4pp toward foiled from killed.
  const shift = (detail - 50) / 10 * 4;
  const pKilled = clamp(25 - shift, 3, 55);
  const pWounded = 30;
  const roll = Math.random() * 100;
  const outcome: AssassinationOutcome =
    roll < pKilled ? "killed" : roll < pKilled + pWounded ? "wounded" : "foiled";
  return { triggered: true, outcome, attacker: a.who, motive: a.motive, location: loc, detail_level: detail };
}

// ---------- Scandals ----------

export interface ScandalTrigger {
  triggered: boolean;
  meter: number;
  headline: string;
  kind: string;
}

const SCANDAL_KINDS = [
  { k: "financial", h: "SEALED WIRE: private accounts linked to a shell company in the Caymans" },
  { k: "affair", h: "TABLOID BOMB: alleged affair with a senior staffer surfaces" },
  { k: "corruption", h: "IG REPORT: contracts steered to a family friend's firm" },
  { k: "cover_up", h: "LEAK: aides accused of shredding documents during audit" },
  { k: "abuse_of_power", h: "TRANSCRIPTS: pressured DOJ to drop a friend's case" },
  { k: "lying", h: "PERJURY QUESTION: statements to Congress contradict internal emails" },
];

export function rollScandal(campaign: any, decisionsThisWeek: number, addressesThisWeek: number): ScandalTrigger {
  const s = campaign.stats || {};
  const week = campaign.current_week || 1;
  let meter = clamp(s.scandal_meter ?? 0, 0, 100);
  const ideologyExt = Math.abs(s.ideology_lean ?? 0);
  const regime = String(s.regime || "democracy");
  const approval = campaign.approval || 50;
  // Passive drift up. Faster if concentrating power or acting shady.
  meter += 0.6 + Math.random() * 1.4;
  if (ideologyExt > 40) meter += 0.5;
  if (regime !== "democracy") meter += 2;
  if (approval < 35) meter += 0.7; // hostile press digs harder
  if (decisionsThisWeek > 3) meter += 0.4;
  // Occasional random spike (an aide talks to a reporter).
  if (Math.random() < 0.08) meter += 4 + Math.random() * 6;
  const lastScandal = s.last_scandal_week ?? -30;
  const cooldown = week - lastScandal < 12;
  const trip = meter >= 75 && !cooldown;
  meter = clamp(meter, 0, 100);
  if (!trip) return { triggered: false, meter, headline: "", kind: "" };
  const pick = SCANDAL_KINDS[Math.floor(Math.random() * SCANDAL_KINDS.length)];
  return { triggered: true, meter, headline: pick.h, kind: pick.k };
}

// ---------- Legacy score ----------

export interface LegacyScore {
  total: number; // 0-100
  grade: string;
  bucket: string;
  breakdown: { label: string; value: number; max: number; note: string }[];
  ranking: string; // vs history
  quote: string;
}

export function computeLegacyScore(campaign: any): LegacyScore {
  const s = campaign.stats || {};
  const approval = campaign.approval ?? 50;
  const gdpGrowth = s.gdp_growth ?? 2;
  const unemployment = s.unemployment ?? 5;
  const inflation = s.inflation ?? 3;
  const debt = s.national_debt_trillion ?? 34;
  const democracy = s.democracy_health ?? 90;
  const conflicts = (campaign.active_events || []).length;
  const scandals = s.scandal_meter ?? 0;
  const assassinationSurvivor = (s.assassination_attempts ?? 0) > 0;

  const econ = clamp(50 + (gdpGrowth - 2) * 8 - (unemployment - 5) * 4 - (inflation - 3) * 3, 0, 100);
  const peace = clamp(90 - conflicts * 12, 0, 100);
  const dem = clamp(democracy, 0, 100);
  const clean = clamp(100 - scandals, 0, 100);
  const publicSupport = clamp(approval, 0, 100);
  const fiscal = clamp(100 - Math.max(0, (debt - 30) * 1.2), 0, 100);

  const w = { econ: 20, peace: 15, dem: 15, clean: 15, publicSupport: 20, fiscal: 15 };
  const total = Math.round(
    (econ * w.econ + peace * w.peace + dem * w.dem + clean * w.clean + publicSupport * w.publicSupport + fiscal * w.fiscal) / 100
  );

  const grade = total >= 88 ? "A+" : total >= 80 ? "A" : total >= 72 ? "B+" : total >= 64 ? "B" : total >= 55 ? "C+" : total >= 45 ? "C" : total >= 35 ? "D" : "F";
  const bucket =
    total >= 85 ? "Near-Great" :
    total >= 72 ? "Above Average" :
    total >= 55 ? "Average" :
    total >= 40 ? "Below Average" : "Failure";

  const historical = campaign.country === "UK"
    ? [{ n: "Churchill", s: 88 }, { n: "Attlee", s: 82 }, { n: "Blair", s: 68 }, { n: "Thatcher", s: 73 }, { n: "Cameron", s: 55 }, { n: "Truss", s: 22 }]
    : [{ n: "Lincoln", s: 95 }, { n: "FDR", s: 93 }, { n: "Washington", s: 91 }, { n: "Reagan", s: 80 }, { n: "Obama", s: 72 }, { n: "Truman", s: 74 }, { n: "Carter", s: 52 }, { n: "Nixon", s: 38 }, { n: "Buchanan", s: 15 }];
  const closest = historical.reduce((a, b) => Math.abs(b.s - total) < Math.abs(a.s - total) ? b : a);
  const ranking = `Historians rank you closest to ${closest.n} (${closest.s})`;

  const quote =
    total >= 85 ? "\"They will teach this chapter in schools.\"" :
    total >= 65 ? "\"A steady hand on the wheel — not perfect, but respected.\"" :
    total >= 45 ? "\"A middling term; the country moved on without much to celebrate.\"" :
    "\"History was not kind. The Republic endured, but barely.\"";

  return {
    total, grade, bucket,
    breakdown: [
      { label: "Economy", value: Math.round(econ), max: 100, note: `${gdpGrowth.toFixed(1)}% growth · ${unemployment.toFixed(1)}% unemp · ${inflation.toFixed(1)}% inflation` },
      { label: "Peace & Security", value: Math.round(peace), max: 100, note: `${conflicts} active crises${assassinationSurvivor ? " · survived an attempt on your life" : ""}` },
      { label: "Democratic Health", value: Math.round(dem), max: 100, note: `${Math.round(dem)}/100 institutional integrity` },
      { label: "Integrity", value: Math.round(clean), max: 100, note: `Scandal meter ${Math.round(scandals)}/100` },
      { label: "Public Trust", value: Math.round(publicSupport), max: 100, note: `${Math.round(approval)}% final approval` },
      { label: "Fiscal", value: Math.round(fiscal), max: 100, note: `$${debt.toFixed(1)}T national debt` },
    ],
    ranking,
    quote,
  };
}

// ---------- helpers / persistence ----------

function clamp(n: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, n)); }

export async function persistStats(campaignId: string, statsPatch: Record<string, any>, extra?: Record<string, any>) {
  const { data: c } = await supabase.from("campaigns").select("stats").eq("id", campaignId).maybeSingle();
  const prev = (c?.stats && typeof c.stats === "object" && !Array.isArray(c.stats)) ? (c.stats as Record<string, any>) : {};
  const merged = { ...prev, ...statsPatch };
  const upd: any = { stats: merged, ...(extra || {}) };
  await supabase.from("campaigns").update(upd).eq("id", campaignId);
}
