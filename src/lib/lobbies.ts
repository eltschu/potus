// Lobbies & interest groups system.
// Standings are computed deterministically from campaign values, party, stats & country.
// Weekly, they either endorse (boost approval + funds) or oppose (approval hit + attack ads).

import { supabase } from "@/integrations/supabase/client";

export type LobbyIdeology = {
  econ?: number;     // -1 progressive redistribution … +1 free market
  social?: number;   // -1 progressive … +1 traditional
  foreign?: number;  // -1 dove … +1 hawk
  climate?: number;  // -1 fossil-first … +1 green
  guns?: number;     // -1 restrict … +1 expand
  immig?: number;    // -1 restrict … +1 welcoming
  biz?: number;      // 0..1 how much they weight pro-business
  labor?: number;    // 0..1 how much they weight pro-labor
  religion?: number; // 0..1 weight
};

export type LobbyDef = {
  key: string;
  name: string;
  short_desc: string;
  ideology: LobbyIdeology;
  countries?: string[]; // if omitted, all countries
  party_bias?: Record<string, number>; // party name → -1..+1
  min_year?: number;
};

export type LobbyRow = {
  id: string;
  campaign_id: string;
  key: string;
  name: string;
  short_desc: string | null;
  ideology: LobbyIdeology;
  standing: number;
  stance: "endorsing" | "opposing" | "neutral";
  last_effect: { approval?: number; funds?: number; note?: string };
  history: Array<{ week: number; standing: number; stance: string; note?: string }>;
};

// ─── Catalog ─────────────────────────────────────────────
const US_LOBBIES: LobbyDef[] = [
  { key: "nra", name: "NRA", short_desc: "Gun-rights lobby. Millions of members, huge PAC.", ideology: { guns: 1, social: 0.6, econ: 0.5 }, party_bias: { Republican: 0.6, Democrat: -0.6 }, countries: ["US"] },
  { key: "afl_cio", name: "AFL–CIO", short_desc: "Federation of unions. Muscle in swing states.", ideology: { labor: 1, econ: -0.7, biz: 0.1 }, party_bias: { Democrat: 0.6, Republican: -0.5 } },
  { key: "chamber", name: "Chamber of Commerce", short_desc: "Big business, tax cuts, deregulation.", ideology: { biz: 1, econ: 0.9, labor: 0.1 }, party_bias: { Republican: 0.4 } },
  { key: "big_tech", name: "Silicon Valley PAC", short_desc: "Big Tech coalition. Wants light-touch AI rules, H-1Bs.", ideology: { biz: 0.8, immig: 0.5, social: -0.3 }, min_year: 1998 },
  { key: "evangelicals", name: "Faith & Family Coalition", short_desc: "Evangelical & religious right block.", ideology: { social: 1, religion: 1, immig: -0.4 }, party_bias: { Republican: 0.7, Democrat: -0.7 } },
  { key: "wall_st", name: "Wall Street", short_desc: "Banks & funds. Watch markets and rates.", ideology: { biz: 1, econ: 0.9 } },
  { key: "greens", name: "Sierra Club / Green PAC", short_desc: "Environmental groups. Climate hawks.", ideology: { climate: 1, econ: -0.3, biz: -0.4 }, party_bias: { Democrat: 0.5, Republican: -0.6 } },
  { key: "military_ind", name: "Defense Contractors", short_desc: "Lockheed, Raytheon, Boeing. Want contracts.", ideology: { foreign: 0.7, biz: 0.9 } },
  { key: "farm_bureau", name: "Farm Bureau", short_desc: "Rural, agriculture, subsidies.", ideology: { social: 0.4, econ: 0.3, biz: 0.5, immig: -0.2 } },
  { key: "aarp", name: "AARP", short_desc: "50+ voters. Do not touch Social Security.", ideology: { social: 0.2, econ: -0.4 } },
  { key: "aipac", name: "AIPAC", short_desc: "Pro-Israel lobby. Foreign policy heavyweight.", ideology: { foreign: 0.7 } },
  { key: "aclu", name: "ACLU", short_desc: "Civil liberties. Watches surveillance & rights.", ideology: { social: -0.7, foreign: -0.3 } },
];

const UK_LOBBIES: LobbyDef[] = [
  { key: "cbi", name: "CBI", short_desc: "Confederation of British Industry. Big business voice.", ideology: { biz: 1, econ: 0.7 }, countries: ["UK"] },
  { key: "tuc", name: "TUC", short_desc: "Trades Union Congress. Labour's muscle.", ideology: { labor: 1, econ: -0.7 }, party_bias: { Labour: 0.6, Conservative: -0.5 }, countries: ["UK"] },
  { key: "city", name: "The City", short_desc: "London finance. Rate-sensitive, brexit-scarred.", ideology: { biz: 1, econ: 0.9 }, countries: ["UK"] },
  { key: "nfu", name: "National Farmers' Union", short_desc: "Rural England & Wales.", ideology: { biz: 0.5, econ: 0.2, social: 0.3 }, countries: ["UK"] },
  { key: "cofe", name: "Church of England", short_desc: "Anglican establishment.", ideology: { social: 0.5, religion: 1 }, countries: ["UK"] },
  { key: "greenpeace_uk", name: "Greenpeace UK", short_desc: "Climate & environment activists.", ideology: { climate: 1, biz: -0.3 }, countries: ["UK"] },
];

const ALL: LobbyDef[] = [...US_LOBBIES, ...UK_LOBBIES];

export function lobbiesFor(country: string, year: number): LobbyDef[] {
  return ALL.filter(l => (!l.countries || l.countries.includes(country)) && (!l.min_year || year >= l.min_year));
}

// ─── Scoring ─────────────────────────────────────────────
function playerVector(campaign: any): LobbyIdeology {
  const v = campaign?.values_positions || {};
  // Try common shapes: {econ, social, foreign, climate, guns, immig} numbers in -1..1.
  const clamp = (x: number) => Math.max(-1, Math.min(1, Number(x) || 0));
  return {
    econ: clamp(v.econ ?? v.economy ?? 0),
    social: clamp(v.social ?? 0),
    foreign: clamp(v.foreign ?? v.foreign_policy ?? 0),
    climate: clamp(v.climate ?? v.environment ?? 0),
    guns: clamp(v.guns ?? 0),
    immig: clamp(v.immig ?? v.immigration ?? 0),
  };
}

export function computeStanding(def: LobbyDef, campaign: any): number {
  const p = playerVector(campaign);
  const s = campaign.stats || {};
  let match = 0, weight = 0;
  const keys = ["econ", "social", "foreign", "climate", "guns", "immig"] as const;
  for (const k of keys) {
    if (def.ideology[k] === undefined) continue;
    const lobby = def.ideology[k]!;
    const player = p[k] ?? 0;
    // agreement in [-1,1]; +1 = perfect alignment
    const agree = 1 - Math.abs(lobby - player);
    match += agree;
    weight += 1;
  }
  let base = weight > 0 ? (match / weight) * 100 : 50;

  // party bias
  const pb = def.party_bias?.[campaign.party];
  if (pb) base += pb * 12;

  // stat-responsive tweaks
  if (def.ideology.biz && def.ideology.biz > 0.5) {
    base += ((s.market_index ?? 0) * 0.4);
    base -= ((s.inflation ?? 3) - 3) * 1.5;
  }
  if (def.ideology.labor && def.ideology.labor > 0.5) {
    base -= ((s.unemployment ?? 4) - 4) * 3;
  }
  if (def.ideology.climate && def.ideology.climate > 0.5) {
    base += ((s.climate_score ?? 50) - 50) * 0.3;
  }
  if (def.ideology.foreign && def.ideology.foreign > 0.5) {
    base += ((s.military_readiness ?? 60) - 60) * 0.15;
  }

  // approval halo: everyone likes winners slightly more
  base += ((campaign.approval ?? 50) - 50) * 0.1;

  return Math.round(Math.max(0, Math.min(100, base)));
}

export function stanceFor(standing: number): "endorsing" | "opposing" | "neutral" {
  if (standing >= 68) return "endorsing";
  if (standing <= 32) return "opposing";
  return "neutral";
}

// ─── DB ops ─────────────────────────────────────────────
export async function loadOrSeedLobbies(campaign: any): Promise<LobbyRow[]> {
  const { data: existing } = await (supabase as any).from("lobbies")
    .select("*").eq("campaign_id", campaign.id).order("name");
  if (existing && existing.length > 0) return existing as LobbyRow[];

  const year = campaign.start_year + Math.floor((campaign.current_week - 1) / 52);
  const defs = lobbiesFor(campaign.country || "US", year);
  const rows = defs.map(d => {
    const standing = computeStanding(d, campaign);
    return {
      campaign_id: campaign.id,
      key: d.key,
      name: d.name,
      short_desc: d.short_desc,
      ideology: d.ideology,
      standing,
      stance: stanceFor(standing),
      last_effect: {},
      history: [],
    };
  });
  const { data: inserted } = await (supabase as any).from("lobbies").insert(rows).select("*");
  return (inserted || []) as LobbyRow[];
}

// Called after week advance. Recomputes standings & aggregates effects into campaign.
export async function applyLobbyWeek(campaign: any): Promise<{ approvalDelta: number; fundsDelta: number; details: Array<{ name: string; note: string; standing: number; stance: string }> }> {
  const lobbies = await loadOrSeedLobbies(campaign);
  const year = campaign.start_year + Math.floor((campaign.current_week - 1) / 52);
  const defs = new Map(lobbiesFor(campaign.country || "US", year).map(d => [d.key, d]));
  const week = campaign.current_week;

  let approvalDelta = 0;
  let fundsDelta = 0;
  const details: any[] = [];
  const updates: Promise<any>[] = [];

  for (const row of lobbies) {
    const def = defs.get(row.key);
    if (!def) continue;
    const standing = computeStanding(def, campaign);
    const stance = stanceFor(standing);
    let note = "quiet week";
    let dA = 0, dF = 0;
    if (stance === "endorsing") {
      dA = 0.4 + (standing - 68) * 0.02;
      dF = campaign.campaign_mode ? 40_000 + (standing - 68) * 3_000 : 0;
      note = campaign.campaign_mode ? `endorsed you; bundled $${Math.round(dF).toLocaleString()}` : "publicly endorsed your agenda";
    } else if (stance === "opposing") {
      dA = -(0.4 + (32 - standing) * 0.02);
      note = "running attack ads / hostile press";
    }
    approvalDelta += dA;
    fundsDelta += dF;
    details.push({ name: row.name, note, standing, stance });

    const nextHistory = [...(row.history || []), { week, standing, stance, note }].slice(-24);
    updates.push((supabase as any).from("lobbies")
      .update({ standing, stance, last_effect: { approval: dA, funds: dF, note }, history: nextHistory, updated_at: new Date().toISOString() })
      .eq("id", row.id));
  }

  // Cap aggregate impact
  approvalDelta = Math.max(-3, Math.min(3, approvalDelta));
  fundsDelta = Math.max(-500_000, Math.min(500_000, fundsDelta));

  await Promise.all(updates);

  if (Math.abs(approvalDelta) > 0.05 || fundsDelta !== 0) {
    const patch: any = {
      approval: Math.max(0, Math.min(100, Number(campaign.approval || 50) + approvalDelta)),
    };
    if (fundsDelta !== 0 && campaign.campaign_mode) {
      patch.campaign_funds = Math.max(0, Number(campaign.campaign_funds || 0) + fundsDelta);
    }
    await supabase.from("campaigns").update(patch).eq("id", campaign.id);
  }

  return { approvalDelta, fundsDelta, details };
}
