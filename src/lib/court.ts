// Supreme Court mod. Pure logic — persisted in campaign.mods.court.
import { roll } from "@/lib/spaceProgram";

export type Lean = "liberal" | "moderate" | "conservative";
export type Justice = { id: string; name: string; lean: Lean; age: number; chief?: boolean };
export type CourtLog = { week: number; text: string; tone: "good" | "bad" | "neutral" };
export type Nominee = { name: string; lean: Lean; week: number };
export type CourtState = { justices: Justice[]; vacancies: number; nominee?: Nominee | null; log: CourtLog[]; last_week?: number; last_ruling_week?: number };

const SURNAMES = ["Harlan", "Whitcomb", "Delgado", "Brennan", "Okafor", "Lindqvist", "Marshall", "Castellano", "Reyes", "Holloway", "Prescott", "Nakamura", "Sullivan", "Abernathy", "Grant", "Whitaker", "Vance", "Moreau"];
const FIRST = ["William", "Ruth", "Antonin", "Sandra", "Thurgood", "Elena", "John", "Clarence", "Sonia", "Byron", "Harry", "Amy", "Lewis", "Anthony", "Stephen", "Earl"];

/** Conservative-leaning seats by era (approximate historical balance). */
function conservativeSeats(year: number) {
  if (year < 1953) return 3; if (year < 1970) return 2; if (year < 1991) return 5; if (year < 2018) return 5; return 6;
}

export function initialCourt(year: number, seed = "court"): CourtState {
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

export function resolveCourtTurn(input: CourtState, fromWeek: number, weeks: number, ctx: CourtCtx): CourtOutcome {
  const s: CourtState = JSON.parse(JSON.stringify(input));
  const week = fromWeek + weeks;
  const events: CourtLog[] = [];
  let approvalDelta = 0;
  const presLean = partyLean(ctx.party);

  // Ageing, retirement and death.
  for (const j of [...s.justices]) {
    j.age += weeks / 52;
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
