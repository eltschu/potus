// Realistic, era-gated civil space program. Pure logic — persisted in campaign.mods.space.

export type MissionStatus = "active" | "success" | "failed" | "cancelled";

export type SpaceMission = {
  id: string;
  key: string;
  started_week: number;
  progress_weeks: number; // funded work completed
  test_done: boolean;
  setbacks: number;
  status: MissionStatus;
  /** Cost growth multiplier from contractor overruns (1 = on budget). */
  overrun?: number;
};

export type SpaceLogEntry = { week: number; text: string; tone: "good" | "bad" | "neutral" };

export type SpaceState = {
  administrator?: { key: string; name: string } | null;
  budget_b: number; // annual appropriation, $B
  missions: SpaceMission[];
  achievements: string[]; // mission keys accomplished in this career
  log: SpaceLogEntry[];
  last_week?: number;
  /** Amount Congress actually appropriated for the current fiscal year, $B. */
  appropriated_b?: number;
  fiscal_year?: number;
  /** Rival "firsts" already claimed by the competing power. */
  rival_claimed?: string[];
};

/** Real-world firsts by the rival program (USSR to 1991, China afterwards). */
export const RIVAL_FIRSTS: { key: string; year: number; rival: string; text: string }[] = [
  { key: "satellite", year: 1957, rival: "Soviet Union", text: "Sputnik 1 is in orbit. The Soviets got there first." },
  { key: "probe", year: 1961, rival: "Soviet Union", text: "Venera 1 departs for Venus — the first planetary probe." },
  { key: "suborbital", year: 1961, rival: "Soviet Union", text: "Yuri Gagarin becomes the first human in space." },
  { key: "orbit", year: 1961, rival: "Soviet Union", text: "Vostok 1 completes a full orbit with Gagarin aboard." },
  { key: "gemini", year: 1965, rival: "Soviet Union", text: "Alexei Leonov performs the first spacewalk." },
  { key: "station", year: 1971, rival: "Soviet Union", text: "Salyut 1 becomes the first space station." },
  { key: "rover", year: 1971, rival: "Soviet Union", text: "The Soviet Mars 3 lander touches down first." },
  { key: "artemis", year: 2030, rival: "China", text: "Chinese taikonauts plant a flag on the Moon." },
  { key: "mars_sample", year: 2031, rival: "China", text: "China's Tianwen-3 returns the first Mars samples." },
];

export function rivalFor(year: number) { return year < 1992 ? "Soviet Union" : "China"; }

export type MissionDef = {
  key: string;
  label: string;
  desc: string;
  minYear: number;
  /** Year the real program achieved this — counts as already done for later starts. */
  historicYear?: number;
  requires: string[];
  costB: number; // total program cost in then-year $B
  weeks: number; // nominal fully-funded duration
  reliability: number; // base probability of final success, 0..1
  crewed?: boolean;
  prestige: number; // approval bump on success
};

export const MISSIONS: MissionDef[] = [
  { key: "satellite", label: "First orbital satellite", desc: "Put a small scientific satellite into orbit (Explorer-class).", minYear: 1957, historicYear: 1958, requires: [], costB: 0.1, weeks: 26, reliability: 0.6, prestige: 3 },
  { key: "comsat", label: "Weather & communications satellites", desc: "TIROS/Telstar-style constellation for forecasting and relay.", minYear: 1959, historicYear: 1962, requires: ["satellite"], costB: 0.4, weeks: 52, reliability: 0.8, prestige: 1 },
  { key: "suborbital", label: "Crewed suborbital flight", desc: "A single astronaut on a ballistic hop (Mercury-Redstone).", minYear: 1959, historicYear: 1961, requires: ["satellite"], costB: 0.3, weeks: 52, reliability: 0.8, crewed: true, prestige: 3 },
  { key: "orbit", label: "Crewed orbital flight", desc: "An astronaut circles the Earth (Mercury-Atlas).", minYear: 1960, historicYear: 1962, requires: ["suborbital"], costB: 0.4, weeks: 52, reliability: 0.8, crewed: true, prestige: 4 },
  { key: "probe", label: "Planetary flyby probe", desc: "Robotic flyby of Venus or Mars (Mariner-class).", minYear: 1961, historicYear: 1962, requires: ["satellite"], costB: 0.5, weeks: 78, reliability: 0.6, prestige: 2 },
  { key: "gemini", label: "Rendezvous & spacewalk program", desc: "Two-person craft, docking and EVA — rehearsal for the Moon.", minYear: 1962, historicYear: 1966, requires: ["orbit"], costB: 1.3, weeks: 104, reliability: 0.85, crewed: true, prestige: 2 },
  { key: "moon", label: "Crewed lunar landing", desc: "Saturn V-class rocket, lunar module, return to Earth. Enormous cost.", minYear: 1962, historicYear: 1969, requires: ["gemini"], costB: 25, weeks: 364, reliability: 0.8, crewed: true, prestige: 10 },
  { key: "station", label: "Orbital workshop", desc: "Skylab-style long-duration station.", minYear: 1968, historicYear: 1973, requires: ["orbit"], costB: 2.2, weeks: 208, reliability: 0.8, crewed: true, prestige: 2 },
  { key: "gps", label: "Satellite navigation constellation", desc: "GPS — 24 satellites, military and civil use.", minYear: 1973, historicYear: 1995, requires: ["comsat"], costB: 5, weeks: 260, reliability: 0.9, prestige: 1 },
  { key: "shuttle", label: "Reusable space shuttle", desc: "Partially reusable orbiter fleet. Over budget, behind schedule.", minYear: 1972, historicYear: 1981, requires: ["orbit"], costB: 10, weeks: 468, reliability: 0.85, crewed: true, prestige: 5 },
  { key: "telescope", label: "Great space telescope", desc: "Hubble-class optical observatory.", minYear: 1977, historicYear: 1990, requires: ["satellite"], costB: 4.7, weeks: 520, reliability: 0.8, prestige: 3 },
  { key: "iss", label: "International space station", desc: "Permanently crewed modular station with partner nations.", minYear: 1984, historicYear: 2000, requires: ["station"], costB: 100, weeks: 520, reliability: 0.85, crewed: true, prestige: 5 },
  { key: "rover", label: "Mars rover", desc: "Robotic rover landing on Mars.", minYear: 1993, historicYear: 1997, requires: ["probe"], costB: 2.5, weeks: 208, reliability: 0.7, prestige: 4 },
  { key: "infrared", label: "Infrared deep-space observatory", desc: "JWST-class telescope at L2. Notorious overruns.", minYear: 1996, historicYear: 2021, requires: ["telescope"], costB: 10, weeks: 520, reliability: 0.75, prestige: 4 },
  { key: "commercial_crew", label: "Commercial crew program", desc: "Fixed-price contracts for private crew capsules.", minYear: 2010, historicYear: 2020, requires: ["orbit"], costB: 8, weeks: 312, reliability: 0.85, crewed: true, prestige: 3 },
  { key: "artemis", label: "Return to the Moon", desc: "Artemis-class crewed lunar landing with heavy-lift rocket.", minYear: 2017, requires: ["orbit"], costB: 93, weeks: 416, reliability: 0.75, crewed: true, prestige: 9 },
  { key: "mars_sample", label: "Mars sample return", desc: "Retrieve cached rock samples from Mars.", minYear: 2020, requires: ["rover"], costB: 11, weeks: 416, reliability: 0.65, prestige: 5 },
];

export const ADMINISTRATORS = [
  { key: "engineer", label: "Veteran rocket engineer", desc: "Runs a tight technical shop. Best mission reliability.", reliability: 0.06, speed: 0 },
  { key: "manager", label: "Program manager", desc: "Keeps schedules and costs in line. Faster progress.", reliability: 0.02, speed: 0.15 },
  { key: "scientist", label: "Prominent scientist", desc: "Excels at robotic science missions; weaker on crewed hardware.", reliability: 0.03, speed: 0, scienceBonus: 0.06 },
  { key: "politico", label: "Political ally", desc: "Smooths things with Congress; weaker technical oversight.", reliability: -0.05, speed: 0.05 },
] as const;

export const missionDef = (key: string) => MISSIONS.find(m => m.key === key);

/** Missions already achieved in real history before the start year. */
export function historicAchievements(year: number): string[] {
  return MISSIONS.filter(m => m.historicYear && m.historicYear < year).map(m => m.key);
}

export function initialSpaceState(year: number, budgetB: number): SpaceState {
  return { administrator: null, budget_b: budgetB, missions: [], achievements: historicAchievements(year), log: [] };
}

export function annualCost(m: MissionDef) {
  return m.costB / Math.max(1, m.weeks / 52);
}

export function committedB(state: SpaceState) {
  return state.missions.filter(m => m.status === "active").reduce((s, m) => s + annualCost(missionDef(m.key)!) * (m.overrun ?? 1), 0);
}

/** Money actually available: Congress's appropriation if set, else the request. */
export function fundsB(state: SpaceState) { return state.appropriated_b ?? state.budget_b; }

/** Share of required annual funding actually covered (0..1). Base operations take 30% of the budget. */
export function fundingRatio(state: SpaceState) {
  const need = committedB(state);
  if (need <= 0) return 1;
  return Math.max(0, Math.min(1, (fundsB(state) * 0.7) / need));
}

export function availability(def: MissionDef, state: SpaceState, year: number): { ok: boolean; reason?: string } {
  if (year < def.minYear) return { ok: false, reason: `Not technically feasible until about ${def.minYear}.` };
  if (state.achievements.includes(def.key)) return { ok: false, reason: "Already accomplished." };
  if (state.missions.some(m => m.key === def.key && m.status === "active")) return { ok: false, reason: "Already under way." };
  const missing = def.requires.filter(r => !state.achievements.includes(r));
  if (missing.length) return { ok: false, reason: `Requires: ${missing.map(r => missionDef(r)?.label).join(", ")}.` };
  return { ok: true };
}

/** Deterministic 0..1 roll so the same milestone always resolves the same way. */
export function roll(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}

export function successChance(def: MissionDef, state: SpaceState, mission: SpaceMission) {
  const admin = ADMINISTRATORS.find(a => a.key === state.administrator?.key);
  let p = def.reliability + (admin?.reliability ?? -0.1);
  if (admin && "scienceBonus" in admin && !def.crewed) p += admin.scienceBonus;
  p += Math.min(0.1, mission.setbacks * 0.04); // lessons learned from failures
  if (fundingRatio(state) < 0.6) p -= 0.08; // corners cut when starved
  return Math.max(0.2, Math.min(0.97, p));
}

export type TurnOutcome = { state: SpaceState; approvalDelta: number; events: SpaceLogEntry[] };

/** Advance the program from `fromWeek` by `weeks` of game time. */
export function resolveSpaceTurn(input: SpaceState, fromWeek: number, weeks: number, startYear?: number): TurnOutcome {
  const state: SpaceState = JSON.parse(JSON.stringify(input));
  const events: SpaceLogEntry[] = [];
  let approvalDelta = 0;
  const year = startYear ? startYear + Math.floor((fromWeek + weeks - 1) / 52) : undefined;
  // Congress appropriates once per fiscal year — usually trims the request.
  if (year && state.fiscal_year !== year) {
    const r = roll(`${year}:approp:${state.budget_b}`);
    const share = r < 0.15 ? 0.75 : r < 0.6 ? 0.9 : r < 0.92 ? 1 : 1.05;
    state.fiscal_year = year;
    state.appropriated_b = Math.round(state.budget_b * share * 100) / 100;
    if (share < 1) events.push({ week: fromWeek + weeks, tone: "bad", text: `Congress appropriated $${state.appropriated_b}B of the $${state.budget_b}B requested for FY${year}.` });
    else events.push({ week: fromWeek + weeks, tone: "neutral", text: `Congress funded the FY${year} space budget at $${state.appropriated_b}B.` });
  }
  const admin = ADMINISTRATORS.find(a => a.key === state.administrator?.key);
  const rate = fundingRatio(state) * (state.administrator ? 1 + (admin?.speed ?? 0) : 0.5);
  const week = fromWeek + weeks;

  for (const m of state.missions) {
    if (m.status !== "active") continue;
    const def = missionDef(m.key);
    if (!def) continue;
    m.progress_weeks = Math.min(def.weeks, m.progress_weeks + weeks * rate);
    // Contractor overruns: big programs drift over budget over time.
    if (roll(`${m.id}:overrun:${fromWeek}`) < 0.02 * weeks) {
      m.overrun = Math.round(((m.overrun ?? 1) * 1.12) * 100) / 100;
      events.push({ week: fromWeek + weeks, tone: "bad", text: `${def.label}: contractor reports a cost overrun — program now ${Math.round((m.overrun - 1) * 100)}% over budget.` });
    }
    const pct = m.progress_weeks / def.weeks;
    if (!m.test_done && pct >= 0.5) {
      m.test_done = true;
      const ok = roll(`${m.id}:test:${m.setbacks}`) < successChance(def, state, m) + 0.05;
      if (ok) events.push({ week, tone: "good", text: `${def.label}: test flight succeeded.` });
      else {
        m.setbacks += 1; m.test_done = false;
        m.progress_weeks = Math.max(0, m.progress_weeks - def.weeks * 0.15);
        approvalDelta -= 1;
        events.push({ week, tone: "bad", text: `${def.label}: test vehicle failed. Investigation sets the program back months.` });
      }
    } else if (pct >= 1) {
      const ok = roll(`${m.id}:final:${m.setbacks}`) < successChance(def, state, m);
      if (ok) {
        m.status = "success";
        if (!state.achievements.includes(def.key)) state.achievements.push(def.key);
        approvalDelta += def.prestige;
        const beat = RIVAL_FIRSTS.find(r => r.key === def.key && !(state.rival_claimed || []).includes(r.key));
        if (beat) {
          approvalDelta += 2;
          state.rival_claimed = [...(state.rival_claimed || []), beat.key];
          events.push({ week, tone: "good", text: `${def.label} accomplished — America beat ${beat.rival} to it.` });
        } else events.push({ week, tone: "good", text: `${def.label} accomplished.` });
      } else if (def.crewed && roll(`${m.id}:crew`) < 0.35) {
        m.status = "failed";
        approvalDelta -= 6;
        events.push({ week, tone: "bad", text: `${def.label}: catastrophic failure — the crew was lost. Flights grounded pending inquiry.` });
      } else {
        m.setbacks += 1;
        m.progress_weeks = def.weeks * 0.8;
        approvalDelta -= 2;
        events.push({ week, tone: "bad", text: `${def.label}: mission failed. Engineers ask for another attempt.` });
      }
    }
  }
  if (year) {
    for (const r of RIVAL_FIRSTS) {
      if (r.year > year || (startYear && r.year < startYear)) continue;
      if ((state.rival_claimed || []).includes(r.key) || state.achievements.includes(r.key)) continue;
      state.rival_claimed = [...(state.rival_claimed || []), r.key];
      approvalDelta -= r.key === "satellite" || r.key === "suborbital" || r.key === "artemis" ? 3 : 1;
      events.push({ week, tone: "bad", text: `Space race: ${r.text}` });
    }
  }
  state.last_week = week;
  state.log = [...events, ...state.log].slice(0, 40);
  return { state, approvalDelta, events };
}

export function spaceContext(state: SpaceState | null | undefined): string | undefined {
  if (!state) return undefined;
  const active = state.missions.filter(m => m.status === "active");
  return `SPACE AGENCY:
  Administrator: ${state.administrator?.name || "(vacant)"}
  Annual budget: $${state.budget_b}B requested, $${fundsB(state)}B appropriated (funding coverage ${Math.round(fundingRatio(state) * 100)}%)
  Active programs: ${active.length ? active.map(m => { const d = missionDef(m.key)!; return `${d.label} (${Math.round((m.progress_weeks / d.weeks) * 100)}% complete, ${m.setbacks} setbacks)`; }).join("; ") : "none"}
  Recent outcomes (already applied; report them, do not invent different results): ${state.log.slice(0, 4).map(l => l.text).join(" | ") || "none"}
  Space race rival lost firsts to: ${(state.rival_claimed || []).join(", ") || "none"}
  Achieved this career: ${state.missions.filter(m => m.status === "success").map(m => missionDef(m.key)?.label).join(", ") || "none"}`;
}
