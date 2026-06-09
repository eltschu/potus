// Preset real-president campaigns and historical eras.

export type PotusPreset = {
  key: string;
  name: string;
  shortName: string;
  party: string;
  state: string;
  year: number;
  era: string;
  emoji: string;
  blurb: string;
  approval: number;
  cabinetArchetype: string;
  scenarioKey: string;
};

export const POTUS_PRESETS: PotusPreset[] = [
  { key: "fdr_45", name: "Franklin D. Roosevelt", shortName: "FDR '45", party: "Democratic", state: "New York", year: 1945, era: "End of WWII", emoji: "🎩", blurb: "Final term. Pacific war raging, Yalta just signed, the bomb months away.", approval: 66, cabinetArchetype: "experienced", scenarioKey: "wwii" },
  { key: "jfk_61", name: "John F. Kennedy", shortName: "JFK '61", party: "Democratic", state: "Massachusetts", year: 1961, era: "Camelot", emoji: "🚀", blurb: "Space race, Berlin Wall, Cuba 90 miles away.", approval: 72, cabinetArchetype: "young", scenarioKey: "cold_war" },
  { key: "reagan_81", name: "Ronald Reagan", shortName: "Reagan '81", party: "Republican", state: "California", year: 1981, era: "Morning in America", emoji: "🇺🇸", blurb: "Stagflation, Soviets, Star Wars.", approval: 51, cabinetArchetype: "loyalists", scenarioKey: "cold_war" },
  { key: "clinton_93", name: "Bill Clinton", shortName: "Clinton '93", party: "Democratic", state: "Arkansas", year: 1993, era: "Unipolar Moment", emoji: "🎷", blurb: "Peace dividend, balanced budgets, dotcom boom.", approval: 58, cabinetArchetype: "mixed", scenarioKey: "gilded_calm" },
  { key: "bush_01", name: "George W. Bush", shortName: "Bush '01", party: "Republican", state: "Texas", year: 2001, era: "War on Terror", emoji: "🦅", blurb: "Inherited peace. Three months later, the towers fell.", approval: 57, cabinetArchetype: "experienced", scenarioKey: "terror" },
  { key: "obama_09", name: "Barack Obama", shortName: "Obama '09", party: "Democratic", state: "Illinois", year: 2009, era: "Hope & Change", emoji: "🇺🇸", blurb: "Great Recession. Wall Street on fire. Hope for sale.", approval: 68, cabinetArchetype: "mixed", scenarioKey: "recession" },
  { key: "trump_17", name: "Donald Trump", shortName: "Trump '17", party: "Republican", state: "Florida", year: 2017, era: "America First", emoji: "🇺🇸", blurb: "Drain the swamp. Trade wars. Twitter at 3am.", approval: 46, cabinetArchetype: "populist", scenarioKey: "america_first" },
  { key: "trump_24", name: "Donald Trump", shortName: "Trump '25", party: "Republican", state: "Florida", year: 2025, era: "Retribution", emoji: "🦅", blurb: "Second term. Mass deportations, tariffs, MAGA cabinet, the gloves are off.", approval: 49, cabinetArchetype: "loyalists", scenarioKey: "america_first" },
];

export type EraYear = {
  year: number;
  label: string;
  blurb: string;
  premium: boolean;
};

export const ERA_YEARS: EraYear[] = [
  { year: 2026, label: "Present Day", blurb: "AI, China, populism. The world you actually live in.", premium: false },
  { year: 1945, label: "Atomic Dawn", blurb: "WWII ends. The bomb. UN founded. Cold War begins.", premium: true },
  { year: 1963, label: "Camelot Era", blurb: "Space race, Civil Rights, Vietnam, Cuba.", premium: true },
  { year: 1991, label: "End of History", blurb: "Soviet Union collapses. America unrivaled.", premium: true },
  { year: 2001, label: "Age of Terror", blurb: "Dotcom bust. Bin Laden. Two wars on the horizon.", premium: true },
];

export const yearOf = (startYear: number, currentWeek: number) =>
  startYear + Math.floor(Math.max(0, currentWeek - 1) / 52);

/** Map modern country names → era-appropriate name for a given year.
 *  Borders we can't reshape from topojson, but we can rename + merge labels. */
export function countryAliasesForYear(year: number): Record<string, string> {
  const a: Record<string, string> = {};
  // USSR existed 1922–1991: render Russia + most ex-Soviet states as "Soviet Union"
  if (year < 1992) {
    for (const c of ["Russia", "Ukraine", "Belarus", "Kazakhstan", "Uzbekistan",
      "Turkmenistan", "Tajikistan", "Kyrgyzstan", "Armenia", "Azerbaijan",
      "Georgia", "Moldova", "Latvia", "Lithuania", "Estonia"]) a[c] = "Soviet Union";
  }
  // Divided Germany 1949–1990
  if (year >= 1949 && year < 1990) a["Germany"] = "West Germany";
  // Czechoslovakia until 1993
  if (year < 1993) { a["Czechia"] = "Czechoslovakia"; a["Slovakia"] = "Czechoslovakia"; }
  // Yugoslavia until 1992
  if (year < 1992) {
    for (const c of ["Serbia","Croatia","Slovenia","Bosnia and Herz.","Bosnia and Herzegovina",
      "Montenegro","North Macedonia","Kosovo"]) a[c] = "Yugoslavia";
  }
  // Vietnam split 1954–1975
  if (year >= 1954 && year < 1976) a["Vietnam"] = "South Vietnam";
  // British Empire era — keep UK label (modern), nothing to do
  return a;
}

/** True if the in-game year supports a serious space program. */
export const spaceProgramAvailable = (year: number) => year >= 1958;

/** Realistic starting NASA-equivalent budget in $B (nominal) by year. */
export function defaultSpaceBudgetBillions(year: number): number {
  if (year < 1958) return 0;
  if (year < 1962) return 0.5;
  if (year < 1970) return 5.0;  // Apollo peak
  if (year < 1990) return 9.0;
  if (year < 2010) return 16.0;
  return 25.0; // modern NASA + Space Force adjacent
}
