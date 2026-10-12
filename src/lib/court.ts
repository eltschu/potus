// Supreme Court mod. Pure logic — persisted in campaign.mods.court.
import { roll } from "@/lib/spaceProgram";

export type Lean = "liberal" | "moderate" | "conservative";
export type Justice = { id: string; name: string; lean: Lean; age: number; chief?: boolean; /** Real-history departure (fractional year). */ leaves?: number };
export type CourtLog = { week: number; text: string; tone: "good" | "bad" | "neutral" };
export type Nominee = { name: string; lean: Lean; week: number };
export type CourtState = { justices: Justice[]; vacancies: number; nominee?: Nominee | null; log: CourtLog[]; last_week?: number; last_ruling_week?: number };

const SURNAMES = ["Harlan", "Whitcomb", "Delgado", "Brennan", "Okafor", "Lindqvist", "Marshall", "Castellano", "Reyes", "Holloway", "Prescott", "Nakamura", "Sullivan", "Abernathy", "Grant", "Whitaker", "Vance", "Moreau"];
const FIRST = ["William", "Ruth", "Antonin", "Sandra", "Thurgood", "Elena", "John", "Clarence", "Sonia", "Byron", "Harry", "Amy", "Lewis", "Anthony", "Stephen", "Earl"];

/** Conservative-leaning seats by era (approximate historical balance). */
function conservativeSeats(year: number) {
  if (year < 1953) return 3; if (year < 1970) return 2; if (year < 1991) return 5; if (year < 2018) return 5; return 6;
}


/** Real Supreme Court justices since 1930: [name, lean, born, joined, left, chief-from?]. Fractional years ≈ month. */
const REAL: [string, Lean, number, number, number, number?][] = [
  ["Owen Roberts", "conservative", 1875, 1930.4, 1945.55],
  ["Hugo Black", "liberal", 1886, 1937.6, 1971.7],
  ["Stanley Reed", "moderate", 1884, 1938.1, 1957.15],
  ["Felix Frankfurter", "moderate", 1882, 1939.05, 1962.65],
  ["William O. Douglas", "liberal", 1898, 1939.3, 1975.87],
  ["Frank Murphy", "liberal", 1890, 1940.05, 1949.55],
  ["Harlan F. Stone", "moderate", 1872, 1925.2, 1946.3, 1941.5],
  ["Robert H. Jackson", "moderate", 1892, 1941.55, 1954.8],
  ["Wiley Rutledge", "liberal", 1894, 1943.1, 1949.7],
  ["Harold Burton", "conservative", 1888, 1945.75, 1958.8],
  ["Fred Vinson", "moderate", 1890, 1946.5, 1953.7, 1946.5],
  ["Tom C. Clark", "moderate", 1899, 1949.65, 1967.45],
  ["Sherman Minton", "conservative", 1890, 1949.78, 1956.8],
  ["Earl Warren", "liberal", 1891, 1953.75, 1969.5, 1953.75],
  ["John Marshall Harlan II", "conservative", 1899, 1955.2, 1971.7],
  ["William J. Brennan Jr.", "liberal", 1906, 1956.8, 1990.55],
  ["Charles Whittaker", "conservative", 1901, 1957.2, 1962.25],
  ["Potter Stewart", "moderate", 1915, 1958.8, 1981.5],
  ["Byron White", "moderate", 1917, 1962.3, 1993.5],
  ["Arthur Goldberg", "liberal", 1908, 1962.75, 1965.55],
  ["Abe Fortas", "liberal", 1910, 1965.75, 1969.37],
  ["Thurgood Marshall", "liberal", 1908, 1967.75, 1991.75],
  ["Warren E. Burger", "conservative", 1907, 1969.5, 1986.7, 1969.5],
  ["Harry Blackmun", "moderate", 1908, 1970.45, 1994.6],
  ["Lewis F. Powell Jr.", "moderate", 1907, 1972.02, 1987.5],
  ["William Rehnquist", "conservative", 1924, 1972.02, 2005.68, 1986.7],
  ["John Paul Stevens", "liberal", 1920, 1975.97, 2010.5],
  ["Sandra Day O'Connor", "moderate", 1930, 1981.73, 2006.08],
  ["Antonin Scalia", "conservative", 1936, 1986.72, 2016.12],
  ["Anthony Kennedy", "moderate", 1936, 1988.13, 2018.58],
  ["David Souter", "liberal", 1939, 1990.77, 2009.5],
  ["Clarence Thomas", "conservative", 1948, 1991.8, 9999],
  ["Ruth Bader Ginsburg", "liberal", 1933, 1993.6, 2020.72],
  ["Stephen Breyer", "liberal", 1938, 1994.6, 2022.5],
  ["John Roberts", "conservative", 1955, 2005.75, 9999, 2005.75],
  ["Samuel Alito", "conservative", 1950, 2006.08, 9999],
  ["Sonia Sotomayor", "liberal", 1954, 2009.6, 9999],
  ["Elena Kagan", "liberal", 1960, 2010.6, 9999],
  ["Neil Gorsuch", "conservative", 1967, 2017.27, 9999],
  ["Brett Kavanaugh", "conservative", 1965, 2018.77, 9999],
  ["Amy Coney Barrett", "conservative", 1972, 2020.82, 9999],
  ["Ketanji Brown Jackson", "liberal", 1970, 2022.5, 9999],
];

/** The real bench sitting on inauguration day (Jan 20) of `year`. */
export function realBench(year: number): Justice[] {
  const t = year + 0.05;
  return REAL.filter(r => r[3] <= t && r[4] > t).map(([name, lean, born, , left, chiefFrom], i) => ({
    id: `r${i}-${name.split(" ").pop()}`, name, lean, age: t - born, chief: chiefFrom != null && chiefFrom <= t, leaves: left < 9000 ? left : undefined,
  }));
}

export function initialCourt(year: number, seed = "court"): CourtState {
  const real = realBench(year);
  if (real.length >= 8) return { justices: real.sort((a, b) => Number(!!b.chief) - Number(!!a.chief)), vacancies: 9 - real.length, nominee: null, log: [] };
  const cons = conservativeSeats(year);
  const justices: Justice[] = Array.from({ length: 9 }, (_, i) => {
    const r = roll(`${seed}:${i}`);
    const lean: Lean = i < cons - 1 ? "conservative" : i === cons - 1 ? "moderate" : "liberal";
    return { id: `j${i}`, name: `${FIRST[Math.floor(r * FIRST.length)]} ${SURNAMES[(i * 7 + Math.floor(r * 50)) % SURNAMES.length]}`, lean, age: 52 + Math.floor(roll(`${seed}:age:${i}`) * 30), chief: i === 0 };
  });
  return { justices, vacancies: 0, nominee: null, log: [] };
}

/** Lean the President's party would nominate. */
export function partyLean(party: string): Lean {
  return /dem|labour|lib|green/i.test(party) ? "liberal" : /rep|con|tory|reform/i.test(party) ? "conservative" : "moderate";
}

export function balance(c: CourtState) {
  const n = (l: Lean) => c.justices.filter(j => j.lean === l).length;
  return { liberal: n("liberal"), moderate: n("moderate"), conservative: n("conservative") };
}

/** Senate confirmation odds (0..1) given the Senate support for the President (0..100). */
export function confirmChance(lean: Lean, presLean: Lean, senateSupport: number) {
  let p = 0.35 + senateSupport / 120;
  if (lean === "moderate") p += 0.2; else if (lean !== presLean) p += 0.1; // crossing party lines helps
  return Math.max(0.05, Math.min(0.97, p));
}

export type CourtCtx = { party: string; senateSupport: number; recentLaw?: string | null };
export type CourtOutcome = { state: CourtState; approvalDelta: number; events: CourtLog[] };

export function resolveCourtTurn(input: CourtState, fromWeek: number, weeks: number, ctx: CourtCtx & { startYear?: number }): CourtOutcome {
  const s: CourtState = JSON.parse(JSON.stringify(input));
  const week = fromWeek + weeks;
  const events: CourtLog[] = [];
  let approvalDelta = 0;
  const presLean = partyLean(ctx.party);

  // Ageing, retirement and death.
  for (const j of [...s.justices]) {
    j.age += weeks / 52;
    if (j.leaves != null) {
      // Real justices leave the bench when they did in history.
      const nowYear = (ctx.startYear ?? 0) + 0.05 + (fromWeek + weeks - 1) / 52;
      if (ctx.startYear && nowYear >= j.leaves) {
        s.justices = s.justices.filter(x => x.id !== j.id);
        s.vacancies += 1;
        events.push({ week, tone: "neutral", text: `Justice ${j.name} leaves the Court, as in history. A seat is open.` });
      }
      continue;
    }
    const risk = (j.age > 80 ? 0.012 : j.age > 72 ? 0.006 : 0.0015) * weeks;
    if (roll(`${j.id}:${j.name}:${fromWeek}`) < risk) {
      s.justices = s.justices.filter(x => x.id !== j.id);
      s.vacancies += 1;
      const died = j.age > 78 && roll(`${j.id}:died`) < 0.4;
      events.push({ week, tone: "neutral", text: `Justice ${j.name} (${j.lean}) ${died ? "has died" : "announces retirement"} at ${Math.floor(j.age)}. A seat is open.` });
    }
  }

  // Senate vote on a pending nominee (takes ~4 weeks).
  if (s.nominee && week - s.nominee.week >= 4) {
    const n = s.nominee;
    const ok = roll(`${n.name}:${n.week}:vote`) < confirmChance(n.lean, presLean, ctx.senateSupport);
    if (ok && s.vacancies > 0) {
      s.justices.push({ id: `j${week}${s.justices.length}`, name: n.name, lean: n.lean, age: 50 + Math.floor(roll(n.name) * 12) });
      s.vacancies -= 1; approvalDelta += 1;
      events.push({ week, tone: "good", text: `The Senate confirmed ${n.name} to the Supreme Court.` });
    } else {
      approvalDelta -= 2;
      events.push({ week, tone: "bad", text: `The Senate rejected ${n.name}'s nomination. The seat remains vacant.` });
    }
    s.nominee = null;
  }

  // Landmark ruling roughly twice a year.
  if (week - (s.last_ruling_week ?? fromWeek - 10) >= 26) {
    s.last_ruling_week = week;
    const b = balance(s);
    const hostile = presLean === "liberal" ? b.conservative : presLean === "conservative" ? b.liberal : 2;
    const pStrike = Math.min(0.8, Math.max(0.1, (hostile + b.moderate * 0.5 - 2) / 6));
    const subject = ctx.recentLaw || "the administration's executive actions";
    if (roll(`ruling:${week}:${subject}`) < pStrike) {
      approvalDelta -= 2;
      events.push({ week, tone: "bad", text: `Landmark ruling: the Court strikes down ${subject} (${b.conservative}-${b.liberal} with ${b.moderate} swing).` });
    } else {
      approvalDelta += 1;
      events.push({ week, tone: "good", text: `Landmark ruling: the Court upholds ${subject}.` });
    }
  }

  s.last_week = week;
  s.log = [...events, ...s.log].slice(0, 30);
  return { state: s, approvalDelta, events };
}

export function courtContext(c: CourtState | null | undefined) {
  if (!c) return undefined;
  const b = balance(c);
  return `SUPREME COURT (already applied; report these facts, do not invent different ones): ${b.conservative} conservative, ${b.moderate} moderate, ${b.liberal} liberal, ${c.vacancies} vacant. Justices: ${c.justices.map(j => `${j.name} (${j.lean}, ${Math.floor(j.age)})`).join("; ")}. Pending nominee: ${c.nominee ? `${c.nominee.name} (${c.nominee.lean})` : "none"}. Recent: ${c.log.slice(0, 3).map(l => l.text).join(" | ") || "none"}`;
}
