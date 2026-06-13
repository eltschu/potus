// Default military stockpile / personnel baselines.
// Used to back-fill `campaign.military_stats` so values never appear "missing"
// in the Situation Room when the AI returns a partial update.
//
// These are realistic 2024-era figures for the US; other countries fall back
// to scaled defaults but US is the only fully wired baseline today.

export type MilStats = Record<string, any>;

const US_DEFAULTS: MilStats = {
  // posture
  nuclear_alert: "DEFCON 5",
  readiness: 75,
  morale: 70,
  operations_success_rate: 75,
  public_support: 60,

  // deployments
  troops_deployed: 165000,
  active_theaters: 3,
  carrier_groups_at_sea: 4,
  casualties_total: 0,

  // personnel
  army_personnel: 452000,
  navy_personnel: 348000,
  airforce_personnel: 329000,
  marines_personnel: 178000,
  spaceforce_personnel: 8600,
  guard_personnel: 433000,

  // stockpile (the bit the user kept seeing vanish)
  tanks: 5500,
  combat_aircraft: 2800,
  warships: 296,
  submarines: 68,
  nuclear_warheads: 5244,
  foreign_bases: 750,
  military_satellites: 247,
  annual_budget_b: 886,
};

const UK_DEFAULTS: MilStats = {
  nuclear_alert: "Tier 5",
  readiness: 72, morale: 70, operations_success_rate: 72, public_support: 55,
  troops_deployed: 12000, active_theaters: 2, carrier_groups_at_sea: 1, casualties_total: 0,
  army_personnel: 75000, navy_personnel: 32000, airforce_personnel: 31000, marines_personnel: 6000, spaceforce_personnel: 600, guard_personnel: 30000,
  tanks: 213, combat_aircraft: 159, warships: 73, submarines: 11, nuclear_warheads: 225,
  foreign_bases: 17, military_satellites: 8, annual_budget_b: 68,
};

export function defaultMilitaryStats(country?: string | null): MilStats {
  if (country === "UK") return { ...UK_DEFAULTS };
  return { ...US_DEFAULTS };
}

/** Merge defaults underneath the live stats so missing keys never render as
 *  blanks or zeros. Only fills in absent / non-finite numeric fields — never
 *  overwrites a real value coming from the simulation. */
export function withMilitaryDefaults(stats: any, country?: string | null): MilStats {
  const def = defaultMilitaryStats(country);
  const out: MilStats = { ...def, ...(stats || {}) };
  for (const k of Object.keys(def)) {
    const v = out[k];
    if (typeof def[k] === "number") {
      if (!Number.isFinite(Number(v)) || v === null) out[k] = def[k];
    } else if (v == null || v === "") {
      out[k] = def[k];
    }
  }
  return out;
}
