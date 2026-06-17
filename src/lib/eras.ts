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
  { key: "lincoln_61", name: "Abraham Lincoln", shortName: "Lincoln '61", party: "Republican", state: "Illinois", year: 1861, era: "Civil War", emoji: "🎩", blurb: "Union splintering. Fort Sumter weeks away. Save the republic.", approval: 55, cabinetArchetype: "experienced", scenarioKey: "civil_war" },
  { key: "tr_01", name: "Theodore Roosevelt", shortName: "TR '01", party: "Republican", state: "New York", year: 1901, era: "Progressive Era", emoji: "🦌", blurb: "McKinley shot. Trustbusters, big stick, the Panama Canal.", approval: 60, cabinetArchetype: "experienced", scenarioKey: "progressive" },
  { key: "wilson_17", name: "Woodrow Wilson", shortName: "Wilson '17", party: "Democratic", state: "New Jersey", year: 1917, era: "Great War", emoji: "🎓", blurb: "Lusitania, Zimmerman, the world at war. Make the world safe for democracy.", approval: 58, cabinetArchetype: "mixed", scenarioKey: "ww1" },
  { key: "fdr_33", name: "Franklin D. Roosevelt", shortName: "FDR '33", party: "Democratic", state: "New York", year: 1933, era: "Great Depression", emoji: "🎩", blurb: "25% unemployment. Banks collapsing. The only thing to fear…", approval: 64, cabinetArchetype: "experienced", scenarioKey: "depression" },
  { key: "fdr_45", name: "Franklin D. Roosevelt", shortName: "FDR '45", party: "Democratic", state: "New York", year: 1945, era: "End of WWII", emoji: "🎩", blurb: "Final term. Pacific war raging, Yalta just signed, the bomb months away.", approval: 66, cabinetArchetype: "experienced", scenarioKey: "wwii" },
  { key: "truman_47", name: "Harry S. Truman", shortName: "Truman '47", party: "Democratic", state: "Missouri", year: 1947, era: "Iron Curtain", emoji: "🎯", blurb: "Marshall Plan, Berlin Airlift, NATO — the Cold War begins.", approval: 55, cabinetArchetype: "experienced", scenarioKey: "cold_war_early" },
  { key: "eisenhower_53", name: "Dwight D. Eisenhower", shortName: "Ike '53", party: "Republican", state: "Kansas", year: 1953, era: "Atomic Age", emoji: "⭐", blurb: "Korea winding down. Stalin dies. Massive retaliation doctrine.", approval: 68, cabinetArchetype: "experienced", scenarioKey: "cold_war_early" },
  { key: "jfk_61", name: "John F. Kennedy", shortName: "JFK '61", party: "Democratic", state: "Massachusetts", year: 1961, era: "Camelot", emoji: "🚀", blurb: "Space race, Berlin Wall, Cuba 90 miles away.", approval: 72, cabinetArchetype: "young", scenarioKey: "cold_war" },
  { key: "lbj_64", name: "Lyndon B. Johnson", shortName: "LBJ '64", party: "Democratic", state: "Texas", year: 1964, era: "Great Society", emoji: "🤠", blurb: "Civil Rights Act, Vietnam escalation, War on Poverty.", approval: 70, cabinetArchetype: "experienced", scenarioKey: "vietnam" },
  { key: "nixon_69", name: "Richard Nixon", shortName: "Nixon '69", party: "Republican", state: "California", year: 1969, era: "Silent Majority", emoji: "✌️", blurb: "Vietnam quagmire, opening to China, the long road to Watergate.", approval: 59, cabinetArchetype: "loyalists", scenarioKey: "vietnam" },
  { key: "carter_77", name: "Jimmy Carter", shortName: "Carter '77", party: "Democratic", state: "Georgia", year: 1977, era: "Malaise", emoji: "🥜", blurb: "Stagflation, Iran hostages, energy crisis. The smile fades.", approval: 66, cabinetArchetype: "mixed", scenarioKey: "malaise" },
  { key: "reagan_81", name: "Ronald Reagan", shortName: "Reagan '81", party: "Republican", state: "California", year: 1981, era: "Morning in America", emoji: "🇺🇸", blurb: "Stagflation, Soviets, Star Wars.", approval: 51, cabinetArchetype: "loyalists", scenarioKey: "cold_war" },
  { key: "bush_89", name: "George H. W. Bush", shortName: "Bush '89", party: "Republican", state: "Texas", year: 1989, era: "Cold War's End", emoji: "🌍", blurb: "Wall falls. USSR teeters. Saddam invades Kuwait.", approval: 62, cabinetArchetype: "experienced", scenarioKey: "cold_war_end" },
  { key: "clinton_93", name: "Bill Clinton", shortName: "Clinton '93", party: "Democratic", state: "Arkansas", year: 1993, era: "Unipolar Moment", emoji: "🎷", blurb: "Peace dividend, balanced budgets, dotcom boom.", approval: 58, cabinetArchetype: "mixed", scenarioKey: "gilded_calm" },
  { key: "bush_01", name: "George W. Bush", shortName: "Bush '01", party: "Republican", state: "Texas", year: 2001, era: "War on Terror", emoji: "🦅", blurb: "Inherited peace. Three months later, the towers fell.", approval: 57, cabinetArchetype: "experienced", scenarioKey: "terror" },
  { key: "obama_09", name: "Barack Obama", shortName: "Obama '09", party: "Democratic", state: "Illinois", year: 2009, era: "Hope & Change", emoji: "🇺🇸", blurb: "Great Recession. Wall Street on fire. Hope for sale.", approval: 68, cabinetArchetype: "mixed", scenarioKey: "recession" },
  { key: "trump_17", name: "Donald Trump", shortName: "Trump '17", party: "Republican", state: "Florida", year: 2017, era: "America First", emoji: "🇺🇸", blurb: "Drain the swamp. Trade wars. Twitter at 3am.", approval: 46, cabinetArchetype: "populist", scenarioKey: "america_first" },
  { key: "biden_21", name: "Joe Biden", shortName: "Biden '21", party: "Democratic", state: "Delaware", year: 2021, era: "Restoration", emoji: "🕶️", blurb: "Pandemic tail, Afghanistan withdrawal, Ukraine on the horizon.", approval: 53, cabinetArchetype: "experienced", scenarioKey: "restoration" },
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
  { year: 1861, label: "Civil War", blurb: "Lincoln just inaugurated. The Union is breaking.", premium: true },
  { year: 1914, label: "Great War", blurb: "Europe sleepwalks into the trenches.", premium: true },
  { year: 1933, label: "Great Depression", blurb: "Banks failing. 25% unemployment. The New Deal begins.", premium: true },
  { year: 1945, label: "Atomic Dawn", blurb: "WWII ends. The bomb. UN founded. Cold War begins.", premium: true },
  { year: 1962, label: "Camelot Era", blurb: "Space race, Civil Rights, Vietnam, Cuba.", premium: true },
  { year: 1969, label: "Vietnam Quagmire", blurb: "Tet aftermath. Moon landing. Silent majority.", premium: true },
  { year: 1979, label: "Malaise", blurb: "Iran hostages, gas lines, stagflation.", premium: true },
  { year: 1989, label: "Wall Falls", blurb: "Berlin Wall, Tiananmen, Soviet collapse imminent.", premium: true },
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
