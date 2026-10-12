// Natural disasters mod: deterministic, season-aware events with player response options.
// Pure logic — persisted in campaign.mods.disasters; outcomes are applied before the AI writes the week.
import { roll } from "@/lib/spaceProgram";
import { inGameDate } from "@/lib/turns";

export type DisasterKind = "hurricane" | "earthquake" | "wildfire" | "tornado" | "flood" | "blizzard" | "storm" | "heatwave";
export type ResponseKey = "declare" | "guard" | "visit" | "supplemental";
export type Disaster = {
  id: string; kind: DisasterKind; place: string; severity: 1 | 2 | 3 | 4;
  started: number; duration: number; responses: ResponseKey[];
  supplemental?: "granted" | "denied";
  resolved_week?: number; deaths?: number; damage_b?: number;
};
export type DisasterLog = { week: number; text: string; tone: "good" | "bad" | "neutral" };
export type DisasterState = { active: Disaster[]; history: Disaster[]; log: DisasterLog[]; last_week?: number };
export const MAX_CONCURRENT = 2;
export const initialDisasters = (): DisasterState => ({ active: [], history: [], log: [] });

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Months (0-11) in which each kind can strike. */
const SEASON: Record<DisasterKind, number[]> = {
  hurricane: [5, 6, 7, 8, 9, 10], earthquake: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], wildfire: [6, 7, 8, 9],
  tornado: [2, 3, 4, 5], flood: [2, 3, 4, 5, 9, 10], blizzard: [11, 0, 1, 2], storm: [9, 10, 11, 0, 1, 2], heatwave: [5, 6, 7],
};
const WEIGHT: Record<DisasterKind, number> = { hurricane: 3, earthquake: 1, wildfire: 3, tornado: 3, flood: 3, blizzard: 2, storm: 3, heatwave: 2 };
const US_KINDS: DisasterKind[] = ["hurricane", "earthquake", "wildfire", "tornado", "flood", "blizzard"];
const UK_KINDS: DisasterKind[] = ["flood", "storm", "heatwave", "wildfire"];
const US_PLACES: Record<DisasterKind, string[]> = {
  hurricane: ["Florida", "Louisiana", "Texas", "North Carolina", "South Carolina", "Mississippi"],
  earthquake: ["California", "Alaska", "Washington", "Oregon", "Missouri"],
  wildfire: ["California", "Oregon", "Colorado", "Montana", "Arizona"],
  tornado: ["Oklahoma", "Kansas", "Alabama", "Missouri", "Nebraska", "Tennessee"],
  flood: ["Iowa", "Mississippi", "Ohio", "Pennsylvania", "Kentucky", "Vermont"],
  blizzard: ["New York", "Minnesota", "Michigan", "Wyoming", "Maine"],
  storm: [], heatwave: [],
};
const UK_PLACES = ["Yorkshire", "Cumbria", "Somerset", "Kent", "Wales", "Scotland", "Northern Ireland", "the Thames Valley"];

export const KIND_LABEL: Record<DisasterKind, string> = {
  hurricane: "Hurricane", earthquake: "Earthquake", wildfire: "Wildfire", tornado: "Tornado outbreak", flood: "Flooding",
  blizzard: "Blizzard", storm: "Severe storm", heatwave: "Heatwave",
};
export const SEVERITY_LABEL = ["", "Minor", "Serious", "Major", "Catastrophic"];

export const agencyName = (year: number, country = "US") => country === "UK" ? "the Civil Contingencies Secretariat" : year >= 1979 ? "FEMA" : year >= 1950 ? "the federal civil-defense office" : "the Red Cross and the War Department";
export const guardName = (country = "US") => country === "UK" ? "the Army" : "the National Guard";

const monthOf = (startYear: number, week: number) => MONTHS.indexOf(inGameDate(startYear, week).month);
/** 1944 -> 0.2 of modern costs, 2026 -> 1.0. */
const eraScale = (year: number) => 0.2 + 0.8 * Math.max(0, Math.min(1, (year - 1944) / 82));
const BASE_DEATHS = [2, 15, 90, 600];
const BASE_DAMAGE_B = [0.5, 3, 15, 60];

export const projectedDeaths = (d: Disaster) => Math.round(BASE_DEATHS[d.severity - 1] * (1 + roll(`${d.id}:deaths`) * 0.5) * (d.responses.includes("declare") ? 0.85 : 1) * (d.responses.includes("guard") ? 0.7 : 1));
export const damageFor = (d: Disaster, year: number) => Math.round(BASE_DAMAGE_B[d.severity - 1] * eraScale(year) * (0.8 + roll(`${d.id}:dmg`) * 0.5) * 10) / 10;

export type ResponseDef = { key: ResponseKey; label: string; desc: string; minSeverity: 1 | 2 | 3 | 4 };
export const RESPONSES: ResponseDef[] = [
  { key: "declare", label: "Declare a major disaster", desc: "Unlocks federal aid and speeds recovery. Costs a share of the damage bill.", minSeverity: 2 },
  { key: "guard", label: "Deploy troops to help", desc: "Evacuations and rescue. Lowers the death toll.", minSeverity: 2 },
  { key: "visit", label: "Visit the affected area", desc: "Shows leadership if help is already moving; looks hollow if it is not.", minSeverity: 2 },
  { key: "supplemental", label: "Ask Congress for emergency funds", desc: "Requires a disaster declaration. Passage depends on Senate support.", minSeverity: 3 },
];

export function responseIssue(d: Disaster, key: ResponseKey): string | undefined {
  const def = RESPONSES.find(r => r.key === key);
  if (!def) return "Unknown response.";
  if (d.resolved_week !== undefined) return "This disaster is over.";
  if (d.severity < def.minSeverity) return "The scale of this disaster does not justify that step.";
  if (d.responses.includes(key)) return "Already ordered.";
  if (key === "supplemental" && !d.responses.includes("declare")) return "Declare a major disaster first.";
  return undefined;
}

export type ResponseOutcome = { state: DisasterState; approvalDelta: number; debtDeltaB: number; message: string } | { error: string };
export function applyResponse(s: DisasterState, id: string, key: ResponseKey, week: number, ctx: { senateSupport: number; year: number }): ResponseOutcome {
  const idx = s.active.findIndex(d => d.id === id);
  if (idx < 0) return { error: "That disaster is no longer active." };
  const d = { ...s.active[idx], responses: [...s.active[idx].responses] };
  const issue = responseIssue(d, key);
  if (issue) return { error: issue };
  const damage = damageFor(d, ctx.year);
  let approvalDelta = 0, debtDeltaB = 0, message = "", tone: DisasterLog["tone"] = "good";
  if (key === "declare") { approvalDelta = 0.4 * d.severity; debtDeltaB = Math.round(damage * 0.15 * 10) / 10; message = `Major disaster declared for ${d.place}; federal aid is flowing.`; }
  else if (key === "guard") { approvalDelta = 0.3 * d.severity; debtDeltaB = Math.round(damage * 0.03 * 10) / 10; message = `Troops deployed to ${d.place} for rescue and evacuation.`; }
  else if (key === "visit") {
    const helped = d.responses.includes("declare") || d.responses.includes("guard");
    approvalDelta = helped ? 1.5 : -1; tone = helped ? "good" : "bad";
    message = helped ? `The visit to ${d.place} was well received; help was already on the ground.` : `Critics say the visit to ${d.place} was a photo op, with no aid yet announced.`;
  } else {
    const p = Math.max(0.15, Math.min(0.9, 0.25 + ctx.senateSupport / 100 * 0.6));
    const ok = roll(`${d.id}:supp`) < p;
    d.supplemental = ok ? "granted" : "denied";
    if (ok) { debtDeltaB = Math.round(damage * 0.5 * 10) / 10; approvalDelta = 0.5; message = `Congress approved emergency recovery funds for ${d.place}.`; }
    else { approvalDelta = -0.5; tone = "bad"; message = `Congress stalled on emergency funds for ${d.place}.`; }
  }
  d.responses.push(key);
  const active = s.active.slice(); active[idx] = d;
  return { state: { ...s, active, log: [{ week, text: message, tone }, ...s.log].slice(0, 60) }, approvalDelta, debtDeltaB, message };
}

export type DisasterTurnOutcome = { state: DisasterState; approvalDelta: number; events: DisasterLog[] };

/** Advance by `weeks` game weeks from `fromWeek`: new disasters may strike; active ones run their course. */
export function resolveDisasterTurn(input: DisasterState, fromWeek: number, weeks: number, o: { seed: string; startYear: number; country?: string }): DisasterTurnOutcome {
  const s: DisasterState = JSON.parse(JSON.stringify(input));
  const events: DisasterLog[] = []; let approvalDelta = 0;
  const kinds = o.country === "UK" ? UK_KINDS : US_KINDS;
  for (let week = Math.max(fromWeek + 1, (s.last_week ?? fromWeek) + 1); week <= fromWeek + weeks; week++) {
    const year = inGameDate(o.startYear, week).year;
    // Active disasters: weekly criticism for a slow response, then resolution.
    for (const d of s.active) {
      if (d.severity >= 2 && week - d.started >= 2 && !d.responses.includes("declare") && !d.responses.includes("guard")) {
        approvalDelta -= 0.4; 
      }
      if (week - d.started >= d.duration) {
        d.resolved_week = week; d.deaths = projectedDeaths(d); d.damage_b = damageFor(d, year);
        const handled = d.responses.length;
        const delta = -d.severity * 0.5 + (d.responses.includes("declare") ? d.severity * 0.8 : 0) + (d.responses.includes("guard") ? d.severity * 0.3 : 0) + (d.supplemental === "granted" ? d.severity * 0.6 : 0) - (d.supplemental === "denied" ? 0.5 : 0);
        approvalDelta += delta;
        events.push({ week, tone: delta >= 0 ? "good" : "bad", text: `${KIND_LABEL[d.kind]} in ${d.place} has ended: about ${d.deaths} dead, roughly $${d.damage_b}B in damage. ${handled ? `The federal response is judged ${delta >= 0 ? "adequate" : "slow"}.` : "No federal response was ordered."}` });
      }
    }
    s.history = [...s.active.filter(d => d.resolved_week !== undefined), ...s.history].slice(0, 30);
    s.active = s.active.filter(d => d.resolved_week === undefined);
    // New disaster?
    const month = monthOf(o.startYear, week);
    if (s.active.length < MAX_CONCURRENT && roll(`${o.seed}:dis:${week}`) < 0.07) {
      const eligible = kinds.filter(k => SEASON[k].includes(month));
      const total = eligible.reduce((n, k) => n + WEIGHT[k], 0);
      if (total > 0) {
        let r = roll(`${o.seed}:kind:${week}`) * total; let kind = eligible[0];
        for (const k of eligible) { r -= WEIGHT[k]; if (r < 0) { kind = k; break; } }
        const places = o.country === "UK" ? UK_PLACES : US_PLACES[kind];
        const place = places[Math.floor(roll(`${o.seed}:place:${week}`) * places.length)];
        const sr = roll(`${o.seed}:sev:${week}`);
        const severity = (sr < 0.45 ? 1 : sr < 0.78 ? 2 : sr < 0.95 ? 3 : 4) as 1 | 2 | 3 | 4;
        const d: Disaster = { id: `${o.seed}-${week}-${kind}`, kind, place, severity, started: week, duration: 2 + severity * 2, responses: [] };
        s.active.push(d);
        events.push({ week, tone: "bad", text: `${SEVERITY_LABEL[severity]} ${KIND_LABEL[kind].toLowerCase()} strikes ${place}.${severity >= 2 ? " Governors are asking what the White House will do." : ""}` });
      }
    }
  }
  s.last_week = Math.max(s.last_week ?? 0, fromWeek + weeks);
  s.log = [...events.slice().reverse(), ...s.log].slice(0, 60);
  return { state: s, approvalDelta, events };
}

export function disasterContext(s: DisasterState | null | undefined, year: number, country = "US") {
  if (!s) return undefined;
  const act = s.active.map(d => `${SEVERITY_LABEL[d.severity]} ${d.kind} in ${d.place} (began week ${d.started}; responses: ${d.responses.join(", ") || "none"})`).join("; ") || "none";
  const recent = s.history.slice(0, 2).map(d => `${d.kind} in ${d.place}: ${d.deaths} dead, $${d.damage_b}B damage`).join("; ") || "none";
  return `NATURAL DISASTERS (already applied; use these exact facts, do not invent extra disasters or different death tolls): active: ${act}. Recently ended: ${recent}. Responsible agency: ${agencyName(year, country)}.`;
}
