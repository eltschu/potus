// Spy & Intelligence mod. Pure logic — persisted in campaign.mods.intel.
import { roll } from "@/lib/spaceProgram";

export type OpDef = { key: string; label: string; desc: string; weeks: number; success: number; exposure: number; win: number; minYear?: number };
export const OPS: OpDef[] = [
  { key: "surveillance", label: "Signals surveillance", desc: "Tap a rival government's communications.", weeks: 4, success: 0.8, exposure: 0.1, win: 1 },
  { key: "defector", label: "Extract a defector", desc: "Smuggle out a scientist or officer with secrets.", weeks: 6, success: 0.6, exposure: 0.2, win: 2 },
  { key: "sabotage", label: "Sabotage a weapons program", desc: "Disrupt an enemy's nuclear or missile work.", weeks: 10, success: 0.5, exposure: 0.3, win: 3 },
  { key: "propaganda", label: "Covert propaganda", desc: "Fund friendly media and opposition voices abroad.", weeks: 8, success: 0.7, exposure: 0.25, win: 1 },
  { key: "cyber", label: "Cyber operation", desc: "Break into an adversary's networks.", weeks: 5, success: 0.65, exposure: 0.2, win: 2, minYear: 1995 },
  { key: "coup", label: "Back a coup", desc: "Help topple a hostile regime. High reward, high blowback.", weeks: 16, success: 0.4, exposure: 0.55, win: 4 },
];

export type Op = { id: string; key: string; target: string; started: number; status: "active" | "success" | "failed"; exposed?: boolean; resolved_week?: number };
export type IntelLog = { week: number; text: string; tone: "good" | "bad" | "neutral" };
export type IntelState = { ops: Op[]; mole_suspected?: boolean; log: IntelLog[]; last_week?: number };

export const initialIntel = (): IntelState => ({ ops: [], log: [] });
export const opDef = (k: string) => OPS.find(o => o.key === k);

export type IntelOutcome = { state: IntelState; approvalDelta: number; events: IntelLog[] };

export function resolveIntelTurn(input: IntelState, fromWeek: number, weeks: number): IntelOutcome {
  const s: IntelState = JSON.parse(JSON.stringify(input));
  const week = fromWeek + weeks;
  const events: IntelLog[] = [];
  let approvalDelta = 0;

  for (const op of s.ops) {
    const d = opDef(op.key); if (!d) continue;
    if (op.status === "active" && week - op.started >= d.weeks) {
      op.resolved_week = week;
      op.status = roll(`${op.id}:ok`) < d.success * (s.mole_suspected ? 0.7 : 1) ? "success" : "failed";
      events.push(op.status === "success"
        ? { week, tone: "good", text: `${d.label} against ${op.target} succeeded (classified).` }
        : { week, tone: "bad", text: `${d.label} against ${op.target} failed. Assets were lost.` });
    }
    // Finished ops can leak to the press for about a year afterwards.
    if (op.status !== "active" && !op.exposed && op.resolved_week && week - op.resolved_week < 52) {
      const p = d.exposure * (op.status === "failed" ? 1.5 : 1) * weeks / 26;
      if (roll(`${op.id}:leak:${fromWeek}`) < p) {
        op.exposed = true;
        approvalDelta -= d.win + 1;
        events.push({ week, tone: "bad", text: `LEAK: the press exposes the covert ${d.label.toLowerCase()} against ${op.target}. Congress demands hearings.` });
      }
    }
  }
  if (!s.mole_suspected && roll(`mole:${fromWeek}`) < 0.01 * weeks) {
    s.mole_suspected = true;
    events.push({ week, tone: "bad", text: "Counterintelligence suspects a mole inside the agency. Operations are compromised until a mole hunt is run." });
  }
  s.last_week = week;
  s.log = [...events, ...s.log].slice(0, 30);
  return { state: s, approvalDelta, events };
}

export function intelContext(s: IntelState | null | undefined) {
  if (!s) return undefined;
  const active = s.ops.filter(o => o.status === "active");
  return `INTELLIGENCE (already applied; report these facts, do not invent different outcomes): active covert ops: ${active.map(o => `${opDef(o.key)?.label} vs ${o.target}`).join("; ") || "none"}. Mole suspected: ${s.mole_suspected ? "yes" : "no"}. Recent: ${s.log.slice(0, 3).map(l => l.text).join(" | ") || "none"}. Exposed operations should drive press coverage and foreign reactions.`;
}
