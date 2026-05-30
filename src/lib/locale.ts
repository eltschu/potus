// Per-country labels & symbols. UK mode renames everything so the player is PM,
// not POTUS, and the game refers to the UK in every system.

export type Country = "US" | "UK";

export interface CountryLocale {
  code: Country;
  nation: string;          // "United States" / "United Kingdom"
  nationShort: string;     // "USA" / "UK"
  flag: string;
  leaderTitle: string;     // "President" / "Prime Minister"
  leaderTitleShort: string;// "Pres." / "PM"
  leaderAddress: string;   // "Mr. President" / "Prime Minister"
  buildingShort: string;   // "Oval Office" / "No. 10"
  buildingLong: string;
  legislature: string;     // "Congress" / "Parliament"
  upperHouse: string;      // "Senate" / "House of Lords"
  lowerHouse: string;      // "House" / "House of Commons"
  upperShort: string;
  lowerShort: string;
  upperSeats: number;
  lowerSeats: number;
  cabinetWord: string;     // "Cabinet" / "Government"
  staffWord: string;       // "Staff" / "Whitehall"
  currencySymbol: string;
  currencyName: string;
  regionWord: string;      // "State" / "Region"
  parties: string[];
  regions: string[];
  // Capital fictional baseline economic numbers (in trillions where relevant)
  baseStats: {
    gdp_total_trillion: number;
    gdp_growth: number;
    unemployment: number;
    inflation: number;
    national_debt_trillion: number;
    consumer_confidence: number;
    market_index: number;
    house_support: number;
    senate_support: number;
  };
  // Cabinet seat list (role labels) used by edge function seeders
  cabinetRoles: { role: string; category: string; appointable: boolean }[];
  // Foreign relations baseline
  baseRelations: Record<string, number>;
}

export const US_LOCALE: CountryLocale = {
  code: "US",
  nation: "United States",
  nationShort: "USA",
  flag: "🇺🇸",
  leaderTitle: "President",
  leaderTitleShort: "Pres.",
  leaderAddress: "Mr. President",
  buildingShort: "Oval Office",
  buildingLong: "The White House",
  legislature: "Congress",
  upperHouse: "Senate",
  lowerHouse: "House of Representatives",
  upperShort: "Senate",
  lowerShort: "House",
  upperSeats: 100,
  lowerSeats: 435,
  cabinetWord: "Cabinet",
  staffWord: "Staff",
  currencySymbol: "$",
  currencyName: "USD",
  regionWord: "State",
  parties: ["Democratic", "Republican", "Independent"],
  regions: ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"],
  baseStats: {
    gdp_total_trillion: 27.4, gdp_growth: 2.1, unemployment: 4.0, inflation: 3.0,
    national_debt_trillion: 34.5, consumer_confidence: 65, market_index: 0,
    house_support: 215, senate_support: 50,
  },
  cabinetRoles: [], // unused; existing US seeder has its own
  baseRelations: { China: 45, Russia: 30, "United Kingdom": 80, France: 75, Germany: 78, Japan: 82, Israel: 70, "Saudi Arabia": 60, Mexico: 65, Canada: 88 },
};

export const UK_LOCALE: CountryLocale = {
  code: "UK",
  nation: "United Kingdom",
  nationShort: "UK",
  flag: "🇬🇧",
  leaderTitle: "Prime Minister",
  leaderTitleShort: "PM",
  leaderAddress: "Prime Minister",
  buildingShort: "No. 10",
  buildingLong: "10 Downing Street",
  legislature: "Parliament",
  upperHouse: "House of Lords",
  lowerHouse: "House of Commons",
  upperShort: "Lords",
  lowerShort: "Commons",
  upperSeats: 800,
  lowerSeats: 650,
  cabinetWord: "Cabinet",
  staffWord: "Whitehall",
  currencySymbol: "£",
  currencyName: "GBP",
  regionWord: "Constituency",
  parties: ["Labour", "Conservative", "Liberal Democrat", "Reform UK", "Green", "SNP"],
  regions: ["London","South East","South West","East of England","East Midlands","West Midlands","Yorkshire & Humber","North East","North West","Scotland","Wales","Northern Ireland"],
  baseStats: {
    // UK 2024-ish baseline, in £ trillions
    gdp_total_trillion: 2.7, gdp_growth: 1.1, unemployment: 4.2, inflation: 2.3,
    national_debt_trillion: 2.6, consumer_confidence: 58, market_index: 0,
    house_support: 330, senate_support: 420, // Commons / Lords friendly seats
  },
  cabinetRoles: [
    { role: "Deputy Prime Minister", category: "cabinet", appointable: true },
    { role: "Chancellor of the Exchequer", category: "cabinet", appointable: true },
    { role: "Foreign Secretary", category: "cabinet", appointable: true },
    { role: "Home Secretary", category: "cabinet", appointable: true },
    { role: "Defence Secretary", category: "cabinet", appointable: true },
    { role: "Justice Secretary & Lord Chancellor", category: "cabinet", appointable: true },
    { role: "Health & Social Care Secretary", category: "cabinet", appointable: true },
    { role: "Education Secretary", category: "cabinet", appointable: true },
    { role: "Business & Trade Secretary", category: "cabinet", appointable: true },
    { role: "Energy Security & Net Zero Secretary", category: "cabinet", appointable: true },
    { role: "Work & Pensions Secretary", category: "cabinet", appointable: true },
    { role: "Transport Secretary", category: "cabinet", appointable: true },
    { role: "Cabinet Secretary (Civil Service Head)", category: "cabinet", appointable: false },
    { role: "Chief of the Defence Staff", category: "military", appointable: false },
    { role: "Director-General of MI5", category: "intel", appointable: false },
    { role: "Chief of MI6 (SIS)", category: "intel", appointable: false },
    { role: "Governor of the Bank of England", category: "institutional", appointable: false },
    { role: "Speaker of the House of Commons", category: "institutional", appointable: false },
    { role: "Leader of the Opposition", category: "institutional", appointable: false },
  ],
  baseRelations: { "United States": 85, France: 72, Germany: 74, China: 35, Russia: 18, Ireland: 80, India: 68, Japan: 75, Israel: 65, "Saudi Arabia": 60, Australia: 90, Canada: 92, "European Union": 70 },
};

export function getLocale(country?: string | null): CountryLocale {
  return country === "UK" ? UK_LOCALE : US_LOCALE;
}

// AI prompt prefix injected before every system message when the campaign is non-US.
// Forces the model to swap terminology in all outputs.
export function localeDirective(country?: string | null): string {
  if (country !== "UK") return "";
  return [
    "LOCALE OVERRIDE — UNITED KINGDOM MODE.",
    "The player is the PRIME MINISTER of the UNITED KINGDOM, not the US President.",
    "NEVER refer to: POTUS, the President, the White House, the Oval Office, Congress, Senate, House of Representatives, Capitol Hill, US states, Republicans, Democrats, the Dollar, the Federal Reserve, Pentagon, SecDef, Joint Chiefs.",
    "ALWAYS use: Prime Minister / PM, No. 10 / Downing Street, Parliament, House of Commons, House of Lords, Westminster, UK regions (Scotland, Wales, NI, English regions), Labour/Conservative/LibDem/Reform UK/Green/SNP, Pound Sterling £, Bank of England, MOD, Chief of the Defence Staff, Cabinet Secretary, Whitehall.",
    "All economic figures in £ Sterling. All military forces are HM Armed Forces (Royal Navy, British Army, RAF, Royal Marines, SAS/SBS).",
    "Foreign policy framed from UK perspective — the USA is a foreign ally, not 'us'.",
    "Cabinet roles are UK roles (Chancellor of the Exchequer, Foreign Secretary, Home Secretary, Defence Secretary, etc.), NOT US roles.",
    "Replace 'America/Americans' with 'Britain/the British'. Use British spelling where natural (defence, programme, organisation, colour).",
  ].join(" ");
}
