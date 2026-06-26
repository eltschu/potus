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
  { key: "washington_89", name: "George Washington", shortName: "Washington '89", party: "Independent", state: "Virginia", year: 1789, era: "Founding", emoji: "🗽", blurb: "First president. Set every precedent. Whiskey rebels and Jacobin France await.", approval: 80, cabinetArchetype: "experienced", scenarioKey: "founding" },
  { key: "jefferson_01", name: "Thomas Jefferson", shortName: "Jefferson 1801", party: "Democratic-Republican", state: "Virginia", year: 1801, era: "Early Republic", emoji: "📜", blurb: "Louisiana Purchase, Barbary pirates, Lewis & Clark.", approval: 62, cabinetArchetype: "mixed", scenarioKey: "early_republic" },
  { key: "jackson_29", name: "Andrew Jackson", shortName: "Jackson '29", party: "Democratic", state: "Tennessee", year: 1829, era: "Jacksonian", emoji: "🐴", blurb: "Bank War, Trail of Tears, populist firebrand.", approval: 58, cabinetArchetype: "loyalists", scenarioKey: "jacksonian" },
  { key: "polk_45", name: "James K. Polk", shortName: "Polk '45", party: "Democratic", state: "Tennessee", year: 1845, era: "Manifest Destiny", emoji: "🗺️", blurb: "Mexican War, Oregon Treaty, California gold.", approval: 55, cabinetArchetype: "experienced", scenarioKey: "manifest_destiny" },
  { key: "lincoln_61", name: "Abraham Lincoln", shortName: "Lincoln '61", party: "Republican", state: "Illinois", year: 1861, era: "Civil War", emoji: "🎩", blurb: "Union splintering. Fort Sumter weeks away. Save the republic.", approval: 55, cabinetArchetype: "experienced", scenarioKey: "civil_war" },
  { key: "grant_69", name: "Ulysses S. Grant", shortName: "Grant '69", party: "Republican", state: "Ohio", year: 1869, era: "Reconstruction", emoji: "🪖", blurb: "Reconstruction South, Gilded Age scandals, KKK suppression.", approval: 60, cabinetArchetype: "loyalists", scenarioKey: "reconstruction" },
  { key: "mckinley_97", name: "William McKinley", shortName: "McKinley '97", party: "Republican", state: "Ohio", year: 1897, era: "Gilded Age", emoji: "🎩", blurb: "Spanish-American War, annexations, gold standard.", approval: 60, cabinetArchetype: "experienced", scenarioKey: "gilded_age" },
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
  { key: "kanye_20", name: "Kanye West", shortName: "Kanye '20", party: "Independent", state: "Illinois", year: 2020, era: "Yeezy Era", emoji: "🎤", blurb: "The rapper-turned-president. Yeezy in the Oval. Sunday Service on the South Lawn, Twitter rants at 3am.", approval: 42, cabinetArchetype: "populist", scenarioKey: "peacetime" },
];

export type EraYear = {
  year: number;
  label: string;
  blurb: string;
  premium: boolean;
};

export const ERA_YEARS: EraYear[] = [
  { year: 2026, label: "Present Day", blurb: "AI, China, populism. The world you actually live in.", premium: false },
  { year: 1789, label: "Founding Era", blurb: "Washington's republic. France in revolution.", premium: true },
  { year: 1845, label: "Manifest Destiny", blurb: "Polk eyes Mexico, Oregon, California.", premium: true },
  { year: 1861, label: "Civil War", blurb: "Lincoln just inaugurated. The Union is breaking.", premium: true },
  { year: 1898, label: "Spanish-American War", blurb: "Remember the Maine. America becomes an empire.", premium: true },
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
export function countryAliasesForYear(year: number, flags: Record<string, any> = {}): Record<string, string> {
  const a: Record<string, string> = {};
  // USSR 1922–1991 / Russian Empire before
  if (year >= 1922 && year < 1992) {
    for (const c of ["Russia","Ukraine","Belarus","Kazakhstan","Uzbekistan","Turkmenistan",
      "Tajikistan","Kyrgyzstan","Armenia","Azerbaijan","Georgia","Moldova",
      "Latvia","Lithuania","Estonia"]) a[c] = "Soviet Union";
  } else if (year < 1922) {
    for (const c of ["Russia","Ukraine","Belarus","Kazakhstan","Uzbekistan","Turkmenistan",
      "Tajikistan","Kyrgyzstan","Armenia","Azerbaijan","Georgia","Moldova",
      "Latvia","Lithuania","Estonia","Finland"]) a[c] = "Russian Empire";
  }
  // Divided Germany 1949–1990
  // Divided Germany 1949–1990 unless player unified early; or stays divided/east-led per flag.
  const gStatus = flags.germany_status as string | undefined; // "unified" | "divided" | "soviet"
  if (gStatus === "unified" && year >= 1945) {
    a["Germany"] = "Germany";
  } else if (gStatus === "soviet" && year >= 1945) {
    a["Germany"] = "East Germany (Soviet)";
  } else if (year >= 1949 && year < 1990) {
    a["Germany"] = "West Germany";
  }
  // Austria-Hungary pre-1918
  if (year < 1918) {
    for (const c of ["Austria","Hungary","Czechia","Slovakia","Slovenia","Croatia",
      "Bosnia and Herz.","Bosnia and Herzegovina"]) a[c] = "Austria-Hungary";
  }
  // Ottoman Empire pre-1923
  if (year < 1923) {
    for (const c of ["Turkey","Syria","Lebanon","Jordan","Israel","Palestine","Iraq",
      "Saudi Arabia","Yemen","Bulgaria","Albania","North Macedonia","Greece"]) a[c] = "Ottoman Empire";
  }
  // Czechoslovakia 1918–1993
  if (year >= 1918 && year < 1993) { a["Czechia"] = "Czechoslovakia"; a["Slovakia"] = "Czechoslovakia"; }
  // Yugoslavia 1918–1992
  if (year >= 1918 && year < 1992) {
    for (const c of ["Serbia","Croatia","Slovenia","Bosnia and Herz.","Bosnia and Herzegovina",
      "Montenegro","North Macedonia","Kosovo"]) a[c] = "Yugoslavia";
  }
  // Vietnam split 1954–1975
  if (year >= 1954 && year < 1976) a["Vietnam"] = "South Vietnam";
  // Japanese Empire (Korea/Taiwan pre-1945)
  if (year < 1945) { a["South Korea"] = "Japan"; a["North Korea"] = "Japan"; a["Taiwan"] = "Japan"; }

  // ===== Colonial Africa & Asia =====
  if (year < 1960) {
    // French colonies
    for (const c of ["Algeria","Tunisia","Morocco","Mauritania","Senegal","Mali","Niger",
      "Burkina Faso","Côte d'Ivoire","Ivory Coast","Guinea","Benin","Chad",
      "Central African Rep.","Central African Republic","Republic of the Congo","Congo",
      "Gabon","Cameroon","Djibouti","Madagascar","Comoros"]) a[c] = "French Empire";
    // British African colonies
    for (const c of ["Nigeria","Ghana","Sierra Leone","Gambia","Kenya","Uganda","Tanzania",
      "Zambia","Zimbabwe","Malawi","Botswana","Lesotho","Eswatini","Swaziland","South Africa",
      "Sudan","Egypt","Somalia","Cyprus","Malta"]) a[c] = "British Empire";
  }
  if (year < 1947) {
    for (const c of ["India","Pakistan","Bangladesh","Myanmar","Burma","Sri Lanka"]) a[c] = "British Empire";
  }
  if (year < 1960) {
    a["Dem. Rep. Congo"] = "Belgian Congo";
    a["Democratic Republic of the Congo"] = "Belgian Congo";
    a["Rwanda"] = "Belgian Congo"; a["Burundi"] = "Belgian Congo";
  }
  if (year < 1975) {
    for (const c of ["Angola","Mozambique","Guinea-Bissau","Cape Verde","Cabo Verde",
      "São Tomé and Principe","Sao Tome and Principe","East Timor","Timor-Leste"]) a[c] = "Portuguese Empire";
  }
  if (year < 1943) { a["Libya"] = "Italian Empire"; a["Eritrea"] = "Italian Empire"; }
  if (year >= 1936 && year < 1942) a["Ethiopia"] = "Italian Empire";
  if (year < 1976) a["Western Sahara"] = "Spanish Sahara";
  if (year < 1949) a["Indonesia"] = "Dutch East Indies";
  if (year < 1954) { a["Vietnam"] = "French Indochina"; a["Laos"] = "French Indochina"; a["Cambodia"] = "French Indochina"; }
  if (year < 1946) a["Philippines"] = "U.S. Philippines";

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
