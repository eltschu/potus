// Shared department configuration for Secretary mode.
// Each department has its own theme, lane-restricted features, and unique stat dashboards.
// Phase 1: configuration only — UIs ship in follow-ups.

export type DeptKey = "SECDEF" | "SECSTATE" | "SECTREAS" | "SECDHS" | "SECHHS";

export type DeptConfig = {
  key: DeptKey;
  role: string; // exact role string used in cabinet_members
  short: string; // "Secretary of Defense"
  abbr: string; // "SecDef"
  buildingName: string; // "The Pentagon"
  setting: string; // location/atmosphere blurb
  // Tailwind theme tokens (use semantic + accent colors only)
  theme: {
    badgeClass: string;
    headerClass: string;
    accentText: string;
    sealEmoji: string;
  };
  // Lane: which top-level features the secretary can access
  features: {
    foreignChats: boolean;
    situationRoom: boolean; // war planning
    economyDashboard: boolean;
    publicHealthDashboard: boolean;
    homelandOps: boolean;
    diplomaticCables: boolean;
    intelBriefs: boolean;
  };
  // Department-internal staff roles (auto-seeded on career start)
  staffRoles: { role: string; persona: string }[];
  // Stat keys this secretary may move (everything else is forbidden)
  ownedStats: string[];
  // Unique action menus exposed in the dept UI
  actionMenus: string[];
};

export const DEPARTMENTS: Record<DeptKey, DeptConfig> = {
  SECDEF: {
    key: "SECDEF",
    role: "Secretary of Defense",
    short: "Secretary of Defense",
    abbr: "SecDef",
    buildingName: "The Pentagon",
    setting: "Office of the Secretary of Defense, E-Ring, the Pentagon",
    theme: {
      badgeClass: "bg-[hsl(var(--primary))] text-primary-foreground",
      headerClass: "bg-[hsl(var(--primary))] border-b border-accent/40",
      accentText: "text-accent",
      sealEmoji: "🛡️",
    },
    features: {
      foreignChats: false,
      situationRoom: true,
      economyDashboard: false,
      publicHealthDashboard: false,
      homelandOps: false,
      diplomaticCables: false,
      intelBriefs: true,
    },
    staffRoles: [
      { role: "Deputy Secretary of Defense", persona: "Day-to-day Pentagon manager." },
      { role: "Chairman of the Joint Chiefs", persona: "Senior military advisor to the SecDef and POTUS." },
      { role: "Vice Chairman of the Joint Chiefs", persona: "Number two on the JCS." },
      { role: "Chief of Staff of the Army", persona: "Senior US Army officer." },
      { role: "Chief of Naval Operations", persona: "Senior US Navy officer." },
      { role: "Chief of Staff of the Air Force", persona: "Senior US Air Force officer." },
      { role: "Commandant of the Marine Corps", persona: "Senior US Marine Corps officer." },
      { role: "Chief of Space Operations", persona: "Senior Space Force officer." },
      { role: "Under Secretary for Policy", persona: "Top civilian policy advisor at DOD." },
      { role: "Under Secretary for Acquisition", persona: "Runs procurement and the defense industrial base." },
      { role: "Director, DIA", persona: "Defense intelligence chief." },
      { role: "Director, NSA", persona: "Signals intelligence and cyber." },
    ],
    ownedStats: [
      "readiness", "morale", "tanks", "fighter_jets", "warships", "submarines",
      "carriers", "stealth_bombers", "icbms", "deployed_troops", "active_personnel",
      "reservists", "veterans_satisfaction",
    ],
    actionMenus: ["Force Posture", "Procurement", "Operations & Deployments", "Cyber & Space", "Personnel & Readiness"],
  },
  SECSTATE: {
    key: "SECSTATE",
    role: "Secretary of State",
    short: "Secretary of State",
    abbr: "SecState",
    buildingName: "Foggy Bottom",
    setting: "Seventh floor, Harry S. Truman Building (State Department HQ)",
    theme: {
      badgeClass: "bg-[hsl(var(--accent))] text-accent-foreground",
      headerClass: "bg-[hsl(var(--accent))] border-b border-primary/30",
      accentText: "text-accent",
      sealEmoji: "🌐",
    },
    features: {
      foreignChats: true,
      situationRoom: false,
      economyDashboard: false,
      publicHealthDashboard: false,
      homelandOps: false,
      diplomaticCables: true,
      intelBriefs: true,
    },
    staffRoles: [
      { role: "Deputy Secretary of State", persona: "Number two at State; runs the building." },
      { role: "Under Secretary for Political Affairs", persona: "Top career diplomat; #3 at State." },
      { role: "Under Secretary for Economic Affairs", persona: "Sanctions, trade, and economic statecraft." },
      { role: "Under Secretary for Arms Control", persona: "Nonproliferation and arms control negotiations." },
      { role: "Counselor of the Department", persona: "Special envoy / senior advisor." },
      { role: "US Ambassador to the United Nations", persona: "USUN; sits in cabinet." },
      { role: "Special Envoy for the Middle East", persona: "Lead negotiator on regional peace." },
      { role: "Assistant Secretary, East Asia", persona: "Lead on China, Japan, Koreas." },
      { role: "Assistant Secretary, Europe", persona: "Lead on NATO, EU, Russia." },
      { role: "Director of Policy Planning", persona: "Internal think tank for the Secretary." },
    ],
    ownedStats: ["consumer_confidence"], // soft soft-power proxy; main impact is foreign_relations
    actionMenus: ["Diplomatic Cables", "Treaties & Negotiations", "Sanctions & Statecraft", "Foreign Aid", "Visits & Summits"],
  },
  SECTREAS: {
    key: "SECTREAS",
    role: "Secretary of Treasury",
    short: "Secretary of the Treasury",
    abbr: "SecTreas",
    buildingName: "The Treasury Building",
    setting: "Office of the Secretary, Treasury Building, 1500 Pennsylvania Ave",
    theme: {
      badgeClass: "bg-emerald-700 text-white",
      headerClass: "bg-emerald-800 border-b border-emerald-500/40",
      accentText: "text-emerald-400",
      sealEmoji: "💵",
    },
    features: {
      foreignChats: false,
      situationRoom: false,
      economyDashboard: true,
      publicHealthDashboard: false,
      homelandOps: false,
      diplomaticCables: false,
      intelBriefs: false,
    },
    staffRoles: [
      { role: "Deputy Secretary of the Treasury", persona: "Number two; runs day-to-day." },
      { role: "Under Secretary for Domestic Finance", persona: "Debt management, banking policy." },
      { role: "Under Secretary for International Affairs", persona: "FX, IMF/World Bank, sovereign debt." },
      { role: "Under Secretary for Terrorism & Financial Intelligence", persona: "Sanctions architect (OFAC)." },
      { role: "Treasurer of the United States", persona: "Currency, mint, BEP." },
      { role: "Commissioner of the IRS", persona: "Tax administration." },
      { role: "Director, OCC", persona: "Bank regulator." },
      { role: "Director, FinCEN", persona: "Anti-money-laundering and financial crimes." },
      { role: "Assistant Secretary for Tax Policy", persona: "Tax legislation lead." },
    ],
    ownedStats: [
      "gdp_growth", "inflation", "unemployment", "national_debt_trillion",
      "consumer_confidence", "market_index",
    ],
    actionMenus: ["Sanctions (OFAC)", "Debt & Bond Issuance", "Tax & Revenue", "International Finance", "Banking Regulation"],
  },
  SECDHS: {
    key: "SECDHS",
    role: "Secretary of Homeland Security",
    short: "Secretary of Homeland Security",
    abbr: "SecDHS",
    buildingName: "St. Elizabeths West Campus",
    setting: "DHS Headquarters, St. Elizabeths Campus, SE Washington",
    theme: {
      badgeClass: "bg-slate-800 text-white",
      headerClass: "bg-slate-900 border-b border-amber-500/40",
      accentText: "text-amber-400",
      sealEmoji: "🦅",
    },
    features: {
      foreignChats: false,
      situationRoom: false,
      economyDashboard: false,
      publicHealthDashboard: false,
      homelandOps: true,
      diplomaticCables: false,
      intelBriefs: true,
    },
    staffRoles: [
      { role: "Deputy Secretary of Homeland Security", persona: "Number two at DHS." },
      { role: "Commissioner, Customs & Border Protection", persona: "CBP — border, ports of entry." },
      { role: "Director, ICE", persona: "Immigration enforcement and removals." },
      { role: "Director, USCIS", persona: "Legal immigration and asylum adjudication." },
      { role: "Administrator, FEMA", persona: "Disaster response." },
      { role: "Administrator, TSA", persona: "Aviation/transport security." },
      { role: "Director, Secret Service", persona: "Protective ops + financial crimes." },
      { role: "Commandant, Coast Guard", persona: "Maritime law enforcement and rescue." },
      { role: "Director, CISA", persona: "Cybersecurity & infrastructure security." },
      { role: "Under Secretary for Intelligence & Analysis", persona: "DHS intel chief; fuses fed/state/local." },
    ],
    ownedStats: [
      "border_security", "domestic_terror_threat", "cyber_resilience",
      "disaster_readiness", "consumer_confidence",
    ],
    actionMenus: ["Border & Immigration", "Disaster Response (FEMA)", "Counterterrorism", "Cyber & CISA", "Aviation & Transport"],
  },
  SECHHS: {
    key: "SECHHS",
    role: "Secretary of Health & Human Services",
    short: "Secretary of Health & Human Services",
    abbr: "SecHHS",
    buildingName: "Hubert H. Humphrey Building",
    setting: "Office of the Secretary, HHS HQ, Independence Ave SW",
    theme: {
      badgeClass: "bg-sky-700 text-white",
      headerClass: "bg-sky-800 border-b border-cyan-300/40",
      accentText: "text-cyan-300",
      sealEmoji: "⚕️",
    },
    features: {
      foreignChats: false,
      situationRoom: false,
      economyDashboard: false,
      publicHealthDashboard: true,
      homelandOps: false,
      diplomaticCables: false,
      intelBriefs: false,
    },
    staffRoles: [
      { role: "Deputy Secretary of HHS", persona: "Number two at HHS." },
      { role: "Director, CDC", persona: "Disease surveillance and outbreak response." },
      { role: "Commissioner, FDA", persona: "Drug, food, device approvals." },
      { role: "Director, NIH", persona: "Federal biomedical research." },
      { role: "Administrator, CMS", persona: "Medicare and Medicaid." },
      { role: "Surgeon General", persona: "Nation's doctor — public health voice." },
      { role: "Assistant Secretary for Preparedness & Response", persona: "ASPR — bioterrorism, BARDA, SNS." },
      { role: "Director, IHS", persona: "Indian Health Service." },
      { role: "Administrator, SAMHSA", persona: "Mental health and substance abuse." },
      { role: "Administrator, HRSA", persona: "Rural and community health." },
    ],
    ownedStats: [
      "public_health_index", "life_expectancy", "uninsured_rate",
      "drug_overdose_index", "consumer_confidence",
    ],
    actionMenus: ["CDC Outbreak Response", "FDA Approvals", "Medicare & Medicaid", "Pandemic Preparedness", "Mental Health & Opioids"],
  },
};

export const DEPT_LIST: DeptConfig[] = Object.values(DEPARTMENTS);

export function getDept(key?: string | null): DeptConfig | null {
  if (!key) return null;
  return (DEPARTMENTS as any)[key] || null;
}

export function defaultDeptStats(key: DeptKey): Record<string, number> {
  switch (key) {
    case "SECDEF":
      return { readiness: 75, morale: 70, recruitment: 60 };
    case "SECSTATE":
      return { soft_power: 65, alliance_cohesion: 70, treaty_progress: 30 };
    case "SECTREAS":
      return { revenue_growth: 2.0, dollar_strength: 100, sanctions_in_force: 1200 };
    case "SECDHS":
      return { border_security: 55, domestic_terror_threat: 30, cyber_resilience: 60, disaster_readiness: 65 };
    case "SECHHS":
      return { public_health_index: 70, life_expectancy: 78.5, uninsured_rate: 8.5, drug_overdose_index: 50 };
  }
}

export function defaultDeptBudget(key: DeptKey): { total_billion: number; spent_billion: number } {
  switch (key) {
    case "SECDEF": return { total_billion: 850, spent_billion: 0 };
    case "SECSTATE": return { total_billion: 60, spent_billion: 0 };
    case "SECTREAS": return { total_billion: 14, spent_billion: 0 };
    case "SECDHS": return { total_billion: 95, spent_billion: 0 };
    case "SECHHS": return { total_billion: 1700, spent_billion: 0 };
  }
}
