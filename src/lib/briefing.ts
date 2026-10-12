// Daily briefing: a one-page summary assembled only from saved campaign records (no AI call).
import { SEVERITY_LABEL, KIND_LABEL, type DisasterState } from "@/lib/disasters";
import { turnNoun } from "@/lib/turns";

export type BriefingItem = { text: string; tone: "alert" | "warn" | "info" | "good"; target?: BriefingTarget };
export type BriefingTarget = "inbox" | "situation" | "congress" | "sign" | "court" | "intel" | "disasters" | "stats" | "election";
export type BriefingSection = { key: "threats" | "decisions" | "changed"; title: string; items: BriefingItem[] };
export type BriefingInput = {
  campaign: any;
  queuedDecisions: number;
  unreadInbox: number;
  billsAwaitingSignature: number;
  conflicts: { enemy: string; status: string; escalation?: number | null }[];
  lastResult?: { week: number; summary?: string | null; headlines?: any; stat_deltas?: Record<string, any> | null } | null;
  electionOpen?: boolean;
};

const SEV_RANK: Record<string, number> = { crisis: 4, major: 3, moderate: 2, minor: 1 };
const LABEL: Record<string, string> = { gdp_growth: "Growth", unemployment: "Unemployment", inflation: "Inflation", national_debt_trillion: "Debt", consumer_confidence: "Confidence", market_index: "Markets", approval: "Approval" };
const LOWER_IS_BETTER = new Set(["unemployment", "inflation", "national_debt_trillion"]);

export function buildBriefing(i: BriefingInput): BriefingSection[] {
  const c = i.campaign; const mods = c.mods || {}; const stats = c.stats || {};
  const noun = turnNoun(c);
  const threats: BriefingItem[] = [];
  const events = [...(c.active_events || [])].sort((a: any, b: any) => (SEV_RANK[b.severity] ?? 0) - (SEV_RANK[a.severity] ?? 0));
  for (const e of events.slice(0, 4)) threats.push({ tone: (SEV_RANK[e.severity] ?? 0) >= 3 ? "alert" : "warn", text: `${e.title}${e.expires_week ? ` (until week ${e.expires_week})` : ""}` });
  for (const w of i.conflicts.filter(x => x.status === "active" || x.status === "escalated")) {
    const esc = Number(w.escalation ?? 0);
    threats.push({ tone: esc >= 70 ? "alert" : "warn", target: "situation", text: `War with ${w.enemy}: ${esc >= 70 ? "escalation is dangerously high" : "operations continue"}${esc ? ` (escalation ${Math.round(esc)})` : ""}.` });
  }
  const alert = String(c.military_stats?.nuclear_alert || "");
  if (alert && !/(DEFCON 5|Tier 5)/i.test(alert)) threats.push({ tone: "alert", target: "situation", text: `Nuclear alert level is ${alert}.` });
  const ds = mods.disasters as DisasterState | undefined;
  if (mods.natural_disasters && ds) for (const d of ds.active) threats.push({ tone: d.severity >= 3 ? "alert" : "warn", target: "disasters", text: `${SEVERITY_LABEL[d.severity]} ${KIND_LABEL[d.kind].toLowerCase()} in ${d.place}${d.responses.length ? "" : " — no federal response ordered yet"}.` });
  if (mods.spy_mode && mods.intel) {
    if (mods.intel.mole_suspected) threats.push({ tone: "warn", target: "intel", text: "Counterintelligence flags a possible source compromise." });
    if (mods.intel.oversight > 0) threats.push({ tone: "warn", target: "intel", text: `${mods.intel.oversight} intelligence exposure inquiry${mods.intel.oversight === 1 ? "" : "ies"} on record.` });
  }
  if (Number(stats.scandal_meter ?? 0) >= 40) threats.push({ tone: "warn", text: `Scandal pressure is high (${Math.round(stats.scandal_meter)}).` });
  if (Number(c.party_stability ?? 70) < 40) threats.push({ tone: "warn", text: "Your party is restless; loyalty is low." });
  if (Number(c.approval) < 35) threats.push({ tone: "alert", target: "stats", text: `Approval is ${Math.round(c.approval)}%.` });

  const decisions: BriefingItem[] = [];
  if (i.billsAwaitingSignature > 0) decisions.push({ tone: "warn", target: "sign", text: `${i.billsAwaitingSignature} bill${i.billsAwaitingSignature === 1 ? "" : "s"} awaiting your signature or veto.` });
  if (i.unreadInbox > 0) decisions.push({ tone: "info", target: "inbox", text: `${i.unreadInbox} unread message${i.unreadInbox === 1 ? "" : "s"}.` });
  if (mods.supreme_court && mods.court?.vacancies > 0) decisions.push({ tone: "warn", target: "court", text: mods.court.nominee ? `Supreme Court nominee ${mods.court.nominee.name} awaits a Senate vote.` : "A Supreme Court seat is vacant and no nominee is named." });
  if (i.electionOpen) decisions.push({ tone: "warn", target: "election", text: "The election window is open." });
  decisions.push({ tone: i.queuedDecisions ? "good" : "info", text: i.queuedDecisions ? `${i.queuedDecisions} decision${i.queuedDecisions === 1 ? "" : "s"} queued for this ${noun}.` : `Nothing queued for this ${noun}; the country will drift without direction.` });

  const changed: BriefingItem[] = [];
  const r = i.lastResult;
  if (r) {
    if (r.summary) changed.push({ tone: "info", text: r.summary });
    const heads: string[] = Array.isArray(r.headlines) ? r.headlines.map((h: any) => (typeof h === "string" ? h : h?.headline || h?.title || "")).filter(Boolean) : [];
    for (const h of heads.slice(0, 3)) changed.push({ tone: "info", text: h });
    for (const [k, v] of Object.entries(r.stat_deltas || {})) {
      const n = Number(v); if (!Number.isFinite(n) || n === 0) continue;
      const good = LOWER_IS_BETTER.has(k) ? n < 0 : n > 0;
      changed.push({ tone: good ? "good" : "warn", text: `${LABEL[k] || k.replace(/_/g, " ")} ${n > 0 ? "+" : ""}${n}` });
    }
  } else changed.push({ tone: "info", text: `No ${noun} has been played yet.` });

  return [
    { key: "threats", title: "Threats and watch items", items: threats.length ? threats : [{ tone: "good", text: "No active crises on your desk." }] },
    { key: "decisions", title: "Waiting on you", items: decisions },
    { key: "changed", title: `What changed last ${noun}`, items: changed },
  ];
}
