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
  { key: "kanye_20", name: "Kanye West", shortName: "Kanye '20", party: "Independent", state: "Illinois", year: 2020, era: "Yeezy Era", emoji: "🎤", blurb: "The rapper-turned-president. Yeezy in the Oval. Sunday Service on the South Lawn, Twitter rants at 3am.", approval: 42, cabinetArchetype: "populist", scenarioKey: "peacetime" },
];

// ═══════════════════════════════════════════════════════════════
// UK PRIME MINISTER PRESETS
// ═══════════════════════════════════════════════════════════════
export type UKPMPreset = {
  key: string;
  name: string;
  shortName: string;
  party: string;
  region: string;
  year: number;
  era: string;
  emoji: string;
  blurb: string;
  approval: number;
  cabinetArchetype: string;
  scenarioKey: string;
};

export const UK_PM_PRESETS: UKPMPreset[] = [
  { key: "pitt_83", name: "William Pitt the Younger", shortName: "Pitt 1783", party: "Tory", region: "South East", year: 1783, era: "Georgian", emoji: "🎩", blurb: "24 years old. American colonies just lost. Revolutionary France on the horizon.", approval: 55, cabinetArchetype: "young", scenarioKey: "uk_georgian" },
  { key: "peel_41", name: "Sir Robert Peel", shortName: "Peel 1841", party: "Conservative", region: "North West", year: 1841, era: "Repeal & Reform", emoji: "🏭", blurb: "Corn Laws, Irish Famine, the birth of modern policing.", approval: 58, cabinetArchetype: "experienced", scenarioKey: "uk_reform" },
  { key: "disraeli_74", name: "Benjamin Disraeli", shortName: "Disraeli 1874", party: "Conservative", region: "London", year: 1874, era: "Imperial Zenith", emoji: "👑", blurb: "Empire at its widest. Suez Canal, Queen Empress of India, the Eastern Question.", approval: 62, cabinetArchetype: "loyalists", scenarioKey: "uk_empire" },
  { key: "gladstone_80", name: "William Gladstone", shortName: "Gladstone 1880", party: "Liberal", region: "North West", year: 1880, era: "Late Victorian", emoji: "📖", blurb: "Ireland burning, Sudan crumbling, Gordon at Khartoum. The Grand Old Man's second act.", approval: 60, cabinetArchetype: "experienced", scenarioKey: "uk_empire" },
  { key: "asquith_08", name: "H. H. Asquith", shortName: "Asquith 1908", party: "Liberal", region: "Yorkshire & Humber", year: 1908, era: "Edwardian Twilight", emoji: "🎩", blurb: "House of Lords crisis, suffragettes, dreadnought race with Germany.", approval: 58, cabinetArchetype: "experienced", scenarioKey: "uk_edwardian" },
  { key: "lloyd_george_16", name: "David Lloyd George", shortName: "Lloyd George 1916", party: "Liberal", region: "Wales", year: 1916, era: "Great War", emoji: "🎖️", blurb: "Somme aftermath. Coalition takeover. Total war on all fronts.", approval: 62, cabinetArchetype: "mixed", scenarioKey: "uk_ww1" },
  { key: "chamberlain_37", name: "Neville Chamberlain", shortName: "Chamberlain 1937", party: "Conservative", region: "West Midlands", year: 1937, era: "Appeasement", emoji: "☂️", blurb: "Hitler in the Rhineland. Peace for our time — or the last chance to stop him.", approval: 55, cabinetArchetype: "experienced", scenarioKey: "uk_appeasement" },
  { key: "churchill_40", name: "Winston Churchill", shortName: "Churchill 1940", party: "Conservative", region: "South East", year: 1940, era: "Finest Hour", emoji: "🚬", blurb: "France fallen. Britain alone. The Battle of Britain begins in weeks.", approval: 68, cabinetArchetype: "mixed", scenarioKey: "uk_ww2" },
  { key: "attlee_45", name: "Clement Attlee", shortName: "Attlee 1945", party: "Labour", region: "London", year: 1945, era: "New Jerusalem", emoji: "🏥", blurb: "Bankrupt, victorious, exhausted. Build the NHS, lose the Empire, start the Cold War.", approval: 62, cabinetArchetype: "experienced", scenarioKey: "uk_postwar" },
  { key: "eden_55", name: "Anthony Eden", shortName: "Eden 1955", party: "Conservative", region: "South East", year: 1955, era: "Suez Twilight", emoji: "🎩", blurb: "Churchill's chosen heir. Nasser nationalises Suez next year. The end of empire looms.", approval: 60, cabinetArchetype: "loyalists", scenarioKey: "uk_suez" },
  { key: "macmillan_57", name: "Harold Macmillan", shortName: "Macmillan 1957", party: "Conservative", region: "London", year: 1957, era: "Never Had It So Good", emoji: "🎩", blurb: "Post-Suez wreckage, decolonisation, Berlin & Cuba around the corner.", approval: 55, cabinetArchetype: "mixed", scenarioKey: "uk_coldwar" },
  { key: "wilson_64", name: "Harold Wilson", shortName: "Wilson 1964", party: "Labour", region: "Yorkshire & Humber", year: 1964, era: "White Heat", emoji: "🌡️", blurb: "White heat of technology. Devaluation, Vietnam pressure, the sixties boiling.", approval: 58, cabinetArchetype: "mixed", scenarioKey: "uk_60s" },
  { key: "callaghan_76", name: "James Callaghan", shortName: "Callaghan 1976", party: "Labour", region: "South West", year: 1976, era: "Sick Man of Europe", emoji: "📉", blurb: "IMF bailout, stagflation, Winter of Discontent months away.", approval: 45, cabinetArchetype: "experienced", scenarioKey: "uk_discontent" },
  { key: "thatcher_79", name: "Margaret Thatcher", shortName: "Thatcher 1979", party: "Conservative", region: "East Midlands", year: 1979, era: "Iron Lady", emoji: "👜", blurb: "The lady's not for turning. Miners, Falklands, monetarism, the poll tax to come.", approval: 52, cabinetArchetype: "loyalists", scenarioKey: "uk_thatcher" },
  { key: "major_90", name: "John Major", shortName: "Major 1990", party: "Conservative", region: "East of England", year: 1990, era: "Back to Basics", emoji: "🥣", blurb: "Post-Thatcher. Recession, Maastricht wars, Black Wednesday inbound.", approval: 50, cabinetArchetype: "experienced", scenarioKey: "uk_90s" },
  { key: "blair_97", name: "Tony Blair", shortName: "Blair 1997", party: "Labour", region: "North East", year: 1997, era: "Cool Britannia", emoji: "🎸", blurb: "Landslide. Devolution, Good Friday, Kosovo, Iraq waiting in the wings.", approval: 70, cabinetArchetype: "young", scenarioKey: "uk_newlabour" },
  { key: "brown_07", name: "Gordon Brown", shortName: "Brown 2007", party: "Labour", region: "Scotland", year: 2007, era: "Credit Crunch", emoji: "💷", blurb: "Chancellor turned PM. Northern Rock queues within months. The world about to burn.", approval: 48, cabinetArchetype: "experienced", scenarioKey: "uk_crunch" },
  { key: "cameron_10", name: "David Cameron", shortName: "Cameron 2010", party: "Conservative", region: "South West", year: 2010, era: "Austerity Coalition", emoji: "🐷", blurb: "Coalition with LibDems. Austerity, Scottish referendum, Brexit vote coming.", approval: 55, cabinetArchetype: "mixed", scenarioKey: "uk_austerity" },
  { key: "may_16", name: "Theresa May", shortName: "May 2016", party: "Conservative", region: "South East", year: 2016, era: "Brexit Britain", emoji: "🎽", blurb: "Brexit means Brexit. Vicar's daughter meets DUP, ERG and Boris.", approval: 48, cabinetArchetype: "experienced", scenarioKey: "uk_brexit" },
  { key: "johnson_19", name: "Boris Johnson", shortName: "Johnson 2019", party: "Conservative", region: "London", year: 2019, era: "Get Brexit Done", emoji: "🎢", blurb: "Landslide majority, pandemic, parties, Ukraine. Chaos incarnate.", approval: 52, cabinetArchetype: "populist", scenarioKey: "uk_covid" },
  { key: "starmer_24", name: "Keir Starmer", shortName: "Starmer 2024", party: "Labour", region: "London", year: 2024, era: "Change", emoji: "⚖️", blurb: "Ex-DPP, landslide over Sunak. Sluggish economy, Reform surging, allies edgy.", approval: 51, cabinetArchetype: "experienced", scenarioKey: "uk_change" },
];

export type UKEraYear = {
  year: number;
  label: string;
  blurb: string;
  premium: boolean;
};

export const UK_ERA_YEARS: UKEraYear[] = [
  { year: 2026, label: "Present Day", blurb: "Post-Brexit Britain. Reform surging. NHS on life support.", premium: false },
  { year: 1783, label: "Georgian Britain", blurb: "American war lost. King George mad. Revolution across the Channel.", premium: true },
  { year: 1841, label: "Age of Reform", blurb: "Chartists, Corn Laws, the Irish famine on the horizon.", premium: true },
  { year: 1874, label: "Imperial Zenith", blurb: "Empire on which the sun never sets. Queen Empress of India.", premium: true },
  { year: 1908, label: "Edwardian Twilight", blurb: "Suffragettes, Lords crisis, the Kaiser building his fleet.", premium: true },
  { year: 1916, label: "Great War", blurb: "The Somme, U-boats, coalition politics. Bleed Germany or lose everything.", premium: true },
  { year: 1940, label: "Finest Hour", blurb: "France fallen. Britain alone. Blitz weeks away.", premium: true },
  { year: 1945, label: "New Jerusalem", blurb: "Victory, bankruptcy, Empire dissolving, NHS to be built.", premium: true },
  { year: 1956, label: "Suez Crisis", blurb: "Nasser nationalises Suez. Empire's dying act.", premium: true },
  { year: 1979, label: "Winter of Discontent", blurb: "Bin bags in Leicester Square, IMF at the door, Thatcher rising.", premium: true },
  { year: 1997, label: "Cool Britannia", blurb: "Labour landslide, devolution, Good Friday, the euro question.", premium: true },
  { year: 2016, label: "Brexit Referendum", blurb: "Leave wins by 4 points. Now what?", premium: true },
];

// UK-specific scenarios keyed by scenario.key
export type UKScenarioSeed = {
  key: string; label: string; emoji: string; desc: string;
  statOverrides?: Record<string, number>;
  relationOverrides?: Record<string, number>;
  approval?: number;
  premium?: boolean;
  years?: number[];
  events: { title: string; description: string; severity: string }[];
};

export const UK_SCENARIOS: UKScenarioSeed[] = [
  { key: "uk_peacetime", label: "Steady State", emoji: "🌤️",
    desc: "No crises. Full inbox but nothing on fire. Build a legacy from a clean slate.",
    events: [] },
  { key: "uk_change", label: "The Change Mandate", emoji: "⚖️",
    desc: "Landslide majority, sluggish economy, Reform UK snapping at your heels.",
    statOverrides: { gdp_growth: 0.6, unemployment: 4.3, inflation: 2.5, consumer_confidence: 52, market_index: -2 },
    approval: 51, years: [2024, 2026],
    events: [
      { title: "NHS Winter Crisis", description: "A&E waiting times hit 12 hours. Junior doctors threaten fresh strikes.", severity: "high" },
      { title: "Reform UK Poll Surge", description: "Reform pulls level with Labour in three by-election marginals.", severity: "moderate" },
    ] },
  { key: "uk_brexit", label: "Brexit Aftermath", emoji: "🇪🇺",
    desc: "Leave has won. Article 50 unsent. Cabinet split, markets bleeding, Scotland restless.",
    statOverrides: { gdp_growth: 1.4, unemployment: 4.9, inflation: 0.8, consumer_confidence: 42, market_index: -9 },
    relationOverrides: { "European Union": 40, France: 55, Germany: 58, "United States": 78 },
    approval: 46, years: [2016],
    events: [
      { title: "Sterling in Freefall", description: "GBP hits 30-year low. Bank of England demands guidance.", severity: "critical" },
      { title: "Sturgeon Threatens IndyRef2", description: "Scotland voted Remain. Holyrood signals a second independence vote.", severity: "high" },
    ] },
  { key: "uk_covid", label: "Pandemic Britain", emoji: "🦠",
    desc: "A novel virus overwhelms the NHS. Lockdowns loom, Chancellor demands furlough scheme.",
    statOverrides: { gdp_growth: -3.2, unemployment: 5.5, consumer_confidence: 34 },
    approval: 48, years: [2019, 2026],
    events: [
      { title: "SAGE Recommends Full Lockdown", description: "R above 3. ICU capacity 8 days from collapse.", severity: "critical" },
      { title: "Vaccine Taskforce Formed", description: "Oxford/AstraZeneca and Pfizer offer first-in-line deals — for a price.", severity: "high" },
    ] },
  { key: "uk_ww2", label: "Finest Hour", emoji: "🇬🇧",
    desc: "France has fallen. Britain stands alone. The Battle of Britain begins in weeks.",
    statOverrides: { gdp_growth: 4.5, unemployment: 1.2, inflation: 5.6, consumer_confidence: 60, market_index: -8 },
    relationOverrides: { Germany: 2, "United States": 70, France: 15, "Soviet Union": 25, Japan: 15 },
    approval: 68, years: [1940],
    events: [
      { title: "Luftwaffe Massing in France", description: "RAF outnumbered 3 to 1. Fighter Command demands Spitfire priority.", severity: "critical" },
      { title: "US Destroyers-for-Bases Deal", description: "Roosevelt offers 50 old destroyers for Atlantic bases. Cabinet split.", severity: "high" },
      { title: "Dunkirk Evacuation", description: "338,000 rescued. Army has lost its equipment. Home defence bare.", severity: "critical" },
    ] },
  { key: "uk_ww1", label: "Great War Coalition", emoji: "🎖️",
    desc: "Somme aftermath. Millions dead. Coalition government, U-boats sinking merchantmen.",
    statOverrides: { gdp_growth: 2.8, unemployment: 0.9, inflation: 12.5, consumer_confidence: 45, market_index: -6 },
    relationOverrides: { Germany: 3, "Ottoman Empire": 4, "United States": 70, France: 90, Russia: 55 },
    approval: 62, years: [1916],
    events: [
      { title: "Unrestricted U-boat Warfare", description: "Merchant losses at record. Six weeks of food left.", severity: "critical" },
      { title: "Easter Rising Aftermath", description: "Irish opinion hardens against London. Conscription off the table for Ireland.", severity: "high" },
    ] },
  { key: "uk_thatcher", label: "The Iron Lady", emoji: "👜",
    desc: "Inflation 15%, unions in the streets, the Falklands looming.",
    statOverrides: { gdp_growth: -2.2, unemployment: 5.4, inflation: 15.6, consumer_confidence: 30, market_index: -4 },
    approval: 44, years: [1979],
    events: [
      { title: "Steel Strike Nationwide", description: "British Steel walks out. Manufacturing seizes.", severity: "high" },
      { title: "Argentine Junta Sabre-Rattling", description: "Buenos Aires talks up sovereignty over the Falklands.", severity: "moderate" },
    ] },
  { key: "uk_suez", label: "Suez Crisis", emoji: "🏺", premium: true,
    desc: "Nasser has nationalised the canal. Cabinet plotting with France and Israel. The Americans furious.",
    statOverrides: { gdp_growth: 2.1, unemployment: 1.4, inflation: 4.9, consumer_confidence: 44, market_index: -5 },
    relationOverrides: { "United States": 45, Egypt: 8, France: 88, Israel: 82, "Soviet Union": 10 },
    approval: 55, years: [1956],
    events: [
      { title: "Operation Musketeer on the Table", description: "MI6 briefs a covert intervention with Paris and Tel Aviv.", severity: "critical" },
      { title: "Sterling Under Speculative Attack", description: "Reserves haemorrhaging. Only Washington can stop the run.", severity: "critical" },
    ] },
  { key: "uk_empire", label: "Imperial Governance", emoji: "👑", premium: true,
    desc: "The sun never sets. But India rumbles, Ireland burns, and Berlin is building a fleet.",
    statOverrides: { gdp_growth: 2.4, unemployment: 3.2, inflation: 1.1, consumer_confidence: 60 },
    relationOverrides: { "German Empire": 40, "Russian Empire": 50, "Ottoman Empire": 45, "United States": 70 },
    approval: 62, years: [1874, 1908],
    events: [
      { title: "Home Rule Crisis in Ireland", description: "Ulster Unionists arming. Nationalists demand a bill this session.", severity: "high" },
    ] },
  { key: "uk_crunch", label: "Credit Crunch", emoji: "💷", premium: true,
    desc: "Northern Rock queues, Lehman weeks away, RBS teetering.",
    statOverrides: { gdp_growth: -1.8, unemployment: 6.1, inflation: 3.6, consumer_confidence: 32, market_index: -18 },
    approval: 40, years: [2007],
    events: [
      { title: "Northern Rock Run", description: "First bank run since 1866. Cabinet must decide on nationalisation.", severity: "critical" },
      { title: "Global Interbank Frozen", description: "LIBOR spikes. FSA warns of imminent multi-bank failure.", severity: "critical" },
    ] },
  { key: "uk_civil", label: "Constitutional Crisis", emoji: "📜", premium: true,
    desc: "Scotland votes to leave. Northern Ireland demands a border poll. Wales stirs.",
    statOverrides: { gdp_growth: -0.5, unemployment: 4.8, inflation: 3.0, consumer_confidence: 30, market_index: -12 },
    approval: 38, years: [2026],
    events: [
      { title: "Yes Wins IndyRef", description: "52-48 for Scottish independence. Sterling collapses.", severity: "critical" },
      { title: "Stormont Suspended", description: "DUP walks. Direct rule from Westminster on the table again.", severity: "high" },
    ] },
];



export type EraYear = {
  year: number;
  label: string;
  blurb: string;
  premium: boolean;
};

export const ERA_YEARS: EraYear[] = [
  { year: 2026, label: "Present Day", blurb: "AI, China, populism. The world you actually live in.", premium: false },
  { year: 2024, label: "Fractured Order", blurb: "Ukraine grinds on, Gaza burns, Houthis close the Red Sea.", premium: true },
  { year: 2020, label: "Pandemic Year", blurb: "COVID-19, lockdowns, unrest, and a Taliban deal to honor.", premium: true },
  { year: 2016, label: "Populist Wave", blurb: "Brexit, ISIS on the run, Russia meddling, Afghanistan unfinished.", premium: true },
  { year: 2012, label: "Drawdown", blurb: "Arab Spring aftershocks, Afghan surge winding down.", premium: true },
  { year: 2008, label: "Two Wars & a Crash", blurb: "Lehman collapses while Iraq and Afghanistan grind on.", premium: true },
  { year: 2004, label: "Iraq Insurgency", blurb: "Fallujah, Abu Ghraib, a nation split down the middle.", premium: true },
  { year: 2000, label: "Millennium", blurb: "Dot-com peak, budget surplus, Al-Qaeda rising unseen.", premium: true },
  { year: 1996, label: "Peace Dividend", blurb: "Boom economy, Bosnia peacekeeping, the internet arrives.", premium: true },
  { year: 1992, label: "New World Order", blurb: "USSR gone, recession at home, famine in Somalia.", premium: true },
  { year: 1988, label: "Cold War Thaw", blurb: "Gorbachev, glasnost, and the Wall starting to crack.", premium: true },
  { year: 1984, label: "Morning in America", blurb: "Reagan-era arms race, Lebanon, Central America.", premium: true },
  { year: 1980, label: "Malaise", blurb: "Iran hostages, gas lines, Soviets in Afghanistan.", premium: true },
  { year: 1976, label: "Bicentennial", blurb: "Post-Watergate hangover, stagflation, détente.", premium: true },
  { year: 1972, label: "Vietnamization", blurb: "Easter Offensive, Paris peace talks, Nixon to China.", premium: true },
  { year: 1968, label: "Year of Upheaval", blurb: "Tet Offensive, assassinations, cities on fire.", premium: true },
  { year: 1964, label: "Great Society", blurb: "Civil Rights Act, Gulf of Tonkin, advisers in Vietnam.", premium: true },
  { year: 1960, label: "New Frontier", blurb: "Space race, Cuba turning red, Berlin tensions.", premium: true },
  { year: 1956, label: "Suez & Hungary", blurb: "Sputnik looms, Suez crisis, Soviet tanks in Budapest.", premium: true },
  { year: 1952, label: "Korean Stalemate", blurb: "Trench war on the 38th parallel, McCarthyism at home.", premium: true },
  { year: 1948, label: "Iron Curtain", blurb: "Berlin Airlift, Marshall Plan, the Cold War begins.", premium: true },
  { year: 1944, label: "World War II", blurb: "D-Day looms. War on two oceans. Total mobilization.", premium: true },
  { year: 1933, label: "Great Depression", blurb: "Banks failing. 25% unemployment. The New Deal begins.", premium: true },
  { year: 1914, label: "Great War", blurb: "Europe sleepwalks into the trenches.", premium: true },
  { year: 1898, label: "Spanish-American War", blurb: "Remember the Maine. America becomes an empire.", premium: true },
  { year: 1861, label: "Civil War", blurb: "Lincoln just inaugurated. The Union is breaking.", premium: true },
  { year: 1845, label: "Manifest Destiny", blurb: "Polk eyes Mexico, Oregon, California.", premium: true },
  { year: 1789, label: "Founding Era", blurb: "Washington's republic. France in revolution.", premium: true },
];

/** Wars a new administration inherits on each four-year start date (shown during setup). */
export const INHERITED_WARS: Record<number, string[]> = {
  1944: ["World War II — Europe (vs Germany)", "World War II — Pacific (vs Japan)"],
  1952: ["Korean War (vs North Korea & China)"],
  1964: ["Vietnam — advisory mission"],
  1968: ["Vietnam War (post-Tet)"],
  1972: ["Vietnam War (Vietnamization)"],
  1992: ["Somalia relief operation"],
  1996: ["Bosnia peacekeeping (IFOR)"],
  2004: ["Iraq War", "War in Afghanistan"],
  2008: ["Iraq War", "War in Afghanistan"],
  2012: ["War in Afghanistan"],
  2016: ["Campaign against ISIS", "War in Afghanistan"],
  2020: ["Afghanistan withdrawal"],
  2024: ["Red Sea operations vs Houthis"],
};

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
