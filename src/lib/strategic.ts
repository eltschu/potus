// Strategic Mode: region-level war board. Pure logic — persisted in campaign.mods.strategic[conflictId].
import { roll } from "@/lib/spaceProgram";

export type Units = { troops?: number; tanks?: number; aircraft?: number; ships?: number; submarines?: number };
export type GroupKind = "army" | "armor" | "air_wing" | "strike_group" | "sub_group";
export type Group = { id: string; name: string; kind: GroupKind; units: Units; region: string | null };
export type OpType = "assault" | "air_campaign" | "naval_strike" | "airborne" | "hold";
export type StratOp = { id: string; group_id: string; region: string; type: OpType; week: number };
export type Region = { control: "enemy" | "us" | "contested"; strength: number; capital?: boolean };
export type StratLog = { week: number; text: string; tone: "good" | "bad" | "neutral" };
export type Theater = { regions: Record<string, Region>; groups: Group[]; ops: StratOp[]; log: StratLog[]; last_week?: number };

export const GROUP_KINDS: { kind: GroupKind; label: string; slots: (keyof Units)[] }[] = [
  { kind: "army", label: "Infantry corps", slots: ["troops"] },
  { kind: "armor", label: "Armored division", slots: ["troops", "tanks"] },
  { kind: "air_wing", label: "Air wing", slots: ["aircraft"] },
  { kind: "strike_group", label: "Carrier strike group", slots: ["ships", "aircraft"] },
  { kind: "sub_group", label: "Submarine flotilla", slots: ["submarines"] },
];

export const OP_TYPES: { type: OpType; label: string; desc: string }[] = [
  { type: "assault", label: "Ground assault", desc: "Take the region with ground forces." },
  { type: "air_campaign", label: "Air campaign", desc: "Degrade defenses from the air. Cannot capture." },
  { type: "naval_strike", label: "Naval strike", desc: "Bombard coastal targets from the sea. Cannot capture." },
  { type: "airborne", label: "Airborne drop", desc: "Seize a region behind the lines. Risky." },
  { type: "hold", label: "Hold & fortify", desc: "Defend a region you control." },
];

export function initialTheater(regionNames: string[], capitalRegion: string | null, seed: string): Theater {
  const regions: Record<string, Region> = {};
  for (const n of regionNames) {
    const cap = n === capitalRegion;
    regions[n] = { control: "enemy", strength: cap ? 85 : Math.round(30 + roll(`${seed}:${n}`) * 40), capital: cap || undefined };
  }
  return { regions, groups: [], ops: [], log: [] };
}

/** Units not yet assigned to any group, out of the theater deployment. */
export function unassigned(deployed: Units, groups: Group[]): Required<Units> {
  const out: Required<Units> = { troops: 0, tanks: 0, aircraft: 0, ships: 0, submarines: 0 };
  for (const k of Object.keys(out) as (keyof Units)[]) {
    out[k] = Math.max(0, Number(deployed[k] || 0) - groups.reduce((s, g) => s + Number(g.units[k] || 0), 0));
  }
  return out;
}

export function groupPower(g: Group, type: OpType): number {
  const u = g.units;
  const ground = (u.troops || 0) / 1000 + (u.tanks || 0) / 15;
  const air = (u.aircraft || 0) / 3;
  const sea = (u.ships || 0) * 1.5 + (u.submarines || 0);
  switch (type) {
    case "assault": return ground + air * 0.3;
    case "airborne": return ground * 0.7;
    case "air_campaign": return air * 1.5;
    case "naval_strike": return sea + air * 0.5;
    case "hold": return ground * 1.3 + air * 0.4;
  }
}

/** Which op types a group can legally run. */
export function allowedOps(g: Group): OpType[] {
  const u = g.units; const out: OpType[] = [];
  if ((u.troops || 0) > 0) out.push("assault", "hold", "airborne");
  if ((u.aircraft || 0) > 0) out.push("air_campaign");
  if ((u.ships || 0) + (u.submarines || 0) > 0) out.push("naval_strike");
  return out;
}

const scale = (u: Units, f: number): Units => Object.fromEntries(Object.entries(u).map(([k, v]) => [k, Math.max(0, Math.round(Number(v || 0) * f))]));

export type StratOutcome = { theater: Theater; events: StratLog[]; approvalDelta: number };

export function resolveTheaterTurn(input: Theater, week: number): StratOutcome {
  const t: Theater = JSON.parse(JSON.stringify(input));
  const events: StratLog[] = [];
  let approvalDelta = 0;
  for (const op of t.ops) {
    const g = t.groups.find(x => x.id === op.group_id); const r = t.regions[op.region];
    if (!g || !r) continue;
    const label = OP_TYPES.find(o => o.type === op.type)?.label || op.type;
    if (op.type === "hold") {
      if (r.control !== "enemy") { r.control = "us"; g.region = op.region; events.push({ week, tone: "neutral", text: `${g.name} fortifies ${op.region}.` }); }
      continue;
    }
    const power = groupPower(g, op.type) * (0.7 + roll(`${op.id}:roll`) * 0.6);
    const defense = r.strength / 2;
    const win = power > defense * (op.type === "airborne" ? 1.3 : 1);
    if (win) {
      r.strength = Math.max(0, Math.round(r.strength - Math.min(45, 15 + (power - defense) * 3)));
      const captures = op.type === "assault" || op.type === "airborne";
      if (captures && r.strength < 25) {
        r.control = "us"; g.region = op.region; approvalDelta += r.capital ? 4 : 1;
        events.push({ week, tone: "good", text: `${label}: ${g.name} captured ${op.region}${r.capital ? " — the enemy capital has fallen" : ""}.` });
      } else {
        if (captures) r.control = "contested";
        events.push({ week, tone: "good", text: `${label}: ${g.name} hit ${op.region}; enemy defenses down to ${r.strength}.` });
      }
      g.units = scale(g.units, 0.97);
    } else {
      g.units = scale(g.units, op.type === "airborne" ? 0.75 : 0.88);
      approvalDelta -= 1;
      events.push({ week, tone: "bad", text: `${label}: ${g.name} was repulsed at ${op.region} with heavy losses.` });
    }
  }
  // Enemy counterattacks a weakly held region now and then.
  for (const [name, r] of Object.entries(t.regions)) {
    if (r.control === "enemy") { r.strength = Math.min(100, r.strength + 2); continue; }
    const held = t.groups.some(g => g.region === name && groupPower(g, "hold") > 3);
    if (!held && roll(`${name}:counter:${week}`) < 0.25) {
      r.control = r.control === "us" ? "contested" : "enemy"; r.strength = Math.min(100, r.strength + 15);
      events.push({ week, tone: "bad", text: `Enemy counterattack in ${name}; the region is now ${r.control}.` });
    }
  }
  t.ops = []; t.last_week = week;
  t.log = [...events, ...t.log].slice(0, 40);
  return { theater: t, events, approvalDelta };
}

/** Units lost by formations between two snapshots of the same theater (never negative). */
export function theaterLosses(before: Theater, after: Theater): Required<Units> {
  const sum = (t: Theater, k: keyof Units) => t.groups.reduce((n, g) => n + Number(g.units[k] || 0), 0);
  const out: Required<Units> = { troops: 0, tanks: 0, aircraft: 0, ships: 0, submarines: 0 };
  for (const k of Object.keys(out) as (keyof Units)[]) out[k] = Math.max(0, sum(before, k) - sum(after, k));
  return out;
}

/** Apply map losses to a conflict's deployed forces and casualty count. About 1 in 6 lost troops are casualties; the rest are repulsed, withdrawn or replaced. */
export function applyTheaterLosses(deployed: any, casualties: number, loss: Required<Units>) {
  const d: any = { ...(deployed || {}) };
  d.troops = Math.max(0, Number(d.troops || 0) - loss.troops);
  d.tanks = Math.max(0, Number(d.tanks || 0) - loss.tanks);
  d.aircraft = Math.max(0, Number(d.aircraft || 0) - loss.aircraft);
  d.ships = Math.max(0, Number(d.ships || 0) - loss.ships - loss.submarines);
  return { us_deployed: d, us_casualties: Number(casualties || 0) + Math.round(loss.troops / 6) };
}

export function theaterContext(enemy: string, t: Theater | undefined) {
  if (!t) return undefined;
  const regs = Object.entries(t.regions);
  const ours = regs.filter(([, r]) => r.control === "us").map(([n]) => n);
  const cont = regs.filter(([, r]) => r.control === "contested").map(([n]) => n);
  return `STRATEGIC THEATER vs ${enemy} (already resolved this turn; describe these exact results): US controls ${ours.join(", ") || "no regions"}; contested: ${cont.join(", ") || "none"}; ${regs.length - ours.length - cont.length}/${regs.length} regions still enemy-held. Formations: ${t.groups.map(g => `${g.name} in ${g.region || "staging"}`).join("; ") || "none"}. Latest: ${t.log.slice(0, 4).map(l => l.text).join(" | ") || "none"}`;
}
