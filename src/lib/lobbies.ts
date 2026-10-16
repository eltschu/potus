// Lobbies & interest groups system.
// Standings are computed deterministically from campaign values (agree/disagree/neutral
// on issues), party, national stats & era. Weekly, they either endorse (boost approval
// + funds) or oppose (approval hit + attack ads).
//
// Historical accuracy: each lobby carries the year it became a real political force.
// Playing as Washington (1789) sees ZERO modern lobbies — the mechanic simply doesn't
// engage in early republics. Coverage expands era by era.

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
  min_year?: number;   // real-world founding / political emergence
  max_year?: number;   // era-end (rare)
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

// ─── Catalog (historically dated) ─────────────────────────
// min_year reflects when the group actually held meaningful Washington/London clout,
// not just its incorporation date.
const US_LOBBIES: LobbyDef[] = [
  // 19th century
  { key: "abolitionists", name: "Abolitionist Societies", short_desc: "Anti-slavery pressure — Garrisonians, Free Soilers.", ideology: { social: -0.8 }, countries: ["US"], min_year: 1833, max_year: 1870 },
  { key: "temperance", name: "Temperance Union", short_desc: "Dry crusaders. Powerful from Reconstruction to Repeal.", ideology: { social: 0.7, religion: 0.6 }, countries: ["US"], min_year: 1874, max_year: 1935 },
  { key: "grange", name: "The Grange", short_desc: "Farmers' movement. Anti-railroad, pro-silver.", ideology: { econ: -0.4, biz: 0.2, social: 0.3 }, countries: ["US"], min_year: 1867, max_year: 1930 },
  { key: "railroad_barons", name: "Railroad Barons", short_desc: "Vanderbilt, Gould, Harriman. The original monopoly lobby.", ideology: { biz: 1, econ: 0.9 }, countries: ["US"], min_year: 1865, max_year: 1920 },
  { key: "tammany", name: "Tammany Hall & City Machines", short_desc: "Urban Democratic machines. Patronage muscle.", ideology: { econ: -0.2, immig: 0.5, social: -0.1 }, party_bias: { Democrat: 0.5 }, countries: ["US"], min_year: 1830, max_year: 1935 },
  { key: "suffragists", name: "Suffragists / Women's Movement", short_desc: "Votes for women, then equal-rights push.", ideology: { social: -0.6 }, countries: ["US"], min_year: 1869, max_year: 1930 },

  // Early-mid 20th century
  { key: "afl_cio", name: "AFL–CIO", short_desc: "Federation of unions. Muscle in swing states.", ideology: { labor: 1, econ: -0.7, biz: 0.1 }, party_bias: { Democrat: 0.6, Republican: -0.5 }, countries: ["US"], min_year: 1886 },
  { key: "farm_bureau", name: "Farm Bureau", short_desc: "Rural, agriculture, subsidies.", ideology: { social: 0.4, econ: 0.3, biz: 0.5, immig: -0.2 }, countries: ["US"], min_year: 1919 },
  { key: "chamber", name: "Chamber of Commerce", short_desc: "Big business, tax cuts, deregulation.", ideology: { biz: 1, econ: 0.9, labor: 0.1 }, party_bias: { Republican: 0.4 }, countries: ["US"], min_year: 1912 },
  { key: "wall_st", name: "Wall Street", short_desc: "Banks & funds. Watch markets and rates.", ideology: { biz: 1, econ: 0.9 }, countries: ["US"], min_year: 1900 },
  { key: "aipac", name: "AIPAC", short_desc: "Pro-Israel lobby. Foreign policy heavyweight.", ideology: { foreign: 0.7 }, countries: ["US"], min_year: 1963 },
  { key: "nra", name: "NRA (political arm)", short_desc: "Gun-rights lobby. Millions of members, huge PAC.", ideology: { guns: 1, social: 0.6, econ: 0.5 }, party_bias: { Republican: 0.6, Democrat: -0.6 }, countries: ["US"], min_year: 1975 },
  { key: "aarp", name: "AARP", short_desc: "50+ voters. Do not touch Social Security.", ideology: { social: 0.2, econ: -0.4 }, countries: ["US"], min_year: 1958 },
  { key: "aclu", name: "ACLU", short_desc: "Civil liberties. Watches surveillance & rights.", ideology: { social: -0.7, foreign: -0.3 }, countries: ["US"], min_year: 1940 },
  { key: "military_ind", name: "Defense Contractors", short_desc: "Lockheed, Raytheon, Boeing. Want contracts.", ideology: { foreign: 0.7, biz: 0.9 }, countries: ["US"], min_year: 1950 },
  { key: "civil_rights", name: "NAACP / Civil Rights Coalition", short_desc: "Civil-rights bloc. Voting rights, policing.", ideology: { social: -0.7, econ: -0.3 }, party_bias: { Democrat: 0.4 }, countries: ["US"], min_year: 1955 },

  // Late 20th / modern
  { key: "evangelicals", name: "Faith & Family Coalition", short_desc: "Evangelical & religious right block.", ideology: { social: 1, religion: 1, immig: -0.4 }, party_bias: { Republican: 0.7, Democrat: -0.7 }, countries: ["US"], min_year: 1979 },
  { key: "greens", name: "Sierra Club / Green PAC", short_desc: "Environmental groups. Climate hawks.", ideology: { climate: 1, econ: -0.3, biz: -0.4 }, party_bias: { Democrat: 0.5, Republican: -0.6 }, countries: ["US"], min_year: 1970 },
  { key: "oil_gas", name: "Oil & Gas Lobby", short_desc: "API, Exxon, Chevron. Drill, permit, subsidize.", ideology: { climate: -1, biz: 1, econ: 0.7 }, party_bias: { Republican: 0.4 }, countries: ["US"], min_year: 1919 },
  { key: "big_pharma", name: "PhRMA", short_desc: "Drug makers. Patent protection, no price caps.", ideology: { biz: 1, econ: 0.6 }, countries: ["US"], min_year: 1958 },
  { key: "big_tech", name: "Silicon Valley PAC", short_desc: "Big Tech coalition. Light-touch AI rules, H-1Bs.", ideology: { biz: 0.8, immig: 0.5, social: -0.3 }, countries: ["US"], min_year: 1998 },
  { key: "crypto", name: "Crypto PAC (Fairshake)", short_desc: "Coinbase, a16z. Wants clear (light) crypto rules.", ideology: { biz: 0.9, econ: 0.7 }, countries: ["US"], min_year: 2022 },
];

const UK_LOBBIES: LobbyDef[] = [
  { key: "east_india", name: "East India Company", short_desc: "Corporate empire. Owns half of Parliament.", ideology: { biz: 1, foreign: 0.6 }, countries: ["UK"], min_year: 1700, max_year: 1858 },
  { key: "cofe", name: "Church of England", short_desc: "Anglican establishment.", ideology: { social: 0.5, religion: 1 }, countries: ["UK"], min_year: 1700 },
  { key: "chartists", name: "Chartists / Reform League", short_desc: "Working-class suffrage push.", ideology: { social: -0.6, labor: 0.6 }, countries: ["UK"], min_year: 1838, max_year: 1885 },
  { key: "tuc", name: "TUC", short_desc: "Trades Union Congress. Labour's muscle.", ideology: { labor: 1, econ: -0.7 }, party_bias: { Labour: 0.6, Conservative: -0.5 }, countries: ["UK"], min_year: 1868 },
  { key: "nfu", name: "National Farmers' Union", short_desc: "Rural England & Wales.", ideology: { biz: 0.5, econ: 0.2, social: 0.3 }, countries: ["UK"], min_year: 1908 },
  { key: "cbi", name: "CBI", short_desc: "Confederation of British Industry. Big business voice.", ideology: { biz: 1, econ: 0.7 }, countries: ["UK"], min_year: 1965 },
  { key: "city", name: "The City", short_desc: "London finance. Rate-sensitive, brexit-scarred.", ideology: { biz: 1, econ: 0.9 }, countries: ["UK"], min_year: 1900 },
  { key: "greenpeace_uk", name: "Greenpeace UK", short_desc: "Climate & environment activists.", ideology: { climate: 1, biz: -0.3 }, countries: ["UK"], min_year: 1977 },
];

const ALL: LobbyDef[] = [...US_LOBBIES, ...UK_LOBBIES];

export function lobbiesFor(country: string, year: number): LobbyDef[] {
  return ALL.filter(l =>
    (!l.countries || l.countries.includes(country)) &&
    (!l.min_year || year >= l.min_year) &&
    (!l.max_year || year <= l.max_year)
  );
}

// The mechanic itself didn't exist in the early republic — no organized pressure groups
// courted the president. Below this year, we show nothing at all.
export function lobbiesActiveInEra(country: string, year: number): boolean {
  return lobbiesFor(country, year).length > 0;
}

// ─── Value mapping ───────────────────────────────────────
// Campaigns store values as Stance strings keyed by ISSUES in Campaigns.tsx:
//   abortion, guns, healthcare, immigration, climate, taxes, military, trade, lgbtq, deathpenalty
// Convert to signed positions on the lobby axes.
type Stance = "agree" | "disagree" | "neutral" | string;
const s = (v: Stance): number => v === "agree" ? 1 : v === "disagree" ? -1 : 0;

function playerVector(campaign: any): LobbyIdeology {
  const v = campaign?.values_positions || {};
  // Legacy numeric shape support (if some path already stored numbers).
  if (typeof v.econ === "number" || typeof v.social === "number") {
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
  // Stance-based mapping. Note direction:
  //  - taxes "agree" = tax the rich → econ -1 (redistribution). "disagree" = cut taxes → +1.
  //  - guns  "agree" = stricter laws → -1 (restrict). "disagree" = protect 2A → +1.
  //  - climate "agree" = green new deal → +1. "disagree" = drill → -1.
  //  - military "agree" = boost defense → foreign +1. "disagree" = cut → -1.
  //  - immigration "agree" = open → +1. "disagree" = restrict → -1.
  //  - social axis is a blend of abortion/lgbtq/deathpenalty (progressive → -1, traditional → +1).
  const econ = -s(v.taxes) * 0.7 + (s(v.healthcare) === 1 ? -0.3 : s(v.healthcare) === -1 ? 0.3 : 0) + (s(v.trade) === 1 ? 0.2 : s(v.trade) === -1 ? -0.2 : 0);
  const socialProg = -(s(v.abortion) + s(v.lgbtq) - s(v.deathpenalty));
  const social = socialProg / 3;
  const foreign = s(v.military) * 0.8;
  const climate = s(v.climate);
  const guns = -s(v.guns);
  const immig = s(v.immigration);
  const clamp = (x: number) => Math.max(-1, Math.min(1, x));
  return {
    econ: clamp(econ),
    social: clamp(social),
    foreign: clamp(foreign),
    climate: clamp(climate),
    guns: clamp(guns),
    immig: clamp(immig),
  };
}

export function computeStanding(def: LobbyDef, campaign: any): number {
  const p = playerVector(campaign);
  const stats = campaign.stats || {};
  let match = 0, weight = 0;
  const keys = ["econ", "social", "foreign", "climate", "guns", "immig"] as const;
  for (const k of keys) {
    if (def.ideology[k] === undefined) continue;
    const lobby = def.ideology[k]!;
    const player = p[k] ?? 0;
    // agreement in [0,1]; 1 = perfect alignment, 0 = polar opposite (range of diff is 0..2)
    const agree = 1 - Math.abs(lobby - player) / 2;
    // weight axes the lobby actually cares about
    const w = Math.abs(lobby);
    match += agree * w;
    weight += w;
  }
  // Base: 50 at no signal, spread to 0..100 by axis alignment
  let base = weight > 0 ? 20 + (match / weight) * 60 : 50;

  // party bias
  const pb = def.party_bias?.[campaign.party];
  if (pb) base += pb * 12;

  // stat-responsive tweaks
  if (def.ideology.biz && def.ideology.biz > 0.5) {
    base += ((stats.market_index ?? 0) * 0.4);
    base -= ((stats.inflation ?? 3) - 3) * 1.5;
  }
  if (def.ideology.labor && def.ideology.labor > 0.5) {
    base -= ((stats.unemployment ?? 4) - 4) * 3;
  }
  if (def.ideology.climate && def.ideology.climate > 0.5) {
    base += ((stats.climate_score ?? 50) - 50) * 0.3;
  }
  if (def.ideology.foreign && def.ideology.foreign > 0.5) {
    base += ((stats.military_readiness ?? 60) - 60) * 0.15;
  }
  if (def.ideology.religion && def.ideology.religion > 0.5) {
    // religious groups reward "traditional" social score
    base += (p.social ?? 0) * 8;
  }

  // approval halo: everyone likes winners slightly more
  base += ((campaign.approval ?? 50) - 50) * 0.1;

  // favors granted / promises broken shift standing durably
  base += Number(campaign?.mods?.lobby_standing_adjust?.[def.key] ?? 0);

  return Math.round(Math.max(0, Math.min(100, base)));
}

// ─── Favors & requests ──────────────────────────────────
// The player offers a favor; the lobby answers with a concrete request tied to
// its ideology. Fulfilling it (a matching decision/statement before the
// deadline) durably raises standing; letting it expire costs standing.
export type LobbyRequest = {
  id: string;
  lobby_key: string;
  lobby_name: string;
  text: string;
  keywords: string[];
  offered_week: number;
  deadline_week: number;
  status: "active" | "fulfilled" | "expired";
};

const REQUEST_TEMPLATES: Record<string, { text: string; keywords: string[] }> = {
  econ:    { text: "Take a public stand for lower taxes and free enterprise", keywords: ["tax", "deregulat", "business", "free market", "enterprise"] },
  social:  { text: "Speak out publicly on the moral issues we care about", keywords: ["family", "faith", "values", "tradition", "moral"] },
  foreign: { text: "Commit to a stronger national defense", keywords: ["defense", "military", "troops", "security", "armed forces"] },
  climate: { text: "Announce action on climate and the environment", keywords: ["climate", "environment", "clean energy", "green", "emissions"] },
  guns:    { text: "Publicly defend the Second Amendment", keywords: ["gun", "second amendment", "2a", "firearm"] },
  immig:   { text: "Address immigration policy in a statement", keywords: ["immigra", "border", "visa", "asylum"] },
  labor:   { text: "Stand with working people and organized labor", keywords: ["union", "worker", "labor", "wages", "strike"] },
  biz:     { text: "Signal support for American industry", keywords: ["industry", "jobs", "manufactur", "business", "growth"] },
};

function dominantAxis(def: LobbyDef): string {
  let best = "econ", bestW = 0;
  for (const [k, v] of Object.entries(def.ideology)) {
    const w = Math.abs(Number(v) || 0);
    if (w > bestW && REQUEST_TEMPLATES[k]) { best = k; bestW = w; }
  }
  return best;
}

export function requestsFor(campaign: any): LobbyRequest[] {
  return Array.isArray(campaign?.mods?.lobby_requests) ? campaign.mods.lobby_requests : [];
}

export function activeRequestFor(campaign: any, lobbyKey: string): LobbyRequest | null {
  return requestsFor(campaign).find(r => r.lobby_key === lobbyKey && r.status === "active") || null;
}

// Creates a request for a lobby and persists it in campaign mods.
export async function offerFavor(campaign: any, def: LobbyDef): Promise<LobbyRequest | null> {
  if (activeRequestFor(campaign, def.key)) return null;
  const t = REQUEST_TEMPLATES[dominantAxis(def)];
  const req: LobbyRequest = {
    id: `${def.key}-${campaign.current_week}`,
    lobby_key: def.key,
    lobby_name: def.name,
    text: t.text,
    keywords: t.keywords,
    offered_week: campaign.current_week,
    deadline_week: campaign.current_week + 4,
    status: "active",
  };
  const mods = { ...(campaign.mods || {}), lobby_requests: [...requestsFor(campaign), req] };
  await supabase.from("campaigns").update({ mods } as any).eq("id", campaign.id);
  campaign.mods = mods;
  return req;
}

// Resolves active requests against this week's decisions. Returns notes for the recap.
async function resolveRequests(campaign: any): Promise<string[]> {
  const reqs = requestsFor(campaign);
  const active = reqs.filter(r => r.status === "active");
  if (!active.length) return [];

  const { data: decisions } = await supabase.from("decisions")
    .select("title, details, week")
    .eq("campaign_id", campaign.id)
    .gte("week", Math.min(...active.map(r => r.offered_week)));
  const hay = (decisions || []).map((d: any) => `${d.title} ${d.details || ""}`.toLowerCase());

  const notes: string[] = [];
  const adjust = { ...(campaign.mods?.lobby_standing_adjust || {}) };
  let changed = false;

  for (const r of reqs) {
    if (r.status !== "active") continue;
    const fulfilled = r.keywords.some(k => hay.some(h => h.includes(k)));
    if (fulfilled) {
      r.status = "fulfilled";
      adjust[r.lobby_key] = (adjust[r.lobby_key] || 0) + 12;
      notes.push(`${r.lobby_name}: you delivered on their request — standing up.`);
      changed = true;
    } else if (campaign.current_week > r.deadline_week) {
      r.status = "expired";
      adjust[r.lobby_key] = (adjust[r.lobby_key] || 0) - 8;
      notes.push(`${r.lobby_name}: you never came through — they feel burned.`);
      changed = true;
    }
  }

  if (changed) {
    const mods = { ...(campaign.mods || {}), lobby_requests: reqs, lobby_standing_adjust: adjust };
    await supabase.from("campaigns").update({ mods } as any).eq("id", campaign.id);
    campaign.mods = mods;
  }
  return notes;
}

export function stanceFor(standing: number): "endorsing" | "opposing" | "neutral" {
  if (standing >= 65) return "endorsing";
  if (standing <= 35) return "opposing";
  return "neutral";
}

// ─── DB ops ─────────────────────────────────────────────
export async function loadOrSeedLobbies(campaign: any): Promise<LobbyRow[]> {
  const year = campaign.start_year + Math.floor((campaign.current_week - 1) / 52);
  const defs = lobbiesFor(campaign.country || "US", year);
  if (defs.length === 0) return []; // pre-lobby era

  const { data: existing } = await (supabase as any).from("lobbies")
    .select("*").eq("campaign_id", campaign.id).order("name");
  if (existing && existing.length > 0) {
    // Prune any rows whose def is no longer valid in this era, and add any newly-relevant.
    const validKeys = new Set(defs.map(d => d.key));
    const existingKeys = new Set((existing as any[]).map(r => r.key));
    const toAdd = defs.filter(d => !existingKeys.has(d.key)).map(d => ({
      campaign_id: campaign.id, key: d.key, name: d.name, short_desc: d.short_desc,
      ideology: d.ideology, standing: computeStanding(d, campaign),
      stance: stanceFor(computeStanding(d, campaign)), last_effect: {}, history: [],
    }));
    if (toAdd.length) await (supabase as any).from("lobbies").insert(toAdd);
    const filtered = (existing as any[]).filter(r => validKeys.has(r.key));
    if (toAdd.length) {
      const { data: fresh } = await (supabase as any).from("lobbies")
        .select("*").eq("campaign_id", campaign.id).order("name");
      return (fresh || []) as LobbyRow[];
    }
    return filtered as LobbyRow[];
  }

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
  if (lobbies.length === 0) return { approvalDelta: 0, fundsDelta: 0, details: [] };
  const requestNotes = await resolveRequests(campaign);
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
      dA = 0.35 + (standing - 65) * 0.02;
      dF = campaign.campaign_mode ? 35_000 + (standing - 65) * 2_500 : 0;
      note = campaign.campaign_mode ? `endorsed you; bundled $${Math.round(dF).toLocaleString()}` : "publicly endorsed your agenda";
    } else if (stance === "opposing") {
      dA = -(0.35 + (35 - standing) * 0.02);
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

  for (const note of requestNotes) {
    details.push({ name: "Favors", note, standing: 0, stance: "neutral" });
  }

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
