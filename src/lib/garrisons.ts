// Peacetime overseas basing. Persisted in campaign.military_stats.garrisons.
export type Garrison = { troops: number; aircraft: number; ships: number };
export type Garrisons = Record<string, Garrison>;

/** Approximate real US overseas deployments for a given year. */
export function defaultGarrisons(year: number, country: string = "US"): Garrisons {
  if (country === "UK") {
    const g: Garrisons = { Germany: { troops: year < 1990 ? 55000 : year < 2010 ? 20000 : 500, aircraft: year < 2000 ? 60 : 0, ships: 0 }, Cyprus: { troops: 3000, aircraft: 10, ships: 0 } };
    if (year < 1971) g.Singapore = { troops: 30000, aircraft: 40, ships: 6 };
    if (year < 1997) g["Hong Kong"] = { troops: 10000, aircraft: 0, ships: 2 };
    return g;
  }
  const g: Garrisons = {};
  const put = (c: string, troops: number, aircraft = 0, ships = 0) => { g[c] = { troops, aircraft, ships }; };
  put(year < 1950 ? "Germany" : year < 1990 ? "West Germany" : "Germany", year < 1950 ? 100000 : year < 1991 ? 250000 : year < 2006 ? 70000 : 35000, year < 1991 ? 300 : 80);
  put("Japan", year < 1950 ? 120000 : year < 1972 ? 80000 : 50000, 120, year >= 1973 ? 10 : 4);
  if (year >= 1953) put("South Korea", year < 1971 ? 60000 : year < 2005 ? 37000 : 28000, 90);
  put("United Kingdom", year < 1991 ? 30000 : 10000, 80);
  if (year >= 1951) put("Italy", 12000, 40, 6);
  if (year < 1992) put("Philippines", 15000, 50, 4);
  if (year >= 2003 && year < 2012) put("Kuwait", 15000, 30);
  if (year >= 1991) put("Qatar", year < 2002 ? 2000 : 10000, 60);
  if (year >= 1971) put("Bahrain", 7000, 10, 10);
  return g;
}

export const garrisonTotal = (g: Garrisons) => Object.values(g).reduce((s, x) => ({ troops: s.troops + x.troops, aircraft: s.aircraft + x.aircraft, ships: s.ships + x.ships }), { troops: 0, aircraft: 0, ships: 0 });

/** Move units between home and a base. Positive = deploy abroad, negative = bring home. Returns new state or an error. */
export function moveGarrison(mil: any, garrisons: Garrisons, country: string, delta: Garrison): { mil: any; garrisons: Garrisons } | { error: string } {
  const cur = garrisons[country] || { troops: 0, aircraft: 0, ships: 0 };
  const next = { troops: cur.troops + delta.troops, aircraft: cur.aircraft + delta.aircraft, ships: cur.ships + delta.ships };
  if (next.troops < 0 || next.aircraft < 0 || next.ships < 0) return { error: `You don't have that many units in ${country}.` };
  const home = { troops: Number(mil.troops_deployed ?? 0) - delta.troops, aircraft: Number(mil.combat_aircraft ?? 0) - delta.aircraft, ships: Number(mil.warships ?? 0) - delta.ships };
  if (home.troops < 0 || home.aircraft < 0 || home.ships < 0) return { error: "Not enough forces at home." };
  const g = { ...garrisons };
  if (next.troops + next.aircraft + next.ships === 0) delete g[country]; else g[country] = next;
  return { mil: { ...mil, troops_deployed: home.troops, combat_aircraft: home.aircraft, warships: home.ships, garrisons: g }, garrisons: g };
}

/** One line for the AI: where US forces are based abroad (already in place; not new deployments). */
export function garrisonContext(mil: any, year: number, country = "US") {
  const g: Garrisons = mil?.garrisons || defaultGarrisons(year, country);
  const rows = Object.entries(g).filter(([, x]) => x.troops + x.aircraft + x.ships > 0).sort((a, b) => b[1].troops - a[1].troops).slice(0, 12);
  if (!rows.length) return "OVERSEAS BASES: none. All forces are at home.";
  const t = garrisonTotal(g);
  return `OVERSEAS BASES (already in place; peacetime basing, not new deployments or wars): ${rows.map(([c, x]) => `${c} ${x.troops} troops, ${x.aircraft} aircraft, ${x.ships} ships`).join("; ")}. Total abroad: ${t.troops} troops. Forces at home: ${Number(mil?.troops_deployed ?? 0)} troops. Moving or withdrawing a base is a political and diplomatic event for the host country.`;
}
