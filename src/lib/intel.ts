// Intelligence is deterministic campaign logic; assessments are evidence, not omniscient facts.
import { roll } from "@/lib/spaceProgram";

export type OpDef = { key: string; label: string; desc: string; weeks: number; success: number; exposure: number; win: number; minYear?: number; teams: number; category: "collection" | "covert"; discipline: string; result: string };
export const OPS: OpDef[] = [
  { key: "open_source", label: "Open-source assessment", desc: "Compare public reporting, trade records and official statements. Limited access to secret intentions.", weeks: 2, success: 0.9, exposure: 0, win: 0, teams: 1, category: "collection", discipline: "OSINT", result: "Public reporting has been cross-checked; hidden intent remains unverified." },
  { key: "surveillance", label: "Signals collection", desc: "Task collection against foreign government communications. Encryption and deception can limit access.", weeks: 4, success: 0.75, exposure: 0.12, win: 1, teams: 2, category: "collection", discipline: "SIGINT", result: "Intercept reporting adds indicators of government activity; attribution and intent remain uncertain." },
  { key: "human", label: "Develop human sources", desc: "Recruit and validate sources with access. A slow investment, vulnerable to deception and counterintelligence.", weeks: 12, success: 0.6, exposure: 0.18, win: 1, teams: 2, category: "collection", discipline: "HUMINT", result: "Source reporting is available; access has been checked but individual claims are not independently proven." },
  { key: "imagery", label: "Imagery reconnaissance", desc: "Analyze satellite coverage of installations and activity. Imagery cannot establish political intent.", weeks: 3, success: 0.8, exposure: 0.04, win: 1, minYear: 1960, teams: 1, category: "collection", discipline: "IMINT", result: "Imagery has been assessed for physical activity; no inference of intent is confirmed." },
  { key: "defector", label: "Defector extraction", desc: "Arrange an extraction and debriefing. Protecting the source comes before exploiting unverified claims.", weeks: 6, success: 0.6, exposure: 0.2, win: 2, teams: 2, category: "collection", discipline: "HUMINT", result: "A defector has reached safety and entered debriefing; their claims still require corroboration." },
  { key: "sabotage", label: "Disrupt a weapons program", desc: "Authorize a limited covert disruption. Effects may be temporary; exposure risks retaliation and hearings.", weeks: 10, success: 0.5, exposure: 0.35, win: 3, teams: 3, category: "covert", discipline: "Covert action", result: "Initial reporting suggests a temporary disruption, not the destruction of the target program." },
  { key: "propaganda", label: "Covert influence campaign", desc: "Support foreign media and political networks. Influence is uncertain and does not guarantee electoral change.", weeks: 8, success: 0.65, exposure: 0.3, win: 2, teams: 2, category: "covert", discipline: "Covert action", result: "Supported channels have expanded their reach; a change in public opinion or leadership is not established." },
  { key: "cyber", label: "Cyber access operation", desc: "Seek foreign network access for intelligence. Access is fragile and does not imply control of infrastructure.", weeks: 5, success: 0.65, exposure: 0.2, win: 2, minYear: 1995, teams: 2, category: "collection", discipline: "Cyber", result: "Limited network access has been obtained; its scope and durability remain uncertain." },
  { key: "coup", label: "Support a regime-change network", desc: "A high-risk covert finding supporting opposition contacts. No guaranteed coup or control over a successor government.", weeks: 16, success: 0.35, exposure: 0.6, win: 4, teams: 4, category: "covert", discipline: "Covert action", result: "Opposition contacts have received support. No regime change has been confirmed; escalation remains a serious risk." },
];
export type Op = { id: string; key: string; target: string; started: number; status: "active" | "success" | "failed" | "cancelled"; exposed?: boolean; resolved_week?: number; finding?: string; objective?: string; confidence?: "low" | "moderate"; reported?: boolean };
export type IntelLog = { week: number; text: string; tone: "good" | "bad" | "neutral" };
export type IntelReport = { id: string; target: string; week: number; discipline: string; confidence: "low" | "moderate"; text: string };
export type IntelState = { ops: Op[]; mole_suspected?: boolean; log: IntelLog[]; last_week?: number; reports?: IntelReport[]; investigation?: { started: number }; oversight?: number };
export const TEAM_CAPACITY = 6;
export const initialIntel = (): IntelState => ({ ops: [], log: [], reports: [], oversight: 0 });
export const opDef = (key: string) => OPS.find(o => o.key === key);
export const assignedTeams = (s: IntelState) => s.ops.filter(o => o.status === "active").reduce((n, o) => n + (opDef(o.key)?.teams ?? 1), s.investigation ? 2 : 0);
export function authorizationIssue(s: IntelState, key: string, target: string, year: number, selfCountry: string, finding = "", objective = "") {
  const d = opDef(key);
  if (!d) return "Unknown mission.";
  if (!target.trim() || target.toLowerCase() === selfCountry.toLowerCase()) return "Foreign missions require a foreign target.";
  if (year < (d.minYear ?? 0)) return "This capability is not available in this era.";
  if (s.ops.some(o => o.status === "active" && o.key === key && o.target === target)) return "This mission is already active in this country.";
  if (assignedTeams(s) + d.teams > TEAM_CAPACITY) return "Insufficient unassigned teams.";
  if (objective.trim().length < 12) return "Enter a substantive intelligence objective (at least 12 characters).";
  if (d.category === "covert" && finding.trim().length < 30) return "A written executive finding is required (at least 30 characters).";
  return undefined;
}
export type IntelOutcome = { state: IntelState; approvalDelta: number; events: IntelLog[] };
export function resolveIntelTurn(input: IntelState, fromWeek: number, weeks: number): IntelOutcome {
  const s: IntelState = JSON.parse(JSON.stringify(input));
  const end = fromWeek + weeks;
  const events: IntelLog[] = [];
  let approvalDelta = 0;
  // Resolve each elapsed week, so monthly turns preserve collection and leak checks.
  for (let week = Math.max(fromWeek + 1, (s.last_week ?? fromWeek) + 1); week <= end; week++) {
    if (s.investigation && week - s.investigation.started >= 4) {
      const compromised = !!s.mole_suspected;
      s.mole_suspected = false;
      s.investigation = undefined;
      events.push({ week, tone: "neutral", text: compromised ? "Security review contained a suspected compromise. Access was revoked and sources revalidated; no public attribution is confirmed." : "Security review completed. No substantiated compromise was found." });
    }
    for (const op of s.ops) {
      const d = opDef(op.key); if (!d || op.status === "cancelled") continue;
      if (op.status === "active" && week - op.started >= d.weeks) {
        op.resolved_week = week;
        op.status = roll(`${op.id}:ok`) < d.success * (s.mole_suspected ? 0.7 : 1) ? "success" : "failed";
        op.confidence = op.status === "success" ? "moderate" : "low";
        const text = op.status === "success" ? d.result : "Collection or access objectives were not met. No reliable conclusion can be drawn; review source protection before retasking.";
        s.reports = [{ id: op.id, target: op.target, week, discipline: d.discipline, confidence: op.confidence, text }, ...(s.reports ?? [])].slice(0, 100);
        op.reported = true;
        events.push({ week, tone: op.status === "success" ? "good" : "neutral", text: `${d.label} · ${op.target}: ${text} [CLASSIFIED]` });
      }
      if (op.status !== "active" && !op.exposed && op.resolved_week !== undefined && week - op.resolved_week < 52) {
        const p = d.exposure * (op.status === "failed" ? 1.5 : 1) / 26;
        if (roll(`${op.id}:leak:${week}`) < p) {
          op.exposed = true;
          approvalDelta -= d.win + 1;
          s.oversight = (s.oversight ?? 0) + 1;
          events.push({ week, tone: "bad", text: `PUBLIC EXPOSURE: ${d.label} in ${op.target}. Legislative oversight opens an inquiry; diplomatic retaliation is possible, not yet confirmed.` });
        }
      }
    }
    if (!s.mole_suspected && !s.investigation && roll(`mole:${week}:${s.ops.map(o => o.id).join("|")}`) < 0.01) {
      s.mole_suspected = true;
      events.push({ week, tone: "bad", text: "Counterintelligence flagged a possible source compromise. This is a suspicion, not proof of a mole; sensitive access may be unreliable." });
    }
  }
  s.last_week = Math.max(s.last_week ?? 0, end);
  s.log = [...events.reverse(), ...s.log].slice(0, 100);
  return { state: s, approvalDelta, events };
}
export function intelContext(s: IntelState | null | undefined) {
  if (!s) return undefined;
  return `INTELLIGENCE (already applied; never invent a regime change, destroyed program, arrests or exact enemy strength): ${s.ops.filter(o => o.status === "active").map(o => `${opDef(o.key)?.label} in ${o.target}; objective: ${o.objective || "legacy task"}`).join("; ") || "no active missions"}. Possible compromise: ${s.mole_suspected ? "yes, unconfirmed" : "none reported"}. Security review: ${s.investigation ? "ongoing" : "none"}. Recent record: ${s.log.slice(0, 5).map(l => l.text).join(" | ") || "none"}. Classified successes are NOT public news and grant no automatic approval. Only publicly exposed activities may drive press coverage or possible foreign reactions; do not treat possible retaliation as already executed.`;
}
