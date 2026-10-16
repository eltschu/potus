// POTUS Simulator AI brain.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { AsyncLocalStorage } from "node:async_hooks";
import { jsonrepair } from "npm:jsonrepair@3.13.1";
import { cabinetForPreset, headsOfStateForYear } from "./historical.ts";

// Per-request locale context — set once in the dispatcher (when we know which
// campaign is being acted on) and read inside callAI so every AI call in this
// request automatically gets the right LOCALE_OVERRIDE preamble.
const localeStore = new AsyncLocalStorage<{ country: string; mods?: Record<string, any>; memory?: string; dateLine?: string }>();
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
/** Calendar date for a campaign clock. Terms begin on inauguration day (Jan 20). */
function inGameDate(startYear: number, week: number) {
  const base = Date.UTC(startYear || 2026, 0, 20);
  const d = new Date(base + Math.max(0, (week || 1) - 1) * 7 * 86400000);
  return { year: d.getUTCFullYear(), month: MONTHS[d.getUTCMonth()], label: `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}` };
}
function turnWeeks(mods: any): number { return mods?.time_scale === "month" ? 4 : 1; }
function currentCountry(): string { return localeStore.getStore()?.country || "US"; }
function currentMods(): Record<string, any> { return localeStore.getStore()?.mods || {}; }

function modsDirective(mods: Record<string, any>): string {
  const parts: string[] = [];
  if (mods?.nsfw_mode) {
    parts.push("NSFW MODE ENABLED (18+ campaign). The player has opted in to mature content. You MAY use crude language, profanity, explicit sex scandals, drug references, graphic violence descriptions, and adult humor in news headlines, tweets, event descriptions, and pundit reactions. Lean into tabloid-style salaciousness where realistic. Still no illegal content involving minors or non-consensual acts — keep it adult, not evil.");
  }
  if (mods?.chaos_mode) {
    parts.push("CHAOS MODE: Every week, inject at least ONE completely unpredictable, wild curveball event unrelated to current storylines (freak natural disaster, celebrity political stunt, viral cult, bizarre foreign incident, rogue AI, mass UFO sighting, etc.). Escalate weirdness weekly.");
  }
  if (mods?.alt_history) {
    parts.push("ALT-HISTORY MODE: History is a suggestion. Feel free to introduce anachronistic tech, resurrected historical figures, alternate outcomes, and fantastical geopolitical twists (Napoleon returns, USSR never fell, moon colony 1965). Have fun with it while keeping the political simulation coherent.");
  }
  if (mods?.paranormal) {
    parts.push("PARANORMAL MODE: Weekly weird intel — UFO encounters, cryptid sightings, occult briefings, Area 51 leaks, MKULTRA-style black projects. Treat them as real intelligence items the President must react to.");
  }
  if (mods?.spy_mode) {
    parts.push("SPY & INTELLIGENCE MODE: Every week surface at least one era-accurate intelligence item for the President to act on via a decision or inbox message from the intelligence chief: a covert operation proposal (regime change, sabotage, rendition, election interference), a suspected mole or defector, a leaked classified document, or a foreign spy scandal. Covert actions the player approved earlier must have realistic consequences: most stay secret, but some are EXPOSED later by journalists or congressional committees, causing scandal, diplomatic fallout and approval loss. Use real agencies of the era (OSS/CIA/NSA, MI6 in UK mode) and the rival services (KGB, Stasi, MSS, etc.).");
  }
  if (mods?.supreme_court) {
    parts.push("SUPREME COURT MODE: Track the nine justices realistically for the era (real names for real years). Roughly every 40-80 weeks a justice retires or dies; send an inbox message and surface a nomination decision so the President names a nominee, then the Senate confirms or rejects based on its composition. A few times per term the Court hands down a landmark ruling on a real-style case; it may uphold or STRIKE DOWN laws the player signed or executive orders, matching the Court's ideological balance. Report rulings in headlines and papers. In UK mode use the UK Supreme Court / Law Lords and judicial review instead.");
  }
  return parts.join(" ");
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Scripted history beats — when the in-game year matches a real-world flashpoint,
// the weekly tick injects a hint so the AI surfaces it as a player decision.
// Keyed roughly by year window; returns one beat per (year, week) so it doesn't
// fire every single tick.
function scriptedHistoricalBeat(year: number, week: number): string | null {
  const beats: Array<{ y: [number, number]; weekMod?: number; text: string }> = [
    { y: [1861, 1861], text: "Fort Sumter has been fired upon. Demand the player choose: full mobilization, blockade only, or negotiate to preserve the Union." },
    { y: [1862, 1862], text: "Slavery is splitting the cabinet. Surface a decision: issue an Emancipation Proclamation now, or wait for a Union battlefield win." },
    { y: [1914, 1914], text: "Archduke assassinated. Europe is mobilizing. Surface a decision: declare neutrality, mediate, or quietly arm the Entente." },
    { y: [1917, 1917], text: "Zimmermann Telegram intercepted. Surface a decision: declare war on Germany, sever ties only, or publish and wait." },
    { y: [1933, 1934], weekMod: 6, text: "Banks failing nationwide. Surface a decision: declare a bank holiday + emergency banking act, nationalize the worst, or let the market clear." },
    { y: [1939, 1941], weekMod: 8, text: "Europe at war. Surface a decision: Lend-Lease to Britain/USSR, isolationist stance, or covert escalation." },
    { y: [1945, 1945], text: "Trinity test succeeded. Surface a decision: drop the bomb on Japan, demonstrate it offshore, or invade with conventional forces (est. 500k US casualties)." },
    { y: [1947, 1949], weekMod: 10, text: "Stalin blockades West Berlin. Surface a decision: airlift, armored convoy through the corridor, or cede West Berlin." },
    { y: [1950, 1950], text: "North Korea invades South. Surface a decision: full UN intervention, advisors only, or accept the new border." },
    { y: [1961, 1961], text: "East Germany begins the Berlin Wall. Surface a decision: tear it down with tanks, formal protest only, or push for German reunification (risks war with USSR)." },
    { y: [1962, 1962], text: "Soviet missiles photographed in Cuba. Surface a decision: airstrike + invasion, naval quarantine, or secret missile swap (Turkey for Cuba)." },
    { y: [1963, 1965], weekMod: 12, text: "Vietnam advisors taking fire. Surface a decision: escalate to ground combat troops, advisors only, or full withdrawal." },
    { y: [1968, 1968], text: "Tet Offensive. Surface a decision: surge 200k more troops, Vietnamization, or unilateral withdrawal." },
    { y: [1973, 1974], weekMod: 12, text: "OPEC oil embargo. Surface a decision: strategic petroleum reserve + price controls, military pressure on Saudi, or pivot hard to domestic drilling/nuclear." },
    { y: [1979, 1980], weekMod: 4, text: "American hostages held in Tehran. Surface a decision: military rescue (Eagle Claw), sustained sanctions, or negotiate via Algeria." },
    { y: [1983, 1983], text: "Soviet shootdown of KAL 007. Surface a decision: sever all Soviet ties, sanction only, or use to push arms-control talks." },
    { y: [1989, 1990], weekMod: 8, text: "Berlin Wall is falling. Surface a decision: push for full German reunification inside NATO, neutral unified Germany, or status quo (risks alienating Gorbachev OR the West)." },
    { y: [1990, 1991], weekMod: 6, text: "Saddam invades Kuwait. Surface a decision: Desert Storm coalition, sanctions only, or accept new Iraqi borders." },
    { y: [1991, 1991], text: "USSR is collapsing. Surface a decision: aggressively expand NATO east, Marshall-Plan-style aid to Russia, or hands-off." },
    { y: [1994, 1994], text: "Rwandan genocide unfolding. Surface a decision: lead UN intervention, evacuate westerners only, or push African Union to act." },
    { y: [1999, 1999], text: "Serb forces ethnically cleansing Kosovo. Surface a decision: NATO airstrikes, ground invasion, or diplomatic pressure only." },
    { y: [2001, 2001], text: "9/11 attacks. Surface a decision: invade Afghanistan, special-ops + drone campaign, or treat as criminal investigation." },
    { y: [2003, 2003], text: "WMD case for Iraq is shaky. Surface a decision: invade anyway, continued inspections, or pivot fully to Afghanistan." },
    { y: [2008, 2009], weekMod: 4, text: "Financial system in freefall. Surface a decision: TARP bailouts, nationalize the banks, or let them fail and rebuild." },
    { y: [2011, 2011], text: "Arab Spring + Bin Laden located in Pakistan. Surface a decision: SEAL raid, drone strike, or coordinate with Pakistan." },
    { y: [2014, 2014], text: "Russia annexes Crimea. Surface a decision: arm Ukraine now, sanctions only, or accept the annexation to preserve the broader relationship." },
    { y: [2022, 2022], text: "Russia invades Ukraine in full. Surface a decision: maximum weapons + intel + no-fly zone debate, weapons only, or push hard for ceasefire on current lines." },
  ];
  for (const b of beats) {
    if (year >= b.y[0] && year <= b.y[1]) {
      if (b.weekMod && (week % b.weekMod) !== 1) continue;
      return b.text;
    }
  }
  return null;
}

// Groq (OpenAI-compatible) — used for ALL AI calls
// llama-3.3-70b for complex/structured tasks (advance_week, seeding, tool calls)
// llama-3.1-8b-instant for lightweight conversational replies — ~5x faster, far cheaper
// gpt-oss-120b on Groq has ~5x higher TPD limits than llama-3.3-70b with comparable quality,
// drastically reducing rate-limit stalls without degrading output.

// ===== Game timing constants (4-yr term) =====
const TERM_WEEKS = 208;
const MIDTERM_WEEK = 104;
const PRESIDENTIAL_WEEK = 208;
const CAMPAIGN_OPENS_WEEK = 182;

const VOTER_TYPES = [
  "Working-class union member (Rust Belt)",
  "Suburban moderate mom (swing district)",
  "Evangelical conservative (Deep South)",
  "Progressive college student (West Coast)",
  "Small business owner (Sun Belt)",
  "Retired senior on fixed income (Florida)",
  "Latino service worker (Southwest)",
  "Black church-going professional (Atlanta)",
  "Tech worker (Bay Area)",
  "Farmer (Iowa)",
  "Veteran (Texas)",
  "Libertarian gun owner (Mountain West)",
  "Asian-American immigrant (NYC suburbs)",
  "Coal-country worker (Appalachia)",
  "Independent gig worker (Vegas)",
];

const STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];

const STAFF_DEFS = [
  { role: "Vice President", category: "cabinet", appointable: true },
  { role: "Secretary of State", category: "cabinet", appointable: true },
  { role: "Secretary of Treasury", category: "cabinet", appointable: true },
  { role: "Secretary of Defense", category: "cabinet", appointable: true },
  { role: "Attorney General", category: "cabinet", appointable: true },
  { role: "Secretary of Homeland Security", category: "cabinet", appointable: true },
  { role: "Secretary of Energy", category: "cabinet", appointable: true },
  { role: "Secretary of Health & Human Services", category: "cabinet", appointable: true },
  { role: "Secretary of Commerce", category: "cabinet", appointable: true },
  { role: "Secretary of Education", category: "cabinet", appointable: true },
  { role: "White House Chief of Staff", category: "wh_staff", appointable: true },
  { role: "Press Secretary", category: "wh_staff", appointable: true },
  { role: "National Security Advisor", category: "wh_staff", appointable: true },
  { role: "Senior Political Advisor", category: "wh_staff", appointable: true },
  { role: "White House Counsel", category: "wh_staff", appointable: true },
  { role: "UN Ambassador", category: "wh_staff", appointable: true },
  { role: "Speaker of the House", category: "other", appointable: false },
  { role: "Senate Majority Leader", category: "other", appointable: false },
  { role: "Senate Minority Leader", category: "other", appointable: false },
  { role: "Chairman of the Joint Chiefs", category: "other", appointable: true },
  { role: "Federal Reserve Chair", category: "other", appointable: false },
  { role: "Director of the CIA", category: "other", appointable: true },
  { role: "Director of the FBI", category: "other", appointable: true },
  { role: "Chief Justice of the Supreme Court", category: "other", appointable: false },
];

// ===== UK MODE =====
// Parallel cabinet definition used when campaigns.country === 'UK'.
const UK_STAFF_DEFS = [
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
  { role: "Environment, Food & Rural Affairs Secretary", category: "cabinet", appointable: true },
  { role: "Levelling Up, Housing & Communities Secretary", category: "cabinet", appointable: true },
  { role: "Culture, Media & Sport Secretary", category: "cabinet", appointable: true },
  { role: "Northern Ireland Secretary", category: "cabinet", appointable: true },
  { role: "Scotland Secretary", category: "cabinet", appointable: true },
  { role: "Wales Secretary", category: "cabinet", appointable: true },
  { role: "Chief Whip", category: "wh_staff", appointable: true },
  { role: "Downing Street Chief of Staff", category: "wh_staff", appointable: true },
  { role: "No. 10 Press Secretary", category: "wh_staff", appointable: true },
  { role: "National Security Adviser", category: "wh_staff", appointable: true },
  { role: "Cabinet Secretary (Head of Civil Service)", category: "wh_staff", appointable: false },
  { role: "UK Permanent Representative to the UN", category: "wh_staff", appointable: true },
  { role: "Chief of the Defence Staff", category: "other", appointable: true },
  { role: "Director-General of MI5", category: "other", appointable: true },
  { role: "Chief of MI6 (SIS)", category: "other", appointable: true },
  { role: "Director of GCHQ", category: "other", appointable: true },
  { role: "Governor of the Bank of England", category: "other", appointable: false },
  { role: "Speaker of the House of Commons", category: "other", appointable: false },
  { role: "Leader of the Opposition", category: "other", appointable: false },
  { role: "Lord Chief Justice", category: "other", appointable: false },
];

// UK mode: USA becomes a foreign ally (the player is no longer the USA).
// We start from HEADS_OF_STATE, drop the UK entry, and add the USA.
function ukHeadsOfState() {
  const filtered = HEADS_OF_STATE.filter(h => h.country !== "United Kingdom");
  return [
    { country: "United States", name: "Joseph R. Biden Jr.", title: "President of the United States", is_key: true, is_p5: true, persona: "America's elderly Democratic president. Treats the UK as the indispensable ally but expects the PM to fall in line on China, Russia and the Middle East.", relation: 85 },
    ...filtered,
  ];
}

function localeDirective(country?: string | null): string {
  if (country !== "UK") return "";
  return [
    "LOCALE OVERRIDE — UNITED KINGDOM MODE (MANDATORY, OVERRIDES ANY US LANGUAGE BELOW).",
    "The player is the PRIME MINISTER of the UNITED KINGDOM. NEVER refer to them as President, POTUS, or as American.",
    "Forbidden terms: President / POTUS / White House / Oval Office / Congress / Senate / House of Representatives / Capitol Hill / US states / Republicans / Democrats / Dollar / $ / Federal Reserve / Pentagon / SecDef / Joint Chiefs / Speaker of the House / Chief Justice / FBI / CIA / DHS / National Guard / 'America' / 'Americans'.",
    "Always use: Prime Minister / PM, No. 10 / Downing Street, Parliament, House of Commons (MPs), House of Lords, Westminster, UK regions (Scotland, Wales, NI, English regions), Labour / Conservative / Liberal Democrat / Reform UK / Green / SNP, Pound Sterling £, Bank of England, MOD, Chief of the Defence Staff (CDS), MI5 / MI6 / GCHQ, Metropolitan Police, NHS, Whitehall, Cabinet Secretary, the United Kingdom / Britain / the British.",
    "All economic figures in £ Sterling. All armed forces are HM Armed Forces (Royal Navy, British Army, RAF, Royal Marines, SAS/SBS). Nuclear deterrent is Trident (Vanguard-class SSBNs).",
    "Foreign policy framed from the UK perspective — the USA is a powerful foreign ally, NEVER 'us'.",
    "Cabinet roles are UK roles only (Chancellor of the Exchequer, Foreign Secretary, Home Secretary, Defence Secretary, etc.).",
    "Address the player as 'Prime Minister' (or 'PM'). Use British English spelling where natural (defence, programme, organisation, colour, behaviour).",
  ].join(" ");
}

function injectLocale(messages: any[], country?: string | null, mods?: Record<string, any>) {
  const dir = localeDirective(country);
  const mDir = modsDirective(mods ?? currentMods());
  const preambles: any[] = [];
  if (dir) preambles.push({ role: "system", content: dir });
  if (mDir) preambles.push({ role: "system", content: mDir });
  if (!preambles.length) return messages;
  return [...preambles, ...messages];
}

async function loadCountryAndMods(supabase: any, campaignId: string): Promise<{ country: string; mods: Record<string, any>; dateLine?: string }> {
  const { data } = await supabase.from("campaigns").select("country, mods, start_year, current_week").eq("id", campaignId).maybeSingle();
  const mods = (data?.mods as any) || {};
  let dateLine: string | undefined;
  if (data) {
    const d = inGameDate(Number(data.start_year || 2026), Number(data.current_week || 1));
    const pace = turnWeeks(mods) === 4 ? "Each turn is ONE MONTH (4 weeks)." : "Each turn is ONE WEEK.";
    dateLine = `CURRENT IN-GAME DATE: ${d.label} (campaign week ${data.current_week || 1}). THE YEAR IS ${d.year}. ${pace} Everything you write — people in office, technology, prices, slang, organisations, wars, media — must be accurate for ${d.month} ${d.year}. Never mention events after this date as if they happened.`;
  }
  return { country: data?.country || "US", mods, dateLine };
}
async function loadCountry(supabase: any, campaignId: string): Promise<string> {
  const { country } = await loadCountryAndMods(supabase, campaignId);
  return country;
}

const CAMPAIGN_STAFF_DEFS = [
  { role: "Campaign Manager", cost: 5 },
  { role: "Pollster", cost: 3 },
  { role: "Communications Director", cost: 3 },
  { role: "Field Director", cost: 4 },
  { role: "Digital Strategist", cost: 2 },
  { role: "Finance Chair", cost: 4 },
];

// ===== REAL heads of state (current as of 2024-2025) =====
// Each: country, head_of_state name, title, is_p5 (UN Security Council permanent member with veto)
const HEADS_OF_STATE: { country: string; name: string; title: string; is_key: boolean; is_p5?: boolean; persona: string; relation: number; }[] = [
  // P5 — Security Council permanent members (have VETO)
  { country: "China", name: "Xi Jinping", title: "President of the People's Republic of China & General Secretary of the CCP", is_key: true, is_p5: true, persona: "Patient strategist consolidating long-term power. Frames everything through national rejuvenation; deeply suspicious of US containment.", relation: 35 },
  { country: "Russia", name: "Vladimir Putin", title: "President of the Russian Federation", is_key: true, is_p5: true, persona: "Ex-KGB strongman. Sees the West as decadent and hostile; uses energy and military as leverage. Calculating, dangerous when cornered.", relation: 25 },
  { country: "United Kingdom", name: "Keir Starmer", title: "Prime Minister of the United Kingdom", is_key: true, is_p5: true, persona: "Cautious Labour technocrat, ex-prosecutor. Pro-NATO, pragmatic, reflexively close to Washington but wants to look independent.", relation: 78 },
  { country: "France", name: "Emmanuel Macron", title: "President of the French Republic", is_key: true, is_p5: true, persona: "Centrist intellectual obsessed with European strategic autonomy. Will hug you publicly and undercut you privately.", relation: 70 },
  // Other key powers
  { country: "Germany", name: "Friedrich Merz", title: "Chancellor of Germany", is_key: true, persona: "Conservative pro-business CDU veteran. Hawkish on Russia, cautious on US trade pressure, allergic to deficit spending.", relation: 72 },
  { country: "Japan", name: "Shigeru Ishiba", title: "Prime Minister of Japan", is_key: true, persona: "Defense-policy wonk and LDP loyalist. Steady ally; quietly pushing remilitarization to counter China.", relation: 82 },
  { country: "India", name: "Narendra Modi", title: "Prime Minister of India", is_key: true, persona: "Hindu-nationalist BJP strongman with a personality cult. Plays both sides between West and Russia for India's leverage.", relation: 65 },
  { country: "Israel", name: "Benjamin Netanyahu", title: "Prime Minister of Israel", is_key: true, persona: "Veteran Likud political survivor. Weaponizes the US relationship; sees regional threats existentially. Will outmaneuver you.", relation: 70 },
  { country: "Saudi Arabia", name: "Mohammed bin Salman", title: "Crown Prince & Prime Minister of Saudi Arabia", is_key: true, persona: "Ambitious de facto ruler driving Vision 2030. Transactional, ruthless, will pivot to China if priced out.", relation: 60 },
  { country: "Iran", name: "Masoud Pezeshkian", title: "President of Iran", is_key: true, persona: "Reformist surgeon-turned-president constrained by the Supreme Leader and IRGC. Wants sanctions relief without humiliation.", relation: 18 },
  { country: "North Korea", name: "Kim Jong Un", title: "Supreme Leader of the DPRK", is_key: true, persona: "Paranoid dynastic ruler. Uses nuclear brinkmanship for regime survival. Unpredictable, isolated, leveraging Russia ties.", relation: 12 },
  { country: "Ukraine", name: "Volodymyr Zelensky", title: "President of Ukraine", is_key: true, persona: "Wartime communicator-in-chief. Permanently in crisis-mode; needs US weapons, money, and public moral cover.", relation: 80 },
  { country: "Mexico", name: "Claudia Sheinbaum", title: "President of Mexico (Morena)", is_key: true, persona: "Climate-scientist leftist, AMLO's protégé. Defensive on sovereignty but needs the US economy. Cartel pressure is constant.", relation: 65 },
  { country: "Canada", name: "Mark Carney", title: "Prime Minister of Canada (Liberal)", is_key: true, persona: "Ex-central-banker technocrat. Polite, data-driven, will fight back hard against tariffs but stays in the alliance.", relation: 80 },
  { country: "Brazil", name: "Luiz Inácio Lula da Silva", title: "President of Brazil (PT)", is_key: true, persona: "Veteran leftist labor leader on his third term. Plays Global South leadership card; resists US bloc politics.", relation: 60 },
  { country: "Turkey", name: "Recep Tayyip Erdoğan", title: "President of the Republic of Türkiye", is_key: true, persona: "AKP strongman juggling NATO membership with Russia and China. Mercurial, transactional, aggrieved.", relation: 55 },
  // Allies / others
  { country: "Australia", name: "Anthony Albanese", title: "Prime Minister of Australia (ALP)", is_key: false, persona: "Steady Labor centrist. AUKUS-committed, quietly anxious about being squeezed between China and the US.", relation: 85 },
  { country: "South Korea", name: "Lee Jae-myung", title: "President of South Korea (Democratic Party)", is_key: false, persona: "Populist pragmatist. Wants engagement with the North and balanced ties with China; relies on US security umbrella.", relation: 75 },
  { country: "Italy", name: "Giorgia Meloni", title: "Prime Minister of Italy (FdI)", is_key: false, persona: "Right-wing nationalist who turned Atlanticist in office. Pragmatic, pro-Ukraine, anti-China-screening.", relation: 75 },
  { country: "Spain", name: "Pedro Sánchez", title: "Prime Minister of Spain (PSOE)", is_key: false, persona: "Socialist political survivor. Pro-EU, sympathetic to Global South, skeptical of US Israel policy.", relation: 70 },
  { country: "Poland", name: "Donald Tusk", title: "Prime Minister of Poland (PO)", is_key: false, persona: "Pro-EU centrist. Hawkish on Russia, fiercely committed to NATO, expects the US to deliver.", relation: 82 },
  { country: "Egypt", name: "Abdel Fattah el-Sisi", title: "President of Egypt", is_key: false, persona: "Military-strongman president. Stability obsessed, cooperates with US but accepts Russian and Chinese arms too.", relation: 60 },
  { country: "South Africa", name: "Cyril Ramaphosa", title: "President of South Africa (ANC)", is_key: false, persona: "Centrist business-friendly ANC veteran heading a coalition. Vocal on Global South grievances; non-aligned.", relation: 55 },
  { country: "Nigeria", name: "Bola Tinubu", title: "President of Nigeria (APC)", is_key: false, persona: "Wily APC patron with deep economic ties. Wants investment and security cooperation, not lectures.", relation: 60 },
  { country: "Argentina", name: "Javier Milei", title: "President of Argentina (LLA)", is_key: false, persona: "Anarcho-capitalist firebrand with chainsaw politics. Performatively pro-US and pro-Israel; economically chaotic.", relation: 75 },
  { country: "Indonesia", name: "Prabowo Subianto", title: "President of Indonesia", is_key: false, persona: "Ex-general turned president. Non-aligned by instinct, courts both Beijing and Washington.", relation: 65 },
  { country: "Vietnam", name: "Tô Lâm", title: "General Secretary of the Communist Party of Vietnam", is_key: false, persona: "Security-services-trained party boss balancing China and the US via 'bamboo diplomacy.'", relation: 65 },
  { country: "Pakistan", name: "Shehbaz Sharif", title: "Prime Minister of Pakistan (PML-N)", is_key: false, persona: "Establishment-backed civilian PM under heavy military influence. Friendly to China; needs IMF and US help.", relation: 50 },
  { country: "Venezuela", name: "Nicolás Maduro", title: "President of Venezuela (PSUV)", is_key: false, persona: "Authoritarian leftist clinging to power post-disputed election. Hostile to US, cozy with Russia/Iran.", relation: 18 },
  { country: "Cuba", name: "Miguel Díaz-Canel", title: "President of Cuba & First Secretary of PCC", is_key: false, persona: "Communist Party loyalist managing economic collapse. Anti-US by ideology and necessity.", relation: 22 },
  { country: "Syria", name: "Ahmed al-Sharaa", title: "President of Syria (Transitional)", is_key: false, persona: "Ex-HTS leader running Syria's transition. Wants legitimacy, sanctions relief, and to keep his armed factions in line.", relation: 35 },
  { country: "Afghanistan", name: "Hibatullah Akhundzada", title: "Supreme Leader of the Islamic Emirate of Afghanistan", is_key: false, persona: "Reclusive Taliban supreme leader. No diplomatic recognition from the US; engages on humanitarian terms only.", relation: 15 },
  { country: "Iraq", name: "Mohammed Shia' al-Sudani", title: "Prime Minister of Iraq", is_key: false, persona: "Coalition-government PM threading the needle between Iran-aligned militias and US troop presence.", relation: 55 },
  { country: "Qatar", name: "Tamim bin Hamad Al Thani", title: "Emir of Qatar", is_key: false, persona: "Quietly indispensable mediator (Hamas, Taliban, Iran). Hosts US base; courts everyone.", relation: 70 },
  { country: "UAE", name: "Mohammed bin Zayed Al Nahyan", title: "President of the UAE", is_key: false, persona: "Strategic, AI- and finance-focused autocrat. Hedges between US and China; wants to be the regional indispensable broker.", relation: 72 },
  { country: "Kenya", name: "William Ruto", title: "President of Kenya", is_key: false, persona: "Evangelical-tinged centrist under domestic pressure. Pro-Western tilt; wants debt relief and security partnership.", relation: 65 },
  { country: "Ethiopia", name: "Abiy Ahmed", title: "Prime Minister of Ethiopia", is_key: false, persona: "Nobel-winner-turned-wartime PM. Tilts toward UAE/China; cool to US after Tigray sanctions.", relation: 45 },
  { country: "Philippines", name: "Ferdinand Marcos Jr.", title: "President of the Philippines", is_key: false, persona: "Dynastic president pivoting hard toward the US over China after South China Sea clashes.", relation: 78 },
  { country: "Thailand", name: "Paetongtarn Shinawatra", title: "Prime Minister of Thailand", is_key: false, persona: "Young Pheu Thai PM (Shinawatra dynasty). Balances Beijing and Washington; military-establishment constrained.", relation: 65 },
  { country: "Greece", name: "Kyriakos Mitsotakis", title: "Prime Minister of Greece (ND)", is_key: false, persona: "Center-right pro-EU technocrat. Reliable NATO partner; tense with Türkiye.", relation: 75 },
  { country: "Sweden", name: "Ulf Kristersson", title: "Prime Minister of Sweden (M)", is_key: false, persona: "Center-right PM who joined NATO. Fiscally conservative, Atlanticist.", relation: 80 },
  { country: "Norway", name: "Jonas Gahr Støre", title: "Prime Minister of Norway (Ap)", is_key: false, persona: "Career diplomat-turned-Labour PM. Reliable NATO ally; energy-policy heavyweight.", relation: 80 },
  { country: "Netherlands", name: "Dick Schoof", title: "Prime Minister of the Netherlands", is_key: false, persona: "Independent technocrat heading a right-leaning coalition. Pro-NATO, semiconductor-export hawk.", relation: 78 },
  { country: "Belgium", name: "Bart De Wever", title: "Prime Minister of Belgium (N-VA)", is_key: false, persona: "Flemish-nationalist conservative. Eurosceptic-lite, pro-NATO.", relation: 70 },
  { country: "Switzerland", name: "Karin Keller-Sutter", title: "President of the Swiss Confederation", is_key: false, persona: "Center-right finance minister chairing the rotating presidency. Neutrality-defending pragmatist.", relation: 72 },
  { country: "Ireland", name: "Micheál Martin", title: "Taoiseach of Ireland (FF)", is_key: false, persona: "Centrist coalition Taoiseach. Pro-EU, neutral on defense, pragmatic with Washington over diaspora and tax.", relation: 80 },
  { country: "Portugal", name: "Luís Montenegro", title: "Prime Minister of Portugal (PSD)", is_key: false, persona: "Center-right minority PM. Pro-EU, pro-NATO, low-key.", relation: 75 },
  { country: "Czechia", name: "Petr Fiala", title: "Prime Minister of Czechia (ODS)", is_key: false, persona: "Atlanticist conservative academic. Hawkish on Russia, supportive of Ukraine, US-friendly.", relation: 80 },
  { country: "Hungary", name: "Viktor Orbán", title: "Prime Minister of Hungary (Fidesz)", is_key: false, persona: "Illiberal nationalist. Friendly to Russia and China; rebellious within NATO/EU; unpredictable ally.", relation: 45 },
  { country: "Romania", name: "Marcel Ciolacu", title: "Prime Minister of Romania (PSD)", is_key: false, persona: "Social-democratic PM in a tense Russian-frontline state. Pro-NATO out of necessity.", relation: 75 },
  { country: "Finland", name: "Petteri Orpo", title: "Prime Minister of Finland (Kok.)", is_key: false, persona: "Center-right PM of new NATO member. Hawkish on Russia, fiscally conservative.", relation: 82 },
  { country: "Denmark", name: "Mette Frederiksen", title: "Prime Minister of Denmark (S)", is_key: false, persona: "Centrist Social Democrat. Strong NATO ally; testy on Greenland sovereignty.", relation: 78 },
  { country: "New Zealand", name: "Christopher Luxon", title: "Prime Minister of New Zealand (National)", is_key: false, persona: "Ex-CEO center-right PM. Quietly tilting toward AUKUS Pillar 2 and US security architecture.", relation: 80 },
  { country: "Singapore", name: "Lawrence Wong", title: "Prime Minister of Singapore (PAP)", is_key: false, persona: "Technocratic 4G PAP leader. Sharp, balanced between US and China.", relation: 78 },
  { country: "Malaysia", name: "Anwar Ibrahim", title: "Prime Minister of Malaysia (PH)", is_key: false, persona: "Veteran reformist PM. Vocally critical of Israel; balances US, China, and Islamic-world identity.", relation: 60 },
  { country: "Colombia", name: "Gustavo Petro", title: "President of Colombia (Pacto Histórico)", is_key: false, persona: "First leftist president of Colombia. Confrontational on drugs and migration; wants a 'reset' with the US.", relation: 55 },
  { country: "Chile", name: "Gabriel Boric", title: "President of Chile (Apruebo Dignidad)", is_key: false, persona: "Young leftist president. Progressive on rights, cool to US bloc politics, polite ally.", relation: 65 },
  { country: "Peru", name: "Dina Boluarte", title: "President of Peru", is_key: false, persona: "Embattled centrist president after Castillo's ouster. Wants US support amid mass unrest.", relation: 60 },
];

const ORG_HEADS = [
  { name: "United Nations", title: "Secretary-General", leader: "António Guterres", persona: "Portuguese Socialist ex-PM, career diplomat. Moralizing on climate, Gaza, and inequality; constrained by P5.", relation: 60 },
  { name: "NATO", title: "Secretary General", leader: "Mark Rutte", persona: "Ex-Dutch PM, consensus-builder. Skilled at managing Trump-style US presidents; pushing 2% defense spending.", relation: 80 },
  { name: "European Union", title: "President of the European Commission", leader: "Ursula von der Leyen", persona: "Center-right German technocrat. Pro-Atlantic but pushing strategic autonomy on tech, climate, defense.", relation: 75 },
  { name: "World Bank", title: "President", leader: "Ajay Banga", persona: "Indian-American ex-Mastercard CEO. Climate-finance focus; bridges Global South and Wall Street.", relation: 78 },
  { name: "IMF", title: "Managing Director", leader: "Kristalina Georgieva", persona: "Bulgarian economist, second term. Diplomatic, debt-distress focused.", relation: 75 },
];

// Quick lookup
const KEY_COUNTRIES = HEADS_OF_STATE.filter(h => h.is_key).map(h => h.country);
const P5_COUNTRIES = HEADS_OF_STATE.filter(h => h.is_p5).map(h => h.country); // China, Russia, UK, France (US is the player)

// Strip JSON Schema fields some providers don't accept, recursively
function cleanSchema(s: any): any {
  if (Array.isArray(s)) return s.map(cleanSchema);
  if (s && typeof s === "object") {
    const out: any = {};
    for (const [k, v] of Object.entries(s)) {
      if (k === "$schema") continue;
      out[k] = cleanSchema(v);
    }
    return out;
  }
  return s;
}

function compactAiMessages(messages: any[], maxChars = 36000) {
  const normalized = messages.map((m: any) => ({
    role: m.role === "model" ? "assistant" : m.role,
    content: typeof m.content === "string" ? m.content : JSON.stringify(m.content),
  }));
  const firstSystemIndex = normalized.findIndex((message: any) => message.role === "system");
  const firstSystem = firstSystemIndex >= 0 ? normalized[firstSystemIndex] : null;
  const systemBudget = firstSystem ? Math.min(22000, Math.floor(maxChars * 0.62)) : 0;
  const preservedSystem = firstSystem ? {
    ...firstSystem,
    content: firstSystem.content.length > systemBudget
      ? `${firstSystem.content.slice(0, Math.max(0, systemBudget - 32))}\n[system context trimmed]`
      : firstSystem.content,
  } : null;
  let remaining = maxChars - (preservedSystem?.content.length ?? 0);
  const kept: any[] = [];
  for (let i = normalized.length - 1; i >= 0; i--) {
    if (i === firstSystemIndex) continue;
    const message = normalized[i];
    if (remaining <= 0) break;
    const content = message.content.length > remaining
      ? `${message.content.slice(0, Math.max(0, remaining - 32))}\n[context trimmed]`
      : message.content;
    kept.unshift({ ...message, content });
    remaining -= content.length;
  }
  return preservedSystem ? [preservedSystem, ...kept] : kept;
}

function parseJsonContent(value: unknown) {
  const text = String(value ?? "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(text); } catch { /* try extracting the outer object */ }
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  const candidate = start !== -1 && end > start ? text.slice(start, end + 1) : text;
  try { return JSON.parse(candidate); } catch { /* repair common model JSON mistakes */ }
  try { return JSON.parse(jsonrepair(candidate)); } catch { /* report a clean structured-output failure */ }
  throw new Error("AI response did not contain valid JSON");
}

class HttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

const LOVABLE_MODEL = "openai/gpt-6-astra";
const LOVABLE_RESPONSES_URL = "https://ai.gateway.lovable.dev/v1/responses";

// Per-request memory block injected into every AI call (set by dispatcher).
function currentMemory(): string { return (localeStore.getStore() as any)?.memory || ""; }

async function streamResponses(body: any): Promise<string> {
  const key = Deno.env.get("LOVABLE_API_KEY");
  if (!key) throw new HttpError("AI is not configured.", 500);
  let runId: string | undefined;
  for (let attempt = 0; attempt < 3; attempt++) {
    const headers: Record<string, string> = { "Content-Type": "application/json", "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "fetch" };
    if (runId) headers["X-Lovable-AIG-Run-ID"] = runId;
    const res = await fetch(LOVABLE_RESPONSES_URL, { method: "POST", headers, body: JSON.stringify(body) });
    runId ??= res.headers.get("X-Lovable-AIG-Run-ID") || undefined;
    if (!res.ok) {
      const t = await res.text();
      console.log(`Lovable AI ${res.status}: ${t.slice(0, 300)}`);
      if (res.status === 402) throw new HttpError("Out of AI credits — add credits in workspace billing to keep playing.", 402);
      if (res.status === 403) throw new HttpError(`AI access blocked: ${t.slice(0, 160)}`, 403);
      if ((res.status === 429 || res.status >= 500) && attempt < 2) {
        const ra = Number(res.headers.get("Retry-After")) || 0;
        await new Promise(r => setTimeout(r, ra ? ra * 1000 : 1500 * 2 ** attempt + Math.random() * 500));
        continue;
      }
      if (res.status === 429) throw new HttpError("The AI is busy right now. Try again in a moment.", 429);
      throw new HttpError(`AI error ${res.status}: ${t.slice(0, 160)}`, res.status >= 500 ? 503 : res.status);
    }
    const reader = res.body!.getReader();
    const dec = new TextDecoder();
    let buf = "", out = "", done = "";
    while (true) {
      const { value, done: d } = await reader.read();
      if (d) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) !== -1) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        const p = line.slice(5).trim();
        if (!p || p === "[DONE]") continue;
        try {
          const ev = JSON.parse(p);
          if (ev.type === "response.output_text.delta") out += ev.delta || "";
          else if (ev.type === "response.output_text.done" && ev.text) done = ev.text;
          else if (ev.type === "response.failed" || ev.type === "error") throw new HttpError(ev.response?.error?.message || ev.message || "AI stream failed", 503);
        } catch (e) { if (e instanceof HttpError) throw e; }
      }
    }
    const text = out || done;
    if (!text.trim()) throw new HttpError("The AI returned an empty answer. Please try again.", 503);
    return text;
  }
  throw new HttpError("The AI is busy right now. Try again in a moment.", 429);
}

const GEMINI_MODEL = "gemini-2.5-flash";
async function streamGemini(msgs: any[], structured: boolean, limit: number): Promise<string> {
  const key = Deno.env.get("GOOGLE_API_KEY")!;
  const system = msgs.filter((m: any) => m.role === "system").map((m: any) => m.content).join("\n\n");
  const contents = msgs.filter((m: any) => m.role !== "system").map((m: any) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content) }] }));
  if (!contents.length) contents.push({ role: "user", parts: [{ text: "Proceed." }] });
  const body: any = {
    systemInstruction: { parts: [{ text: system }] },
    contents,
    generationConfig: { maxOutputTokens: Math.max(2048, limit * 3), thinkingConfig: { thinkingBudget: 0 }, ...(structured ? { responseMimeType: "application/json" } : {}) },
  };
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:streamGenerateContent?alt=sse`, {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const reader = res.body!.getReader(); const dec = new TextDecoder();
  let buf = "", out = "";
  while (true) {
    const { value, done } = await reader.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith("data:")) continue;
      try { const ev = JSON.parse(line.slice(5)); out += (ev.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join(""); } catch { /* partial */ }
    }
  }
  if (!out.trim()) throw new Error("Gemini returned empty text");
  return out;
}

async function callAI(messages: any[], opts: { json?: boolean; tool?: any; fast?: boolean; max_tokens?: number; country?: string | null } = {}) {
  const country = opts.country ?? currentCountry();
  const mods = currentMods();
  const needsInject = (country && country !== "US") || modsDirective(mods).length > 0;
  let localized = needsInject ? injectLocale(messages, country, mods) : messages;
  const dateLine = (localeStore.getStore() as any)?.dateLine;
  if (dateLine) localized = [{ role: "system", content: dateLine }, ...localized];
  const mem = currentMemory();
  if (mem) localized = [...localized.slice(0, 1), { role: "system", content: `CAMPAIGN MEMORY (stay consistent with this history):\n${mem}` }, ...localized.slice(1)];

  let chatMessages = compactAiMessages(localized, 40000);
  const structured = !!(opts.tool || opts.json);
  if (opts.tool) {
    chatMessages = [...chatMessages, { role: "system", content: `Return ONLY one valid JSON object (no prose, no markdown) matching this schema: ${JSON.stringify(cleanSchema(opts.tool.function.parameters))}` }];
  } else if (opts.json && !chatMessages.some((m: any) => /json/i.test(m.content))) {
    chatMessages.unshift({ role: "system", content: "Respond ONLY with valid JSON." });
  }
  const limit = opts.max_tokens ?? (opts.tool ? 3000 : 1200);
  chatMessages.push({ role: "system", content: `Keep the answer under roughly ${Math.round(limit * 0.7)} words.` });

  const body: any = {
    model: LOVABLE_MODEL,
    input: chatMessages.map((m: any) => ({ role: m.role === "system" ? "developer" : m.role, content: m.content })),
    stream: true,
    store: false,
    reasoning: { effort: "low", summary: "auto" },
    include: ["reasoning.encrypted_content"],
  };
  if (structured) body.text = { format: { type: "json_object" } };

  // Prefer the user's own Gemini key; fall back to the built-in AI on any failure.
  if (Deno.env.get("GOOGLE_API_KEY")) {
    let gText = "";
    try {
      gText = await streamGemini(chatMessages, structured, limit);
      if (!structured) return gText;
      return parseJsonContent(gText);
    } catch (e) {
      // Bad JSON from Gemini: repair once on Gemini before spending built-in credits.
      if (structured && gText) {
        try {
          const fixed = await streamGemini([...chatMessages, { role: "assistant", content: gText.slice(0, 4000) }, { role: "user", content: "That was not valid JSON. Return the complete answer again as ONE valid JSON object only." }], true, limit);
          return parseJsonContent(fixed);
        } catch { /* fall through */ }
      }
      console.log("Gemini failed, falling back to built-in AI:", String((e as any)?.message || e).slice(0, 200));
    }
  }

  const text = await streamResponses(body);
  if (!structured) return text;
  try { return parseJsonContent(text); }
  catch {
    console.log("Invalid JSON from AI; one repair retry");
    body.input = [...body.input, { role: "assistant", content: text.slice(0, 4000) }, { role: "developer", content: "That was not valid JSON. Return the complete answer again as ONE valid JSON object only." }];
    try { return parseJsonContent(await streamResponses(body)); }
    catch { throw new HttpError("AI returned an invalid structured response. Please retry.", 503); }
  }
}

async function updateMemory(campaignId: string, result: any) {
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const [{ data: camp }, { data: mem }, { data: decs }, { data: bills }] = await Promise.all([
    admin.from("campaigns").select("current_week, president_name, party, approval").eq("id", campaignId).maybeSingle(),
    admin.from("campaign_memory").select("*").eq("campaign_id", campaignId).maybeSingle(),
    admin.from("decisions").select("week, kind, title").eq("campaign_id", campaignId).order("created_at", { ascending: false }).limit(12),
    admin.from("bills").select("week_resolved, title, status").eq("campaign_id", campaignId).not("status", "eq", "pending").order("created_at", { ascending: false }).limit(6),
  ]);
  if (!camp) return;
  const week = camp.current_week;
  // Saved outcomes already contain the authoritative narrative: no second model call.
  const report = result?.result || result?.week_result || result;
  const completedWeek = Math.max(1, week - 1);
  const narrative = String(report?.narrative_recap || report?.summary || "").slice(0, 1600);
  const newFacts = [
    ...(decs || []).filter((d: any) => d.week === completedWeek).map((d: any) => `Wk ${d.week}: ${d.kind}: ${d.title}`),
    ...(bills || []).filter((b: any) => b.week_resolved === completedWeek).map((b: any) => `Wk ${b.week_resolved}: ${b.status}: ${b.title}`),
    ...(Array.isArray(report?.events) ? report.events : []).map((e: any) => `Wk ${completedWeek}: ${e.title}: ${String(e.summary || e.description || "").slice(0, 180)}`),
  ].filter(Boolean);
  const facts = [...new Set([...(Array.isArray(mem?.facts) ? mem.facts : []), ...newFacts])].slice(-40);
  const summary = narrative ? `Week ${completedWeek}: ${narrative}` : String(mem?.summary || "");
  const { error } = await admin.from("campaign_memory").upsert({ campaign_id: campaignId, summary, facts, updated_week: week, updated_at: new Date().toISOString() });
  if (error) throw error;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return json({ error: "Unauthorized" }, 401);

    const { action, ...payload } = await req.json();

    // Resolve campaign country once, then run the entire handler inside an
    // AsyncLocalStorage scope so every callAI() inside picks up the right
    // locale directive automatically. Falls back to US if we can't determine.
    let country = "US";
    let mods: Record<string, any> = {};
    let dateLine: string | undefined;
    if (payload.campaign_id) {
      try { const cm = await loadCountryAndMods(supabase, payload.campaign_id); country = cm.country; mods = cm.mods; dateLine = cm.dateLine; } catch { /* ignore */ }
    }

    let memory = "";
    if (payload.campaign_id) {
      try {
        const { data: mem } = await supabase.from("campaign_memory").select("summary, facts").eq("campaign_id", payload.campaign_id).maybeSingle();
        if (mem) memory = [mem.summary, ...(Array.isArray(mem.facts) ? mem.facts.slice(-25).map((f: any) => `- ${typeof f === "string" ? f : JSON.stringify(f)}`) : [])].filter(Boolean).join("\n").slice(0, 5000);
      } catch { /* ignore */ }
    }

    return await localeStore.run({ country, mods, memory, dateLine }, async () => {
      if (action === "generate_vp_options") return json(await generateVpOptions(payload));
      if (action === "seed_cabinet") return json(await seedCabinet(supabase, payload.campaign_id, payload.archetype, payload.values_positions, payload.historical_context, payload.preset_key));
      if (action === "seed_world") return json(await seedWorld(supabase, payload.campaign_id, payload.historical_context, payload.preset_key, payload.custom_scenario_prompt, payload.start_year));
      if (action === "advance_week") {
        const r = await advanceWeek(supabase, payload.campaign_id, payload.extra_context);
        await updateMemory(payload.campaign_id, r).catch((e) => console.log("memory update failed", e));
        return json(r);
      }
      if (action === "tweet_reactions") return json(await tweetReactions(supabase, payload));
      if (action === "cabinet_chat") return json(await cabinetChat(supabase, payload));
      if (action === "cabinet_group_chat") return json(await cabinetGroupChat(supabase, payload));
      if (action === "world_group_chat") return json(await worldGroupChat(supabase, payload));
      if (action === "world_chat") return json(await worldChat(supabase, payload));
      if (action === "situation_room_chat") return json(await situationRoomChat(supabase, payload));
      if (action === "appoint_from_pool") return json(await appointFromPool(supabase, payload));
      if (action === "ensure_pool") return json(await ensurePool(supabase, payload));
      if (action === "sack") return json(await sack(supabase, payload));
      if (action === "military_action") return json(await militaryAction(supabase, payload));
      if (action === "conflict_order") return json(await conflictOrder(supabase, payload));
      if (action === "conflict_negotiate") return json(await conflictNegotiate(supabase, payload));
      if (action === "adjust_deployment") return json(await adjustDeployment(supabase, payload));
      if (action === "sotu") return json(await sotu(supabase, payload));
      if (action === "congress_generate_bills") return json(await congressGenerateBills(supabase, payload));
      if (action === "congress_sign_bill") return json(await congressSignBill(supabase, payload));
      if (action === "congress_veto_bill") return json(await congressVetoBill(supabase, payload));
      if (action === "seed_campaign_staff") return json(await seedCampaignStaff(supabase, payload.campaign_id));
      if (action === "appoint_campaign_staff") return json(await appointCampaignStaff(supabase, payload));
      if (action === "campaign_action") return json(await campaignAction(supabase, payload));
      if (action === "event_response") return json(await eventResponse(supabase, payload));
      if (action === "appoint_un_rep") return json(await appointUNRep(supabase, payload));
      if (action === "ensure_un_pool") return json(await ensureUNPool(supabase, payload));
      if (action === "appoint_un_from_pool") return json(await appointUNFromPool(supabase, payload));
      if (action === "un_propose") return json(await unPropose(supabase, payload));
      if (action === "un_vote") return json(await unVote(supabase, payload));
      if (action === "seed_secretary_mode") return json(await seedSecretaryMode(supabase, payload));
      if (action === "prepare_cabinet_agenda") {
        const { data: career } = await supabase.from("campaigns").select("mode,weekly_agenda").eq("id", payload.campaign_id).single();
        if (career?.mode !== "secretary") throw new HttpError("Not a cabinet career", 400);
        if (career.weekly_agenda?.directive) return json({ ok: true });
        return json({ ok: true, agenda: await generateWeeklyAgenda(supabase, payload.campaign_id) });
      }
      if (action === "potus_chat") return json(await potusChat(supabase, payload));
      if (action === "dept_action_options") return json(await deptActionOptions(supabase, payload));
      if (["minigame_brief", "minigame_turn", "minigame_resolve"].includes(action)) throw new HttpError("Cabinet exercises have been replaced by departmental memoranda. Reopen your career.", 400);
      if (action === "dept_action_execute") return json(await deptActionExecute(supabase, payload));
      if (action === "nuclear_strike") return json(await nuclearStrike(supabase, payload));
      if (action === "election_minigame_options") return json(await electionMinigameOptions(supabase, payload));
      if (action === "election_minigame_execute") return json(await electionMinigameExecute(supabase, payload));
      if (action === "press_conference_questions") return json(await pressConferenceQuestions(supabase, payload));
      if (action === "press_conference_react") return json(await pressConferenceReact(supabase, payload));
      if (action === "seed_x_users") return json(await seedXUsers(supabase, payload.campaign_id));
      if (action === "weekly_ambient_tweets") return json(await weeklyAmbientTweets(supabase, payload.campaign_id));
      if (action === "storm_congress") return json(await stormCongress(supabase, payload));
      if (action === "congress_repeal_term_limits") return json(await congressRepealTermLimits(supabase, payload));
      if (action === "party_suggest_bill") return json(await partySuggestBill(supabase, payload));
      if (action === "federal_state_action") return json(await federalStateAction(supabase, payload));
      if (action === "uk_pmqs") return json(await ukPMQs(supabase, payload));
      if (action === "uk_pmqs_answer") return json(await ukPMQsAnswer(supabase, payload));

      return json({ error: "Unknown action" }, 400);
    });
  } catch (e: any) {
    console.error("potus-ai error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, e?.status || 500);
  }

});

function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

function clamp(n: number, min: number, max: number) { return Math.max(min, Math.min(max, n)); }

function defaultStat(k: string): number {
  const defaults: Record<string, number> = {
    gdp_total_trillion: 27.4, gdp_growth: 2.1, unemployment: 4.0, inflation: 3.0,
    national_debt_trillion: 34.5, consumer_confidence: 65,
    market_index: 0, house_support: 215, senate_support: 50,
  };
  return defaults[k] ?? 0;
}

function defaultMilStats() {
  return {
    readiness: 75, morale: 70, loyalty: 75, troops_deployed: 165000,
    active_theaters: 3, casualties_total: 0, operations_success_rate: 75,
    nuclear_alert: "DEFCON 5", carrier_groups_at_sea: 4, public_support: 60,
    // Hardware inventory (matches Situation Room UI defaults)
    tanks: 5500, combat_aircraft: 2800, warships: 296, submarines: 68,
    nuclear_warheads: 5244, military_satellites: 247, foreign_bases: 750,
    annual_budget_b: 886,
    // Personnel
    army_personnel: 452000, navy_personnel: 348000, air_force_personnel: 329000,
    marines_personnel: 178000, space_force_personnel: 8600, national_guard: 433000,
  };
}

// ============ PERSISTENT COUNTRY STOCKPILES ============
// Stockpiles persist across campaigns for a given user — if you nuked / battered
// a country in a previous game, it starts the next war already depleted.
// Tiered defaults; unknown countries fall back to "small".
const COUNTRY_MIL_TIERS: Record<string, "superpower"|"major"|"regional"|"medium"|"small"> = {
  "Russia": "superpower", "China": "superpower",
  "India": "major", "United Kingdom": "major", "France": "major", "Germany": "major",
  "Japan": "major", "South Korea": "major", "Israel": "major", "Turkey": "major",
  "Pakistan": "major", "Saudi Arabia": "major", "Iran": "major", "Brazil": "major",
  "Italy": "regional", "Spain": "regional", "Egypt": "regional", "Indonesia": "regional",
  "Australia": "regional", "Canada": "regional", "Poland": "regional", "Ukraine": "regional",
  "Vietnam": "regional", "Mexico": "regional", "Thailand": "regional", "Greece": "regional",
  "North Korea": "regional", "Taiwan": "regional", "Algeria": "regional", "Nigeria": "regional",
  "South Africa": "regional",
};
function defaultCountryStockpile(country: string) {
  const tier = COUNTRY_MIL_TIERS[country] || "small";
  const profiles: Record<string, any> = {
    superpower: { troops: 900000, tanks: 12000, aircraft: 4000, ships: 250, submarines: 60, nuclear_warheads: 4500, readiness: 75 },
    major:      { troops: 350000, tanks: 2500,  aircraft: 800,  ships: 90,  submarines: 18, nuclear_warheads: 200,  readiness: 70 },
    regional:   { troops: 180000, tanks: 800,   aircraft: 300,  ships: 35,  submarines: 6,  nuclear_warheads: 0,    readiness: 60 },
    medium:     { troops: 80000,  tanks: 250,   aircraft: 120,  ships: 12,  submarines: 2,  nuclear_warheads: 0,    readiness: 55 },
    small:      { troops: 30000,  tanks: 80,    aircraft: 40,   ships: 4,   submarines: 0,  nuclear_warheads: 0,    readiness: 50 },
  };
  return { ...profiles[tier] };
}
async function loadCountryMil(supabase: any, userId: string, country: string) {
  if (!userId || !country) return { stockpile: defaultCountryStockpile(country || ""), casualties_total: 0, fresh: true };
  const { data } = await supabase.from("country_military").select("*")
    .eq("user_id", userId).eq("country", country).maybeSingle();
  if (data) return { stockpile: data.stockpile || defaultCountryStockpile(country), casualties_total: data.casualties_total || 0, fresh: false };
  const def = defaultCountryStockpile(country);
  await supabase.from("country_military").insert({ user_id: userId, country, stockpile: def, casualties_total: 0 });
  return { stockpile: def, casualties_total: 0, fresh: true };
}
// Apply losses (positive numbers in losses subtract from stockpile) and accumulate KIA.
async function applyCountryMilLosses(supabase: any, userId: string, country: string, losses: any, kia: number, week?: number) {
  if (!userId || !country) return;
  const cur = await loadCountryMil(supabase, userId, country);
  const next = { ...cur.stockpile };
  for (const [k, v] of Object.entries(losses || {})) {
    if (typeof v !== "number" || v <= 0) continue;
    next[k] = Math.max(0, (Number(next[k]) || 0) - v);
  }
  await supabase.from("country_military").update({
    stockpile: next,
    casualties_total: Math.max(0, (cur.casualties_total || 0) + Math.max(0, kia || 0)),
    last_war_week: week ?? null,
    updated_at: new Date().toISOString(),
  }).eq("user_id", userId).eq("country", country);
}
// Build a plausible enemy deployment from a persisted stockpile (commit ~20-35%).
function deploymentFromStockpile(sp: any, intensity = 0.25) {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(sp || {})) {
    if (typeof v !== "number") continue;
    if (k === "nuclear_warheads" || k === "readiness") continue;
    out[k] = Math.max(0, Math.floor(v * intensity));
  }
  return out;
}

// DEFCON severity (1 = imminent war, 5 = peacetime). Used by nuclearStrike + posture changes.
const DEFCON_RANK: Record<string, number> = {
  "DEFCON 5": 5, "DEFCON 4": 4, "DEFCON 3": 3, "DEFCON 2": 2, "DEFCON 1": 1,
};

function defaultCongress() {
  return { house_dem: 213, house_rep: 222, senate_dem: 47, senate_rep: 53, congress_approval: 22, potus_congress_approval: 30 };
}
function campaignCongress(c: any) {
  const detail = c?.congress_detail || null;
  const detailSeats = detail ? Number(detail.house_dem || 0) + Number(detail.house_rep || 0) + Number(detail.senate_dem || 0) + Number(detail.senate_rep || 0) : 0;
  const legacy = c?.congress || null;
  return { ...defaultCongress(), ...((detail?.dissolved || detailSeats > 0) ? detail : (legacy || {})) };
}
function isDemCaucusParty(party: any) {
  const p = String(party || "");
  return /dem/i.test(p) && !/republic/i.test(p);
}
function partySeatCounts(c: any, cong: any) {
  const isDem = isDemCaucusParty(c?.party);
  return {
    house: Number(cong.player_house ?? cong.party_house ?? cong.house_potus ?? (isDem ? cong.house_dem : cong.house_rep) ?? 0),
    senate: Number(cong.player_senate ?? cong.party_senate ?? cong.senate_potus ?? (isDem ? cong.senate_dem : cong.senate_rep) ?? 0),
  };
}
// Derive seeded congress from the `congress_support` mod (0–100) and the player's party.
// 0 = no presence (full opposition), 50 = realistic split, 100 = supermajority.
function seedCongressFromMods(party?: string | null, mods?: any) {
  const raw = mods?.congress_support;
  if (raw === undefined || raw === null) return defaultCongress();
  const s = Math.max(0, Math.min(100, Number(raw)));
  const ownShare = s / 100;
  const totalHouse = 435, totalSenate = 100;
  const ownHouse = Math.round(totalHouse * ownShare);
  const ownSenate = Math.round(totalSenate * ownShare);
  const isDem = /dem/i.test(String(party || ""));
  const base = {
    house_dem: isDem ? ownHouse : totalHouse - ownHouse,
    house_rep: isDem ? totalHouse - ownHouse : ownHouse,
    senate_dem: isDem ? ownSenate : totalSenate - ownSenate,
    senate_rep: isDem ? totalSenate - ownSenate : ownSenate,
  };
  // potus_congress_approval skews with support level
  return { ...base, congress_approval: 22, potus_congress_approval: Math.round(15 + s * 0.55) };
}

// Region/non-country labels that must NEVER be used as a war enemy.
// Wars are always stated against a specific country.
const NON_COUNTRY_LABELS = new Set([
  "europe","middle east","asia","africa","south america","north america","central america",
  "latin america","oceania","balkans","scandinavia","caucasus","central asia","southeast asia",
  "east asia","west africa","north africa","east africa","horn of africa","sahel","gulf","persian gulf",
  "south china sea","mediterranean","caribbean","arctic","levant","maghreb","eu","nato","arab world",
  "western europe","eastern europe","sub-saharan africa","global south","global north",
]);
function isValidWarCountry(name: string | null | undefined): boolean {
  if (!name) return false;
  const n = String(name).trim().toLowerCase();
  if (n.length < 2) return false;
  if (NON_COUNTRY_LABELS.has(n)) return false;
  // Reject anything that's obviously a region phrase
  if (/\b(region|theater|theatre|peninsula|continent|bloc|alliance|coast|sea|ocean)\b/.test(n)) return false;
  return true;
}

// Normalize an enemy name so "Cuba", "the Republic of Cuba", "Cuban government" all match.
function normalizeEnemyKey(name: string | null | undefined): string {
  if (!name) return "";
  let n = String(name).toLowerCase().trim();
  n = n.replace(/^(the\s+)?(islamic\s+|people'?s\s+|democratic\s+|federal\s+|united\s+)?(republic|kingdom|state|states|emirate|emirates|federation|union)\s+of\s+/i, "");
  n = n.replace(/\b(government|regime|junta|forces|military|army|administration|authority|authorities|leadership)\b/g, "");
  n = n.replace(/[^a-z\s]/g, "").replace(/\s+/g, " ").trim();
  const ADJ: Record<string, string> = { cuban: "cuba", russian: "russia", chinese: "china", iranian: "iran", "north korean": "north korea", "south korean": "south korea", venezuelan: "venezuela", syrian: "syria", iraqi: "iraq", afghan: "afghanistan", ukrainian: "ukraine", israeli: "israel", palestinian: "palestine", taiwanese: "taiwan", mexican: "mexico", indian: "india", pakistani: "pakistan", turkish: "turkey", french: "france", german: "germany", british: "united kingdom", english: "united kingdom" };
  if (ADJ[n]) n = ADJ[n];
  return n;
}

// Find an existing war matching this enemy. Blocks duplicates against any
// country we're already engaged with — active, escalated, OR ceasefired. Only
// fully resolved/victory/defeat statuses free a country up for a brand-new war.
function findExistingWar(conflicts: any[] | null | undefined, enemy: string | null | undefined, theater?: string): any | null {
  if (!enemy) return null;
  const key = normalizeEnemyKey(enemy);
  const tKey = theater ? normalizeEnemyKey(theater) : "";
  const blockingStatuses = new Set(["active", "escalated", "ceasefire"]);
  for (const cf of (conflicts || [])) {
    if (cf.status && !blockingStatuses.has(cf.status)) continue;
    const cfEnemy = normalizeEnemyKey(cf.enemy);
    const cfTheater = normalizeEnemyKey(cf.theater);
    if (!cfEnemy) continue;
    if (cfEnemy === key) return cf;
    if (key && (cfEnemy.includes(key) || key.includes(cfEnemy))) return cf;
    if (tKey && (cfTheater === tKey || cfEnemy === tKey || cfTheater === key)) return cf;
  }
  return null;
}


// ============ SEEDING ============
const ARCHETYPE_GUIDE: Record<string, { hint: string; approvalRange: [number, number] }> = {
  experienced: { hint: "Pick seasoned veterans: former senators, governors, generals, agency heads with 20+ year careers. Backstories emphasize competence, institutional knowledge, low-drama professionalism.", approvalRange: [55, 70] },
  young: { hint: "Pick young (early 30s-40s), ambitious newcomers: rising-star House members, tech entrepreneurs, advocacy leaders, first-time appointees. Backstories emphasize fresh ideas, idealism, lack of executive experience, prone to rookie mistakes.", approvalRange: [40, 55] },
  mixed: { hint: "Balanced team of rivals: mix grizzled veterans, ambitious young stars, and a couple of unconventional outsiders. Varied competence and ideology.", approvalRange: [45, 65] },
  populist: { hint: "Populist outsiders: celebrities, billionaire CEOs, TV personalities, podcasters, military influencers. Loud, media-savvy, no government experience, gaffe-prone, unpredictable. Backstories should be flashy and unconventional.", approvalRange: [35, 60] },
  loyalists: { hint: "Personal loyalists to the president: longtime friends, donors, family allies, campaign staff promoted above their pay grade. A few are genuinely qualified, most are not — all are blindly loyal and will defend the president even when wrong.", approvalRange: [35, 55] },
};

function summarizeValues(vp: Record<string, string> | null | undefined) {
  if (!vp || typeof vp !== "object") return "centrist on most issues";
  const ISSUE_LABELS: Record<string, { agree: string; disagree: string }> = {
    abortion: { agree: "pro-choice", disagree: "pro-life" },
    guns: { agree: "supports gun control", disagree: "pro-2A" },
    healthcare: { agree: "supports universal healthcare", disagree: "free-market healthcare" },
    immigration: { agree: "pro-immigration", disagree: "immigration restrictionist" },
    climate: { agree: "aggressive climate action", disagree: "fossil-fuel friendly" },
    taxes: { agree: "tax the wealthy", disagree: "tax cutter" },
    military: { agree: "defense hawk", disagree: "defense cutter" },
    trade: { agree: "free trader", disagree: "protectionist" },
    lgbtq: { agree: "expand LGBTQ+ rights", disagree: "traditional values" },
    deathpenalty: { agree: "supports death penalty", disagree: "abolitionist" },
  };
  const parts: string[] = [];
  for (const [k, v] of Object.entries(vp)) {
    const l = ISSUE_LABELS[k];
    if (!l || v === "neutral") continue;
    if (v === "agree") parts.push(l.agree);
    else if (v === "disagree") parts.push(l.disagree);
  }
  return parts.length ? parts.join(", ") : "centrist on most issues";
}

// Apply value-based state approval modifiers. Red states reward conservative positions, blue states reward liberal ones.
const BLUE_STATES = ["California","New York","Massachusetts","Washington","Oregon","Illinois","Vermont","Hawaii","Maryland","Connecticut","New Jersey","Rhode Island","Delaware","Colorado","Minnesota","New Mexico","Virginia"];
const RED_STATES = ["Texas","Florida","Tennessee","Alabama","Mississippi","Louisiana","Oklahoma","Kentucky","West Virginia","South Carolina","Arkansas","Idaho","Wyoming","North Dakota","South Dakota","Montana","Indiana","Missouri","Kansas","Nebraska","Utah","Alaska"];

function computeValueStateApproval(vp: Record<string, string> | null | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!vp) return out;
  // Score: +1 for each liberal position, -1 for each conservative. Range roughly -10..+10.
  const LIB: Record<string, "agree" | "disagree"> = {
    abortion: "agree", guns: "agree", healthcare: "agree", immigration: "agree", climate: "agree",
    taxes: "agree", military: "disagree", trade: "agree", lgbtq: "agree", deathpenalty: "disagree",
  };
  let score = 0;
  for (const [k, libSide] of Object.entries(LIB)) {
    const v = vp[k];
    if (!v || v === "neutral") continue;
    score += v === libSide ? 1 : -1;
  }
  for (const s of BLUE_STATES) out[s] = clamp(50 + score * 2, 25, 80);
  for (const s of RED_STATES) out[s] = clamp(50 - score * 2, 25, 80);
  return out;
}

const VP_PROFILES: Record<string, { persona: string; loyalty: number; competence: number; backstory: (n: string, p: string) => string }> = {
  senator: { persona: "seasoned Senate dealmaker", loyalty: 62, competence: 78, backstory: (n, p) => `${n} served three terms in the U.S. Senate for the ${p} Party and chaired a major committee. Known for cross-aisle relationships and an independent streak.` },
  governor: { persona: "swing-state governor", loyalty: 60, competence: 72, backstory: (n, p) => `${n} was a two-term ${p} governor of a battleground state. Brings executive experience, a regional base and ambitions of their own.` },
  loyalist: { persona: "devoted campaign loyalist", loyalty: 82, competence: 55, backstory: (n, p) => `${n} ran the President's campaign operation and has been a ${p} Party fixture for years. Fiercely loyal, thin on governing experience.` },
  general: { persona: "retired four-star general", loyalty: 65, competence: 74, backstory: (n) => `${n} is a retired four-star general who commanded U.S. forces abroad before entering politics. Respected on security, untested on domestic policy.` },
  outsider: { persona: "celebrity business outsider", loyalty: 55, competence: 48, backstory: (n) => `${n} built a nationally known business empire and media profile before joining the ticket. Popular with voters, unpredictable in office.` },
  rival: { persona: "former primary rival", loyalty: 45, competence: 76, backstory: (n, p) => `${n} fought the President hard for the ${p} nomination before joining the ticket to unite the party. Capable, ambitious and not personally close to the President.` },
};

async function generateVpOptions(p: any) {
  const year = Number(p.start_year) || 2026;
  const party = String(p.party || "Independent").slice(0, 40);
  const pres = String(p.president_name || "the President").slice(0, 80);
  const home = String(p.home_state || "").slice(0, 40);
  const values = p.values_positions ? JSON.stringify(p.values_positions).slice(0, 800) : "";
  const keys = Object.keys(VP_PROFILES).join(", ");
  const out: any = await callAI([
    { role: "system", content: `You create fictional but era-plausible U.S. vice-presidential running mates. The year is ${year}. Names, careers and references must fit ${year}; never use real living politicians.` },
    { role: "user", content: `President: ${pres} (${party} Party, from ${home}). Values: ${values}\nGenerate exactly 3 very different running mates. Return JSON {"options":[{"name","age","home_state","profile" (one of: ${keys}),"title" (current/former office),"bio" (3 sentences),"strengths" (2 short items),"weaknesses" (2 short items),"ticket_effect" (one short sentence on electoral effect)}]}. Use three different profiles and home states.` },
  ], { json: true, max_tokens: 1400, fast: true });
  const opts = (Array.isArray(out?.options) ? out.options : []).slice(0, 3).map((o: any) => ({
    name: String(o.name || "").slice(0, 80), age: Number(o.age) || null, home_state: String(o.home_state || "").slice(0, 40),
    profile: VP_PROFILES[o.profile] ? o.profile : "senator", title: String(o.title || "").slice(0, 120), bio: String(o.bio || "").slice(0, 700),
    strengths: (Array.isArray(o.strengths) ? o.strengths : []).slice(0, 3).map((x: any) => String(x).slice(0, 80)),
    weaknesses: (Array.isArray(o.weaknesses) ? o.weaknesses : []).slice(0, 3).map((x: any) => String(x).slice(0, 80)),
    ticket_effect: String(o.ticket_effect || "").slice(0, 200),
  })).filter((o: any) => o.name);
  if (opts.length < 3) throw new HttpError("Couldn't generate running mates. Please retry.", 503);
  return { options: opts };
}

async function seedCabinet(supabase: any, campaignId: string, archetype?: string, valuesPositions?: Record<string, string>, historicalContext?: string, presetKey?: string | null) {
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaignId).single();
  if (!c) throw new Error("Campaign not found");

  const arche = archetype || c.cabinet_archetype || "mixed";
  const vp = valuesPositions || c.values_positions || {};
  const archeMeta = ARCHETYPE_GUIDE[arche] || ARCHETYPE_GUIDE.mixed;
  const isUK = c.country === "UK";
  const STAFF_LIST = isUK ? UK_STAFF_DEFS : STAFF_DEFS;
  const nation = isUK ? "United Kingdom" : "United States";
  const leaderTitle = isUK ? "Prime Minister" : "President";
  const leaderParty = c.party;

  // Find which roles already exist; only generate missing ones.
  const { data: existing } = await supabase.from("cabinet_members")
    .select("role").eq("campaign_id", campaignId);
  const haveRoles = new Set((existing || []).map((r: any) => (r.role || "").toLowerCase()));

  // ===== PLAYER-CHOSEN RUNNING MATE =====
  const chosenVp = (c.mods as any)?.chosen_vp;
  if (chosenVp?.name && !isUK && !haveRoles.has("vice president")) {
    const prof = VP_PROFILES[chosenVp.profile] || VP_PROFILES.senator;
    await supabase.from("cabinet_members").upsert({
      campaign_id: campaignId, role: "Vice President", name: String(chosenVp.name).slice(0, 80),
      persona: chosenVp.title ? `${prof.persona}; ${String(chosenVp.title).slice(0, 120)}` : prof.persona,
      backstory: chosenVp.bio ? String(chosenVp.bio).slice(0, 700) : prof.backstory(String(chosenVp.name), c.party),
      category: "cabinet", appointable: true, appointed: true,
      approval: prof.loyalty, competence: prof.competence, vacant: false,
    }, { onConflict: "campaign_id,role", ignoreDuplicates: true });
    haveRoles.add("vice president");
  }

  // ===== HARDCODED HISTORICAL CABINET =====
  // If preset_key matches a real-president preset (and country is US), insert
  // the real cabinet rows first and skip AI for those roles.
  if (presetKey && !isUK) {
    const hist = cabinetForPreset(presetKey);
    if (hist && hist.length) {
      const histRows = hist
        .filter(h => !haveRoles.has(h.role.toLowerCase()))
        .map(h => {
          const meta = STAFF_LIST.find(r => r.role.toLowerCase() === h.role.toLowerCase());
          if (!meta) return null;
          return {
            campaign_id: campaignId, role: meta.role, name: h.name,
            persona: h.persona, backstory: h.backstory,
            category: meta.category ?? "other",
            appointable: meta.appointable ?? true,
            appointed: !h.vacant,
            approval: h.vacant ? 0 : 55 + Math.floor(Math.random() * 20),
            competence: 55 + Math.floor(Math.random() * 30),
            vacant: !!h.vacant,
          };
        })
        .filter(Boolean);
      if (histRows.length) {
        await supabase.from("cabinet_members").upsert(histRows, { onConflict: "campaign_id,role", ignoreDuplicates: true });
        for (const r of histRows as any[]) haveRoles.add(r.role.toLowerCase());
      }
    }
  }

  const missing = STAFF_LIST.filter(r => !haveRoles.has(r.role.toLowerCase()));

  if (missing.length === 0) {
    if (!c.military_stats || Object.keys(c.military_stats).length === 0) {
      await supabase.from("campaigns").update({
        military_stats: defaultMilStats(),
        congress_detail: seedCongressFromMods(c.party, c.mods),
      }).eq("id", campaignId);
    }
    return { ok: true, added: 0 };
  }

  const valuesSummary = summarizeValues(vp);

  const isHistorical = !!presetKey;
  const realNameRule = isHistorical
    ? `THIS IS A HISTORICAL CAMPAIGN. Use the REAL people who actually served in this administration. Real VP, real SecState, real SecDef, real Chief of Staff, real AG, real Joint Chiefs Chair, etc. — accurate to the year. Do NOT invent names for these slots.`
    : `Do NOT use the names of real living politicians, real cabinet members, celebrities, or other real public figures — invent original names every time.`;
  const historyBlock = historicalContext ? `\n\nHISTORICAL CONTEXT (binding): ${historicalContext}` : "";
  const sysSeed = `You generate ${isHistorical ? "HISTORICALLY ACCURATE" : "plausible FICTIONAL"} ${nation} officials${isUK ? " — UK ministers / civil servants / military / intelligence chiefs" : ""}. ${realNameRule} Match the ${leaderTitle}'s party for political appointees${isUK ? " (Labour / Conservative / Lib Dem / Reform UK / Green / SNP as appropriate)" : ""}. For institutional roles${isUK ? " (Speaker of the Commons, Bank of England Governor, Leader of the Opposition, Lord Chief Justice)" : " (Speaker, Fed Chair, Senate leaders, Chief Justice)"} use ${isHistorical ? "the actual person who held that role in the relevant year" : "realistic balance"}.${historyBlock}\n\nFIELD RULES (STRICT — do not invert these):\n- \`persona\`: a 2-4 WORD tagline only (e.g. "pragmatic war hawk", "${isUK ? "Treasury Orange Book wonk" : "Wall St technocrat"}", "populist firebrand"). NEVER a sentence. NEVER punctuation.\n- \`backstory\`: 2-3 SENTENCES with concrete career history${isUK ? " (e.g. Oxford PPE, Goldman, MoD, BBC, City law, Met Police)" : ""}, hometown${isUK ? " (UK city/constituency)" : ""}, ideology, quirks.\n\nCABINET STYLE — ${arche.toUpperCase()}: ${archeMeta.hint}`;

  const result = await callAI(
    injectLocale([
      { role: "system", content: sysSeed },
      { role: "user", content: `${leaderTitle}: ${c.president_name} (${leaderParty}). Stated values: ${valuesSummary}. Generate officials matching the "${arche}" cabinet style for these roles: ${missing.map(r => r.role).join(", ")}` },
    ], c.country),
    {
      tool: {
        type: "function",
        function: {
          name: "set_officials",
          parameters: {
            type: "object",
            properties: {
              officials: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    role: { type: "string" }, name: { type: "string" },
                    persona: { type: "string", description: "2-4 word tagline only, e.g. 'pragmatic war hawk'. NEVER a sentence." },
                    backstory: { type: "string", description: "2-3 sentences with concrete career history, hometown, ideology, quirks." },
                  },
                  required: ["role","name","persona","backstory"],
                },
              },
            },
            required: ["officials"],
          },
        },
      },
    },
  );

  const [aMin, aMax] = archeMeta.approvalRange;
  const seenRoles = new Set<string>();
  const rows = (result.officials || []).map((o: any) => {
    const meta = STAFF_LIST.find(r => r.role.toLowerCase() === (o.role || "").toLowerCase());
    if (!meta) return null;
    const fixed = fixPersonaBackstory(o);
    return {
      campaign_id: campaignId, role: meta.role, name: o.name,
      persona: fixed.persona, backstory: fixed.backstory,
      category: meta.category ?? "other",
      appointable: meta.appointable ?? true,
      appointed: true,
      approval: Math.round(aMin + Math.random() * (aMax - aMin)),
      competence: Math.round(({ experienced: [65, 88], young: [40, 68], mixed: [50, 78], populist: [30, 62], loyalists: [35, 70] } as any)[arche]?.[0] + Math.random() * 25) || 60,
      vacant: false,
    };
  }).filter((r: any) => {
    if (!r) return false;
    if (haveRoles.has(r.role.toLowerCase())) return false;
    if (seenRoles.has(r.role.toLowerCase())) return false;
    seenRoles.add(r.role.toLowerCase());
    return true;
  });

  if (rows.length) await supabase.from("cabinet_members").upsert(rows, { onConflict: "campaign_id,role", ignoreDuplicates: true });

  // Seed initial state_approval bias from chosen values + era stability multiplier.
  if (!c.state_approval || Object.keys(c.state_approval).length === 0) {
    const stateApproval = computeValueStateApproval(vp);
    // Era stability: turbulent years start the country much more unstable nationwide.
    const startYear = Number((c as any).start_year || 0);
    let eraDelta = 0;
    if (startYear >= 1861 && startYear <= 1865) eraDelta = -28;        // Civil War
    else if (startYear >= 1929 && startYear <= 1939) eraDelta = -18;   // Great Depression
    else if (startYear >= 1941 && startYear <= 1945) eraDelta = -10;   // WWII home front
    else if (startYear >= 1968 && startYear <= 1974) eraDelta = -12;   // Vietnam / Watergate
    else if (startYear >= 2008 && startYear <= 2011) eraDelta = -10;   // Great Recession
    else if (startYear >= 2020 && startYear <= 2021) eraDelta = -12;   // COVID era
    if (eraDelta !== 0) {
      // If no per-state map was generated from values, still nudge a uniform field.
      const STATES_LIST = ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"];
      for (const s of STATES_LIST) {
        const cur = Number(stateApproval[s] ?? 50);
        stateApproval[s] = Math.max(5, Math.min(95, cur + eraDelta));
      }
      // Civil War: Confederate states get an extra dump.
      if (startYear >= 1861 && startYear <= 1865) {
        for (const s of ["South Carolina","Mississippi","Florida","Alabama","Georgia","Louisiana","Texas","Virginia","Arkansas","North Carolina","Tennessee"]) {
          stateApproval[s] = Math.max(3, (stateApproval[s] ?? 30) - 20);
        }
      }
    }
    if (Object.keys(stateApproval).length) {
      await supabase.from("campaigns").update({ state_approval: stateApproval }).eq("id", campaignId);
    }
  }


  if (!c.military_stats || Object.keys(c.military_stats).length === 0) {
    await supabase.from("campaigns").update({
      military_stats: defaultMilStats(),
      congress_detail: seedCongressFromMods(c.party, c.mods),
    }).eq("id", campaignId);
  }

  await syncUnAmbassadorJson(supabase, campaignId);

  return { ok: true, added: rows.length, archetype: arche };
}

// Mirror the UN Ambassador cabinet_members row into the legacy
// campaigns.un_ambassador JSON snapshot. Safe to call anytime.
async function syncUnAmbassadorJson(supabase: any, campaignId: string) {
  const { data: m } = await supabase.from("cabinet_members")
    .select("name, persona, backstory, vacant, approval")
    .eq("campaign_id", campaignId).eq("role", "UN Ambassador").maybeSingle();
  if (!m || m.vacant) return;
  await supabase.from("campaigns").update({
    un_ambassador: { name: m.name, persona: m.persona, backstory: m.backstory, approval: m.approval },
  }).eq("id", campaignId);
}

// Mirror an inbox_messages row into chat_messages so it appears in the
// member's private chat feed (and in the cabinet-group feed when relevant).
// `inboxRow` is the same shape we insert into inbox_messages.
async function mirrorInboxToChat(supabase: any, inboxRow: any) {
  if (!inboxRow || inboxRow.sender_kind !== "cabinet" || !inboxRow.sender_id) return;
  try {
    await supabase.from("chat_messages").insert({
      campaign_id: inboxRow.campaign_id,
      cabinet_member_id: inboxRow.sender_id,
      role: "assistant",
      scope: "inbox",
      sender_name: inboxRow.sender_name,
      sender_role: inboxRow.sender_role,
      content: inboxRow.body,
    });
  } catch (e) { console.error("mirrorInboxToChat error:", e); }
}


async function seedWorld(supabase: any, campaignId: string, _historicalContext?: string, _presetKey?: string | null, customScenarioPrompt?: string, startYear?: number) {
  // IDEMPOTENT: never re-seed if any actors exist for this campaign.
  const { count } = await supabase.from("world_actors").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId);
  if ((count ?? 0) > 0) return { ok: true, count, note: "already seeded" };

  const country = await loadCountry(supabase, campaignId);
  // Era-accurate heads of state (US mode only). UK mode keeps its modern set.
  let heads: any[] = country === "UK" ? ukHeadsOfState() : HEADS_OF_STATE;
  if (country !== "UK" && typeof startYear === "number" && startYear < 2024) {
    const era = headsOfStateForYear(startYear);
    if (era && era.length) heads = era;
  }

  const rows: any[] = [];
  for (const h of heads) {
    rows.push({
      campaign_id: campaignId, kind: "country", country: h.country,
      name: h.name, title: h.title, persona: h.persona, relation: h.relation,
      is_key: h.is_key,
    });
  }
  for (const o of ORG_HEADS) {
    rows.push({
      campaign_id: campaignId, kind: "organization", country: null,
      name: o.leader, title: `${o.title}, ${o.name}`, persona: o.persona, relation: o.relation,
      is_key: true,
    });
  }
  await supabase.from("world_actors").insert(rows);

  const fr: Record<string, number> = {};
  for (const h of heads) fr[h.country] = h.relation;
  const updatePayload: any = { foreign_relations: fr };

  // Apply Ultimate custom scenario: ask AI to generate starting events/relations adjustments.
  if (customScenarioPrompt && customScenarioPrompt.trim().length >= 20) {
    try {
      const result = await callAI(
        [
          { role: "system", content: "You generate the opening state for a presidential simulator from a player's custom scenario description. Return strict JSON: {events:[{title:string, description:string, severity:'low'|'medium'|'high'|'critical'}], relation_changes:{[country:string]:number /* delta -50..+50 */}, approval_delta:number /* -20..+20 */, notes:string}. Generate 3-5 distinct active crises that fit the scenario. Be specific and dramatic." },
          { role: "user", content: `Player's custom scenario: """${customScenarioPrompt}"""\n\nGenerate the opening world state.` },
        ],
        { json: true, max_tokens: 1200, country },
      );
      const parsed = typeof result === "string" ? JSON.parse(result) : result;
      if (Array.isArray(parsed?.events)) {
        updatePayload.active_events = parsed.events.slice(0, 6);
      }
      if (parsed?.relation_changes && typeof parsed.relation_changes === "object") {
        for (const [k, v] of Object.entries(parsed.relation_changes)) {
          const cur = fr[k] ?? 50;
          fr[k] = Math.max(0, Math.min(100, cur + Number(v || 0)));
        }
        updatePayload.foreign_relations = fr;
      }
      if (typeof parsed?.approval_delta === "number") {
        const { data: cur } = await supabase.from("campaigns").select("approval").eq("id", campaignId).single();
        const base = cur?.approval ?? 50;
        updatePayload.approval = Math.max(5, Math.min(95, base + parsed.approval_delta));
      }
    } catch (e) {
      console.error("custom_scenario apply failed", e);
    }
  }

  await supabase.from("campaigns").update(updatePayload).eq("id", campaignId);

  // ============ PRESET-DRIVEN STARTING CONFLICTS / EVENTS ============
  // Hard-code era-appropriate active wars, crises, and stability so historical
  // scenarios feel correct from week 1. Uses war + control features per preset.
  try {
    const pk = (_presetKey || "").toLowerCase();
    const yr = typeof startYear === "number" ? startYear : 0;
    const presetConflicts: any[] = [];
    const presetEvents: any[] = [];
    const statsPatch: Record<string, any> = {};

    const mk = (o: any) => ({
      campaign_id: campaignId, status: "active", escalation: 60, public_support: 55,
      us_casualties: 0, enemy_casualties: 0, allies: [], enemy_allies: [], ...o,
    });
    const ev = (title: string, description: string, severity = "high") =>
      ({ id: `${title.toLowerCase().replace(/\W+/g,"_").slice(0,24)}_${Date.now()}`, title, description, severity });

    if (pk === "washington_89" || yr === 1789) {
      presetEvents.push(ev("Whiskey Rebellion Simmering", "Western Pennsylvania farmers refuse the federal excise. Militia call-up under debate.", "medium"));
      presetEvents.push(ev("Revolutionary France in Chaos", "Bastille has fallen. Britain and France sliding toward war. Neutrality tested.", "high"));
    } else if (pk === "jefferson_01" || yr === 1801) {
      presetConflicts.push(mk({ enemy: "Barbary States", theater: "Mediterranean", escalation: 55, public_support: 60,
        us_deployed: { troops: 1200, tanks: 0, aircraft: 0, ships: 6, artillery: 40 },
        enemy_forces: { troops: 8000, tanks: 0, aircraft: 0, ships: 22, artillery: 120 },
        objective: "End tribute payments; secure Mediterranean shipping from Tripoli pirates." }));
      presetEvents.push(ev("Louisiana on the Table", "Napoleon signals willingness to sell. Congress divided on constitutionality.", "high"));
    } else if (pk === "jackson_29" || yr === 1829) {
      presetEvents.push(ev("Second Bank War Looms", "Nicholas Biddle lobbying Congress. Populist base demands you kill the Bank.", "high"));
      presetEvents.push(ev("Indian Removal Pressure", "Georgia demands Cherokee lands. Supreme Court on collision course.", "high"));
    } else if (pk === "polk_45" || yr === 1845) {
      presetConflicts.push(mk({ enemy: "Mexico", theater: "Southwest / California", escalation: 75, public_support: 58,
        us_deployed: { troops: 32000, tanks: 0, aircraft: 0, ships: 28, artillery: 180 },
        enemy_forces: { troops: 40000, tanks: 0, aircraft: 0, ships: 8, artillery: 140 },
        objective: "Annex Texas, seize California and the Southwest under Manifest Destiny." }));
      presetEvents.push(ev("Oregon Boundary Standoff", "'54-40 or Fight!' Britain won't budge on the Columbia River.", "medium"));
    } else if (pk === "lincoln_61" || yr === 1861) {
      presetConflicts.push(mk({ enemy: "Confederate States", theater: "American South",
        status: "escalated", escalation: 85, public_support: 55,
        us_deployed: { troops: 75000, tanks: 0, aircraft: 0, ships: 42, artillery: 220 },
        enemy_forces: { troops: 60000, tanks: 0, aircraft: 0, ships: 12, artillery: 180 },
        objective: "Preserve the Union; suppress the secessionist rebellion and restore federal authority across the South." }));
      presetConflicts.push(mk({ enemy: "Southern Insurgency", theater: "Border States", enemy_kind: "civil_war",
        escalation: 70, public_support: 50,
        us_deployed: { troops: 18000, tanks: 0, aircraft: 0, ships: 4, artillery: 60 },
        enemy_forces: { troops: 22000, tanks: 0, aircraft: 0, ships: 0, artillery: 80 },
        objective: "Hold Maryland, Kentucky, and Missouri inside the Union." }));
      presetEvents.push(ev("Fort Sumter Falls", "Open rebellion. Federal arsenals seized. Border states wobbling.", "critical"));
      statsPatch.unrest = 85; statsPatch.democracy_health = 60;
    } else if (pk === "grant_69" || yr === 1869) {
      presetConflicts.push(mk({ enemy: "Ku Klux Klan", theater: "Reconstruction South", enemy_kind: "insurgency",
        escalation: 65, public_support: 50,
        us_deployed: { troops: 20000, tanks: 0, aircraft: 0, ships: 0, artillery: 40 },
        enemy_forces: { troops: 15000, tanks: 0, aircraft: 0, ships: 0, artillery: 0 },
        objective: "Enforce the 14th/15th Amendments; break the Klan and protect freedmen at the ballot box." }));
      presetEvents.push(ev("Gold Ring Scandal", "Fisk and Gould cornering the gold market. Treasury under siege.", "high"));
      statsPatch.unrest = 55;
    } else if (pk === "mckinley_97" || yr === 1897) {
      presetEvents.push(ev("Cuba in Revolt", "Weyler's concentration camps in the papers daily. Hearst wants war.", "high"));
    } else if (yr === 1898) {
      presetConflicts.push(mk({ enemy: "Spanish Empire", theater: "Cuba / Philippines", escalation: 80, public_support: 72,
        us_deployed: { troops: 28000, tanks: 0, aircraft: 0, ships: 34, artillery: 160 },
        enemy_forces: { troops: 150000, tanks: 0, aircraft: 0, ships: 25, artillery: 300 },
        objective: "Liberate Cuba; seize Spain's remaining Pacific and Caribbean colonies." }));
    } else if (pk === "tr_01" || yr === 1901) {
      presetEvents.push(ev("McKinley Assassinated", "You inherit the office at 42. Trusts, tariffs, and the Panama Canal await.", "critical"));
      presetConflicts.push(mk({ enemy: "Philippine Republic", theater: "Philippines", enemy_kind: "insurgency",
        escalation: 55, public_support: 45,
        us_deployed: { troops: 70000, tanks: 0, aircraft: 0, ships: 12, artillery: 120 },
        enemy_forces: { troops: 80000, tanks: 0, aircraft: 0, ships: 0, artillery: 40 },
        objective: "Pacify the Philippine islands." }));
    } else if (pk === "wilson_17" || yr === 1914 || yr === 1917) {
      presetConflicts.push(mk({ enemy: "German Empire", theater: "Western Front",
        status: "escalated", escalation: 88, public_support: 62,
        us_deployed: { troops: 120000, tanks: 40, aircraft: 200, ships: 90, artillery: 900 },
        enemy_forces: { troops: 2500000, tanks: 200, aircraft: 1800, ships: 100, artillery: 8000 },
        allies: ["United Kingdom","France","Italy"], enemy_allies: ["Austria-Hungary","Ottoman Empire"],
        objective: "Break the Central Powers; make the world safe for democracy." }));
    } else if (pk === "fdr_33" || yr === 1933) {
      presetEvents.push(ev("Bank Holiday Declared", "25% unemployment. Runs on every major bank. Congress waiting for the New Deal.", "critical"));
      statsPatch.poverty_rate = 45; statsPatch.homelessness = 30; statsPatch.unrest = 60;
    } else if (pk === "fdr_45" || yr === 1945) {
      presetConflicts.push(mk({ enemy: "Empire of Japan", theater: "Pacific",
        status: "escalated", escalation: 92, public_support: 82,
        us_deployed: { troops: 1800000, tanks: 6500, aircraft: 22000, ships: 1200, artillery: 8000 },
        enemy_forces: { troops: 5000000, tanks: 2000, aircraft: 8000, ships: 380, artillery: 12000 },
        allies: ["United Kingdom","Soviet Union","China"],
        objective: "Force Japan's unconditional surrender; end the Pacific War." }));
      presetEvents.push(ev("Manhattan Project Ready", "Trinity test succeeded. Two bombs ready. Stimson requests a decision.", "critical"));
    } else if (pk === "truman_47" || yr === 1947) {
      presetEvents.push(ev("Greek Civil War", "Communists closing on Athens. Britain out of money. Truman Doctrine drafted.", "high"));
      presetEvents.push(ev("Marshall Plan Debate", "$13B for Europe. Taft Republicans oppose. Stalin watching.", "high"));
    } else if (pk === "eisenhower_53" || yr === 1953) {
      presetConflicts.push(mk({ enemy: "North Korea / PRC", theater: "Korean Peninsula",
        escalation: 70, public_support: 48,
        us_deployed: { troops: 330000, tanks: 900, aircraft: 1200, ships: 260, artillery: 2200 },
        enemy_forces: { troops: 1200000, tanks: 500, aircraft: 900, ships: 40, artillery: 3400 },
        allies: ["South Korea","United Kingdom"], enemy_allies: ["Soviet Union"],
        objective: "End the Korean War on acceptable terms." }));
    } else if (pk === "jfk_61" || yr === 1961 || yr === 1962) {
      presetEvents.push(ev("Bay of Pigs Fallout", "CIA-backed invasion collapsed. Castro entrenched. Khrushchev testing you.", "critical"));
      presetEvents.push(ev("Berlin Wall Rising", "Soviets sealing the sector overnight. Tanks at Checkpoint Charlie.", "high"));
    } else if (pk === "lbj_64" || pk === "nixon_69" || (yr >= 1965 && yr <= 1972)) {
      presetConflicts.push(mk({ enemy: "North Vietnam", theater: "Southeast Asia",
        escalation: 72, public_support: 40, us_casualties: 1863, enemy_casualties: 9400,
        us_deployed: { troops: 184000, tanks: 320, aircraft: 1800, ships: 80, artillery: 900 },
        enemy_forces: { troops: 290000, tanks: 110, aircraft: 90, ships: 22, artillery: 1200 },
        allies: ["South Vietnam","South Korea","Australia"], enemy_allies: ["China","Soviet Union"],
        objective: "Contain communist expansion in Southeast Asia; defend South Vietnam." }));
      if (pk === "lbj_64") presetEvents.push(ev("Selma Marches", "Bloody Sunday footage on every network. Voting Rights Act on your desk.", "high"));
      statsPatch.unrest = 65;
    } else if (pk === "carter_77" || yr === 1977 || yr === 1979) {
      presetEvents.push(ev("Iran Hostage Crisis", "52 Americans held in Tehran. Every network runs the day count.", "critical"));
      presetEvents.push(ev("Stagflation Bites", "Gas lines around the block. Inflation over 13%.", "high"));
      statsPatch.unrest = 55;
    } else if (pk === "reagan_81" || yr === 1981) {
      presetEvents.push(ev("PATCO Strike", "Air traffic controllers walking out. Break them or fold.", "high"));
      presetEvents.push(ev("Soviet SS-20s in Europe", "NATO allies demanding Pershing II deployment. Nuclear freeze marches at home.", "high"));
    } else if (pk === "bush_89" || yr === 1989) {
      presetEvents.push(ev("Berlin Wall Falling", "Crowds tearing it down live. Gorbachev not intervening. Reunify Germany?", "critical"));
      presetEvents.push(ev("Tiananmen Aftermath", "Tanks in Beijing. Congress demanding sanctions.", "high"));
    } else if (yr === 1990 || yr === 1991) {
      presetConflicts.push(mk({ enemy: "Iraq", theater: "Persian Gulf",
        status: "escalated", escalation: 85, public_support: 74,
        us_deployed: { troops: 540000, tanks: 2000, aircraft: 1800, ships: 100, artillery: 1400 },
        enemy_forces: { troops: 650000, tanks: 4200, aircraft: 700, ships: 20, artillery: 3100 },
        allies: ["United Kingdom","Saudi Arabia","France","Egypt"],
        objective: "Expel Iraqi forces from Kuwait." }));
    } else if (pk === "clinton_93" || yr === 1993) {
      presetEvents.push(ev("Bosnia Burning", "Srebrenica reports. UN peacekeepers hostage. NATO airstrikes on the table.", "high"));
      presetEvents.push(ev("Somalia Aftermath", "Black Hawk Down footage looping. Bring troops home?", "high"));
    } else if (pk === "bush_01" || yr === 2001) {
      presetEvents.push(ev("September 11 Attacks", "Towers down. Pentagon hit. Al-Qaeda claims responsibility. Demand for retaliation is total.", "critical"));
      presetConflicts.push(mk({ enemy: "Taliban / Al-Qaeda", theater: "Afghanistan", enemy_kind: "insurgency",
        escalation: 80, public_support: 88,
        us_deployed: { troops: 20000, tanks: 100, aircraft: 400, ships: 40, artillery: 200 },
        enemy_forces: { troops: 45000, tanks: 100, aircraft: 20, ships: 0, artillery: 300 },
        objective: "Destroy Al-Qaeda; overthrow the Taliban." }));
    } else if (pk === "obama_09" || yr === 2009) {
      presetEvents.push(ev("Financial Meltdown", "Lehman gone. Auto industry teetering. TARP unfinished.", "critical"));
      presetConflicts.push(mk({ enemy: "Taliban", theater: "Afghanistan", enemy_kind: "insurgency",
        escalation: 65, public_support: 48,
        us_deployed: { troops: 68000, tanks: 220, aircraft: 700, ships: 30, artillery: 400 },
        enemy_forces: { troops: 35000, tanks: 0, aircraft: 0, ships: 0, artillery: 120 },
        objective: "Stabilize Afghanistan; wind down Iraq." }));
      statsPatch.poverty_rate = 15; statsPatch.homelessness = 8;
    } else if (pk === "trump_17" || yr === 2017) {
      presetEvents.push(ev("North Korea ICBM Test", "Kim's Hwasong-14 reaches the mainland envelope. 'Fire and fury' pressure.", "high"));
      presetEvents.push(ev("Charlottesville", "Neo-Nazi march turns deadly. Statement demanded within hours.", "high"));
    } else if (pk === "biden_21" || yr === 2021) {
      presetEvents.push(ev("Kabul Falls", "Taliban in the palace. Airlift chaos at HKIA. World watching.", "critical"));
      presetConflicts.push(mk({ enemy: "Taliban", theater: "Afghanistan", status: "de-escalated",
        escalation: 30, public_support: 35,
        us_deployed: { troops: 2500, tanks: 20, aircraft: 40, ships: 4, artillery: 20 },
        enemy_forces: { troops: 75000, tanks: 0, aircraft: 0, ships: 0, artillery: 200 },
        objective: "Complete withdrawal; evacuate US citizens and allies." }));
    } else if (pk === "trump_24" || yr === 2025) {
      presetEvents.push(ev("Ukraine Peace Deal Pressure", "Zelensky in Oval Friday. Putin demanding territorial concessions.", "high"));
      presetEvents.push(ev("Mass Deportation Rollout", "ICE raids in every major city. Blue-state governors defying federal orders.", "high"));
      statsPatch.unrest = 55;
    } else if (pk === "kanye_20" || yr === 2020) {
      presetEvents.push(ev("COVID-19 Second Wave", "Cases spiking. Sunday Service crowds under fire from CDC.", "critical"));
      presetEvents.push(ev("Twitter Meltdown", "3am tweetstorm attacking your own cabinet. Aides on suicide watch.", "high"));
      statsPatch.unrest = 60;
    }

    // Inherited wars for the four-year start dates (1944–2026), unless the player opted out.
    const { data: modRow } = await supabase.from("campaigns").select("mods, country").eq("id", campaignId).single();
    if ((modRow?.mods as any)?.inherit_wars !== false && modRow?.country !== "UK") {
      const D = (troops: number, tanks: number, aircraft: number, ships: number, artillery: number) => ({ troops, tanks, aircraft, ships, artillery });
      const INHERITED: Record<number, any[]> = {
        1944: [
          { enemy: "Germany", theater: "Western Europe", enemy_kind: "state", escalation: 95, public_support: 85, us_casualties: 110000, enemy_casualties: 900000, allies: ["United Kingdom","Soviet Union","France"], enemy_allies: ["Italian Social Republic","Hungary"], us_deployed: D(1500000, 9000, 11000, 400, 6000), enemy_forces: D(3500000, 6000, 4000, 120, 20000), objective: "Liberate France, cross the Rhine and force Germany's unconditional surrender." },
          { enemy: "Japan", theater: "Pacific", enemy_kind: "state", escalation: 95, public_support: 90, us_casualties: 60000, enemy_casualties: 400000, allies: ["United Kingdom","Australia","China"], us_deployed: D(1200000, 2000, 9000, 1500, 3000), enemy_forces: D(4000000, 2500, 6000, 400, 9000), objective: "Island-hop to the Marianas and Philippines; end the war in the Pacific." },
        ],
        1952: [{ enemy: "North Korea", theater: "Korean Peninsula", enemy_kind: "state", escalation: 70, public_support: 38, us_casualties: 30000, enemy_casualties: 400000, allies: ["South Korea","United Kingdom","Turkey"], enemy_allies: ["China","Soviet Union"], us_deployed: D(300000, 600, 1200, 120, 1500), enemy_forces: D(1200000, 400, 900, 20, 4000), objective: "Hold the line near the 38th parallel and secure an armistice at Panmunjom." }],
        1964: [{ enemy: "North Vietnam / Viet Cong", theater: "South Vietnam", enemy_kind: "insurgency", escalation: 40, public_support: 60, us_casualties: 400, enemy_casualties: 20000, allies: ["South Vietnam"], enemy_allies: ["Soviet Union","China"], us_deployed: D(23000, 50, 300, 40, 150), enemy_forces: D(170000, 0, 0, 10, 800), objective: "Advise and support South Vietnam against the communist insurgency." }],
        1968: [{ enemy: "North Vietnam / Viet Cong", theater: "Vietnam", enemy_kind: "insurgency", escalation: 85, public_support: 35, us_casualties: 30000, enemy_casualties: 400000, allies: ["South Vietnam","South Korea","Australia"], enemy_allies: ["Soviet Union","China"], us_deployed: D(536000, 600, 3000, 200, 2500), enemy_forces: D(600000, 50, 100, 20, 3000), objective: "Recover from the Tet Offensive and find a path to an honorable peace." }],
        1972: [{ enemy: "North Vietnam", theater: "Vietnam", enemy_kind: "state", escalation: 70, public_support: 30, us_casualties: 56000, enemy_casualties: 900000, allies: ["South Vietnam"], enemy_allies: ["Soviet Union","China"], us_deployed: D(69000, 100, 1500, 150, 400), enemy_forces: D(450000, 600, 200, 20, 3000), objective: "Complete Vietnamization, repel the Easter Offensive and conclude the Paris talks." }],
        1992: [{ enemy: "Somali warlords", theater: "Somalia", status: "de-escalated", enemy_kind: "insurgency", escalation: 25, public_support: 60, allies: ["United Nations"], us_deployed: D(25000, 30, 120, 20, 40), enemy_forces: D(15000, 0, 0, 0, 50), objective: "Secure famine-relief routes under Operation Restore Hope." }],
        1996: [{ enemy: "Bosnian Serb holdouts", theater: "Bosnia", status: "ceasefire", enemy_kind: "insurgency", escalation: 20, public_support: 45, allies: ["NATO"], us_deployed: D(20000, 150, 100, 10, 60), enemy_forces: D(30000, 200, 10, 0, 300), objective: "Enforce the Dayton Accords with NATO's IFOR mission." }],
        2004: [
          { enemy: "Iraqi insurgency", theater: "Iraq", enemy_kind: "insurgency", escalation: 75, public_support: 45, us_casualties: 500, enemy_casualties: 20000, allies: ["United Kingdom","Poland","Australia"], us_deployed: D(130000, 1100, 600, 40, 600), enemy_forces: D(30000, 0, 0, 0, 200), objective: "Defeat the insurgency and hand sovereignty to an Iraqi government." },
          { enemy: "Taliban / Al-Qaeda", theater: "Afghanistan", enemy_kind: "insurgency", escalation: 45, public_support: 70, us_casualties: 100, enemy_casualties: 10000, allies: ["NATO"], us_deployed: D(15000, 50, 200, 10, 100), enemy_forces: D(15000, 0, 0, 0, 100), objective: "Hunt Al-Qaeda and stabilize the Karzai government." },
        ],
        2008: [
          { enemy: "Iraqi insurgency", theater: "Iraq", enemy_kind: "insurgency", escalation: 55, public_support: 35, us_casualties: 3900, enemy_casualties: 60000, allies: ["Iraq"], us_deployed: D(160000, 1100, 700, 40, 600), enemy_forces: D(20000, 0, 0, 0, 100), objective: "Consolidate the surge and negotiate a status-of-forces withdrawal." },
          { enemy: "Taliban", theater: "Afghanistan", enemy_kind: "insurgency", escalation: 60, public_support: 50, us_casualties: 500, enemy_casualties: 20000, allies: ["NATO"], us_deployed: D(30000, 100, 400, 20, 200), enemy_forces: D(30000, 0, 0, 0, 120), objective: "Reverse Taliban momentum in the south and east." },
        ],
        2012: [{ enemy: "Taliban", theater: "Afghanistan", enemy_kind: "insurgency", escalation: 50, public_support: 35, us_casualties: 1800, enemy_casualties: 40000, allies: ["NATO","Afghanistan"], us_deployed: D(90000, 200, 600, 20, 300), enemy_forces: D(30000, 0, 0, 0, 150), objective: "Draw down the surge and transfer security to Afghan forces by 2014." }],
        2016: [
          { enemy: "ISIS", theater: "Iraq & Syria", enemy_kind: "terror", escalation: 60, public_support: 60, us_casualties: 20, enemy_casualties: 45000, allies: ["Iraq","Syrian Democratic Forces","United Kingdom","France"], us_deployed: D(6000, 20, 400, 20, 60), enemy_forces: D(25000, 50, 0, 0, 200), objective: "Liberate Mosul and Raqqa and destroy the ISIS caliphate." },
          { enemy: "Taliban", theater: "Afghanistan", enemy_kind: "insurgency", escalation: 35, public_support: 30, us_casualties: 2300, enemy_casualties: 50000, allies: ["NATO","Afghanistan"], us_deployed: D(9800, 50, 150, 5, 60), enemy_forces: D(60000, 0, 0, 0, 200), objective: "Train and advise Afghan forces under Resolute Support." },
        ],
        2020: [{ enemy: "Taliban", theater: "Afghanistan", status: "de-escalated", enemy_kind: "insurgency", escalation: 25, public_support: 30, us_casualties: 2400, enemy_casualties: 60000, allies: ["Afghanistan"], us_deployed: D(8600, 30, 100, 5, 40), enemy_forces: D(70000, 0, 0, 0, 200), objective: "Implement the Doha agreement and withdraw U.S. forces." }],
        2024: [{ enemy: "Houthis (Ansar Allah)", theater: "Red Sea / Yemen", enemy_kind: "insurgency", escalation: 40, public_support: 45, allies: ["United Kingdom"], enemy_allies: ["Iran"], us_deployed: D(7000, 0, 120, 12, 0), enemy_forces: D(20000, 0, 0, 30, 400), objective: "Restore freedom of navigation in the Red Sea under Operation Prosperity Guardian." }],
      };
      const have = new Set(presetConflicts.map((x: any) => normalizeEnemyKey(x.enemy)));
      for (const w of INHERITED[yr] || []) {
        if (have.has(normalizeEnemyKey(w.enemy))) continue;
        presetConflicts.push(mk({ started_week: 1, summary: `Inherited from the previous administration: ${w.objective}`, ...w }));
      }
    }
    if (presetConflicts.length) await supabase.from("conflicts").insert(presetConflicts.map((x: any) => ({ started_week: 1, ...x })));
    if (presetEvents.length) {
      const merged = ([...(updatePayload.active_events || []), ...presetEvents]).slice(0, 6);
      await supabase.from("campaigns").update({ active_events: merged }).eq("id", campaignId);
    }
    if (Object.keys(statsPatch).length) {
      const { data: cur } = await supabase.from("campaigns").select("stats").eq("id", campaignId).single();
      const merged = { ...(cur?.stats || {}), ...statsPatch };
      await supabase.from("campaigns").update({ stats: merged }).eq("id", campaignId);
    }
  } catch (e) {
    console.error("preset_conflicts_seed_failed", e);
  }

  return { ok: true, count: rows.length, custom_applied: !!customScenarioPrompt };
}

// ============ REPLACEMENT POOL ============
async function ensurePool(supabase: any, payload: any) {
  const { campaign_id, role } = payload;
  const { data: c } = await supabase.from("campaigns").select("party, president_name, term_number").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");

  const { data: existing } = await supabase.from("replacement_pool")
    .select("*").eq("campaign_id", campaign_id).eq("role", role).eq("term_number", c.term_number).eq("used", false);
  if ((existing?.length ?? 0) >= 3) {
    return { ok: true, candidates: existing };
  }

  const result = await callAI(
    [
      { role: "system", content: "Generate 4 distinct candidate options to fill a US government role. Each must be plausible, with a clear ideology, named career history, and unique flaws. Mix loyalists, technocrats, and risky picks. Use FICTIONAL names — do NOT deliberately reuse real living politicians, real officials, or celebrities.\n\nFIELD RULES (strict):\n- `persona`: a 2-3 WORD tagline only (e.g. 'pragmatic war hawk', 'idealistic populist', 'Wall St technocrat'). NEVER a sentence.\n- `backstory`: a single 1-sentence preview shown in the selection list. A fuller backstory is generated after appointment, so keep this tight." },
      { role: "user", content: `President: ${c.president_name} (${c.party}). Term: ${c.term_number}. Open role: ${role}. Generate 4 candidates.` },
    ],
    {
      tool: {
        type: "function",
        function: {
          name: "set_candidates",
          parameters: {
            type: "object",
            properties: {
              candidates: { type: "array", items: { type: "object", properties: {
                name: { type: "string" },
                persona: { type: "string", description: "2-3 word tagline only, e.g. 'pragmatic war hawk'. Never a sentence." },
                backstory: { type: "string", description: "Single 1-sentence preview for the selection list." },
                ideology: { type: "string" },
                expected_approval: { type: "integer", minimum: 20, maximum: 80 },
              }, required: ["name","persona","backstory","ideology","expected_approval"] } },
            },
            required: ["candidates"],
          },
        },
      },
    },
  );

  const rows = (result.candidates || []).map((x: any) => {
    const fixed = fixPersonaBackstory(x);
    return {
      campaign_id, role, term_number: c.term_number,
      name: x.name, persona: fixed.persona, backstory: fixed.backstory,
      ideology: x.ideology, expected_approval: x.expected_approval,
    };
  });

  if (rows.length) await supabase.from("replacement_pool").insert(rows);
  const { data: all } = await supabase.from("replacement_pool")
    .select("*").eq("campaign_id", campaign_id).eq("role", role).eq("term_number", c.term_number).eq("used", false);
  return { ok: true, candidates: all };
}

// Ensure persona is a short 2-4 word tagline and backstory is the longer text.
// Models often invert these — if so, swap. Then force-cap persona length.
function fixPersonaBackstory(x: { persona?: string; backstory?: string }) {
  let persona = (x.persona || "").trim().replace(/^["']|["']$/g, "").trim();
  let backstory = (x.backstory || "").trim().replace(/^["']|["']$/g, "").trim();
  const wordCount = (s: string) => s ? s.split(/\s+/).length : 0;
  // If persona is clearly longer than backstory, they're swapped.
  if (persona && backstory && wordCount(persona) > 6 && wordCount(persona) > wordCount(backstory)) {
    [persona, backstory] = [backstory, persona];
  }
  // If persona still looks like a sentence (>5 words, has punctuation), and backstory is short, swap.
  if (persona && backstory && wordCount(persona) > 5 && /[.!?]/.test(persona) && wordCount(backstory) <= wordCount(persona)) {
    [persona, backstory] = [backstory, persona];
  }
  // If only persona is filled and it's long, move it into backstory.
  if (persona && !backstory && wordCount(persona) > 6) {
    backstory = persona;
    persona = persona.split(/[.,;:!?]/)[0].split(/\s+/).slice(0, 4).join(" ");
  }
  // Hard cap persona at 2 words / 40 chars, strip trailing punctuation
  if (persona) {
    persona = persona.replace(/[.!?,;:]+$/g, "");
    const words = persona.split(/\s+/);
    if (words.length > 2) persona = words.slice(0, 2).join(" ");
    if (persona.length > 40) persona = persona.slice(0, 40).trim();
  }
  return { persona, backstory };
}

function firstSentencePreview(s: string, max = 150) {
  let text = (s || "").trim().replace(/^Backstory:\s*/i, "").replace(/^Persona:\s*/i, "").replace(/^Description:\s*/i, "").replace(/^['\"]|['\"]$/g, "").trim();
  const m = text.match(/^.*?[.!?](?=\s|$)/);
  if (m) text = m[0];
  if (text.length > max) text = text.slice(0, max).replace(/\s+\S*$/, "").trim() + ".";
  return text.replace(/\s+/g, " ");
}

// Generate a 2-3 sentence backstory after appointment. The 1-sentence preview
// from the selection screen is passed as `seed` so the enriched version stays
// consistent with what the player picked.
async function enrichBackstory(
  supabase: any,
  campaign_id: string,
  role: string,
  name: string,
  persona: string,
  party?: string,
  seed?: string,
) {
  try {
    const sys = `You generate plausible FICTIONAL US officials. Do NOT name real living politicians, celebrities, or other real public figures. Write a profile backstory that is EXACTLY 2 OR 3 FULL SENTENCES — never 1, never 4+. Each sentence must end with a period. Include: (1) hometown/upbringing, (2) concrete career history with named institutions/employers, (3) ideology and one behavioral quirk. Plain prose only — no bullets, no labels, no quotes, no headings. The 1-sentence preview the President saw at appointment MUST stay canon and be expanded, not contradicted.`;
    const usr = `Role: ${role}\nName: ${name}\nParty context: ${party || "—"}\nPersona tagline: ${persona}\nPreview shown at appointment: ${seed || "(none)"}\n\nWrite 2-3 sentences now.`;
    const countSentences = (s: string) => (s.match(/[.!?](\s|$)/g) || []).length;
    const clean = (raw: string) => {
      let t = (raw || "").trim().replace(/^Backstory:\s*/i, "").replace(/^["']|["']$/g, "").trim();
      // Keep at most 3 sentences.
      const m = t.match(/^\s*(.+?[.!?])(\s+.+?[.!?])?(\s+.+?[.!?])?/);
      if (m) t = [m[1], m[2], m[3]].filter(Boolean).join("").trim();
      return t;
    };

    let r = await callAI([{ role: "system", content: sys }, { role: "user", content: usr }], { max_tokens: 400 });
    let text = clean(typeof r === "string" ? r : (r?.backstory || ""));

    // If the model returned fewer than 2 sentences (or too short), retry once with stricter instruction.
    if (!text || countSentences(text) < 2 || text.length < 90) {
      const r2 = await callAI([
        { role: "system", content: sys + " You returned too little last time. You MUST write 2 or 3 complete sentences. Do not stop after one sentence." },
        { role: "user", content: usr },
      ], { max_tokens: 400 });
      const t2 = clean(typeof r2 === "string" ? r2 : (r2?.backstory || ""));
      if (t2 && countSentences(t2) >= countSentences(text)) text = t2;
    }

    if (!text || text.length < 60) return;
    if (role === "UN Ambassador") {
      const { data: c } = await supabase.from("campaigns").select("un_ambassador").eq("id", campaign_id).single();
      const cur = c?.un_ambassador || {};
      await supabase.from("campaigns").update({ un_ambassador: { ...cur, backstory: text } }).eq("id", campaign_id);
    } else if (role.startsWith("__campaign_staff__")) {
      const staffId = role.replace("__campaign_staff__", "");
      await supabase.from("campaign_staff").update({ backstory: text }).eq("id", staffId);
    } else {
      await supabase.from("cabinet_members").update({ backstory: text })
        .eq("campaign_id", campaign_id).eq("role", role);
    }
  } catch (e) {
    console.error("enrichBackstory failed:", e);
  }
}

async function appointFromPool(supabase: any, payload: any) {
  const { campaign_id, candidate_id } = payload;
  const { data: cand } = await supabase.from("replacement_pool").select("*").eq("id", candidate_id).single();
  if (!cand) throw new Error("Candidate not found");
  const fixed = fixPersonaBackstory(cand);
  const meta = STAFF_DEFS.find(r => r.role === cand.role);
  const { data: camp } = await supabase.from("campaigns").select("party, congress_detail, approval, country").eq("id", campaign_id).single();

  // ===== Senate confirmation roll (US only — UK/etc. PM appointments don't need senate confirmation) =====
  // Cabinet-level + key independent agency roles need Senate confirmation; pure WH staff do not.
  const NEEDS_CONFIRM = /Secretary|Attorney General|Director|Chairman|Justice|Ambassador|Vice President/i;
  const needsConfirm = (camp?.country ?? "United States") === "United States" && NEEDS_CONFIRM.test(cand.role);
  if (needsConfirm) {
    const cong = camp?.congress_detail || {};
    const dem = Number(cong.senate_dem ?? 47), rep = Number(cong.senate_rep ?? 53);
    const total = Math.max(1, dem + rep);
    const isDem = (camp?.party || "").toLowerCase().includes("dem");
    const ownSide = isDem ? dem : rep;
    const oppSide = isDem ? rep : dem;
    // Own party: 88% yes baseline. Opposition: 18% baseline. Modified by approval and nominee quality.
    const apprMod = (Number(camp?.approval ?? 50) - 50) / 200; // ±0.25
    const qualMod = ((Number(cand.expected_approval) || 50) - 50) / 250; // ±0.20
    const ownProb = Math.max(0.05, Math.min(0.98, 0.88 + apprMod + qualMod));
    const oppProb = Math.max(0.02, Math.min(0.85, 0.18 + apprMod + qualMod));
    const yea = Math.round(ownSide * ownProb + oppSide * oppProb);
    const nay = total - yea;
    const majority = Math.floor(total / 2) + 1;
    if (yea < majority) {
      // Rejected — burn the candidate so player must pick another.
      await supabase.from("replacement_pool").update({ used: true }).eq("id", candidate_id);
      return {
        ok: false,
        confirmed: false,
        senate_vote: { yea, nay, majority_needed: majority },
        message: `${cand.name} REJECTED by the Senate ${yea}–${nay}. Pick another candidate.`,
      };
    }
    // Confirmed — fall through and seat the appointee, with the vote returned.
    var senateVote = { yea, nay, majority_needed: majority };
  }

  // If a row exists for this role (vacant or filled), UPDATE it so the seat stays in its tab.
  const { data: existing } = await supabase.from("cabinet_members")
    .select("id").eq("campaign_id", campaign_id).eq("role", cand.role).maybeSingle();

  const payloadRow = {
    name: cand.name,
    persona: fixed.persona,
    backstory: fixed.backstory,
    category: meta?.category ?? "cabinet",
    appointable: true,
    appointed: true,
    vacant: false,
    approval: cand.expected_approval,
    last_actions: [],
    member_tweets: [],
  };
  if (existing?.id) {
    // Wipe the previous officeholder's chat history so the new appointee starts
    // with a clean slate — old staff can't be chatted with and won't take actions.
    await supabase.from("chat_messages").delete()
      .eq("campaign_id", campaign_id).eq("cabinet_member_id", existing.id);
    await supabase.from("cabinet_members").update(payloadRow).eq("id", existing.id);
  } else {
    await supabase.from("cabinet_members").insert({ campaign_id, role: cand.role, ...payloadRow });
  }
  await supabase.from("replacement_pool").update({ used: true }).eq("id", candidate_id);

  await enrichBackstory(supabase, campaign_id, cand.role, cand.name, fixed.persona, camp?.party, fixed.backstory);
  if (cand.role === "UN Ambassador") await syncUnAmbassadorJson(supabase, campaign_id);
  return { ok: true, confirmed: true, senate_vote: typeof senateVote !== "undefined" ? senateVote : null };
}


async function sack(supabase: any, payload: any) {
  // Protect the Vice President — POTUS cannot fire their VP.
  const { data: target } = await supabase.from("cabinet_members")
    .select("role, name, approval").eq("id", payload.member_id).eq("campaign_id", payload.campaign_id).single();
  if (target?.role === "Vice President") {
    // A President cannot fire an elected VP, but can ask for their resignation.
    if ((Number(target.approval) || 50) >= 45) {
      throw new HttpError(`${target.name} declined to resign. An elected Vice President can only leave voluntarily or through impeachment.`, 409);
    }
    const { data: cw } = await supabase.from("campaigns").select("current_week").eq("id", payload.campaign_id).single();
    const row = { campaign_id: payload.campaign_id, week: cw?.current_week || 1, sender_kind: "cabinet", sender_id: payload.member_id, sender_name: target.name, sender_role: "Vice President", urgency: "urgent", subject: "Resignation — Vice President", body: `Mr. President,\n\nAs you have asked, I hereby resign the office of Vice President of the United States, effective immediately. A copy of this letter has been delivered to the Secretary of State.\n\n${target.name}`, related_event_title: `${target.name} resigns as Vice President` };
    await supabase.from("inbox_messages").insert(row);
  }
  // Mark vacant instead of deleting so the seat still shows up in the cabinet menu.
  await supabase.from("cabinet_members").update({
    vacant: true,
    name: "VACANT",
    persona: "Position vacant — appoint a successor.",
    backstory: "",
    approval: 0,
    appointed: false,
    last_actions: [],
    member_tweets: [],
  }).eq("campaign_id", payload.campaign_id).eq("id", payload.member_id);
  return { ok: true };
}


// ============ UN AMBASSADOR — pool-based pick (mirrors cabinet) ============
async function ensureUNPool(supabase: any, payload: any) {
  const { campaign_id } = payload;
  const role = "UN Ambassador";
  const { data: c } = await supabase.from("campaigns").select("party, president_name, term_number").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");

  const { data: existing } = await supabase.from("replacement_pool")
    .select("*").eq("campaign_id", campaign_id).eq("role", role).eq("term_number", c.term_number).eq("used", false);
  if ((existing?.length ?? 0) >= 3) return { ok: true, candidates: existing };

  const result = await callAI(
    [
      { role: "system", content: "Generate 4 distinct candidate options for US Ambassador to the United Nations. Mix career diplomats, retired generals, former senators, and outside-the-box picks (a CEO, an academic). Each gets a unique ideology, named career history, and clear flaws/strengths. Match the President's party leanings for political picks. Use FICTIONAL names — do NOT reuse real living diplomats, politicians, or celebrities.\n\nFIELD RULES (strict):\n- `persona`: a 2-3 WORD tagline only (e.g. 'hawkish career diplomat'). NEVER a sentence.\n- `backstory`: a single 1-sentence preview shown in the selection list. A fuller backstory is generated after appointment." },
      { role: "user", content: `President: ${c.president_name} (${c.party}). Term: ${c.term_number}. Open role: ${role}. Generate 4 candidates.` },
    ],
    {
      tool: {
        type: "function",
        function: {
          name: "set_un_candidates",
          parameters: {
            type: "object",
            properties: {
              candidates: { type: "array", items: { type: "object", properties: {
                name: { type: "string" },
                persona: { type: "string", description: "2-3 word tagline only. Never a sentence." },
                backstory: { type: "string", description: "Single 1-sentence preview for the selection list." },
                ideology: { type: "string" },
                expected_approval: { type: "integer", minimum: 20, maximum: 80 },
              }, required: ["name","persona","backstory","ideology","expected_approval"] } },
            },
            required: ["candidates"],
          },
        },
      },
    },
  );

  const rows = (result.candidates || []).map((x: any) => {
    const fixed = fixPersonaBackstory(x);
    return {
      campaign_id, role, term_number: c.term_number,
      name: x.name, persona: fixed.persona, backstory: fixed.backstory,
      ideology: x.ideology, expected_approval: x.expected_approval,
    };
  });

  if (rows.length) await supabase.from("replacement_pool").insert(rows);
  const { data: all } = await supabase.from("replacement_pool")
    .select("*").eq("campaign_id", campaign_id).eq("role", role).eq("term_number", c.term_number).eq("used", false);
  return { ok: true, candidates: all };
}

async function appointUNFromPool(supabase: any, payload: any) {
  const { campaign_id, candidate_id } = payload;
  const { data: cand } = await supabase.from("replacement_pool").select("*").eq("id", candidate_id).single();
  if (!cand) throw new Error("Candidate not found");
  const rep = {
    name: cand.name, backstory: cand.backstory, persona: cand.persona,
    ideology: cand.ideology, expected_approval: cand.expected_approval,
  };
  await supabase.from("campaigns").update({ un_ambassador: rep }).eq("id", campaign_id);
  await supabase.from("replacement_pool").update({ used: true }).eq("id", candidate_id);
  await enrichBackstory(supabase, campaign_id, "UN Ambassador", cand.name, cand.persona, undefined, cand.backstory);
  return { ok: true, ambassador: rep };
}

// ============ EVENT RESPONSE ============
async function eventResponse(supabase: any, payload: any) {
  const { campaign_id, event_title, response_text } = payload;
  const { data: c } = await supabase.from("campaigns").select("current_week").eq("id", campaign_id).single();
  // Just stash it; outcome resolves during advance_week.
  const { data, error } = await supabase.from("event_responses").insert({
    campaign_id, week: c.current_week, event_title, response_text,
  }).select().single();
  if (error) throw error;
  return { ok: true, response: data };
}

// ============ UN ============
async function appointUNRep(supabase: any, payload: any) {
  const { campaign_id, name, backstory } = payload;
  const rep = { name, backstory: backstory || "Career diplomat appointed by the President." };
  await supabase.from("campaigns").update({ un_ambassador: rep }).eq("id", campaign_id);
  return { ok: true, rep };
}

async function unPropose(supabase: any, payload: any) {
  const { campaign_id, body, title, description } = payload;
  const { data: c } = await supabase.from("campaigns").select("current_week").eq("id", campaign_id).single();
  const { data, error } = await supabase.from("un_resolutions").insert({
    campaign_id, week: c.current_week, body: body || "general",
    sponsor: "United States", sponsor_is_player: true, title, description,
  }).select().single();
  if (error) throw error;
  // Have AI generate votes from all member states (or just SC for security body)
  await tallyResolution(supabase, campaign_id, data.id);
  return { ok: true, resolution_id: data.id };
}

async function unVote(supabase: any, payload: any) {
  const { resolution_id, vote } = payload;
  await supabase.from("un_resolutions").update({ player_vote: vote }).eq("id", resolution_id);
  // Re-tally including the player vote
  const { data: r } = await supabase.from("un_resolutions").select("campaign_id").eq("id", resolution_id).single();
  await tallyResolution(supabase, r.campaign_id, resolution_id, true);
  return { ok: true };
}

async function tallyResolution(supabase: any, campaignId: string, resolutionId: string, includePlayer = false) {
  const { data: r } = await supabase.from("un_resolutions").select("*").eq("id", resolutionId).single();
  if (!r) return;
  const { data: actors } = await supabase.from("world_actors").select("*").eq("campaign_id", campaignId).eq("kind", "country");

  // For Security Council body, restrict to P5 + a handful of E10 stand-ins
  const SC_NAMES = [...P5_COUNTRIES, "Germany", "Japan", "India", "Brazil", "South Africa"];
  const voters = (actors || []).filter((a: any) => r.body === "security" ? SC_NAMES.includes(a.country) : true);

  const tool = {
    type: "function",
    function: {
      name: "cast_votes",
      parameters: {
        type: "object",
        properties: {
          votes: { type: "array", items: { type: "object", properties: {
            country: { type: "string" },
            vote: { type: "string", enum: ["yes","no","abstain","veto"] },
            comment: { type: "string", description: "ONLY for P5 (China, Russia, UK, France) — 1 sentence rationale. Leave empty/omit for everyone else." },
          }, required: ["country","vote"] } },
          result_summary: { type: "string", description: "2-3 sentence dramatic recap of the vote outcome" },
        },
        required: ["votes","result_summary"],
      },
    },
  };

  const sys = `You simulate UN votes. Each voter votes in character based on persona, relation to the US, and the resolution.
Only ${P5_COUNTRIES.join(", ")} (P5 minus US) may use 'veto' — and only on Security Council resolutions. Others use yes/no/abstain.
Be plausible: hostile actors usually no/veto US-sponsored resolutions; allies usually yes; non-aligned often abstain.
COMMENTS: Provide a 1-sentence rationale ONLY for P5 voters (China, Russia, United Kingdom, France). For ALL other countries, omit the comment field entirely — their vote alone is sufficient.`;
  const userMsg = `Resolution body: ${r.body === "security" ? "UN Security Council (P5 vetoes apply)" : "UN General Assembly (no vetoes)"}
Sponsor: ${r.sponsor} (${r.sponsor_is_player ? "United States — the player" : "AI"})
Title: ${r.title}
Description: ${r.description}
Voters and their stance toward US:
${voters.map((v: any) => `- ${v.country} (${v.name}, relation ${v.relation}): ${v.persona}`).join("\n")}
${includePlayer && r.player_vote ? `\nPlayer (United States) voted: ${r.player_vote}` : ""}`;

  // Weekly simulation is the largest structured response in the game. A 3k cap
  // regularly cut JSON off mid-array, producing a 500 despite a successful model call.
  const result = await callAI(
    [{ role: "system", content: sys }, { role: "user", content: userMsg }],
    { tool, max_tokens: 8000 },
  );

  // Wipe old votes
  await supabase.from("un_votes").delete().eq("resolution_id", resolutionId);
  const voteRows: any[] = (result.votes || []).map((v: any) => {
    const actor = voters.find((a: any) => a.country?.toLowerCase() === v.country?.toLowerCase());
    const isP5 = P5_COUNTRIES.includes(v.country);
    return {
      resolution_id: resolutionId,
      voter_name: actor?.name || v.country,
      voter_country: v.country,
      vote: v.vote,
      is_p5: isP5,
      comment: isP5 ? (v.comment || null) : null,
    };
  });
  // Add US vote: player's choice if cast, else the UN Ambassador votes on their behalf.
  if (r.player_vote) {
    voteRows.push({
      resolution_id: resolutionId,
      voter_name: "United States",
      voter_country: "United States",
      vote: r.player_vote,
      is_p5: true,
      comment: "Cast by the President.",
    });
  } else if (r.sponsor_is_player) {
    voteRows.push({
      resolution_id: resolutionId,
      voter_name: "United States",
      voter_country: "United States",
      vote: "yes",
      is_p5: true,
      comment: "Sponsor's vote.",
    });
  } else {
    // Ambassador auto-votes in the President's absence.
    const { data: camp } = await supabase.from("campaigns").select("un_ambassador").eq("id", campaignId).maybeSingle();
    const amb = camp?.un_ambassador || {};
    const ambName = amb?.name || "US Ambassador to the UN";
    // Simple heuristic: friendly-to-US resolutions get yes, hostile get no, otherwise abstain.
    const otherUsVote = voteRows.find((v: any) => v.voter_country?.toLowerCase() === r.sponsor?.toLowerCase());
    const sponsorActor = (actors || []).find((a: any) => a.country?.toLowerCase() === r.sponsor?.toLowerCase());
    let ambVote: string = "abstain";
    if (sponsorActor) {
      if (sponsorActor.relation >= 65) ambVote = "yes";
      else if (sponsorActor.relation <= 35) ambVote = (r.body === "security" && P5_COUNTRIES.includes("United States") ? "no" : "no");
    }
    voteRows.push({
      resolution_id: resolutionId,
      voter_name: ambName,
      voter_country: "United States",
      vote: ambVote,
      is_p5: true,
      comment: `Cast by ${ambName} on behalf of the President.`,
    });
  }
  if (voteRows.length) await supabase.from("un_votes").insert(voteRows);

  // Determine status
  let status: string = "open";
  if (r.body === "security") {
    const vetoes = voteRows.filter(v => v.vote === "veto");
    const yeses = voteRows.filter(v => v.vote === "yes").length;
    if (vetoes.length > 0) status = "vetoed";
    else if (yeses >= 9) status = "passed";
    else status = "failed";
  } else {
    const counted = voteRows.filter(v => v.vote === "yes" || v.vote === "no");
    const yeses = voteRows.filter(v => v.vote === "yes").length;
    if (counted.length > 0 && yeses / counted.length > 0.5) status = "passed";
    else if (counted.length > 0) status = "failed";
  }

  await supabase.from("un_resolutions").update({
    status, result_summary: result.result_summary || "",
  }).eq("id", resolutionId);
}

// ============ ADVANCE WEEK ============
async function advanceWeek(supabase: any, campaignId: string, extraContext?: string) {
  // Quota check (admin bypass handled inside SQL function)
  const { data: gate, error: gateErr } = await supabase.rpc("try_consume_week_advance", { _campaign_id: campaignId });
  if (gateErr) throw new Error(gateErr.message);
  if (!gate?.ok) {
    return { rate_limited: true, reason: gate?.reason || "quota_exceeded", message: `Weekly advance limit reached (${gate?.cap || 5} per 24h).` };
  }


  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaignId).single();
  if (!c) throw new Error("Campaign not found");
  if (c.game_status !== "active") throw new Error("Game over. Start a new campaign.");


  const week = c.current_week;
  const step = turnWeeks(c.mods);
  let cabinetContext = "";
  if (c.mode === "secretary") {
    const { data: workRecords, error: workError } = await supabase.from("dept_actions").select("*").eq("campaign_id", campaignId).eq("week", week);
    if (workError) throw new HttpError("Could not load departmental work. Retry the weekly review.", 503);
    cabinetContext = `CABINET CAREER: The player is ${c.player_name}, ${c.secretary_role}, serving President ${c.president_name}; NOT the President. Department records: ${JSON.stringify(workRecords || []).slice(0, 10000)}. Treat pending recommendations as requests, not enacted policy. Issued directives reallocate EXISTING staff effort, not money, units or legislative authority. Their small departmental stat impacts are already applied; do not apply those twice. Refer to the specific memoranda and opportunity costs in the recap. Treasury cannot set central-bank rates or enact taxes; State cannot unilaterally ratify treaties; Defense cannot launch wars without presidential approval. Staffing and procurement take realistic time. No magic instant macroeconomic effects.`;
  }
  const termWeek = ((week - 1) % TERM_WEEKS) + 1;

  const [
    { data: decisions }, { data: lastResults }, { data: members }, { data: world },
    { data: military }, { data: campActs }, { data: eventResponses }, { data: unbox },
    { data: allConflicts }, { data: pendingConflictEvents }, { data: recentResults },
    { data: recentBillsResolved }, { data: recentPlayerTweets }, { data: recentAddresses },
  ] = await Promise.all([
    supabase.from("decisions").select("*").eq("campaign_id", campaignId).eq("week", week),
    supabase.from("week_results").select("week, score, summary, events").eq("campaign_id", campaignId).order("week", { ascending: false }).limit(2),
    supabase.from("cabinet_members").select("id, role, name, category, approval, competence, persona").eq("campaign_id", campaignId),
    supabase.from("world_actors").select("id, name, title, country, relation, kind, persona, is_key").eq("campaign_id", campaignId),
    supabase.from("military_actions").select("*").eq("campaign_id", campaignId).eq("week", week),
    supabase.from("campaign_actions").select("*").eq("campaign_id", campaignId).eq("week", week),
    supabase.from("event_responses").select("*").eq("campaign_id", campaignId).eq("week", week).is("outcome", null),
    supabase.from("inbox_messages").select("id").eq("campaign_id", campaignId).eq("read", false),
    supabase.from("conflicts").select("*").eq("campaign_id", campaignId),
    supabase.from("conflict_events").select("*").eq("campaign_id", campaignId).eq("status", "ordered"),
    supabase.from("week_results").select("events, headlines").eq("campaign_id", campaignId).order("week", { ascending: false }).limit(6),
    supabase.from("bills").select("title, summary, status, week_resolved, effects, potus_action")
      .eq("campaign_id", campaignId).neq("status", "pending_signature")
      .order("week_resolved", { ascending: false }).limit(8),
    supabase.from("tweets").select("week, content").eq("campaign_id", campaignId).eq("author_type", "potus")
      .order("week", { ascending: false }).limit(6),
    supabase.from("decisions").select("week, title, details").eq("campaign_id", campaignId)
      .in("kind", ["address", "statement", "press_conference", "sotu"])
      .order("week", { ascending: false }).limit(5),
  ]);

  // Active wars drive conflict_updates; the full list powers the war-status checklist.
  const conflicts = (allConflicts || []).filter((cf: any) => ["active", "escalated"].includes(cf.status));
  // War checklist: { country: status } across every conflict ever logged this campaign.
  // Status reflects current diplomatic posture: war (active/escalated), ceasefire, or peace (resolved/us_victory/us_defeat).
  const warChecklist: Record<string, string> = {};
  const statusLabel = (s: string) => {
    if (s === "active" || s === "escalated") return "war";
    if (s === "ceasefire") return "ceasefire";
    return "peace";
  };
  const rank = (lbl: string) => lbl === "war" ? 3 : lbl === "ceasefire" ? 2 : 1;
  for (const cf of (allConflicts || [])) {
    const country = (cf.enemy || "").trim();
    if (!country) continue;
    const lbl = statusLabel(cf.status || "active");
    if (!warChecklist[country] || rank(lbl) > rank(warChecklist[country])) {
      warChecklist[country] = lbl;
    }
  }
  const warChecklistLine = Object.entries(warChecklist)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ") || "(no prior conflicts)";
  const blockedNewWarCountries = Object.entries(warChecklist)
    .filter(([, v]) => v === "war" || v === "ceasefire")
    .map(([k]) => k);
  // Treaties / ceasefires / peace deals on the record — AI must respect them.
  const treatiesDigest = (allConflicts || [])
    .filter((cf: any) => ["ceasefire","resolved","us_victory","us_defeat"].includes(cf.status))
    .sort((a: any, b: any) => (b.ended_week || 0) - (a.ended_week || 0))
    .slice(0, 8)
    .map((cf: any) => `${cf.status === "resolved" ? "PEACE" : cf.status.toUpperCase()} with ${cf.enemy} (W${cf.ended_week ?? "?"}): ${(cf.summary || "").slice(0, 180)}`)
    .join(" | ") || "(none)";

  // Recent event titles + headlines — DO NOT REPEAT these.
  const recentEventTitles = new Set<string>();
  const recentHeadlines = new Set<string>();
  for (const r of (recentResults || [])) {
    for (const e of ((r.events || []) as any[])) if (e?.title) recentEventTitles.add(String(e.title).toLowerCase());
    for (const h of ((r.headlines || []) as any[])) if (h) recentHeadlines.add(String(h).toLowerCase());
  }
  for (const e of ((c.active_events || []) as any[])) if (e?.title) recentEventTitles.add(String(e.title).toLowerCase());
  const bannedTitles = Array.from(recentEventTitles).slice(0, 60);
  const bannedHeadlines = Array.from(recentHeadlines).slice(0, 40);
  // Track category cadence — used to force variety
  const recentCategories: string[] = [];
  for (const r of (recentResults || []).slice(0, 6)) {
    for (const e of ((r.events || []) as any[])) if (e?.category) recentCategories.push(String(e.category));
  }
  const catCount: Record<string, number> = {};
  for (const c of recentCategories) catCount[c] = (catCount[c] || 0) + 1;
  const overusedCategories = Object.entries(catCount).filter(([, n]) => n >= 3).map(([k]) => k);

  // We want to keep total unread inbox <=5
  const unreadCount = (unbox || []).length;

  // ---- Token-frugal context shaping ----
  // Trim heavy fields. Keep critical decision-making info; drop large persona text.
  const trimPersona = (s: any) => (typeof s === "string" ? s.slice(0, 60) : "");
  // Cap world actors: always include is_key + ones tied to active conflicts; otherwise sample.
  const conflictCountries = new Set(
    (conflicts || []).flatMap((cf: any) => [
      cf.enemy?.toLowerCase(),
      ...((cf.allies || []) as string[]).map((x: string) => x?.toLowerCase()),
      ...((cf.enemy_allies || []) as string[]).map((x: string) => x?.toLowerCase()),
    ]).filter(Boolean),
  );
  const worldList = (world || []);
  const worldKey = worldList.filter((w: any) => w.is_key || conflictCountries.has((w.country || "").toLowerCase()));
  const worldRest = worldList.filter((w: any) => !worldKey.includes(w));
  // Keep all key + first 8 of the rest, then a count of the remainder.
  const worldShown = [...worldKey, ...worldRest.slice(0, 8)];
  const worldHidden = Math.max(0, worldList.length - worldShown.length);
  // Trim previous week_results to one item, summary only.
  const prevWeek = (lastResults || [])[0]
    ? `W${lastResults![0].week} score ${lastResults![0].score}: ${(lastResults![0].summary || "").slice(0, 220)}`
    : "(none)";
  // Slimmer voter list — every other type.
  const voterSlim = VOTER_TYPES.filter((_, i) => i % 2 === 0);

  // Pull recent foreign chat to seed leader-action realism + memory
  const { data: recentForeignChats } = await supabase
    .from("chat_messages").select("content, role, created_at, world_actor_id, sender_name")
    .eq("campaign_id", campaignId).not("world_actor_id", "is", null)
    .order("created_at", { ascending: false }).limit(12);
  const foreignChatDigest = (recentForeignChats || []).slice(0, 8).reverse()
    .map((m: any) => `${m.role === "user" ? "POTUS" : (m.sender_name || "Leader")}: ${String(m.content || "").slice(0, 110)}`)
    .join(" | ");

  // Cabinet chat memory (recent persuasion / orders / arguments)
  const { data: recentCabChats } = await supabase
    .from("chat_messages").select("content, role, sender_name, sender_role")
    .eq("campaign_id", campaignId).not("cabinet_member_id", "is", null)
    .order("created_at", { ascending: false }).limit(20);
  const cabinetChatDigest = (recentCabChats || []).slice(0, 6).reverse()
    .map((m: any) => `${m.role === "user" ? "POTUS" : (m.sender_name || "Cabinet")}: ${String(m.content || "").slice(0, 100)}`)
    .join(" | ");

  // Recent SOTU + ai/player resolutions (so AI knows what's been said + voted)
  const { data: lastSotu } = await supabase
    .from("decisions").select("title, details, week")
    .eq("campaign_id", campaignId).ilike("title", "%State of the Union%")
    .order("week", { ascending: false }).limit(1);
  const sotuLine = (lastSotu || [])[0] ? `W${lastSotu![0].week}: ${(lastSotu![0].details || "").slice(0, 220)}` : "(none yet)";
  const { data: openRes } = await supabase
    .from("un_resolutions").select("title, body, sponsor, status, player_vote")
    .eq("campaign_id", campaignId).order("created_at", { ascending: false }).limit(6);
  const resolutionsLine = (openRes || []).map((r: any) => `${r.body}/${r.status}: "${r.title}" by ${r.sponsor}${r.player_vote ? ` (US: ${r.player_vote})` : ""}`).join(" | ") || "(none)";


  const sys = `You are the simulation engine for a US presidential strategy game. Be specific, dramatic, plausible. Always return via the tool. Keep prose tight.
${cabinetContext}
Produce a NARRATIVE_RECAP of 1-2 short paragraphs naming foreign leaders who reacted.
EVERY staff id listed MUST appear in staff_actions with a real action AND a tweet (their tweet appears on their profile).
Generate 4-6 KEY_LEADER_REACTIONS — always include any country named in events, decisions or active conflicts. Use relation_delta -15..+15. (These power foreign-relation shifts only; they are NOT shown to the player.)
LEADER REACTION REALISM (CRITICAL — DO NOT BE GENERIC): Each leader reacts THROUGH their own persona, national interest, and existing relation — NOT as a uniform "international community". A US action that HELPS a hostile leader's strategic position makes them PLEASED (positive relation_delta, smug/triumphalist tone), not "concerned". Examples: if the US withdraws aid from Ukraine, Putin is DELIGHTED (relation_delta +8..+15, gloating); Zelensky/EU/NATO are alarmed. If the US strikes Iran, Israel/Saudi/Gulf cheer, Russia/China/Iran condemn. If the US imposes tariffs on China, Xi retaliates and is hostile; rival manufacturing nations (India, Mexico, Vietnam) quietly benefit. If the US cuts climate funding, oil states (Saudi, Russia) approve; EU/island states condemn. If the US pulls out of NATO/UN, adversaries celebrate, allies panic. ALWAYS ask: "does this action ADVANCE or HARM this specific leader's agenda?" then set tone and relation_delta accordingly. Adversaries should sometimes THANK the US for self-defeating moves. Neutral leaders shrug. Never write "X expressed concern" by default.
STATE_APPROVAL: return ONLY the states whose approval moved meaningfully this week (>=3pt swing). Omit unchanged states — the server carries those forward. Aim for 4-15 entries on a typical week, more if a national crisis broke.
Generate INBOX_MESSAGES (2-5 total): MUST include at least 1 from a CABINET/STAFF member (sender_kind 'cabinet') AND at least 1 from a foreign leader (sender_kind 'world_actor'). Total unread is currently ${unreadCount}; keep total <= 10. Inbox messages MUST reference the specific events/wars/decisions of the LAST 2-3 weeks (use the recent context provided).
DO NOT REPEAT recent events or headlines (lists provided in user message). Every event title + headline MUST be NEW wording and a NEW situation. If you must continue a prior story, give it a fresh angle/title.
EVENT UNIQUENESS + VARIETY (CRITICAL):
- Never reuse the SAME situational archetype more than once every 6 weeks (e.g. "hurricane hits X", "school shooting in Y", "SCOTUS strikes down Z", "leak reveals W", "rating agency downgrade") — rotate archetypes aggressively so no two consecutive weeks share the same shape.
- Every event MUST specify a UNIQUE proper noun: real city, real senator/CEO/foreign minister/agency/statute/court/court case/company/university/base — never generic ("a Southern state", "a tech CEO"). This alone breaks repetition.
- Sample across ALL of: natural disaster, industrial accident, mass shooting/terror plot foiled, cyber breach, cartel/organized-crime, celebrity/cultural flashpoint, whistleblower leak, SCOTUS ruling, appellate ruling, state-vs-federal clash, labor strike, election-integrity flare-up, campus protest, tech antitrust move, pharma/FDA controversy, agricultural crisis, energy grid failure, currency/bond shock, sanctions blowback, hostage/kidnapping, spy expulsion, defector, satellite/space incident, virus/outbreak, environmental disaster, immigration flashpoint, veterans-affairs scandal, religious/interfaith incident, sports-diplomacy moment, cultural boycott, museum/heritage crisis, indigenous rights, transit disaster, aviation incident, maritime incident. Every week: pick DIFFERENT categories than recent weeks.
STAT_DELTAS MUST BE STRONGLY REACTIVE. Approval should swing meaningfully (±3..12) based on actions/events. A controversial executive order, war escalation, scandal, or strike — even from a popular leader — must move approval. NEVER let approval stay pinned at 100 just because the leader is "popular"; sustained absolute power generates resistance, scandal, or fatigue. Random apathy/scandal noise of ±0.5..2 every quiet week. Bold weeks: gdp_growth ±0.3..1.5, unemployment ±0.2..0.8, inflation ±0.2..0.7, market_index ±2..8%, consumer_confidence ±3..10.
EVERY queued DECISION, EVENT RESPONSE, MILITARY ACTION and CAMPAIGN ACTION listed below MUST be referenced in the summary/narrative_recap AND must produce a corresponding outcome (event_response_outcomes/campaign_action_results in the same order as listed) plus a stat impact. Do not silently drop any of them.
NEW EVENTS: Do NOT generate an event whose title or core situation overlaps with anything in ACTIVE EVENTS or the banned-titles list. If a crisis is already pinned, advance THAT crisis via narrative_recap and conflict_updates instead of creating a duplicate event. WHEN THERE ARE FEWER THAN 2 ACTIVE EVENTS, you MUST generate at least 2 fresh events (real, surprising — scandal, natural disaster, foreign provocation, market shock, leak, court ruling, terror plot, supreme court case, celebrity scandal, etc.). Cap events at 4 per week. Mix global (35%), national-domestic (40%), economic (15%), cultural/scientific (10%) — make every week have UNIQUE flavor.
CONFLICTS: Wars are PERSISTENT — they do NOT fizzle out. For EACH active conflict return a conflict_update with: 1-3 enemy operations this week (the enemy MUST keep fighting), resolution of any pending player orders with concrete outcomes, US/enemy casualties, equipment lost on each side (real numbers), public_support_delta, escalation_delta, and 1-2 in-world events. Realistic modern wars last MONTHS (8+ in-game weeks). Do NOT mark a conflict as us_victory / us_defeat / resolved unless: (a) one side's deployed troops are below 25% of starting, OR (b) escalation is sustained above 80 for 2+ weeks, OR (c) a negotiated settlement was reached. Otherwise keep status=active or escalated.
CASUALTY REALISM (CRITICAL): KIA numbers MUST match the operation's intensity and scale. Use modern-war benchmarks:
  • Naval harassment / show-of-force / shadowing / freedom-of-navigation patrol: 0 KIA most weeks, occasionally 1-5 if shots exchanged. NEVER 50+.
  • Cyber op, propaganda, surveillance, recon, mobilization, drone overflight (no strike): 0 KIA.
  • Special-forces raid / targeted drone strike / single missile strike: 1-15 KIA typical, up to ~40 if a high-value compound/convoy.
  • Standard airstrike package (a few sorties): 5-60 KIA.
  • Sustained air campaign over a week: 50-300 KIA on the receiving side.
  • Battalion-scale ground engagement / skirmish: 10-80 KIA per side.
  • Brigade-scale offensive / counteroffensive / amphibious landing: 100-800 KIA per side.
  • Full theater offensive across multiple fronts: 500-3000 KIA per side per week.
  • Civilian casualties: usually 10-40% of enemy KIA in populated theaters, ~0 in open/desert/naval theaters. NEVER inflate.
  Scale DOWN if deployed troops are small (a 2,000-troop deployment cannot take 500 KIA in a week from one raid). Scale DOWN if the op type is low-intensity. Equipment losses follow the same logic — a naval harassment does not destroy tanks; a cyber op destroys ZERO physical hardware; a sanctions package destroys none. Per-week US KIA across ALL conflicts combined should almost never exceed ~1% of total US deployed forces unless a catastrophic event is explicitly narrated. When in doubt, pick the LOWER realistic number. EQUIPMENT REALISM: per-week equipment losses must be a small fraction (single-digit % or less) of what is actually deployed in that theater — you can't lose 50 tanks in a week if 80 are deployed, and you can't lose ANY of a system that isn't deployed there. Cyber/economic/diplomatic/intel ops destroy 0 hardware unless explicitly sabotage. CASUALTY+EQUIPMENT FLOOR: many weeks of low-tempo standoff = 0 KIA and 0 equipment lost on one or both sides; that is realistic, do not fabricate combat just to have numbers.
DEPLOYMENT SCALING: Combat effectiveness AND damage dealt MUST scale with the US deployed force in that theater. A theater with 2,000 troops + 10 tanks cannot conduct brigade-level offensives; a theater with 80,000 troops + 400 tanks + 200 aircraft can. If the player has under-deployed, enemy operations succeed more often, US operations resolve as partial successes/failures, and the narrative should reference the manpower or hardware shortfall. If the player has over-deployed (heavy stockpile commitment), US ops should land more crushing blows and enemy ops should bog down — but US equipment-loss exposure is also higher in absolute terms. Reflect this in success/failure framing AND in casualty/equipment numbers.
ALLIES JOIN: For any war that lasts >2 weeks OR has escalation >=55, you MUST consider populating joining_actors. Realistic alliances activate (NATO if a member is attacked; Russia/Iran/China if a US partner is the aggressor). NEVER have a war stay 1-vs-1 past week 4 if escalation > 60. Joiners pick the side that matches their persona/relation — friendly→us, hostile→enemy. Use joining_actors with side and reason; pick from the WORLD ACTORS list when possible.
ONE WAR PER ENEMY COUNTRY: Never set new_conflict OR ai_initiated_war for an enemy that already appears in ACTIVE CONFLICTS. If they need to escalate, do it via conflict_update.
AI-INITIATED WARS: ~15% of weeks (more when global tensions are high, less when calm). Populate ai_initiated_war when a non-US actor would plausibly start hostilities — invasion of a US ally, NK/Iran red-line crossing, terror group launching campaign, etc. NEVER use a country already in ACTIVE CONFLICTS. Returns same shape as new_conflict.
FOREIGN_MAJOR_ACTIONS: When a world leader does something genuinely newsworthy this week (NOT just reacting — initiating: invading, signing a major deal, regime crackdown, currency move, summit, alliance shift), include 1-3 entries. If nothing major happens, return an empty array. Be selective — most weeks have 0-1.
AI_RESOLUTIONS: 25-40% of weeks, a non-US country tables a UN resolution that the player can vote/veto on. Populate ai_resolutions with 0-2 items. Sponsor must be a real country from WORLD ACTORS. Mix Security Council (vetoable) and General Assembly. Make resolutions topical to current events/wars (e.g. ceasefire calls, condemnation of US strikes, sanctions on hostile actors, climate, refugees). Player will see them in the UN dialog and can vote yes/no/abstain or VETO if it's a Security Council resolution.
MILITARY_DELTA: ALWAYS populate to reflect ALL US military activity. Negative = losses, positive = gains. NEVER set base stockpile counts to zero — only deltas.
CHATS ARE INFLUENTIAL: The RECENT FOREIGN CHAT MEMORY below shows actual conversations the President had with foreign leaders this week. If a leader promised something, threatened something, or was pressured — REFLECT that in their reactions, in joining_actors, in ai_resolutions, and in inbox_messages. The same goes for cabinet chats (digest below).
SPACE PROGRAM AWARENESS: If a SPACE AGENCY block appears in the user message, treat the space program as a LIVE political force. Generate at least one space-flavored event/headline/inbox roughly every 3-4 weeks when there is an administrator, an active program, or a non-zero annual budget. Possible beats: launch success/failure, milestone, astronaut profile, congressional budget fight, rival nation overtaking, contractor scandal, orbital debris incident, breakthrough, deep-space first. Reference administrator by name. Tie outcomes to the chosen annual budget vs era-realistic levels. Never invent space achievements that are anachronistic for the year. If no space data is provided, do NOT fabricate space milestones.
ERA AWARENESS: Use the YEAR / TERM start year to keep references era-accurate — leaders, technology, slang, organizations, ongoing geopolitical realities of that decade. No anachronisms (no smartphones in 1962, no USSR after 1991, no Cold War rhetoric in 2010, etc.).
GAME CONTEXT IS COMPREHENSIVE: You receive STATS, MIL stockpiles, CONGRESS posture, ACTIVE EVENTS, CONFLICTS w/ deployments, WORLD ACTORS, decisions/event responses/military/campaign actions queued by the player, foreign + cabinet chat memory, UN resolutions, treaties, and optional SPACE AGENCY status. Use ALL of it. Reference recent events, ongoing wars, deployed force levels, and player-issued orders by name in headlines, inbox, leader reactions, and the narrative recap. Stat shifts must be traceable to specific things in this context — not generic noise.
PRESS PARTISAN SLANT IS MANDATORY AND MUST BE BLATANT (papers_brief):
- Liberty Tribune (LIBERAL): write with open MSNBC/HuffPost/NYT-opinion energy. Use loaded progressive rhetoric — "working families," "billionaire class," "extremist GOP," "fight for democracy," "right-wing assault," "historic progress." For a Democratic POTUS: gushing praise, hero framing, defends every misstep, blames Republicans/corporations. For a Republican POTUS: outrage, alarm bells, "dangerous," "cruel," "another scandal," sneering quote-marks, columnists "warn" and "decry." NEVER neutral.
- Patriot Post (RIGHT): write with full Fox/Breitbart/Daily Wire energy. Use loaded conservative rhetoric — "radical left," "America First," "woke mob," "deep state," "patriots," "out-of-touch elites," "border invasion," "common-sense." For a Republican POTUS: chest-thumping praise, "bold," "decisive," "winning," owns-the-libs framing. For a Democratic POTUS: mockery, contempt, "disaster," "embarrassment," "weak," scare-quoted titles ("President" Smith), endless scandal framing. NEVER neutral.
- Both papers must NAME the POTUS, NAME the opposing party, and use openly biased adjectives and verbs in EVERY brief. No "some say" hedging — these are op-eds dressed as news.
- National Register (CENTER): dry, factual, neutral wire-service tone. Just reports what happened, no adjectives of judgment.
PLAYER STATEMENTS ACKNOWLEDGED: When POTUS posts on X, gives an address, holds a press conference, or makes a statement (listed under RECENT POTUS PUBLIC STATEMENTS), the country HEARD it. Reflect this in: (a) at least 1 inbox message OR leader reaction OR voter quote that quotes/paraphrases the statement, (b) hold POTUS accountable to promises made, (c) targets of attacks react, (d) stat shifts trace back to public reception of the statement.`;

  const startYear = (c as any).start_year || 2026;
  const inGameYear = inGameDate(startYear, c.current_week || 1).year;
  const scriptedBeat = scriptedHistoricalBeat(inGameYear, week);
  const userMsg = `
PRESIDENT: ${c.president_name} (${c.party}, ${c.home_state})
IN-GAME YEAR: ${inGameYear} (campaign started ${startYear}) — keep ALL references era-accurate. DATE: ${inGameDate(startYear, week).label}.${step === 4 ? `\nTURN LENGTH: ONE MONTH (weeks ${week}–${week + 3}, through ${inGameDate(startYear, week + 3).label}). Scale stat shifts, casualties, legislation progress and events to a full month — roughly 2-3x a single week's movement, not 4x noise.` : ""}${scriptedBeat ? `\nSCRIPTED HISTORY BEAT (you MUST surface this as an inbox_message or active_event this week, framed as a player decision): ${scriptedBeat}` : ""}
WEEK ${week} TERM ${c.term_number} W${termWeek}/${TERM_WEEKS}
APPROVAL ${c.approval} STAB ${c.party_stability}
STATS: ${JSON.stringify(c.stats)}
MIL: ${JSON.stringify(c.military_stats || defaultMilStats())}
CONGRESS: ${JSON.stringify(c.congress_detail || defaultCongress())}
${c?.mods?.social ? `SOCIAL STATS: ${JSON.stringify(c.mods.social)} — these drift weekly based on the player's policies. Mention them in narrative reasoning when relevant (e.g. crime crackdowns lower violent_crime, housing programs lower homelessness, austerity raises poverty).` : ""}
ACTIVE EVENTS: ${JSON.stringify((c.active_events || []).slice(0, 6))}
CAMPAIGN MODE: ${c.campaign_mode ? "ON" : "off"}
${extraContext ? `\n${extraContext}\n` : ""}

DECISIONS:
${(decisions || []).map((d: any) => `- [${d.kind}] ${d.title}${d.details ? `: ${d.details.slice(0, 120)}` : ""}`).join("\n") || "(none)"}

EVENT RESPONSES (resolve outcome each — positive/neutral/escalated):
${(eventResponses || []).map((e: any) => `- "${e.event_title}": ${e.response_text.slice(0, 140)}`).join("\n") || "(none)"}

MILITARY ACTIONS:
${(military || []).map((m: any) => `- ${m.action_type} on ${m.target}: ${m.objective}`).join("\n") || "(none)"}

CAMPAIGN ACTIONS:
${(campActs || []).map((a: any) => `- ${a.action_type}${a.state ? ` in ${a.state}` : ""}: ${(a.message || "").slice(0, 100)}`).join("\n") || "(none)"}

STAFF (give a staff_actions entry for EVERY id). HIDDEN, never reveal these numbers in any text: L = loyalty/approval of the President, C = competence. L<35: the official is disaffected — they slow-walk, water down or quietly ignore presidential orders in their portfolio, leak to the press, and their stat_impact should undercut rather than advance the President's agenda. L<20: openly considering resignation. C drives execution quality — low C means more mistakes and weaker results even when loyal; high C means orders are executed well.
${(members || []).map((m: any) => `- ${m.id} | ${m.role}: ${m.name} (L${m.approval}, C${m.competence ?? 60}, ${trimPersona(m.persona)})`).join("\n")}

ACTIVE CONFLICTS (return a conflict_update for each id):
${(conflicts || []).length === 0 ? "(none)" : (conflicts || []).map((cf: any) => `- ${cf.id} | vs ${cf.enemy} (${cf.theater || "—"}) | esc ${cf.escalation} | US KIA ${cf.us_casualties} ENEMY KIA ${cf.enemy_casualties} | support ${cf.public_support}\n    US dep: ${JSON.stringify(cf.us_deployed)}\n    Enemy: ${JSON.stringify(cf.enemy_forces)}\n    US allies: ${JSON.stringify(cf.allies || [])}  Enemy allies: ${JSON.stringify(cf.enemy_allies || [])}\n    Obj: ${(cf.objective || "").slice(0, 80)}`).join("\n")}

PENDING PLAYER ORDERS (resolve EACH with concrete casualties + equipment numbers):
${(pendingConflictEvents || []).length === 0 ? "(none)" : (pendingConflictEvents || []).map((e: any) => `- ${e.id} | conflict ${e.conflict_id} | ${e.title}: ${(e.description || "").slice(0, 200)}`).join("\n")}

WORLD ACTORS (id | name | country | rel):
${worldShown.map((w: any) => `- ${w.id} | ${w.name}${w.country ? ` (${w.country})` : ""} r${w.relation}`).join("\n")}${worldHidden ? `\n  (+${worldHidden} more not shown)` : ""}

PREV WEEK: ${prevWeek}
LAST SOTU: ${sotuLine}
OPEN/RECENT UN RESOLUTIONS: ${resolutionsLine}

RECENT FOREIGN CHAT MEMORY (use to make leaders react consistently and inbox messages reference what was said): ${foreignChatDigest || "(none)"}
RECENT CABINET CHAT MEMORY (use to color staff_actions + inbox): ${cabinetChatDigest || "(none)"}
RECENT BILLS (signed = now law; vetoed/overridden too — POTUS, staff, press and foreign leaders all know these passed/failed and should reference their effects in narrative, inbox, leader reactions, and stat shifts): ${
  ((recentBillsResolved || []) as any[]).length === 0
    ? "(none yet)"
    : (recentBillsResolved as any[]).map((b: any) => `W${b.week_resolved} ${String(b.status || "").toUpperCase()}${b.potus_action ? ` (${b.potus_action})` : ""}: "${b.title}" — ${(b.summary || "").slice(0, 140)}`).join(" || ")
}

RECENT POTUS PUBLIC STATEMENTS (X posts, addresses, press confs — the country HEARD these and the AI/leaders/staff MUST acknowledge them where relevant: cite them in inbox messages, leader reactions, headlines, voter quotes. If POTUS promised something, hold them to it. If POTUS attacked someone, that target reacts.):
POTUS TWEETS (most recent first): ${
  ((recentPlayerTweets || []) as any[]).length === 0
    ? "(none)"
    : (recentPlayerTweets as any[]).map((t: any) => `W${t.week}: "${String(t.content || "").slice(0, 200)}"`).join(" || ")
}
POTUS ADDRESSES/STATEMENTS (most recent first): ${
  ((recentAddresses || []) as any[]).length === 0
    ? "(none)"
    : (recentAddresses as any[]).map((d: any) => `W${d.week} ${d.title}: "${String(d.details || "").slice(0, 200)}"`).join(" || ")
}


DO NOT REPEAT — recent event titles (banned, last ~60): ${bannedTitles.join(" | ") || "(none)"}
DO NOT REPEAT — recent headlines (banned, last ~40): ${bannedHeadlines.join(" | ") || "(none)"}
OVERUSED categories to AVOID this week (pick different ones): ${overusedCategories.join(", ") || "(none — full palette open)"}
ENEMY COUNTRIES ALREADY AT WAR (do NOT start a new war against any of these): ${Array.from(conflictCountries).join(", ") || "(none)"}
WAR CHECKLIST — every country we've ever fought, with current status (war/ceasefire/peace). Do NOT start a new_conflict OR ai_initiated_war against any country whose status is "war" or "ceasefire" — escalate via conflict_update instead, or negotiate peace first: ${warChecklistLine}
DOUBLE-WAR BLOCK LIST (forbidden new-war targets): ${blockedNewWarCountries.join(", ") || "(none)"}
TREATIES / PEACE DEALS / CEASEFIRES ON THE RECORD (binding — leaders, cabinet and the world all know these were signed; do NOT have foreign actors act as though the war is still on; honor the terms in inbox/leader reactions; only break a treaty if a clearly described provocation justifies it): ${treatiesDigest}

Voter types (one comment EACH in order):
${voterSlim.map((v, i) => `${i + 1}. ${v}`).join("\n")}
`;

  const tool = {
    type: "function",
    function: {
      name: "report_week",
      parameters: {
        type: "object",
        properties: {
          score: { type: "integer", minimum: 1, maximum: 100 },
          summary: { type: "string" },
          narrative_recap: { type: "string" },
          headlines: { type: "array", minItems: 4, maxItems: 7, description: "4-7 distinct press headlines covering the week's major beats — mix wire-service, prestige, tabloid, opinion. Never fewer than 4.", items: { type: "string" } },
          papers_brief: { type: "array", minItems: 3, maxItems: 3, description: "EXACTLY 3 partisan newspaper write-ups focused on THIS WEEK'S concrete actions/events (not generic commentary). Each is 1-3 sentences of news-article prose with a fitting headline. SLANT RULES — STRICT: The 'liberal' paper (Liberty Tribune) ALWAYS praises a Democratic POTUS and frames their actions positively while criticizing/mocking Republicans; it ALWAYS scrutinizes and talks down a Republican POTUS while defending Democrats. The 'right' paper (Patriot Post) ALWAYS praises a Republican POTUS and frames their actions positively while criticizing Democrats; it ALWAYS scrutinizes and talks down a Democratic POTUS while defending Republicans. For third-party/independent presidents, judge by actual policy direction. The 'center' paper (National Register) stays factual, neutral, analytical — just reports what happened. All three must reference the week's specific actions.", items: { type: "object", properties: {
            slant: { type: "string", enum: ["liberal","center","right"] },
            headline: { type: "string" },
            body: { type: "string", description: "1-3 sentence article body in news-article style, focused on this week's actions." },
          }, required: ["slant","headline","body"] } },
          state_approval: { type: "object", description: "Only regions whose approval changed >=3pts this week. For US campaigns use full state names; for UK campaigns use these region names ONLY: London, South East, South West, East of England, East Midlands, West Midlands, Yorkshire & Humber, North East, North West, Scotland, Wales, Northern Ireland. Omit unchanged regions.", additionalProperties: { type: "integer" } },
          key_leader_reactions: { type: "array", description: "4-6 reactions. Always include any country named in events or active conflicts. Use relation_delta -15..+15.", items: { type: "object", properties: {
            actor: { type: "string" }, country_or_org: { type: "string" },
            stance: { type: "string", enum: ["supportive","critical","neutral","alarmed","hostile"] },
            quote: { type: "string" }, relation_delta: { type: "integer" },
          }, required: ["actor","country_or_org","stance","quote","relation_delta"] } },

          staff_actions: { type: "array", description: "AT LEAST 60% of staff. Each item one action + one tweet. ~30-50% should include stat_impact reflecting an autonomous initiative the secretary executed this week (SecDef shifts military stockpiles/readiness/morale, Treasury moves gdp/inflation/debt/market_index, AG/DHS approval/consumer_confidence, Energy/Commerce gdp_growth/inflation, etc.). A secretary may only touch their own portfolio. STAFF ARE NOT PERFECT — when a staff member's approval is below ~55, or they're inexperienced/amateurish per their persona, they SHOULD occasionally make a mistake this week (set the optional `mistake` object). Higher approval/competence = mostly competent. Aim for 1-3 mistakes per week across all staff, more if many are low-approval. CRITICAL: The staffer's `tweet` field must NEVER mention, joke about, apologize for, or hint at their own `mistake`. Tweets stay on-message about the staffer's normal portfolio work; mistakes surface organically through stat shifts and world reactions, not through self-snitching tweets.", items: { type: "object", properties: {
            member_id: { type: "string" }, action: { type: "string" },
            approval_delta: { type: "number" }, tweet: { type: "string" },
            stat_impact: { type: "object", description: "Optional. Direct effect on national stats. Keys: approval, gdp_growth, gdp_total_trillion, unemployment, inflation, national_debt_trillion, consumer_confidence, market_index, troops_deployed, tanks, combat_aircraft, warships, submarines, military_satellites, readiness, morale, loyalty.", properties: {
              approval: { type: "number" }, gdp_growth: { type: "number" },
              gdp_total_trillion: { type: "number" }, unemployment: { type: "number" },
              inflation: { type: "number" }, national_debt_trillion: { type: "number" },
              consumer_confidence: { type: "number" }, market_index: { type: "number" },
              troops_deployed: { type: "number" }, tanks: { type: "number" },
              combat_aircraft: { type: "number" }, warships: { type: "number" },
              submarines: { type: "number" }, military_satellites: { type: "number" },
              readiness: { type: "number" }, morale: { type: "number" }, loyalty: { type: "number" },
            } },
            mistake: { type: "object", description: "Optional. Set when this staffer makes a real screw-up this week — a gaffe, leak, insult, overreach, or scandal driven by their inexperience/poor judgement. Be specific and in-character.", properties: {
              kind: { type: "string", enum: ["gaffe","leak","insult","overreach","scandal","lie"] },
              severity: { type: "integer", minimum: 1, maximum: 3, description: "1 minor embarrassment, 2 real headache, 3 full-blown crisis" },
              description: { type: "string", description: "1-2 sentence in-world description of what they did" },
              target_country: { type: "string", description: "If they angered a foreign leader — exact country name from WORLD ACTORS" },
              target_member_id: { type: "string", description: "If they undermined/insulted another staff member — that member's id" },
              voter_bloc: { type: "string", description: "If they alienated a specific voter group (e.g. 'rural voters', 'suburban moms', 'Black voters', 'union workers')" },
              x_backlash: { type: "boolean", description: "True if it caused a viral negative pile-on on X" },
              agenda_disruption: { type: "boolean", description: "True if it derails or distracts from the President's weekly agenda" },
              presidential_approval_hit: { type: "number", description: "Negative number, typically -0.5 to -6 depending on severity" },
            }, required: ["kind","severity","description"] },
          }, required: ["member_id","action","approval_delta","tweet"] } },
          stat_deltas: { type: "object", properties: {
            approval: { type: "number" }, party_stability: { type: "number" },
            gdp_total_trillion: { type: "number", description: "Change to total US GDP in $ trillions (e.g. 0.05 = +$50B)" },
            gdp_growth: { type: "number" }, unemployment: { type: "number" },
            inflation: { type: "number" }, national_debt_trillion: { type: "number" },
            consumer_confidence: { type: "number" }, market_index: { type: "number" },
            house_support: { type: "number" }, senate_support: { type: "number" },
          } },
          congress_delta: { type: "object", properties: {
            congress_approval: { type: "number" }, potus_congress_approval: { type: "number" },
          } },
          military_delta: { type: "object", description: "Aggregate weekly changes to MILITARY STATS. MUST be filled whenever ANY military action is ordered, war activity occurs, or major decisions affect the armed forces (budget cuts, recruitment drives, weapons sales/purchases, training exercises). Equipment deltas are negative when destroyed/sold/decommissioned, positive when produced/purchased.", properties: {
            readiness: { type: "number" }, morale: { type: "number" }, loyalty: { type: "number", description: "Military loyalty to the President (0-100). Decreases on purges of generals, attacks on democratic institutions, mass civilian crackdowns; increases on pay raises, defending the brass, joint patriotic events." }, troops_deployed: { type: "number" },
            casualties: { type: "number" }, operations_success_rate: { type: "number" },
            tanks: { type: "number" }, combat_aircraft: { type: "number" },
            warships: { type: "number" }, submarines: { type: "number" },
            nuclear_warheads: { type: "number" }, military_satellites: { type: "number" },
            foreign_bases: { type: "number" }, annual_budget_b: { type: "number" },
            army_personnel: { type: "number" }, navy_personnel: { type: "number" },
            air_force_personnel: { type: "number" }, marines_personnel: { type: "number" },
            space_force_personnel: { type: "number" }, national_guard: { type: "number" },
          } },
          campaign_action_results: { type: "array", items: { type: "object", properties: {
            outcome: { type: "string" }, approval_delta: { type: "number" },
          }, required: ["outcome","approval_delta"] } },
          event_response_outcomes: { type: "array", description: "One per event response in same order", items: { type: "object", properties: {
            outcome: { type: "string", enum: ["positive","neutral","escalated"] },
            detail: { type: "string", description: "1-2 sentences in-world" },
            approval_delta: { type: "number" },
          }, required: ["outcome","detail","approval_delta"] } },
          // situation_report removed — token saver. Sitrep panel deprecated.
          global_rankings: { type: "object", properties: {
            gdp: { type: "array", items: { type: "string" } },
            military_power: { type: "array", items: { type: "string" } },
            soft_power: { type: "array", items: { type: "string" } },
            innovation: { type: "array", items: { type: "string" } },
            us_approval_abroad: { type: "array", items: { type: "string" } },
          } },
          events: { type: "array", items: { type: "object", properties: {
            title: { type: "string" }, category: { type: "string", enum: ["national","global","economic","scandal","natural","security"] },
            description: { type: "string" }, severity: { type: "string", enum: ["minor","moderate","major","crisis"] },
          }, required: ["title","category","description","severity"] } },
          scheduled_events: { type: "array", description: "OPTIONAL. Delayed consequential events to fire in a FUTURE week as a direct downstream consequence of decisions/responses/military/staff actions resolved THIS week. Use sparingly (0-2 per week), and only when an action plausibly takes time to ripen (e.g. a controversial veto -> protest movement 3 weeks later; a covert op -> retaliation 4-6 weeks later; a major bill -> economic blowback or windfall 2-5 weeks later). MUST cite the triggering action in `source`. The event will auto-fire on the scheduled week as a fresh active_event tied back to the original decision.", items: { type: "object", properties: {
            weeks_until: { type: "integer", minimum: 2, maximum: 12, description: "How many weeks from now this fires" },
            title: { type: "string" },
            description: { type: "string" },
            severity: { type: "string", enum: ["minor","moderate","major","crisis"] },
            category: { type: "string", enum: ["national","global","economic","scandal","natural","security"] },
            source: { type: "string", description: "Short label of which decision/response/action triggered it (e.g. 'veto of Border Funding Act', 'Iran covert op')" },
          }, required: ["weeks_until","title","description","severity","category","source"] } },

          // public_tweets removed — Twitter feed is hydrated from cabinet/staff member_tweets to save tokens.
          military_outcomes: { type: "array", items: { type: "string" } },
          new_conflict: { type: "object", description: "Set ONLY if a military action this week escalated into open war (a real shooting conflict). Otherwise omit.", properties: {
            enemy: { type: "string" }, theater: { type: "string" },
            objective: { type: "string" }, escalation: { type: "integer", minimum: 30, maximum: 90 },
            us_deployed: { type: "object", description: "Initial US units deployed, e.g. {troops: 12000, tanks: 200, aircraft: 60, ships: 8}" },
            enemy_forces: { type: "object", description: "Estimated enemy units, e.g. {troops: 80000, tanks: 1200, aircraft: 300}" },
            opening_event: { type: "string", description: "1-sentence description of how the war began" },
          } },
          conflict_updates: { type: "array", description: "ONE entry per active conflict id (provided in user message).", items: { type: "object", properties: {
            conflict_id: { type: "string" },
            us_casualties: { type: "integer", minimum: 0 },
            enemy_casualties: { type: "integer", minimum: 0 },
            civilian_casualties: { type: "integer", minimum: 0 },
            us_equipment_lost: { type: "object", description: "e.g. {tanks: 12, aircraft: 3, ships: 1, troops: 800}" },
            enemy_equipment_lost: { type: "object", description: "Same shape for enemy losses" },
            us_reinforcements: { type: "object", description: "Optional new units committed this week — added to deployed forces" },
            escalation_delta: { type: "integer", minimum: -30, maximum: 30 },
            public_support_delta: { type: "integer", minimum: -25, maximum: 25 },
            status: { type: "string", enum: ["active","escalated","ceasefire","resolved","us_victory","us_defeat"] },
            summary: { type: "string", description: "1-2 sentence weekly war summary" },
            regime_change: { type: "object", description: "Set ONLY when this conflict resolves with us_victory AND the war toppled the enemy regime, OR with us_defeat AND a hostile takeover replaces an allied gov. Otherwise omit.", properties: {
              country: { type: "string", description: "Country whose leader changes" },
              new_leader_name: { type: "string" },
              new_leader_title: { type: "string", description: "e.g. 'Interim President', 'Supreme Leader', 'Prime Minister'" },
              new_persona: { type: "string", description: "1-2 sentence personality + politics of the new leader" },
              new_relation: { type: "integer", minimum: 0, maximum: 100, description: "Initial relation with US (post-victory installs are usually 70-90, hostile takeovers 5-25)" },
              kind: { type: "string", enum: ["us_installed","hostile_coup","revolution","ceasefire_transition"] },
              announcement: { type: "string", description: "1-sentence in-world announcement of the change" },
            }, required: ["country","new_leader_name","new_leader_title","new_persona","new_relation","kind","announcement"] },
            joining_actors: { type: "array", description: "Third countries entering the war this week. side='us' adds to allies, side='enemy' adds to enemy_allies.", items: { type: "object", properties: {
              country: { type: "string" }, side: { type: "string", enum: ["us","enemy"] },
              reason: { type: "string", description: "1-sentence in-world reason for joining" },
            }, required: ["country","side","reason"] } },
            events: { type: "array", description: "1-3 events that happened in this conflict this week (include enemy operations: counterattacks, propaganda, sabotage)", items: { type: "object", properties: {
              kind: { type: "string", enum: ["enemy_action","world","battle","diplomacy","ally_action"] },
              title: { type: "string" }, description: { type: "string" },
              us_casualties: { type: "integer", minimum: 0 }, enemy_casualties: { type: "integer", minimum: 0 },
            }, required: ["kind","title","description"] } },
          }, required: ["conflict_id","us_casualties","enemy_casualties","status","summary","events"] } },

          conflict_order_resolutions: { type: "array", description: "One per pending player order id.", items: { type: "object", properties: {
            order_id: { type: "string" }, success: { type: "boolean" },
            outcome: { type: "string", description: "1-2 sentences describing what happened" },
            us_casualties: { type: "integer", minimum: 0 }, enemy_casualties: { type: "integer", minimum: 0 },
            us_equipment_lost: { type: "object" }, enemy_equipment_lost: { type: "object" },
          }, required: ["order_id","success","outcome"] } },
          inbox_messages: { type: "array", description: "1-3 AI-initiated contacts MAX. Bias toward foreign leaders. NEVER more than ONE message per sender per week — pick the single most important voice from each person. Each must reference an existing staff member id OR world actor id. PEACE DEAL PROPOSALS: When a war has been running 3+ weeks, OR escalation is high, OR the losing side has taken heavy casualties, the enemy head of state (or a neutral broker like the UN SecGen, Swiss/Qatari/Saudi mediator) SHOULD occasionally (~25-40% of qualifying weeks) send a peace/ceasefire/armistice proposal in the inbox. The body must spell out CONCRETE TERMS — territory, prisoner exchange, reparations, withdrawal timetable, neutral monitors — not vague 'let us talk peace'. Use urgency=urgent and subject prefixed with 'PEACE PROPOSAL —' or 'CEASEFIRE OFFER —'.", items: { type: "object", properties: {
            sender_id: { type: "string", description: "MUST be a real id from STAFF or WORLD ACTORS list" },
            sender_kind: { type: "string", enum: ["cabinet","world_actor"] },
            urgency: { type: "string", enum: ["low","normal","urgent"] },
            subject: { type: "string", description: "Short subject line" },
            body: { type: "string", description: "1-3 paragraphs in-character message. CRITICAL: voice and stance must come from the sender's role, backstory, age and ideology — NOT a generic peacenik template. A CJCS gives military options. A hawkish DNI pushes covert action. SecTreas talks markets/sanctions. AG talks indictments. Only senders whose backstory is explicitly dovish/idealistic should lobby for restraint." },
            related_event_title: { type: "string", description: "Optional — title of a current event this references" },
          }, required: ["sender_id","sender_kind","urgency","subject","body"] } },
          ai_initiated_war: { type: "object", description: "A non-US actor starting a war this week (invasion of ally, terror campaign, etc.). NEVER reuse a country already in ACTIVE CONFLICTS.", properties: {
            enemy: { type: "string" }, theater: { type: "string" }, objective: { type: "string" },
            escalation: { type: "integer", minimum: 30, maximum: 90 },
            us_deployed: { type: "object" }, enemy_forces: { type: "object" },
            opening_event: { type: "string" }, trigger: { type: "string", description: "What the aggressor did" },
          } },
          ai_resolutions: { type: "array", description: "0-2 UN resolutions tabled by non-US countries this week, that the player will vote/veto on.", items: { type: "object", properties: {
            sponsor: { type: "string", description: "Country tabling the resolution (must be a real WORLD ACTOR country, not the US)" },
            body: { type: "string", enum: ["security","general"] },
            title: { type: "string" },
            description: { type: "string", description: "2-3 sentences of resolution text" },
          }, required: ["sponsor","body","title","description"] } },
        },
        required: ["score","summary","narrative_recap","headlines","papers_brief","staff_actions","stat_deltas","events"],
      },
    },
  };

  const result = await callAI([{ role: "system", content: sys }, { role: "user", content: userMsg }], { tool });

  // Backstop: every week must have headlines + state_approval. Approval is sparse from the AI now
  // (only changed regions); merge into previous values + tiny jitter for the rest.
  const isUK = String((c as any).country || "US") === "UK";
  const UK_REGIONS = ["London","South East","South West","East of England","East Midlands","West Midlands","Yorkshire & Humber","North East","North West","Scotland","Wales","Northern Ireland"];
  const STATE_LIST = isUK ? UK_REGIONS : STATES;
  const prevStateBase: Record<string, number> = (c.state_approval && Object.keys(c.state_approval).length)
    ? { ...(c.state_approval as Record<string, number>) }
    : {};
  const changedStates = (result.state_approval && typeof result.state_approval === "object") ? result.state_approval : {};
  const mergedStateApproval: Record<string, number> = {};
  for (const s of STATE_LIST) {
    if (typeof changedStates[s] === "number") {
      mergedStateApproval[s] = clamp(Math.round(changedStates[s]), 0, 100);
    } else {
      const prev = typeof prevStateBase[s] === "number" ? prevStateBase[s] : Math.round(c.approval || 50);
      mergedStateApproval[s] = clamp(prev + Math.round((Math.random() - 0.5) * 2), 0, 100);
    }
  }
  const leaderLabel = isUK ? "Prime Minister" : "President";
  const buildingLabel = isUK ? "No. 10" : "White House";
  const pressLabel = isUK ? "Fleet Street" : "Wire";
  const legisLabel = isUK ? "MPs" : "lawmakers";
  const deskLabel = isUK ? "Cabinet Room" : "Oval Office";
  const ensuredHeadlines = (Array.isArray(result.headlines) && result.headlines.length >= 4)
    ? result.headlines
    : [
        `Week ${week}: ${String(result.summary || `${leaderLabel} weighs major decisions`).slice(0, 120)}`,
        `${buildingLabel} briefing: stats shift as ${isUK ? "Britain" : "the nation"} reacts to week ${week}`,
        `Opinion: a ${isUK ? "premiership" : "presidency"} at the crossroads of week ${week}`,
        `${pressLabel}: ${legisLabel}, voters, and markets weigh in on the latest from ${c.president_name}'s ${deskLabel}`,
      ];
  const ensuredStateApproval = mergedStateApproval;
  // Regional stability can recover when approval trends up; persistently
  // collapsed regions may erupt into civil unrest.
  const weekApprovalDelta = Number(result.stat_deltas?.approval || 0);
  const approvalBoost = Number(c.approval || 50) >= 58 ? 1 : Number(c.approval || 50) <= 35 ? -1 : 0;
  for (const st of STATE_LIST) {
    const cur = ensuredStateApproval[st] ?? Math.round(c.approval || 50);
    const recovery = approvalBoost + (weekApprovalDelta >= 2 ? 1 : weekApprovalDelta <= -2 ? -1 : 0);
    if (recovery !== 0) ensuredStateApproval[st] = clamp(cur + recovery, 0, 100);
  }
  try {
    const danger = STATE_LIST.filter(st => (ensuredStateApproval[st] ?? 50) <= 12);
    const { data: civil } = await supabase.from("conflicts").select("id").eq("campaign_id", campaignId).eq("enemy_kind", "civil_unrest").in("status", ["active","escalated"]).limit(1);
    if (danger.length && !(civil || []).length && Math.random() < Math.min(0.45, danger.length * 0.08)) {
      const st = danger[Math.floor(Math.random() * danger.length)];
      const enemyLabel = isUK ? `Civil unrest across ${st}` : `Insurrection in ${st}`;
      const objective = isUK ? "Restore public order and constitutional government in the region" : "Restore constitutional order and state stability";
      const summary = isUK
        ? `Regional stability in ${st} collapsed below emergency thresholds. Riots, strike waves and militant organising are spreading.`
        : `State stability in ${st} collapsed below emergency thresholds. Armed unrest and secessionist organizing are spreading.`;
      await supabase.from("conflicts").insert({
        campaign_id: campaignId, enemy: enemyLabel, theater: st,
        started_week: week, status: "active", enemy_kind: "civil_unrest", escalation: 35,
        objective,
        us_deployed: {}, enemy_forces: { irregulars: 1200 + Math.floor(Math.random() * 3500) },
        public_support: Math.max(10, Math.round(c.approval || 50) - 15),
        summary,
      });
      result.events = [...(result.events || []), {
        title: isUK ? `Civil unrest erupts in ${st}` : `Domestic unrest erupts in ${st}`,
        description: isUK
          ? "Regional approval has collapsed and public order is breaking down. The Home Office is bracing for a full-scale security crisis."
          : "Low state stability has escalated into an armed internal security crisis.",
        category: "national", severity: "major",
      }];
    }
  } catch (e) { console.error("regional stability unrest check:", e); }

  // UK-EXCLUSIVE: parliamentary confidence pressure. Thin Commons + poor
  // approval → Opposition tables a motion of no confidence.
  if (isUK) {
    try {
      const commons = Number(c.house_support ?? 320);
      const appr = Number(c.approval || 50);
      const hasExisting = ((c.active_events || []) as any[]).some((e: any) => String(e?.title || "").toLowerCase().includes("confidence"));
      if (!hasExisting && commons < 320 && appr < 42 && Math.random() < 0.35) {
        result.events = [...(result.events || []), {
          title: `Motion of No Confidence tabled in the Commons`,
          description: `The Leader of the Opposition has tabled a motion of no confidence in HM Government. With only ${commons} MPs reliably on-side and approval at ${Math.round(appr)}%, the whips warn the vote will be extraordinarily tight. Losing triggers a general election.`,
          category: "national", severity: "crisis",
        }];
      }
    } catch (e) { console.error("uk no-confidence check:", e); }
  }
  result.headlines = ensuredHeadlines;
  result.state_approval = ensuredStateApproval;

  // BACKSTOP: guarantee meaningful stat movement every week so players see change.
  result.stat_deltas = result.stat_deltas || {};
  const sd = result.stat_deltas;
  const jitter = (min: number, max: number) => Number((Math.random() * (max - min) + min).toFixed(2));
  const ensureDelta = (k: string, min: number, max: number) => {
    if (sd[k] === undefined || sd[k] === null || Number(sd[k]) === 0) sd[k] = jitter(min, max);
  };
  ensureDelta("approval", -2, 2);
  ensureDelta("gdp_growth", -0.4, 0.5);
  ensureDelta("unemployment", -0.3, 0.3);
  ensureDelta("inflation", -0.3, 0.3);
  ensureDelta("consumer_confidence", -3, 3);
  ensureDelta("market_index", -2, 3);

  // HARDCORE MOD: amplify every negative stat delta by 10×.
  if ((c.mods as any)?.hardcore) {
    for (const k of Object.keys(sd)) {
      const n = Number(sd[k]);
      if (Number.isFinite(n) && n < 0) {
        // unemployment/inflation/debt: higher = worse, so positive values there are "negative" effects too
        sd[k] = Number((n * 10).toFixed(2));
      }
    }
    for (const badKey of ["unemployment", "inflation", "national_debt_trillion"]) {
      const n = Number(sd[badKey]);
      if (Number.isFinite(n) && n > 0) sd[badKey] = Number((n * 10).toFixed(2));
    }
  }

  // BACKSTOP: guarantee at least one new event when active situations are thin.
  const activeCountBackstop = ((c.active_events || []) as any[]).length;
  if ((!Array.isArray(result.events) || result.events.length === 0) && activeCountBackstop < 2) {
    const fallbackEvents = [
      { title: `Diplomatic cable rattles allies (W${week})`, description: "Allied capitals quietly press the White House on policy coordination.", category: "global", severity: "minor" },
      { title: `Surprise economic data shakes markets (W${week})`, description: "Treasury figures jolt markets and prompt cable-news debate.", category: "economic", severity: "moderate" },
      { title: `Protest movement gathers steam (W${week})`, description: "Demonstrations spread across multiple cities, demanding presidential response.", category: "national", severity: "moderate" },
      { title: `Intelligence brief flags new threat (W${week})`, description: "An overnight cable highlights a developing situation requiring attention.", category: "security", severity: "moderate" },
    ];
    result.events = [fallbackEvents[Math.floor(Math.random() * fallbackEvents.length)]];
  }

  // Persist week_results
  await supabase.from("week_results").insert({
    campaign_id: campaignId, week, score: result.score, summary: result.summary,
    narrative_recap: result.narrative_recap || "",
    headlines: ensuredHeadlines,
    state_approval: ensuredStateApproval,
    global_reactions: result.key_leader_reactions || [],
    voter_comments: [],
    stat_deltas: result.stat_deltas || {},
    events: result.events || [],
    military_outcomes: result.military_outcomes || [],
    papers_brief: Array.isArray(result.papers_brief) ? result.papers_brief : [],
  });


  // Weekly situation_report deprecated — Sitrep panel removed to save AI tokens.
  if (false && result.situation_report) {
    const sr = result.situation_report;
    await supabase.from("situation_reports").insert({
      campaign_id: campaignId, week,
      threat_level: sr.threat_level || "moderate",
      summary: sr.summary || "",
      intel_briefs: sr.intel_briefs || [],
      hotspots: sr.hotspots || [],
      recommended_actions: sr.recommended_actions || [],
    });
  }

  // Public tweets removed: Twitter feed pulls from cabinet member_tweets (saves tokens).
  // POTUS replies are still generated on-demand via tweet_reactions.

  // Staff actions/approvals/tweets
  let staffSum = 0, staffCount = 0;
  const staffStatAgg: Record<string, number> = {};
  const staffMilAgg: Record<string, number> = {};
  const STAFF_STAT_KEYS = new Set(["approval","gdp_growth","gdp_total_trillion","unemployment","inflation","national_debt_trillion","consumer_confidence","market_index"]);
  const STAFF_MIL_KEYS = new Set(["troops_deployed","tanks","combat_aircraft","warships","submarines","military_satellites","readiness","morale","loyalty"]);
  // Per-portfolio guardrails: only let secretaries touch keys in their lane.
  const portfolioFor = (role: string): Set<string> => {
    const r = (role || "").toLowerCase();
    if (/(defense|defence|secdef|joint chief|military)/.test(r)) return new Set(["troops_deployed","tanks","combat_aircraft","warships","submarines","military_satellites","readiness","morale","loyalty","approval"]);
    if (/(treasury|finance)/.test(r)) return new Set(["gdp_growth","gdp_total_trillion","inflation","national_debt_trillion","market_index","consumer_confidence","approval"]);
    if (/(commerce|labor|labour)/.test(r)) return new Set(["unemployment","gdp_growth","consumer_confidence","market_index","approval"]);
    if (/(energy|interior|epa|environment)/.test(r)) return new Set(["gdp_growth","inflation","market_index","approval"]);
    if (/(state|secstate|diplom)/.test(r)) return new Set(["approval"]);
    if (/(homeland|dhs|attorney|justice|ag)/.test(r)) return new Set(["approval","consumer_confidence"]);
    if (/(health|hhs|education|housing|hud|veteran|va|agriculture|transport)/.test(r)) return new Set(["approval","consumer_confidence","unemployment"]);
    return new Set(["approval"]);
  };
  for (const sa of (result.staff_actions || [])) {
    const member = (members || []).find((m: any) => m.id === sa.member_id);
    if (!member) continue;
    const { data: cur } = await supabase.from("cabinet_members").select("last_actions, approval, role, name").eq("id", sa.member_id).single();
    const newActions = [{ week, action: sa.action }, ...(cur?.last_actions || [])].slice(0, 12);
    const newApproval = clamp((Number(cur?.approval) || 50) + (sa.approval_delta || 0), 0, 100);
    // Secretaries no longer tweet — sa.tweet is ignored. Their action still affects approval/stats.
    await supabase.from("cabinet_members").update({
      last_actions: newActions, approval: newApproval,
    }).eq("id", sa.member_id);
    staffSum += newApproval; staffCount++;

    // Aggregate the secretary's autonomous stat_impact (filtered by their portfolio)
    if (sa.stat_impact && typeof sa.stat_impact === "object") {
      const allowed = portfolioFor(cur?.role || member.role);
      for (const [k, v] of Object.entries(sa.stat_impact)) {
        if (typeof v !== "number" || !Number.isFinite(v)) continue;
        if (!allowed.has(k)) continue;
        // Cap individual secretary impact so they can't swing the whole country in one week
        const cap = STAFF_MIL_KEYS.has(k) && !["readiness","morale"].includes(k) ? 200 : 3;
        const capped = Math.max(-cap, Math.min(cap, v));
        if (STAFF_STAT_KEYS.has(k)) staffStatAgg[k] = (staffStatAgg[k] || 0) + capped;
        else if (STAFF_MIL_KEYS.has(k)) staffMilAgg[k] = (staffMilAgg[k] || 0) + capped;
      }
    }

    // ====== STAFF MISTAKES ======
    if (sa.mistake && typeof sa.mistake === "object") {
      const mk = sa.mistake;
      const sev = Math.max(1, Math.min(3, Number(mk.severity) || 1));
      const presHit = typeof mk.presidential_approval_hit === "number"
        ? Math.max(-8, Math.min(0, mk.presidential_approval_hit))
        : -(sev * 1.2);
      result.stat_deltas = result.stat_deltas || {};
      result.stat_deltas.approval = (Number(result.stat_deltas.approval) || 0) + presHit;
      // Foreign relations hit
      if (mk.target_country && typeof mk.target_country === "string") {
        const tgt = (world || []).find((w: any) =>
          (w.country || "").toLowerCase() === mk.target_country.toLowerCase());
        if (tgt) {
          const { data: w0 } = await supabase.from("world_actors").select("relation").eq("id", tgt.id).single();
          await supabase.from("world_actors").update({
            relation: clamp((w0?.relation ?? 50) - sev * 5, 0, 100),
            stance: sev >= 2 ? "hostile" : "critical",
          }).eq("id", tgt.id);
        }
      }
      // Internal sabotage of another staffer
      if (mk.target_member_id && mk.target_member_id !== sa.member_id) {
        const { data: tm } = await supabase.from("cabinet_members").select("approval").eq("id", mk.target_member_id).maybeSingle();
        if (tm) await supabase.from("cabinet_members").update({
          approval: clamp(Number(tm.approval || 50) - sev * 3, 0, 100),
        }).eq("id", mk.target_member_id);
      }
      // (X backlash auto-tweets disabled — X should not narrate staff mistakes.)

      // Log it quietly on the member as a regular action note — no alerts, no fanfare.
      // POTUS finds out organically via stat shifts, world-leader reactions, or press pickup.
      const noteList = [{ week, action: mk.description }, ...newActions].slice(0, 12);
      await supabase.from("cabinet_members").update({
        last_actions: noteList,
        approval: clamp(newApproval - sev * 3, 0, 100),
      }).eq("id", sa.member_id);
      // Agenda disruption flag (silent — surfaces wherever weekly_agenda is read)
      if (mk.agenda_disruption) {
        const { data: cc } = await supabase.from("campaigns").select("weekly_agenda").eq("id", campaignId).single();
        await supabase.from("campaigns").update({
          weekly_agenda: { ...(cc?.weekly_agenda || {}), disrupted_by: member.name, disruption_note: mk.description },
        }).eq("id", campaignId);
      }
    }

  }
  const staffAvgApproval = staffCount > 0 ? staffSum / staffCount : 50;

  // Fold secretary stat_impact into the model's stat_deltas / military_delta so they actually move the dials.
  result.stat_deltas = result.stat_deltas || {};
  for (const [k, v] of Object.entries(staffStatAgg)) {
    result.stat_deltas[k] = (Number(result.stat_deltas[k]) || 0) + v;
  }
  if (Object.keys(staffMilAgg).length > 0) {
    result.military_delta = result.military_delta || {};
    for (const [k, v] of Object.entries(staffMilAgg)) {
      result.military_delta[k] = (Number(result.military_delta[k]) || 0) + v;
    }
  }

  // Update relations from key reactions
  for (const k of (result.key_leader_reactions || [])) {
    const target = k.country_or_org;
    const matches = (world || []).filter((w: any) =>
      (w.country && w.country.toLowerCase() === (target || "").toLowerCase()) ||
      (w.kind === "organization" && (w.name === target || (w as any).title?.includes?.(target)))
    );
    for (const m of matches) {
      const { data: w } = await supabase.from("world_actors").select("relation").eq("id", m.id).single();
      const newRel = clamp((w?.relation ?? 50) + (k.relation_delta || 0), 0, 100);
      await supabase.from("world_actors").update({ relation: newRel, stance: k.stance }).eq("id", m.id);
    }
  }

  // Military outcomes — ALWAYS mark this week's ordered actions as completed,
  // even if the AI didn't supply per-action outcome text.
  if (military?.length) {
    for (let i = 0; i < military.length; i++) {
      await supabase.from("military_actions").update({
        outcome: result.military_outcomes?.[i] || "Operation concluded.",
        status: "completed",
      }).eq("id", military[i].id);
    }
  }

  // ===== CONFLICTS =====
  // Track aggregate equipment depletion to apply to overall stockpile (mil.*)
  const stockpileDelta: Record<string, number> = {};
  const addStock = (obj: any, mult = -1) => {
    if (!obj || typeof obj !== "object") return;
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v !== "number") continue;
      stockpileDelta[k] = (stockpileDelta[k] || 0) + v * mult;
    }
  };
  // Persistent per-country damage tracker: flushed to country_military at end of week
  const enemyHits: Record<string, { losses: Record<string, number>; kia: number }> = {};
  const recordEnemy = (country: string | null | undefined, losses: any, kia: number) => {
    const co = String(country || "").trim();
    if (!co) return;
    if (!enemyHits[co]) enemyHits[co] = { losses: {}, kia: 0 };
    for (const [k, v] of Object.entries(losses || {})) {
      if (typeof v === "number" && v > 0) enemyHits[co].losses[k] = (enemyHits[co].losses[k] || 0) + v;
    }
    enemyHits[co].kia += Math.max(0, Number(kia) || 0);
  };
  const mergeAdd = (base: any, add: any) => {
    const out = { ...(base || {}) };
    for (const [k, v] of Object.entries(add || {})) {
      if (typeof v === "number") out[k] = Math.max(0, (out[k] || 0) + v);
    }
    return out;
  };
  const mergeSub = (base: any, sub: any) => {
    const out = { ...(base || {}) };
    for (const [k, v] of Object.entries(sub || {})) {
      if (typeof v === "number") out[k] = Math.max(0, (out[k] || 0) - v);
    }
    return out;
  };
  const forceNumber = (v: any, fallback = 0) => typeof v === "number" && Number.isFinite(v) ? v : fallback;
  const forceLosses = (forces: any, rates: Record<string, number>, cap = 999999) => {
    const out: Record<string, number> = {};
    for (const [k, rate] of Object.entries(rates)) {
      const n = forceNumber(forces?.[k]);
      if (n <= 0) continue;
      const loss = Math.min(cap, Math.max(0, Math.floor(n * rate + Math.random() * 2)));
      if (loss > 0) out[k] = loss;
    }
    return out;
  };
  let forcedEnemyCasualties = 0;
  let forcedEnemyReadinessDelta = 0;
  let forcedEnemyMoraleDelta = 0;
  let forcedEnemyOpsDelta = 0;
  let forcedEnemySupportDelta = 0;
  const forcedEnemySummaries: string[] = [];
  const conductEnemyOperation = async (cf: any) => {
    const usTroops = forceNumber(cf.us_deployed?.troops, 5000);
    const enemyTroops = forceNumber(cf.enemy_forces?.troops, 5000);
    const usPower = usTroops + forceNumber(cf.us_deployed?.tanks) * 4 + forceNumber(cf.us_deployed?.aircraft) * 25 + forceNumber(cf.us_deployed?.ships) * 160;
    const enemyPower = enemyTroops + forceNumber(cf.enemy_forces?.tanks) * 4 + forceNumber(cf.enemy_forces?.aircraft) * 25 + forceNumber(cf.enemy_forces?.ships) * 160;
    const enemyAllies = Array.isArray(cf.enemy_allies) ? cf.enemy_allies.length : 0;
    const pressure = clamp(0.38 + forceNumber(cf.escalation, 30) / 220 + enemyAllies * 0.04 + ((enemyPower - usPower) / Math.max(1, enemyPower + usPower)) * 0.28, 0.22, 0.86);
    const success = Math.random() < pressure;
    const hasAircraft = forceNumber(cf.enemy_forces?.aircraft) > 5;
    const hasShips = forceNumber(cf.enemy_forces?.ships) > 1;
    const opPool = [
      { title: "Enemy counteroffensive", kind: "counteroffensive" },
      { title: hasAircraft ? "Enemy air and missile strike" : "Enemy rocket barrage", kind: "strike" },
      { title: "Enemy sabotage raid", kind: "raid" },
      { title: "Enemy information operation", kind: "propaganda" },
      { title: hasShips ? "Enemy naval harassment" : "Enemy mobilization drive", kind: hasShips ? "naval" : "mobilization" },
    ];
    const op = opPool[Math.floor(Math.random() * opPool.length)];
    // Realistic modern combat: intensity scales with op kind. Harassment/raids/sabotage
    // are usually single-digit to low-double-digit KIA. Only true offensives produce
    // hundreds-plus. Propaganda/mobilization = 0 KIA. Strikes/counteroffensives = heavy.
    // intensity multiplier — what fraction of "major operation" damage this op produces.
    const intensity: Record<string, number> = {
      counteroffensive: 1.0,
      strike: 0.45,
      raid: 0.08,
      naval: 0.06,
      mobilization: 0,
      propaganda: 0,
    };
    const mult = intensity[op.kind] ?? 0.2;
    const noBlood = mult === 0;
    // Base randoms scaled by intensity. A naval harassment now produces ~0-15 KIA, not 100+.
    const baseUsKia = noBlood ? 0
      : Math.floor((usTroops * (success ? 0.012 : 0.004) * mult) + Math.random() * (220 * mult));
    const baseEnKia = noBlood ? 0
      : Math.floor((enemyTroops * (success ? 0.005 : 0.013) * mult) + Math.random() * (180 * mult));
    // Small floor only for high-intensity ops so skirmishes can be ~0 KIA.
    const usKia = noBlood ? 0 : (mult >= 0.4 ? Math.max(20, baseUsKia) : baseUsKia);
    const enKia = noBlood ? 0 : (mult >= 0.4 ? Math.max(15, baseEnKia) : baseEnKia);
    const usEqLost = noBlood ? {} : {
      ...forceLosses(cf.us_deployed, { troops: usKia / Math.max(1, usTroops), tanks: (success ? 0.022 : 0.008) * mult, aircraft: (op.kind === "strike" ? 0.035 : 0.012) * mult, ships: (op.kind === "naval" ? 0.05 : 0.004) * mult }, 600),
    };
    const enEqLost = noBlood ? {} : {
      ...forceLosses(cf.enemy_forces, { troops: enKia / Math.max(1, enemyTroops), tanks: (success ? 0.008 : 0.028) * mult, aircraft: (success ? 0.008 : 0.032) * mult, ships: (op.kind === "naval" && !success ? 0.04 : 0.005) * mult }, 600),
    };

    const civilian = op.kind === "strike" && success ? Math.floor(10 + Math.random() * 120) : 0;
    const escDelta = op.kind === "propaganda" ? 1 : success ? 3 + Math.floor(Math.random() * 5) : 1 + Math.floor(Math.random() * 3);
    const supDelta = op.kind === "propaganda" ? -(1 + Math.floor(Math.random() * 4)) : success ? -(2 + Math.floor(Math.random() * 5)) : 1;
    const description = success
      ? `${cf.enemy} forces seized the initiative with a ${op.kind}, imposing real costs on US forces before pulling back.`
      : `${cf.enemy} attempted a ${op.kind}, but US forces blunted the move and inflicted counter-losses.`;

    await supabase.from("conflict_events").insert({
      campaign_id: campaignId, conflict_id: cf.id, week,
      kind: "enemy_action", title: op.title, description,
      us_casualties: usKia, enemy_casualties: enKia,
      deployed_delta: usEqLost, enemy_delta: enEqLost,
      status: "logged",
    });
    await supabase.from("conflicts").update({
      us_casualties: forceNumber(cf.us_casualties) + usKia,
      enemy_casualties: forceNumber(cf.enemy_casualties) + enKia,
      civilian_casualties: forceNumber(cf.civilian_casualties) + civilian,
      us_deployed: mergeSub(cf.us_deployed, usEqLost),
      enemy_forces: mergeSub(cf.enemy_forces, enEqLost),
      escalation: clamp(forceNumber(cf.escalation, 30) + escDelta, 0, 100),
      public_support: clamp(forceNumber(cf.public_support, 50) + supDelta, 0, 100),
      summary: description,
      updated_at: new Date().toISOString(),
    }).eq("id", cf.id);
    // NOTE: deployed losses are NOT also subtracted from national stockpile —
    // those units were already debited at commit time. Surviving units flow
    // back into the stockpile when the conflict ends (see addStock(...,+1) below).
    recordEnemy(cf.enemy, enEqLost, enKia);
    forcedEnemyCasualties += usKia;
    forcedEnemyReadinessDelta += success ? -0.8 : -0.2;
    forcedEnemyMoraleDelta += success ? -1.2 : 0.4;
    forcedEnemyOpsDelta += success ? -1.0 : 0.3;
    forcedEnemySupportDelta += supDelta;
    forcedEnemySummaries.push(`${op.title} in ${cf.theater || cf.enemy}: ${success ? "enemy success" : "repelled"}, US KIA ${usKia}, enemy KIA ${enKia}.`);
  };

  // 1. New conflict from a military action — ONLY if no existing war vs that enemy/theater (one-war cap)
  if (result.new_conflict?.enemy && (military || []).length > 0) {
    const nc = result.new_conflict;
    const existing = findExistingWar(conflicts, nc.enemy, nc.theater);
    if (!existing && isValidWarCountry(nc.enemy)) {
      const { data: createdC } = await supabase.from("conflicts").insert({
        campaign_id: campaignId, enemy: nc.enemy, theater: nc.theater || nc.enemy,
        started_week: week, status: "active", escalation: nc.escalation ?? 40,
        objective: nc.objective || "", us_deployed: nc.us_deployed || {},
        enemy_forces: nc.enemy_forces || {}, summary: nc.opening_event || "",
      }).select().single();
      if (createdC) {
        await supabase.from("conflict_events").insert({
          campaign_id: campaignId, conflict_id: createdC.id, week,
          kind: "world", title: `War begins: ${nc.enemy}`,
          description: nc.opening_event || `Hostilities erupt in ${nc.theater || nc.enemy}.`,
          status: "logged",
        });
        addStock(nc.us_deployed, -1); // commit those forces from stockpile
      }
    } else if (existing) {
      // Fold escalation into the existing war instead of creating a duplicate.
      await supabase.from("conflicts").update({
        escalation: clamp((existing.escalation || 0) + 6, 0, 100),
        summary: (nc.opening_event ? `${nc.opening_event} ` : "") + (existing.summary || ""),
        updated_at: new Date().toISOString(),
      }).eq("id", existing.id);
    }
  }


  // 1b. AI-initiated wars are DISABLED — wars only start when player takes aggressive military action.
  if (false && result.ai_initiated_war?.enemy) {

    const nc = result.ai_initiated_war;
    const already = (conflicts || []).some((cf: any) => (cf.enemy || "").toLowerCase() === (nc.enemy || "").toLowerCase());
    if (!already) {
      const { data: createdC } = await supabase.from("conflicts").insert({
        campaign_id: campaignId, enemy: nc.enemy, theater: nc.theater || nc.enemy,
        started_week: week, status: "active", escalation: nc.escalation ?? 55,
        objective: nc.objective || "Defend US interests and allies",
        us_deployed: nc.us_deployed || {}, enemy_forces: nc.enemy_forces || {},
        summary: nc.opening_event || `${nc.enemy} initiates hostilities (${nc.trigger || "unprovoked"}).`,
      }).select().single();
      if (createdC) {
        await supabase.from("conflict_events").insert({
          campaign_id: campaignId, conflict_id: createdC.id, week,
          kind: "enemy_action", title: `${nc.enemy} starts war`,
          description: nc.opening_event || nc.trigger || `${nc.enemy} opens hostilities.`,
          status: "logged",
        });
        addStock(nc.us_deployed, -1);
      }
    }
  }

  // 1c. AI-initiated UN resolutions (player can vote/veto in UN dialog)
  // Limit: at most ONE resolution per sponsor country per week.
  const seenSponsors = new Set<string>();
  const uniqueAiRes = (result.ai_resolutions || []).filter((ar: any) => {
    if (!ar?.sponsor || !ar?.title) return false;
    const key = String(ar.sponsor).trim().toLowerCase();
    if (!key || key.includes("united states")) return false;
    if (seenSponsors.has(key)) return false;
    seenSponsors.add(key);
    return true;
  }).slice(0, 2);
  await Promise.all(uniqueAiRes.map(async (ar: any) => {
    const { data: newRes } = await supabase.from("un_resolutions").insert({
      campaign_id: campaignId, week, body: ar.body === "security" ? "security" : "general",
      sponsor: ar.sponsor, sponsor_is_player: false,
      title: ar.title, description: ar.description || "",
      status: "open",
    }).select().single();
    if (newRes) {
      try { await tallyResolution(supabase, campaignId, newRes.id); } catch (e) { console.error("ai resolution tally:", e); }
    }
  }));



  // 2. Resolve pending player orders inside conflicts
  for (const r of (result.conflict_order_resolutions || [])) {
    const pending = (pendingConflictEvents || []).find((p: any) => p.id === r.order_id);
    if (!pending) continue;
    await supabase.from("conflict_events").update({
      status: r.success ? "completed" : "failed",
      description: `${pending.description}\n\nOUTCOME: ${r.outcome || ""}`,
      us_casualties: r.us_casualties || 0,
      enemy_casualties: r.enemy_casualties || 0,
      deployed_delta: r.us_equipment_lost || {},
      enemy_delta: r.enemy_equipment_lost || {},
    }).eq("id", pending.id);
    // deployed losses tracked inside the conflict; stockpile is debited at commit, not again here.
    // Apply losses to that conflict
    const { data: cf } = await supabase.from("conflicts").select("*").eq("id", pending.conflict_id).single();
    if (cf) {
      await supabase.from("conflicts").update({
        us_casualties: cf.us_casualties + (r.us_casualties || 0),
        enemy_casualties: cf.enemy_casualties + (r.enemy_casualties || 0),
        us_deployed: mergeSub(cf.us_deployed, r.us_equipment_lost),
        enemy_forces: mergeSub(cf.enemy_forces, r.enemy_equipment_lost),
        updated_at: new Date().toISOString(),
      }).eq("id", cf.id);
      recordEnemy(cf.enemy, r.enemy_equipment_lost, r.enemy_casualties || 0);
    }
  }
  // Safety net: any pending player orders not explicitly resolved by the AI
  // STILL must affect the war (no more no-op "executed by field commanders"). Apply
  // a small randomized impact based on this conflict's current force levels so the
  // order has real consequences, then mark completed.
  const resolvedIds = new Set((result.conflict_order_resolutions || []).map((r: any) => r.order_id));
  for (const p of (pendingConflictEvents || [])) {
    if (resolvedIds.has(p.id)) continue;
    const cf = (conflicts || []).find((x: any) => x.id === p.conflict_id);
    if (!cf) {
      await supabase.from("conflict_events").update({
        status: "completed",
        description: `${p.description}\n\nOUTCOME: Order carried out by field commanders; brief skirmish, limited results.`,
      }).eq("id", p.id);
      continue;
    }
    // Auto-resolve: 60% success. Casualties scale with conflict size.
    const success = Math.random() < 0.6;
    const usTroops = (cf.us_deployed?.troops || 5000);
    const enTroops = (cf.enemy_forces?.troops || 5000);
    const usKia = Math.max(5, Math.floor((success ? 0.002 : 0.008) * usTroops + Math.random() * 80));
    const enKia = Math.max(10, Math.floor((success ? 0.012 : 0.004) * enTroops + Math.random() * 120));
    const usEqLost: Record<string, number> = {};
    const enEqLost: Record<string, number> = {};
    for (const k of Object.keys(cf.us_deployed || {})) {
      const v = cf.us_deployed[k] || 0;
      const lossPct = success ? 0.005 : 0.02;
      const loss = Math.floor(v * lossPct + Math.random() * 2);
      if (loss > 0) usEqLost[k] = loss;
    }
    for (const k of Object.keys(cf.enemy_forces || {})) {
      const v = cf.enemy_forces[k] || 0;
      const lossPct = success ? 0.025 : 0.008;
      const loss = Math.floor(v * lossPct + Math.random() * 3);
      if (loss > 0) enEqLost[k] = loss;
    }
    const escDelta = success ? -2 + Math.floor(Math.random() * 3) : 4 + Math.floor(Math.random() * 5);
    const supDelta = success ? 2 + Math.floor(Math.random() * 4) : -3 - Math.floor(Math.random() * 4);
    const outcomeText = success
      ? `Field commanders executed the order successfully. Enemy took losses; objective partially secured.`
      : `Operation met stiff resistance. US forces took losses but withdrew in good order.`;
    await supabase.from("conflict_events").update({
      status: success ? "completed" : "failed",
      description: `${p.description}\n\nOUTCOME: ${outcomeText}`,
      us_casualties: usKia, enemy_casualties: enKia,
      deployed_delta: usEqLost, enemy_delta: enEqLost,
    }).eq("id", p.id);
    // deployed losses already debited from stockpile at commit; don't double-count.
    recordEnemy(cf.enemy, enEqLost, enKia);
    await supabase.from("conflicts").update({
      us_casualties: cf.us_casualties + usKia,
      enemy_casualties: cf.enemy_casualties + enKia,
      us_deployed: mergeSub(cf.us_deployed, usEqLost),
      enemy_forces: mergeSub(cf.enemy_forces, enEqLost),
      escalation: clamp(cf.escalation + escDelta, 0, 100),
      public_support: clamp(cf.public_support + supDelta, 0, 100),
      updated_at: new Date().toISOString(),
    }).eq("id", cf.id);
    // Mutate in-memory snapshot so the conflict_updates loop below sees the latest values
    cf.us_casualties += usKia;
    cf.enemy_casualties += enKia;
    cf.us_deployed = mergeSub(cf.us_deployed, usEqLost);
    cf.enemy_forces = mergeSub(cf.enemy_forces, enEqLost);
    cf.escalation = clamp(cf.escalation + escDelta, 0, 100);
    cf.public_support = clamp(cf.public_support + supDelta, 0, 100);
  }

  for (const cu of (result.conflict_updates || [])) {
    const cf = (conflicts || []).find((x: any) => x.id === cu.conflict_id);
    if (!cf) continue;
    const newUsDeployed = mergeAdd(mergeSub(cf.us_deployed, cu.us_equipment_lost), cu.us_reinforcements);
    const newEnemyForces = mergeSub(cf.enemy_forces, cu.enemy_equipment_lost);
    // us_equipment_lost is already debited at commit; only reinforcements come from stockpile.
    addStock(cu.us_reinforcements, -1);
    // Apply joining_actors to allies / enemy_allies
    const newAllies = Array.isArray(cf.allies) ? [...cf.allies] : [];
    const newEnemyAllies = Array.isArray(cf.enemy_allies) ? [...cf.enemy_allies] : [];
    for (const j of (cu.joining_actors || [])) {
      if (!j?.country) continue;
      const target = j.side === "enemy" ? newEnemyAllies : newAllies;
      if (!target.find((x: string) => (x || "").toLowerCase() === j.country.toLowerCase())) {
        target.push(j.country);
        await supabase.from("conflict_events").insert({
          campaign_id: campaignId, conflict_id: cf.id, week,
          kind: j.side === "enemy" ? "enemy_action" : "ally_action",
          title: `${j.country} joins the war`,
          description: j.reason || `${j.country} enters the conflict on the ${j.side === "enemy" ? cf.enemy + "'s" : "US"} side.`,
          status: "logged",
        });
      }
    }

    // Persistence guard: wars don't fizzle. Only honor an "ended" status if force
    // collapse, sustained max escalation, or an explicit negotiated outcome appears in the summary.
    const proposedStatus = cu.status || cf.status;
    const endingStatuses = ["resolved", "ceasefire", "us_victory", "us_defeat"];
    const newEsc = clamp(cf.escalation + (cu.escalation_delta || 0), 0, 100);
    const usTroopsLeft = forceNumber(newUsDeployed?.troops, 0);
    const enemyTroopsLeft = forceNumber(newEnemyForces?.troops, 0);
    const negotiated = /(ceasefire signed|surrender|armistice|peace (?:deal|treaty|accord)|negotiated settlement|capitulat)/i.test(cu.summary || "");
    const collapse = usTroopsLeft < 1500 || enemyTroopsLeft < 2000;
    const maxEsc = newEsc >= 90;
    const weeksRunning = Math.max(0, week - (cf.started_week || week));
    let finalStatus = proposedStatus;
    if (endingStatuses.includes(proposedStatus) && !(collapse || negotiated || (maxEsc && weeksRunning >= 2))) {
      finalStatus = newEsc >= 60 ? "escalated" : "active";
    }
    const wasLive = ["active", "escalated"].includes(cf.status);
    const isEnding = endingStatuses.includes(finalStatus) && wasLive;
    let finalUsDeployed = newUsDeployed;
    if (isEnding) {
      // Surviving deployed units flow back into the national stockpile.
      addStock(newUsDeployed, +1);
      finalUsDeployed = {};
    }
    await supabase.from("conflicts").update({
      us_casualties: cf.us_casualties + (cu.us_casualties || 0),
      enemy_casualties: cf.enemy_casualties + (cu.enemy_casualties || 0),
      civilian_casualties: cf.civilian_casualties + (cu.civilian_casualties || 0),
      escalation: newEsc,
      public_support: clamp(cf.public_support + (cu.public_support_delta || 0), 0, 100),
      us_deployed: finalUsDeployed, enemy_forces: newEnemyForces,
      allies: newAllies, enemy_allies: newEnemyAllies,
      status: finalStatus,
      ended_week: endingStatuses.includes(finalStatus) ? week : cf.ended_week,
      summary: cu.summary || cf.summary,
      updated_at: new Date().toISOString(),
    }).eq("id", cf.id);
    recordEnemy(cf.enemy, cu.enemy_equipment_lost, cu.enemy_casualties || 0);

    for (const ev of (cu.events || [])) {
      await supabase.from("conflict_events").insert({
        campaign_id: campaignId, conflict_id: cf.id, week,
        kind: ev.kind || "battle", title: ev.title || "Engagement",
        description: ev.description || "",
        us_casualties: ev.us_casualties || 0,
        enemy_casualties: ev.enemy_casualties || 0,
        status: "logged",
      });
      recordEnemy(cf.enemy, null, ev.enemy_casualties || 0);
    }

    // Regime change — replace the world leader for the affected country
    if (cu.regime_change && cu.regime_change.country) {
      const rc = cu.regime_change;
      // Remove old head(s) of state for that country
      await supabase.from("world_actors")
        .delete()
        .eq("campaign_id", campaignId)
        .eq("kind", "country")
        .eq("country", rc.country);
      // Install new leader
      await supabase.from("world_actors").insert({
        campaign_id: campaignId, kind: "country", country: rc.country,
        name: rc.new_leader_name, title: rc.new_leader_title,
        persona: rc.new_persona, relation: rc.new_relation ?? 50,
        stance: rc.new_relation >= 60 ? "friendly" : rc.new_relation <= 30 ? "hostile" : "neutral",
        is_key: true,
      });
      // Log a war event + inbox note
      await supabase.from("conflict_events").insert({
        campaign_id: campaignId, conflict_id: cf.id, week,
        kind: "diplomacy", title: `Regime change in ${rc.country}`,
        description: rc.announcement || `${rc.new_leader_name} takes power in ${rc.country}.`,
        status: "logged",
      });
      await supabase.from("inbox_messages").insert({
        campaign_id: campaignId, week,
        sender_id: campaignId, sender_kind: "world_actor",
        sender_name: rc.new_leader_name, sender_role: `${rc.new_leader_title} of ${rc.country}`,
        urgency: "urgent",
        subject: `New government in ${rc.country}`,
        body: rc.announcement || `Power has changed hands in ${rc.country}. ${rc.new_leader_name} now leads the country.`,
      });
    }
  }

  // Enemy initiative guarantee: every still-active war gets at least one mechanically
  // applied opponent operation per week, even if the model under-specifies it.
  if ((conflicts || []).length > 0) {
    const { data: liveConflicts } = await supabase.from("conflicts")
      .select("*")
      .eq("campaign_id", campaignId)
      .in("status", ["active", "escalated"]);
    for (const cf of (liveConflicts || [])) {
      await conductEnemyOperation(cf);
    }
    if (forcedEnemySummaries.length > 0) {
      result.military_outcomes = [...(result.military_outcomes || []), ...forcedEnemySummaries];
      await supabase.from("week_results").update({
        military_outcomes: result.military_outcomes,
      }).eq("campaign_id", campaignId).eq("week", week);
    }
  }

  // Allied initiative: every active war, each US ally and each enemy ally has a
  // chance to take a real action that turn (inflicts casualties / equipment loss
  // on the OPPOSING side). This makes coalitions matter.
  {
    const { data: liveConflicts2 } = await supabase.from("conflicts")
      .select("*")
      .eq("campaign_id", campaignId)
      .in("status", ["active", "escalated"]);
    const allyOpKinds = ["airstrike", "ground assault", "naval interdiction", "special-forces raid", "logistics convoy", "intel & ISR support"];
    const allyIntensity: Record<string, number> = {
      "airstrike": 0.5,
      "ground assault": 1.0,
      "naval interdiction": 0.08,
      "special-forces raid": 0.1,
      "logistics convoy": 0,
      "intel & ISR support": 0,
    };
    const pickName = (a: any) => typeof a === "string" ? a : (a?.country || a?.name || "Ally");
    const allySummaries: string[] = [];
    for (const cf of (liveConflicts2 || [])) {
      const usAllies = Array.isArray(cf.allies) ? cf.allies : [];
      const enAllies = Array.isArray(cf.enemy_allies) ? cf.enemy_allies : [];

      // US-side allies hurt the enemy
      for (const ally of usAllies) {
        if (Math.random() > 0.65) continue;
        const name = pickName(ally);
        const op = allyOpKinds[Math.floor(Math.random() * allyOpKinds.length)];
        const success = Math.random() < 0.6;
        const enemyTroops = forceNumber(cf.enemy_forces?.troops, 4000);
        const aMult = allyIntensity[op] ?? 0.2;
        const enKia = aMult === 0 ? 0 : Math.floor((enemyTroops * (success ? 0.013 : 0.004) * aMult) + Math.random() * (320 * aMult));
        const enEqLost = aMult === 0 ? {} : forceLosses(cf.enemy_forces, { troops: enKia / Math.max(1, enemyTroops), tanks: (success ? 0.022 : 0.007) * aMult, aircraft: (success ? 0.02 : 0.005) * aMult, ships: 0.005 * aMult }, 600);

        const supDelta = success ? 1 + Math.floor(Math.random() * 3) : 0;
        const escDelta = success ? 1 : 0;
        const desc = success
          ? `${name} forces conducted a ${op} against ${cf.enemy}, inflicting losses and easing pressure on US units.`
          : `${name} attempted a ${op} against ${cf.enemy} but achieved limited results.`;
        await supabase.from("conflict_events").insert({
          campaign_id: campaignId, conflict_id: cf.id, week,
          kind: "ally_action", title: `${name}: ${op}`,
          description: desc, us_casualties: 0, enemy_casualties: enKia,
          enemy_delta: enEqLost, status: "logged",
        });
        await supabase.from("conflicts").update({
          enemy_casualties: forceNumber(cf.enemy_casualties) + enKia,
          enemy_forces: mergeSub(cf.enemy_forces, enEqLost),
          escalation: clamp(forceNumber(cf.escalation, 30) + escDelta, 0, 100),
          public_support: clamp(forceNumber(cf.public_support, 50) + supDelta, 0, 100),
          updated_at: new Date().toISOString(),
        }).eq("id", cf.id);
        cf.enemy_casualties = forceNumber(cf.enemy_casualties) + enKia;
        cf.enemy_forces = mergeSub(cf.enemy_forces, enEqLost);
        recordEnemy(cf.enemy, enEqLost, enKia);
        allySummaries.push(`Ally ${name} ran a ${op} vs ${cf.enemy}: ${success ? "hit" : "limited"}, enemy KIA ${enKia}.`);
      }

      // Enemy-side allies hurt US forces
      for (const ally of enAllies) {
        if (Math.random() > 0.6) continue;
        const name = pickName(ally);
        const op = allyOpKinds[Math.floor(Math.random() * allyOpKinds.length)];
        const success = Math.random() < 0.55;
        const usTroops = forceNumber(cf.us_deployed?.troops, 5000);
        const aMult2 = allyIntensity[op] ?? 0.2;
        const usKia = aMult2 === 0 ? 0 : Math.floor((usTroops * (success ? 0.011 : 0.0035) * aMult2) + Math.random() * (260 * aMult2));
        const usEqLost = aMult2 === 0 ? {} : forceLosses(cf.us_deployed, { troops: usKia / Math.max(1, usTroops), tanks: (success ? 0.018 : 0.006) * aMult2, aircraft: (success ? 0.022 : 0.005) * aMult2, ships: 0.005 * aMult2 }, 600);
        const civilian = success && aMult2 >= 0.4 && Math.random() < 0.25 ? Math.floor(40 + Math.random() * 200) : 0;

        const escDelta = success ? 3 + Math.floor(Math.random() * 3) : 1;
        const supDelta = success ? -(2 + Math.floor(Math.random() * 3)) : 0;
        const desc = success
          ? `${name} entered the fight on ${cf.enemy}'s side with a ${op}, bloodying US forces.`
          : `${name} supported ${cf.enemy} with a ${op} but was largely blunted by US defenses.`;
        await supabase.from("conflict_events").insert({
          campaign_id: campaignId, conflict_id: cf.id, week,
          kind: "enemy_action", title: `${name} backs ${cf.enemy}: ${op}`,
          description: desc, us_casualties: usKia, enemy_casualties: 0,
          deployed_delta: usEqLost, status: "logged",
        });
        await supabase.from("conflicts").update({
          us_casualties: forceNumber(cf.us_casualties) + usKia,
          civilian_casualties: forceNumber(cf.civilian_casualties) + civilian,
          us_deployed: mergeSub(cf.us_deployed, usEqLost),
          escalation: clamp(forceNumber(cf.escalation, 30) + escDelta, 0, 100),
          public_support: clamp(forceNumber(cf.public_support, 50) + supDelta, 0, 100),
          updated_at: new Date().toISOString(),
        }).eq("id", cf.id);
        cf.us_casualties = forceNumber(cf.us_casualties) + usKia;
        cf.us_deployed = mergeSub(cf.us_deployed, usEqLost);
        // already debited at commit time; do not double-debit ally-op losses from stockpile.
        forcedEnemyCasualties += usKia;
        forcedEnemySupportDelta += supDelta;
        allySummaries.push(`${name} (with ${cf.enemy}) ran a ${op}: ${success ? "hit" : "limited"}, US KIA ${usKia}.`);
      }
    }
    if (allySummaries.length > 0) {
      result.military_outcomes = [...(result.military_outcomes || []), ...allySummaries.slice(-12)];
      await supabase.from("week_results").update({
        military_outcomes: result.military_outcomes,
      }).eq("campaign_id", campaignId).eq("week", week);
    }
  }




  // Campaign action results — guarantee EVERY ordered action gets an outcome
  if (campActs?.length) {
    await Promise.all(campActs.map((ca: any, i: number) => {
      const r = result.campaign_action_results?.[i];
      const outcome = r?.outcome || `${ca.action_type} carried out${ca.state ? ` in ${ca.state}` : ""}.`;
      const ad = typeof r?.approval_delta === "number" ? r.approval_delta : (Math.random() * 1.5 - 0.3);
      return supabase.from("campaign_actions").update({ outcome, approval_delta: ad }).eq("id", ca.id);
    }));
  }

  // Event response outcomes — guarantee EVERY response is resolved
  let eventResponseApprovalDelta = 0;
  let escalatedEventTitles = new Set<string>();
  if (eventResponses?.length) {
    for (let i = 0; i < eventResponses.length; i++) {
      const r = result.event_response_outcomes?.[i];
      const outcome = r?.outcome || (Math.random() < 0.6 ? "positive" : "neutral");
      const detail = r?.detail || "Response acknowledged; situation evolving.";
      const ad = typeof r?.approval_delta === "number" ? r.approval_delta
        : (outcome === "positive" ? 1.2 : outcome === "escalated" ? -2 : 0);
      await supabase.from("event_responses").update({
        outcome, outcome_detail: detail,
      }).eq("id", eventResponses[i].id);
      eventResponseApprovalDelta += ad;
      if (outcome === "escalated") escalatedEventTitles.add(eventResponses[i].event_title);
    }
  }

  // Inbox messages from AI
  const validStaffIds = new Set((members || []).map((m: any) => m.id));
  const validActorIds = new Set((world || []).map((w: any) => w.id));
  const inboxRows = (result.inbox_messages || []).slice(0, 3).map((im: any) => {
    const ok = im.sender_kind === "cabinet" ? validStaffIds.has(im.sender_id) : validActorIds.has(im.sender_id);
    if (!ok) return null;
    let senderName = "", senderRole = "", senderCountry = "";
    if (im.sender_kind === "cabinet") {
      const m = (members || []).find((x: any) => x.id === im.sender_id);
      senderName = m?.name || ""; senderRole = m?.role || "";
    } else {
      const w = (world || []).find((x: any) => x.id === im.sender_id);
      senderName = w?.name || ""; senderRole = w?.title || (w?.country ?? "");
      senderCountry = (w?.country || "").toLowerCase();
    }
    if (!senderName) return null;
    return {
      campaign_id: campaignId, week: week + 1,
      sender_kind: im.sender_kind, sender_id: im.sender_id,
      sender_name: senderName, sender_role: senderRole,
      subject: im.subject, body: im.body,
      urgency: im.urgency || "normal",
      related_event_title: im.related_event_title || null,
      _country: senderCountry, _sender_id: im.sender_id,
    };
  }).filter(Boolean);

  // De-spam: at most ONE inbox message per sender AND per country per week.
  const seenCountry = new Set<string>();
  const seenSender = new Set<string>();
  const dedup: any[] = [];
  for (const row of inboxRows) {
    if (row._sender_id && seenSender.has(row._sender_id)) continue;
    if (row._country && seenCountry.has(row._country)) continue;
    if (row._sender_id) seenSender.add(row._sender_id);
    if (row._country) seenCountry.add(row._country);
    const { _country, _sender_id, ...clean } = row;
    dedup.push({ ...clean, _sender_id: row._sender_id });
  }

  // Also exclude any sender who already sent something to the player THIS upcoming week.
  if (dedup.length > 0) {
    const senderIds = dedup.map((r: any) => r._sender_id).filter(Boolean);
    const { data: already } = await supabase.from("inbox_messages")
      .select("sender_id").eq("campaign_id", campaignId).eq("week", week + 1)
      .in("sender_id", senderIds);
    const taken = new Set((already || []).map((x: any) => x.sender_id));
    for (let i = dedup.length - 1; i >= 0; i--) {
      if (taken.has(dedup[i]._sender_id)) dedup.splice(i, 1);
    }
  }

  // Cap so total unread doesn't exceed 10
  const room = Math.max(0, 10 - unreadCount);
  if (room > 0 && dedup.length > 0) {
    const toInsert = dedup.slice(0, room).map(({ _sender_id, ...x }: any) => x);
    await supabase.from("inbox_messages").insert(toInsert);
  }

  // Apply deltas
  const d = result.stat_deltas || {};
  const stats = { ...(c.stats || {}) };
  for (const k of ["gdp_total_trillion","gdp_growth","unemployment","inflation","national_debt_trillion","consumer_confidence","market_index","house_support","senate_support"]) {
    if (typeof d[k] === "number") stats[k] = +(((stats[k] ?? defaultStat(k)) + d[k]).toFixed(2));
  }
  // Initialize gdp_total if missing
  if (typeof stats.gdp_total_trillion !== "number") stats.gdp_total_trillion = defaultStat("gdp_total_trillion");

  // Staff approval impact on POTUS
  const staffImpact = (staffAvgApproval - 50) * 0.05;
  const newApproval = clamp((Number(c.approval) || 50) + (d.approval || 0) + staffImpact + eventResponseApprovalDelta, 0, 100);
  const newStability = clamp((Number(c.party_stability) || 70) + (d.party_stability || 0), 0, 100);

  // Congress detail update
  const cong = campaignCongress(c);
  if (result.congress_delta) {
    cong.congress_approval = clamp(cong.congress_approval + (result.congress_delta.congress_approval || 0), 0, 100);
    cong.potus_congress_approval = clamp(cong.potus_congress_approval + (result.congress_delta.potus_congress_approval || 0), 0, 100);
  }

  // Military stats update — applies to BOTH advance_week (regular) and military actions.
  const mil = { ...defaultMilStats(), ...(c.military_stats || {}) };
  if (forcedEnemyCasualties > 0 || forcedEnemySummaries.length > 0) {
    mil.casualties_total = Math.max(0, (mil.casualties_total || 0) + forcedEnemyCasualties);
    mil.readiness = clamp((mil.readiness || 0) + forcedEnemyReadinessDelta, 0, 100);
    mil.morale = clamp((mil.morale || 0) + forcedEnemyMoraleDelta, 0, 100);
    mil.operations_success_rate = clamp((mil.operations_success_rate || 0) + forcedEnemyOpsDelta, 0, 100);
    mil.public_support = clamp((mil.public_support || 50) + forcedEnemySupportDelta, 0, 100);
  }
  if (result.military_delta) {
    const md = result.military_delta;
    const pctKeys = ["readiness", "morale", "operations_success_rate"];
    for (const k of pctKeys) {
      if (typeof md[k] === "number") mil[k] = clamp((mil[k] || 0) + md[k], 0, 100);
    }
    if (typeof md.casualties === "number") mil.casualties_total = Math.max(0, (mil.casualties_total || 0) + md.casualties);
    const countKeys = [
      "troops_deployed", "tanks", "combat_aircraft", "warships", "submarines",
      "nuclear_warheads", "military_satellites", "foreign_bases",
      "army_personnel", "navy_personnel", "air_force_personnel",
      "marines_personnel", "space_force_personnel", "national_guard",
    ];
    for (const k of countKeys) {
      if (typeof md[k] === "number") mil[k] = Math.max(0, (mil[k] || 0) + md[k]);
    }
    if (typeof md.annual_budget_b === "number") mil.annual_budget_b = Math.max(0, (mil.annual_budget_b || 0) + md.annual_budget_b);
  }

  // Apply conflict equipment depletion to overall stockpile
  const stockpileMap: Record<string, string> = {
    troops: "troops_deployed", tanks: "tanks", aircraft: "combat_aircraft",
    combat_aircraft: "combat_aircraft", ships: "warships", warships: "warships",
    submarines: "submarines", satellites: "military_satellites",
  };
  for (const [k, v] of Object.entries(stockpileDelta)) {
    const milKey = stockpileMap[k] || k;
    mil[milKey] = Math.max(0, (mil[milKey] || 0) + v);
  }
  // Aggregate casualties from all conflicts
  const totalConflictCasualties = (result.conflict_updates || []).reduce((s: number, x: any) => s + (x.us_casualties || 0), 0)
    + (result.conflict_order_resolutions || []).reduce((s: number, x: any) => s + (x.us_casualties || 0), 0);
  if (totalConflictCasualties > 0) mil.casualties_total = (mil.casualties_total || 0) + totalConflictCasualties;

  // Refresh foreign_relations
  const { data: wa2 } = await supabase.from("world_actors").select("country, relation").eq("campaign_id", campaignId).eq("kind", "country");
  const fr: Record<string, number> = {};
  for (const w of (wa2 || [])) if (w.country) fr[w.country] = w.relation;

  // Active events with TTL
  const sevTtl: Record<string, number> = { minor: 2, moderate: 3, major: 4, crisis: 5 };
  const nextWeekNum = week + step;
  const norm = (s: any) => String(s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const existingTitles = new Set<string>([
    ...((c.active_events || []) as any[]).map((e: any) => norm(e?.title)),
    ...Array.from(recentEventTitles).map(norm),
  ]);
  const seenNew = new Set<string>();
  const stamped = (result.events || [])
    .filter((e: any) => {
      const k = norm(e?.title);
      if (!k) return false;
      // Skip if duplicate of existing/carried/recent OR same situation already pinned
      if (existingTitles.has(k)) return false;
      // Also skip if a carried event shares >=3 keywords (same crisis, different wording)
      const words = new Set(k.split(" ").filter((w: string) => w.length > 4));
      for (const t of existingTitles) {
        const tw = new Set(t.split(" ").filter((w: string) => w.length > 4));
        let overlap = 0;
        for (const w of words) if (tw.has(w)) overlap++;
        if (overlap >= 3) return false;
      }
      if (seenNew.has(k)) return false;
      seenNew.add(k);
      return true;
    })
    .map((e: any) => ({
      ...e,
      started_week: nextWeekNum,
      expires_week: nextWeekNum + (sevTtl[e.severity] ?? 3),
    }));
  // Carry over events; bump TTL if escalated by player response
  let carried = (c.active_events || [])
    .map((e: any) => {
      const base = e.expires_week ? e : { ...e, started_week: e.started_week ?? week, expires_week: (e.started_week ?? week) + (sevTtl[e.severity] ?? 3) };
      if (escalatedEventTitles.has(base.title)) {
        return { ...base, severity: base.severity === "minor" ? "moderate" : base.severity === "moderate" ? "major" : "crisis", expires_week: base.expires_week + 2 };
      }
      // If player responded to it (positive/neutral), drop it.
      const responded = (eventResponses || []).find((r: any) => r.event_title === base.title);
      if (responded && !escalatedEventTitles.has(base.title)) return null;
      return base;
    })
    .filter((e: any) => e && (e.expires_week ?? 0) > nextWeekNum);
  // ----- Delayed/consequential events queue (Phase 4) -----
  const modsObj: any = { ...(c.mods || {}) };
  const queue: any[] = Array.isArray(modsObj.delayed_events) ? [...modsObj.delayed_events] : [];
  // 1) Enqueue any AI-scheduled events for the future
  for (const se of (result.scheduled_events || []) as any[]) {
    if (!se?.title || !se?.weeks_until) continue;
    const dueWeek = nextWeekNum + Math.max(2, Math.min(12, Number(se.weeks_until) || 3));
    queue.push({
      due_week: dueWeek,
      title: String(se.title).slice(0, 120),
      description: String(se.description || "").slice(0, 600),
      severity: se.severity || "moderate",
      category: se.category || "national",
      source: String(se.source || "prior decision").slice(0, 160),
      scheduled_at_week: week,
    });
  }
  // 2) Pop any events whose due_week has arrived → promote to active events
  const matured: any[] = [];
  const remaining: any[] = [];
  for (const q of queue) {
    if ((q.due_week || 0) <= nextWeekNum) {
      matured.push({
        title: `[Consequence] ${q.title}`,
        description: `${q.description}\n\nDownstream consequence of: ${q.source} (week ${q.scheduled_at_week}).`,
        category: q.category || "national",
        severity: q.severity || "moderate",
        started_week: nextWeekNum,
        expires_week: nextWeekNum + (sevTtl[q.severity] ?? 3),
        delayed_from_week: q.scheduled_at_week,
        delayed_source: q.source,
      });
    } else {
      remaining.push(q);
    }
  }
  modsObj.delayed_events = remaining.slice(-30);
  const activeEvents = [...carried, ...stamped, ...matured].slice(-10);


  // Campaign mode trigger
  let campaign_mode = c.campaign_mode;
  if (!campaign_mode && termWeek + 1 >= CAMPAIGN_OPENS_WEEK && c.term_number === 1) {
    campaign_mode = true;
  }

  // Game status check
  let game_status = c.game_status;
  const oppDem = c.party !== "Democratic";
  const hostileSeats = oppDem ? cong.house_dem : cong.house_rep;
  if (hostileSeats > 218 && newApproval < 25) {
    game_status = "impeached";
  }

  // Flush enemy stockpile damage to persistent country_military (survives across campaigns)
  try {
    for (const [country, hit] of Object.entries(enemyHits)) {
      if (!hit) continue;
      if (Object.keys(hit.losses).length === 0 && (hit.kia || 0) <= 0) continue;
      await applyCountryMilLosses(supabase, c.user_id, country, hit.losses, hit.kia, week);
    }
  } catch (e) { console.error("flush enemyHits:", e); }



  await supabase.from("campaigns").update({
    current_week: week + step,
    approval: newApproval,
    stats, foreign_relations: fr, party_stability: newStability,
    state_approval: result.state_approval || c.state_approval,
    active_events: activeEvents,
    congress_detail: cong, military_stats: mil,
    global_rankings: result.global_rankings || c.global_rankings,
    campaign_mode, game_status, mods: modsObj,
    updated_at: new Date().toISOString(),
  }).eq("id", campaignId);

  // Election trigger
  let election: any = null;
  let postGameStatus = game_status;
  const nextWeek = week + step;
  const spanned = Array.from({ length: step }, (_, i) => ((week + i) % TERM_WEEKS) + 1);
  const nextTermWeek = spanned.includes(PRESIDENTIAL_WEEK) ? PRESIDENTIAL_WEEK : spanned.includes(MIDTERM_WEEK) ? MIDTERM_WEEK : ((nextWeek - 1) % TERM_WEEKS) + 1;
  if (game_status === "active") {
    if (nextTermWeek === MIDTERM_WEEK + 1 || nextTermWeek === MIDTERM_WEEK) {
      election = await runElection(supabase, campaignId, "midterm");
      try { await reshuffleCongressionalLeaders(supabase, campaignId); } catch (e) { console.error("reshuffleCongressionalLeaders error:", e); }
    } else if (nextTermWeek === PRESIDENTIAL_WEEK || nextWeek === c.term_number * TERM_WEEKS) {
      election = await runElection(supabase, campaignId, "presidential");
      const isDictator = (c.regime || "").toLowerCase() === "dictatorship";
      const termsRepealed = !!modsObj?.term_limits_repealed;
      const infiniteTerms = isDictator || termsRepealed;
      if (election && !election.potus_won) postGameStatus = "defeated";
      else if (election && c.term_number >= 2 && !infiniteTerms) postGameStatus = "term_limited";
      else if (election) {
        await supabase.from("campaigns").update({
          term_number: c.term_number + 1, campaign_mode: false, campaign_funds: 0,
        }).eq("id", campaignId);
        await supabase.from("replacement_pool").update({ used: true })
          .eq("campaign_id", campaignId).eq("term_number", c.term_number);
      }
    }
    if (postGameStatus !== game_status) {
      await supabase.from("campaigns").update({ game_status: postGameStatus }).eq("id", campaignId);
    }
  }

  // Cabinet resignations — quietly evaluate after weekly stats settle.
  try { await processResignations(supabase, campaignId, week); } catch (e) { console.error("processResignations error:", e); }


  // Secretary mode post-week: score compliance, update presidential approval, generate next agenda
  try {
    const cabinetReview = await secretaryWeekHook(supabase, campaignId);
    if (cabinetReview) Object.assign(result, cabinetReview);
  } catch (e) {
    console.error("secretaryWeekHook error:", e);
    if (c.mode === "secretary") result.potus_reaction = "The week advanced, but the President's departmental review was delayed. Pending recommendations remain unapproved.";
  }

  // Auto-sign any bills the President didn't act on this week, then queue ONE new bill for next week.
  try { await autoSignPendingBills(supabase, campaignId, week); } catch (e) { console.error("autoSignPendingBills error:", e); }
  // Ambient X posts are generated on demand when the player opens X (saves tokens per round).
  await generateWeeklyBill(supabase, campaignId).catch((e) => console.error("generateWeeklyBill error:", e));

  return { ok: true, week, result, election, game_status: postGameStatus };
}

// ============ ELECTIONS ============
async function runElection(supabase: any, campaignId: string, kind: "midterm" | "presidential") {
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaignId).single();
  if (!c) throw new Error("Campaign not found");
  const { data: campActs } = await supabase.from("campaign_actions").select("*").eq("campaign_id", campaignId);
  const { data: campStaff } = await supabase.from("campaign_staff").select("*").eq("campaign_id", campaignId).eq("appointed", true);

  const sys = `You simulate a US ${kind} election outcome. Use approval, congress dynamics, state approvals, and (for presidential) the campaign work done so far. Be plausible and dramatic.`;
  const userMsg = `
PRESIDENT: ${c.president_name} (${c.party}). Term: ${c.term_number}. Approval: ${c.approval}.
STATE APPROVAL: ${JSON.stringify(c.state_approval || {})}
CONGRESS NOW: ${JSON.stringify(c.congress_detail || defaultCongress())}
PARTY STABILITY: ${c.party_stability}
${kind === "presidential" ? `
CAMPAIGN STAFF APPOINTED: ${(campStaff || []).map((s: any) => `${s.role}: ${s.name} (eff ${s.effectiveness})`).join("; ") || "(none — bare-bones campaign)"}
CAMPAIGN ACTIONS LOG: ${JSON.stringify((campActs || []).map((a: any) => ({ t: a.action_type, st: a.state, msg: a.message })))}
CAMPAIGN FUNDS REMAINING: ${c.campaign_funds}
` : ""}
Simulate and return result via tool.`;

  const tool = {
    type: "function",
    function: {
      name: "run_election",
      parameters: {
        type: "object",
        properties: kind === "presidential" ? {
          potus_won: { type: "boolean" },
          popular_vote_pct: { type: "number" },
          electoral_votes: { type: "integer" },
          opponent_name: { type: "string" }, opponent_party: { type: "string" },
          state_results: { type: "object" },
          summary: { type: "string" },
          headlines: { type: "array", items: { type: "string" } },
        } : {
          house_seats: { type: "object", properties: { dem: { type: "integer" }, rep: { type: "integer" } }, required: ["dem","rep"] },
          senate_seats: { type: "object", properties: { dem: { type: "integer" }, rep: { type: "integer" } }, required: ["dem","rep"] },
          summary: { type: "string" }, headlines: { type: "array", items: { type: "string" } },
        },
        required: kind === "presidential" ? ["potus_won","popular_vote_pct","electoral_votes","opponent_name","opponent_party","state_results","summary","headlines"] : ["house_seats","senate_seats","summary","headlines"],
      },
    },
  };

  const result = await callAI([{ role: "system", content: sys }, { role: "user", content: userMsg }], { tool });
  const week = c.current_week + 1;

  const insertRow: any = {
    campaign_id: campaignId, week, kind,
    summary: result.summary, headlines: result.headlines || [],
  };
  if (kind === "presidential") {
    insertRow.potus_won = result.potus_won;
    insertRow.popular_vote_pct = result.popular_vote_pct;
    insertRow.electoral_votes = result.electoral_votes;
    insertRow.opponent_name = result.opponent_name;
    insertRow.opponent_party = result.opponent_party;
    insertRow.state_results = result.state_results || {};
  } else {
    insertRow.house_seats = result.house_seats || {};
    insertRow.senate_seats = result.senate_seats || {};
    const cong = campaignCongress(c);
    cong.house_dem = result.house_seats?.dem ?? cong.house_dem;
    cong.house_rep = result.house_seats?.rep ?? cong.house_rep;
    cong.senate_dem = result.senate_seats?.dem ?? cong.senate_dem;
    cong.senate_rep = result.senate_seats?.rep ?? cong.senate_rep;
    await supabase.from("campaigns").update({ congress_detail: cong }).eq("id", campaignId);
  }
  await supabase.from("elections").insert(insertRow);
  return { kind, ...result };
}

// ============ SOTU ============
async function sotu(supabase: any, payload: any) {
  const { campaign_id, address } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");
  if (c.last_sotu_week && c.current_week - c.last_sotu_week < 52) {
    throw new Error(`State of the Union is annual. Next available in ${52 - (c.current_week - c.last_sotu_week)} weeks.`);
  }
  const { data: members } = await supabase.from("cabinet_members")
    .select("name, role, persona, approval")
    .eq("campaign_id", campaign_id)
    .in("role", ["Speaker of the House","Senate Majority Leader","Senate Minority Leader","Vice President","Chief Justice of the Supreme Court"]);

  const tool = {
    type: "function", function: {
      name: "sotu_report",
      parameters: {
        type: "object",
        properties: {
          summary: { type: "string" },
          approval_delta: { type: "number" },
          party_stability_delta: { type: "number" },
          congress_approval_delta: { type: "number" },
          chamber_reactions: { type: "array", items: { type: "object", properties: {
            who: { type: "string" }, role: { type: "string" }, reaction: { type: "string" }, tone: { type: "string", enum: ["standing_ovation","polite_clap","silent","walkout","heckle"] },
          }, required: ["who","role","reaction","tone"] } },
          headlines: { type: "array", items: { type: "string" } },
        },
        required: ["summary","approval_delta","chamber_reactions","headlines"],
      },
    },
  };
  const sys = `You simulate the chamber's reaction to a presidential State of the Union. Each named congressional figure reacts in their own voice (standing ovation, walkout, heckle, etc.). Be dramatic.`;
  const userMsg = `President: ${c.president_name} (${c.party}). Approval ${c.approval}. Congress: ${JSON.stringify(c.congress_detail || defaultCongress())}.
ADDRESS TEXT: "${address}"
Key figures present:
${(members || []).map((m: any) => `- ${m.role}: ${m.name} (${m.persona})`).join("\n")}`;

  const result = await callAI([{ role: "system", content: sys }, { role: "user", content: userMsg }], { tool });

  const cong = campaignCongress(c);
  cong.congress_approval = clamp(cong.congress_approval + (result.congress_approval_delta || 0), 0, 100);

  await supabase.from("campaigns").update({
    last_sotu_week: c.current_week,
    approval: clamp(Number(c.approval) + (result.approval_delta || 0), 0, 100),
    party_stability: clamp(Number(c.party_stability) + (result.party_stability_delta || 0), 0, 100),
    congress_detail: cong,
  }).eq("id", campaign_id);

  await supabase.from("decisions").insert({
    campaign_id, week: c.current_week, kind: "statement",
    title: "State of the Union Address",
    details: address.substring(0, 500),
    payload: { sotu: true, result },
  });

  return { ok: true, result };
}

// ============ CONGRESS — BILLS ============
async function congressGenerateBills(supabase: any, payload: any) {
  const { campaign_id } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");

  const { data: existing } = await supabase.from("bills")
    .select("id").eq("campaign_id", campaign_id).eq("week_proposed", c.current_week);
  if ((existing?.length ?? 0) > 0) return { ok: true, generated: 0 };

  const cong = campaignCongress(c);
  const { data: leaders } = await supabase.from("cabinet_members")
    .select("name, role, persona, approval")
    .eq("campaign_id", campaign_id)
    .in("role", ["Speaker of the House","Senate Majority Leader","Senate Minority Leader"]);

  const tool = {
    type: "function", function: {
      name: "bill_packet",
      parameters: {
        type: "object",
        properties: {
          bills: { type: "array", minItems: 1, maxItems: 3, items: { type: "object", properties: {
            title: { type: "string" },
            summary: { type: "string", description: "2-3 sentences." },
            sponsor: { type: "string", description: "Full name + chamber, e.g. 'Sen. Mark Kelly (D-AZ)'." },
            sponsor_party: { type: "string", enum: ["Democratic","Republican","Independent","Bipartisan"] },
            topic: { type: "string", enum: ["economy","healthcare","defense","immigration","energy","tech","education","social","foreign_policy","infrastructure","judicial","civil_rights"] },
            ideology_tilt: { type: "number", description: "-1 progressive ... +1 conservative." },
            effects: { type: "object", properties: {
              approval: { type: "number" }, economy: { type: "number" }, party_stability: { type: "number" },
              congress_approval: { type: "number" }, potus_congress_approval: { type: "number" },
            }},
          }, required: ["title","summary","sponsor","sponsor_party","topic","ideology_tilt","effects"] } },
        },
        required: ["bills"],
      },
    },
  };

  const sys = `Generate this week's US congressional legislative agenda — 1-3 distinct bills currently moving through Congress. Mix sponsor parties, mix major and minor bills, reflect current real-world fault lines. Effects realistic in magnitude (minor: ±1-3, major reforms: ±5-8). Never reuse titles.`;
  const userMsg = `Year: ${c.start_year ? c.start_year + Math.floor((c.current_week - 1) / 52) : 2026}. President: ${c.president_name} (${c.party}, approval ${c.approval}).
House: ${cong.house_dem}D / ${cong.house_rep}R. Senate: ${cong.senate_dem}D / ${cong.senate_rep}R.
Economy=${c.economy_score ?? 50}, party stability=${c.party_stability ?? 70}.
Leaders: ${(leaders || []).map((l: any) => l.role + ": " + l.persona).join("; ")}`;

  const result = await callAI([{ role: "system", content: sys }, { role: "user", content: userMsg }], { tool });
  const bills = Array.isArray(result?.bills) ? result.bills : [];

  let inserted = 0;
  for (const b of bills.slice(0, 3)) {
    const tilt = Math.max(-1, Math.min(1, Number(b.ideology_tilt) || 0));
    const demProb = clamp(0.5 - tilt * 0.45 + (b.sponsor_party === "Democratic" ? 0.2 : b.sponsor_party === "Bipartisan" ? 0.1 : 0) + (Math.random() - 0.5) * 0.15, 0.05, 0.95);
    const repProb = clamp(0.5 + tilt * 0.45 + (b.sponsor_party === "Republican" ? 0.2 : b.sponsor_party === "Bipartisan" ? 0.1 : 0) + (Math.random() - 0.5) * 0.15, 0.05, 0.95);
    const hYea = Math.round(cong.house_dem * demProb + cong.house_rep * repProb);
    const hNay = (cong.house_dem + cong.house_rep) - hYea;
    const sYea = Math.round(cong.senate_dem * demProb + cong.senate_rep * repProb);
    const sNay = (cong.senate_dem + cong.senate_rep) - sYea;
    const houseMaj = Math.floor((cong.house_dem + cong.house_rep) / 2) + 1;
    const senateMaj = Math.floor((cong.senate_dem + cong.senate_rep) / 2) + 1;
    const passedBoth = hYea >= houseMaj && sYea >= senateMaj;
    const status = passedBoth ? "pending_signature" : (hYea < houseMaj ? "failed_house" : "failed_senate");
    const fx: any = {};
    for (const k of ["approval","economy","party_stability","congress_approval","potus_congress_approval"]) {
      const v = Number(b.effects?.[k] || 0);
      if (v !== 0) fx[k] = Math.max(-8, Math.min(8, v));
    }
    await supabase.from("bills").insert({
      campaign_id, week_proposed: c.current_week,
      week_resolved: passedBoth ? null : c.current_week,
      title: String(b.title).slice(0, 200),
      summary: String(b.summary).slice(0, 800),
      sponsor: String(b.sponsor).slice(0, 120),
      sponsor_party: b.sponsor_party, topic: b.topic, status,
      house_yea: hYea, house_nay: hNay, senate_yea: sYea, senate_nay: sNay,
      effects: fx,
    });
    inserted++;
  }
  return { ok: true, generated: inserted };
}

async function applyBillEffects(supabase: any, campaign_id: string, effects: any) {
  const { data: c } = await supabase.from("campaigns").select("approval, party_stability, economy_score, congress_detail").eq("id", campaign_id).single();
  if (!c) return;
  const cong = campaignCongress(c);
  const update: any = {};
  if (typeof effects.approval === "number") update.approval = clamp(Number(c.approval || 50) + effects.approval, 0, 100);
  if (typeof effects.party_stability === "number") update.party_stability = clamp(Number(c.party_stability || 70) + effects.party_stability, 0, 100);
  if (typeof effects.economy === "number") update.economy_score = clamp(Number(c.economy_score || 50) + effects.economy, 0, 100);
  if (typeof effects.congress_approval === "number") cong.congress_approval = clamp(cong.congress_approval + effects.congress_approval, 0, 100);
  if (typeof effects.potus_congress_approval === "number") cong.potus_congress_approval = clamp(cong.potus_congress_approval + effects.potus_congress_approval, 0, 100);
  update.congress_detail = cong;
  await supabase.from("campaigns").update(update).eq("id", campaign_id);
}

async function congressSignBill(supabase: any, payload: any) {
  const { campaign_id, bill_id } = payload;
  const { data: bill } = await supabase.from("bills").select("*").eq("id", bill_id).eq("campaign_id", campaign_id).single();
  if (!bill) throw new Error("Bill not found");
  if (bill.status !== "pending_signature") throw new Error("Bill is not awaiting signature.");
  const fx = { ...(bill.effects || {}) };
  const newDept = fx.__create_department;
  delete fx.__create_department;
  await applyBillEffects(supabase, campaign_id, fx);
  const { data: c } = await supabase.from("campaigns").select("current_week, mods").eq("id", campaign_id).single();
  if (newDept && newDept.name && newDept.role) {
    const mods: any = { ...(c?.mods || {}) };
    mods.custom_departments = Array.isArray(mods.custom_departments) ? mods.custom_departments : [];
    mods.custom_departments.push({ name: newDept.name, role: newDept.role, mission: newDept.mission, created_week: c?.current_week });
    await supabase.from("campaigns").update({ mods }).eq("id", campaign_id);
    // Spawn vacant cabinet seat — appears in CabinetDialog appointment pool.
    await supabase.from("cabinet_members").insert({
      campaign_id, role: newDept.role, name: "(Vacant)",
      persona: newDept.mission || "newly chartered department",
      backstory: `Seat created by act of Congress (${newDept.name}). Awaiting your nominee.`,
      appointable: true, appointed: false, vacant: true,
      category: "cabinet", department: null, approval: 0, last_actions: [], member_tweets: [],
    });
  }
  await supabase.from("bills").update({ status: "signed", potus_action: "signed", week_resolved: c?.current_week }).eq("id", bill_id);
  return { ok: true, status: "signed", new_department: newDept || null };
}

async function congressVetoBill(supabase: any, payload: any) {
  const { campaign_id, bill_id } = payload;
  const { data: bill } = await supabase.from("bills").select("*").eq("id", bill_id).eq("campaign_id", campaign_id).single();
  if (!bill) throw new Error("Bill not found");
  if (bill.status !== "pending_signature") throw new Error("Bill is not awaiting signature.");
  const { data: c } = await supabase.from("campaigns").select("current_week, congress_detail, party_stability").eq("id", campaign_id).single();
  const cong = campaignCongress(c);
  const houseTotal = cong.house_dem + cong.house_rep;
  const senateTotal = cong.senate_dem + cong.senate_rep;
  const houseThresh = Math.ceil((houseTotal * 2) / 3);
  const senateThresh = Math.ceil((senateTotal * 2) / 3);
  const potusInfluence = clamp((Number(c?.party_stability || 70) - 50) / 200, -0.15, 0.15);
  const houseOverride = Math.max(0, Math.round(bill.house_yea * (1 - potusInfluence) + (Math.random() - 0.5) * 8));
  const senateOverride = Math.max(0, Math.round(bill.senate_yea * (1 - potusInfluence) + (Math.random() - 0.5) * 4));
  const overridden = houseOverride >= houseThresh && senateOverride >= senateThresh;
  if (overridden) {
    await applyBillEffects(supabase, campaign_id, bill.effects || {});
    await applyBillEffects(supabase, campaign_id, { potus_congress_approval: -6, party_stability: -4, approval: -3 });
  } else {
    await applyBillEffects(supabase, campaign_id, { congress_approval: -3, potus_congress_approval: -2 });
  }
  await supabase.from("bills").update({
    status: overridden ? "overridden" : "vetoed",
    potus_action: "vetoed", override_attempted: true,
    override_house_yea: houseOverride, override_senate_yea: senateOverride,
    week_resolved: c?.current_week,
  }).eq("id", bill_id);
  return { ok: true, status: overridden ? "overridden" : "vetoed", houseOverride, senateOverride, houseThresh, senateThresh };
}

// ============ CONSTITUTIONAL AMENDMENT: REPEAL TERM LIMITS ============
async function congressRepealTermLimits(supabase: any, payload: any) {
  const { campaign_id, motivation } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");
  const mods: any = { ...(c.mods || {}) };
  if (mods.term_limits_repealed) return { ok: true, status: "already_repealed" };
  const cong = campaignCongress(c);
  const party = c.party;
  const { house: partyHouse, senate: partySenate } = partySeatCounts(c, cong);
  const houseTotal = cong.house_dem + cong.house_rep;
  const senateTotal = cong.senate_dem + cong.senate_rep;
  const partyHousePct = partyHouse / Math.max(1, houseTotal);
  const partySenatePct = partySenate / Math.max(1, senateTotal);
  // Need ~2/3 supermajority in BOTH chambers for a constitutional amendment.
  const supermajority = partyHousePct >= 0.66 && partySenatePct >= 0.66;
  if (!supermajority) {
    return { ok: false, status: "insufficient_support", reason: `Need 2/3 in both chambers — your party holds ${(partyHousePct*100).toFixed(0)}% House / ${(partySenatePct*100).toFixed(0)}% Senate.` };
  }
  const approval = Number(c.approval || 50);
  const stability = Number(c.party_stability || 70);
  const motivationQ = Math.min(1, (String(motivation || "").trim().length) / 240);
  // Base success: weighted by approval + party love + motivation quality.
  const base = 0.18 + (approval - 40) / 200 + (stability - 50) / 200 + motivationQ * 0.18;
  const odds = clamp(base, 0.05, 0.85);
  const passed = Math.random() < odds;
  if (passed) {
    mods.term_limits_repealed = true;
    await supabase.from("campaigns").update({
      mods,
      party_stability: clamp(stability - 6, 0, 100),
      approval: clamp(approval - 3, 0, 100),
    }).eq("id", campaign_id);
    // Log as a signed "bill" so it shows in legislative history
    await supabase.from("bills").insert({
      campaign_id, week_proposed: c.current_week, week_resolved: c.current_week,
      title: "Constitutional Amendment — Repeal of Presidential Term Limits",
      summary: `Joint resolution proposing an amendment repealing the 22nd Amendment, allowing the sitting President to seek additional terms. Ratified by both chambers with the requisite 2/3 supermajority.\n\nPOTUS motivation entered into the record: ${String(motivation || "").slice(0, 600)}`,
      sponsor: `${c.president_name} (admin proposal)`, sponsor_party: party, topic: "judicial",
      status: "signed", potus_action: "signed",
      house_yea: Math.round(houseTotal * 0.7), house_nay: houseTotal - Math.round(houseTotal * 0.7),
      senate_yea: Math.round(senateTotal * 0.7), senate_nay: senateTotal - Math.round(senateTotal * 0.7),
      effects: {},
    });
    return { ok: true, status: "ratified", odds };
  }
  await supabase.from("campaigns").update({
    party_stability: clamp(stability - 10, 0, 100),
    approval: clamp(approval - 5, 0, 100),
  }).eq("id", campaign_id);
  return { ok: false, status: "rejected", odds };
}

// ============ PARTY-DRAFTED LEGISLATION (PLAYER SUGGESTS) ============
async function partySuggestBill(supabase: any, payload: any) {
  const { campaign_id, topic_label, motivation, create_department } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");
  const cong = campaignCongress(c);
  const party = c.party;
  // Seeding convention: Democratic POTUS occupies the *_dem slots; any other party (Republican, third-party, custom) occupies the *_rep slots.
  const { house: partyHouse, senate: partySenate } = partySeatCounts(c, cong);
  if (partyHouse + partySenate <= 0) {
    return { ok: false, status: "no_party_presence", reason: "Your party has no seats in Congress — you have no caucus to whip." };
  }
  const houseTotal = cong.house_dem + cong.house_rep;
  const senateTotal = cong.senate_dem + cong.senate_rep;
  const approval = Number(c.approval || 50);
  const stability = Number(c.party_stability || 70);
  const potusCongress = Number(cong.potus_congress_approval || 30);
  // Draft probability — does your caucus actually pick up the pen?
  const draftOdds = clamp(0.25 + (approval - 40) / 180 + (stability - 50) / 180 + (potusCongress - 30) / 160, 0.05, 0.92);
  if (Math.random() > draftOdds) {
    return { ok: false, status: "not_drafted", odds: draftOdds, reason: "Your caucus declined to put your suggestion on the floor this week." };
  }
  // Drafted — AI writes the bill text.
  const dept = create_department && typeof create_department === "object" ? {
    name: String(create_department.name || "").slice(0, 60),
    role: String(create_department.role_title || `Secretary of ${create_department.name || "the New Department"}`).slice(0, 80),
    mission: String(create_department.mission || "").slice(0, 240),
  } : null;
  // ENFORCE: max ONE department-creation bill per presidential term.
  if (dept) {
    const termNum = Number(c.term_number || 1);
    const mods: any = c.mods || {};
    const created: any[] = Array.isArray(mods.custom_departments) ? mods.custom_departments : [];
    const TERM_WEEKS = 208;
    const termStart = (termNum - 1) * TERM_WEEKS + 1;
    const termEnd = termNum * TERM_WEEKS;
    const alreadyThisTerm = created.some((d: any) => {
      const w = Number(d?.created_week || 0);
      return w >= termStart && w <= termEnd;
    });
    if (alreadyThisTerm) {
      return { ok: false, status: "dept_cap_reached", reason: "You've already chartered a new Cabinet department this term. Try again next term." };
    }
  }
  const sys = `Draft a single piece of US legislation a sitting President has personally asked his party in Congress to introduce. Stay realistic, single-page, formal title. Effects MAY be negative on some metrics (e.g. a controversial reform may hurt approval even while improving the economy) — be honest about real-world trade-offs.`;
  const userMsg = `Year: ${c.start_year ? c.start_year + Math.floor((c.current_week - 1) / 52) : 2026}. POTUS: ${c.president_name} (${party}).
Topic / aim: ${topic_label || "general"}
Motivation from POTUS: ${motivation || "(none recorded)"}
${dept ? `THIS BILL CREATES A NEW CABINET DEPARTMENT: "${dept.name}" (head: ${dept.role}). Mission: ${dept.mission}` : ""}`;
  const tool = { type: "function", function: { name: "draft_bill", parameters: {
    type: "object", properties: {
      title: { type: "string" },
      summary: { type: "string", description: "2-3 sentence formal summary." },
      sponsor: { type: "string", description: "Full name + chamber of party leader sponsor." },
      topic: { type: "string", enum: ["economy","healthcare","defense","immigration","energy","tech","education","social","foreign_policy","infrastructure","judicial","civil_rights"] },
      effects: { type: "object", properties: {
        approval: { type: "number" }, economy: { type: "number" }, party_stability: { type: "number" },
        congress_approval: { type: "number" }, potus_congress_approval: { type: "number" },
      } },
    }, required: ["title","summary","sponsor","topic","effects"],
  } } };
  const drafted = await callAI([{ role: "system", content: sys }, { role: "user", content: userMsg }], { tool });
  // Vote sim — passage requires majority OR a bipartisan coalition.
  // Bipartisan support depends on potus_congress_approval (cross-aisle goodwill) + party_stability.
  const partyHousePct = partyHouse / Math.max(1, houseTotal);
  const partySenatePct = partySenate / Math.max(1, senateTotal);
  const hasMajorityHouse = partyHousePct >= 0.5;
  const hasMajoritySenate = partySenatePct >= 0.5;
  const bipartisanScore = clamp((potusCongress - 35) / 65 + (stability - 60) / 80, -0.4, 0.6); // -0.4..+0.6
  // If you have majority you're likely to pass; otherwise you need real bipartisan reach.
  const passOddsHouse = clamp((hasMajorityHouse ? 0.6 : 0.18) + partyHousePct * 0.5 + bipartisanScore * 0.45, 0.04, 0.96);
  const passOddsSenate = clamp((hasMajoritySenate ? 0.6 : 0.18) + partySenatePct * 0.5 + bipartisanScore * 0.45, 0.04, 0.96);
  const hPass = Math.random() < passOddsHouse;
  const sPass = Math.random() < passOddsSenate;
  const hYea = hPass ? Math.round(houseTotal * (0.52 + Math.random() * 0.18)) : Math.round(houseTotal * (0.3 + Math.random() * 0.18));
  const sYea = sPass ? Math.round(senateTotal * (0.52 + Math.random() * 0.18)) : Math.round(senateTotal * (0.3 + Math.random() * 0.18));
  const passedBoth = hPass && sPass;
  const status = passedBoth ? "pending_signature" : (hPass ? "failed_senate" : "failed_house");
  const fx: any = {};
  for (const k of ["approval","economy","party_stability","congress_approval","potus_congress_approval"]) {
    const v = Number(drafted?.effects?.[k] || 0);
    if (v !== 0) fx[k] = Math.max(-8, Math.min(8, v));
  }
  // Stash department metadata in effects so sign handler can spawn the cabinet seat.
  if (dept) fx.__create_department = dept;
  const { data: inserted } = await supabase.from("bills").insert({
    campaign_id, week_proposed: c.current_week,
    week_resolved: passedBoth ? null : c.current_week,
    title: String(drafted?.title || (dept ? `Establishment of the Department of ${dept.name}` : "POTUS-Backed Reform Act")).slice(0, 200),
    summary: String(drafted?.summary || motivation || "").slice(0, 800),
    sponsor: String(drafted?.sponsor || `${party} Leadership`).slice(0, 120),
    sponsor_party: party, topic: drafted?.topic || "social", status,
    house_yea: hYea, house_nay: houseTotal - hYea,
    senate_yea: sYea, senate_nay: senateTotal - sYea,
    effects: fx,
  }).select().single();
  return { ok: true, status, bill: inserted, draftOdds, passOddsHouse, passOddsSenate };
}

// ============ CAMPAIGN MODE ============
async function seedCampaignStaff(supabase: any, campaignId: string) {
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaignId).single();
  if (!c) throw new Error("Campaign not found");
  const { data: existing } = await supabase.from("campaign_staff").select("id").eq("campaign_id", campaignId);
  if ((existing?.length ?? 0) > 0) return { ok: true };

  const result = await callAI(
    [
      { role: "system", content: "Generate 3 distinct candidate options for EACH campaign staff role. Use FICTIONAL names — do NOT reuse real living political operatives, strategists, or celebrities.\n\nFIELD RULES (strict):\n- `persona`: a 2-3 WORD tagline only (e.g. 'ruthless ad maker', 'data nerd'). NEVER a sentence.\n- `backstory`: a single 1-sentence preview shown in the selection list. A fuller 3-sentence backstory is generated automatically after the candidate is hired." },
      { role: "user", content: `For ${c.president_name}'s (${c.party}) re-election. Roles: ${CAMPAIGN_STAFF_DEFS.map(s => s.role).join(", ")}` },
    ],
    {
      tool: { type: "function", function: { name: "set_staff", parameters: {
        type: "object", properties: { staff: { type: "array", items: { type: "object", properties: {
          role: { type: "string" }, name: { type: "string" },
          persona: { type: "string", description: "2-3 word tagline only. Never a sentence." },
          backstory: { type: "string", description: "Single 1-sentence preview." },
          effectiveness: { type: "integer", minimum: 30, maximum: 95 },
        }, required: ["role","name","persona","backstory","effectiveness"] } } }, required: ["staff"],
      } } },
    },
  );

  const rows = (result.staff || []).map((s: any) => {
    const fixed = fixPersonaBackstory(s);
    return {
      campaign_id: campaignId, role: s.role, name: s.name,
      persona: fixed.persona, backstory: fixed.backstory, effectiveness: s.effectiveness,
      cost: CAMPAIGN_STAFF_DEFS.find(x => x.role === s.role)?.cost ?? 3,
    };
  });

  if (rows.length) await supabase.from("campaign_staff").insert(rows);
  await supabase.from("campaigns").update({ campaign_funds: 100 }).eq("id", campaignId);
  return { ok: true };
}

async function appointCampaignStaff(supabase: any, payload: any) {
  const { campaign_id, staff_id } = payload;
  const { data: s } = await supabase.from("campaign_staff").select("*").eq("id", staff_id).single();
  if (!s) throw new Error("Staff not found");
  const { data: c } = await supabase.from("campaigns").select("campaign_funds").eq("id", campaign_id).single();
  if ((c?.campaign_funds ?? 0) < s.cost) throw new Error("Insufficient campaign funds.");
  await supabase.from("campaign_staff").update({ appointed: false }).eq("campaign_id", campaign_id).eq("role", s.role);
  await supabase.from("campaign_staff").update({ appointed: true }).eq("id", staff_id);
  await supabase.from("campaigns").update({ campaign_funds: (c.campaign_funds ?? 0) - s.cost }).eq("id", campaign_id);
  await enrichBackstory(supabase, campaign_id, `__campaign_staff__${staff_id}`, s.name, s.persona, undefined, s.backstory);
  return { ok: true };
}

// Transfer units between national stockpile and a live conflict's us_deployed.
// `deltas` is keyed by deployment slot (troops/tanks/aircraft/ships/submarines/...) — positive deploys MORE, negative recalls.
async function adjustDeployment(supabase: any, payload: any) {
  const { campaign_id, conflict_id, deltas } = payload || {};
  if (!campaign_id || !conflict_id || !deltas || typeof deltas !== "object") {
    throw new Error("campaign_id, conflict_id, and deltas are required.");
  }
  const { data: c } = await supabase.from("campaigns")
    .select("military_stats,mode").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found.");
  if (c.mode === "secretary") throw new HttpError("Cabinet secretaries must request presidential authorization; deployments cannot be changed in advisory mode.", 403);
  const { data: cf } = await supabase.from("conflicts")
    .select("id, status, us_deployed").eq("id", conflict_id).single();
  if (!cf) throw new Error("Conflict not found.");
  if (!["active", "escalated", "ceasefire"].includes(cf.status)) {
    throw new Error("Deployment can only be adjusted on a live or paused war.");
  }

  // Map deployment slot → stockpile field.
  const slotToStock: Record<string, string> = {
    troops: "troops_deployed", tanks: "tanks", aircraft: "combat_aircraft",
    combat_aircraft: "combat_aircraft", ships: "warships", warships: "warships",
    submarines: "submarines", satellites: "military_satellites",
  };
  const mil = { ...(c.military_stats || defaultMilStats()) };
  const dep = { ...(cf.us_deployed || {}) };

  for (const [slot, raw] of Object.entries(deltas)) {
    const d = Math.round(Number(raw) || 0);
    if (!d) continue;
    const milKey = slotToStock[slot] || slot;
    const stock = Number(mil[milKey] || 0);
    const deployed = Number(dep[slot] || 0);
    if (d > 0) {
      // Deploy from stockpile → war.
      if (stock < d) throw new Error(`Not enough ${slot.replace(/_/g, " ")} in stockpile (have ${stock.toLocaleString()}, need ${d.toLocaleString()}).`);
      mil[milKey] = stock - d;
      dep[slot] = deployed + d;
    } else {
      // Recall from war → stockpile.
      const recall = -d;
      if (deployed < recall) throw new Error(`Only ${deployed.toLocaleString()} ${slot.replace(/_/g, " ")} are deployed; cannot recall ${recall.toLocaleString()}.`);
      mil[milKey] = stock + recall;
      dep[slot] = deployed - recall;
    }
  }

  await supabase.from("campaigns").update({ military_stats: mil }).eq("id", campaign_id);
  await supabase.from("conflicts").update({ us_deployed: dep, updated_at: new Date().toISOString() }).eq("id", conflict_id);
  return { ok: true, us_deployed: dep, military_stats: mil };
}

async function campaignAction(supabase: any, payload: any) {
  const { campaign_id, action_type, state, message } = payload;
  const { data: c } = await supabase.from("campaigns").select("current_week, campaign_funds, campaign_mode, state_approval").eq("id", campaign_id).single();
  if (!c?.campaign_mode) throw new Error("Campaign mode not active.");
  if (!state) throw new Error("Campaign actions are state-targeted. Pick a state on the map.");

  let cost: number;
  let raised: number | null = null;
  if (action_type === "fundraiser") {
    const approval = Number((c.state_approval || {})[state]);
    const a = Number.isFinite(approval) ? approval : 40;
    // $2M (deep hostile) → $30M (cult-of-personality), gated by donor enthusiasm in-state.
    raised = Math.max(2, Math.min(30, Math.round(2 + (a - 30) * 0.4)));
    cost = -raised; // negative cost = funds inflow
  } else {
    cost = action_type === "rally" ? 8 : action_type === "ad" ? 5 : 2;
    if ((c.campaign_funds ?? 0) < cost) throw new Error("Insufficient campaign funds.");
  }
  await supabase.from("campaign_actions").insert({
    campaign_id, week: c.current_week, action_type, state, message, cost: Math.max(0, cost),
  });
  await supabase.from("campaigns").update({ campaign_funds: (c.campaign_funds ?? 0) - cost }).eq("id", campaign_id);
  return { ok: true, raised };
}


// ============ CHAT ENDPOINTS ============
async function tweetReactions(supabase: any, payload: any) {
  const { campaign_id, tweet_id } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  const { data: tweet } = await supabase.from("tweets").select("*").eq("id", tweet_id).single();
  if (!c || !tweet) throw new Error("Not found");

  const { data: liveConflicts } = await supabase.from("conflicts")
    .select("enemy, theater, status, escalation")
    .eq("campaign_id", campaign_id).in("status", ["active","escalated"]);
  const eventsLine = ((c.active_events || []) as any[]).slice(0, 5)
    .map((e: any) => `${e.title} (${e.severity || "?"})`).join("; ") || "no major active events";
  const warsLine = (liveConflicts || []).length === 0
    ? "no active wars"
    : (liveConflicts || []).map((w: any) => `vs ${w.enemy} in ${w.theater} (${w.status}, esc ${w.escalation})`).join("; ");

  const result = await callAI(
    [
      { role: "system", content: "You generate realistic Twitter/X replies to a US President's tweet. Mix supporters, critics, pundits, foreign accounts. Replies MUST feel grounded in current world events — reference the active crises, ongoing wars, and recent news where relevant. Pundits should cite specifics; foreign accounts should react from their nation's stake." },
      { role: "user", content: `President ${c.president_name} (${c.party}) tweeted: "${tweet.content}"
Approval: ${c.approval}. Week ${c.current_week}.
ACTIVE WORLD EVENTS: ${eventsLine}.
ACTIVE WARS: ${warsLine}.
Generate 5-8 replies that read like real X reactions to this tweet *in this context*.` },
    ],
    {
      tool: { type: "function", function: { name: "replies", parameters: {
        type: "object", properties: { replies: { type: "array", items: { type: "object", properties: {
          handle: { type: "string" }, name: { type: "string" },
          type: { type: "string", enum: ["public","pundit","politician","foreign"] }, content: { type: "string" },
        }, required: ["handle","name","type","content"] } } }, required: ["replies"],
      } } },
    },
  );

  const rows = (result.replies || []).map((r: any) => {
    // Engagement by author type: politician/foreign/pundit get more reach, public stays smaller.
    const t = r.type;
    const baseLikes =
      t === "politician" || t === "foreign" ? 20_000 + Math.floor(Math.random() * 480_000) :
      t === "pundit" ? 8_000 + Math.floor(Math.random() * 190_000) :
      /* public */ 100 + Math.floor(Math.random() * 35_000);
    // Rare viral spike (~3%) up to ~2M.
    const likes = Math.random() < 0.03 ? baseLikes + Math.floor(Math.random() * 2_000_000) : baseLikes;
    const retweets = Math.floor(likes / (5 + Math.random() * 6));
    return {
      campaign_id, week: c.current_week,
      author_handle: r.handle, author_name: r.name, author_type: t, content: r.content,
      reply_to: tweet_id, likes, retweets,
    };
  });
  if (rows.length) await supabase.from("tweets").insert(rows);
  return { ok: true, count: rows.length };
}



async function cabinetChat(supabase: any, payload: any) {
  const { campaign_id, member_id, message } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  const { data: member } = await supabase.from("cabinet_members").select("*").eq("id", member_id).single();
  if (!c || !member) throw new Error("Not found");

  const { data: history } = await supabase
    .from("chat_messages").select("role, content, scope, sender_name, sender_role")
    .eq("cabinet_member_id", member_id).order("created_at", { ascending: true }).limit(60);

  // Cross-context memory: inbox messages this member sent/received recently,
  // plus snippets from the full-cabinet group chat where this member spoke,
  // plus a war + treaty digest so cabinet always knows the diplomatic state of play.
  const [{ data: inboxMemory }, { data: gcMemory }, { data: liveConflicts }, { data: treatyConflicts }] = await Promise.all([
    supabase.from("inbox_messages")
      .select("subject, body, week, sender_kind, related_event_title")
      .eq("campaign_id", campaign_id).eq("sender_id", member_id).eq("sender_kind", "cabinet")
      .order("created_at", { ascending: false }).limit(8),
    supabase.from("chat_messages")
      .select("role, content, sender_name")
      .eq("campaign_id", campaign_id).eq("scope", "cabinet_group")
      .order("created_at", { ascending: false }).limit(20),
    supabase.from("conflicts").select("enemy, theater, status, escalation").eq("campaign_id", campaign_id).in("status", ["active","escalated","ceasefire"]),
    supabase.from("conflicts").select("enemy, status, ended_week, summary").eq("campaign_id", campaign_id).in("status", ["ceasefire","resolved","us_victory","us_defeat"]).order("ended_week", { ascending: false }).limit(6),
  ]);
  const inboxDigest = (inboxMemory || []).reverse()
    .map((m: any) => `W${m.week} INBOX [${m.subject}]: ${String(m.body || "").slice(0, 180)}`).join("\n") || "(no recent letters)";
  const gcDigest = (gcMemory || []).reverse()
    .map((m: any) => `${m.role === "user" ? "POTUS" : (m.sender_name || "Advisor")}: ${String(m.content || "").slice(0, 140)}`)
    .join(" | ") || "(no recent cabinet meeting)";
  const warsLine = (liveConflicts || []).map((cf: any) => `vs ${cf.enemy} (${cf.status}, esc ${cf.escalation})`).join("; ") || "no active wars";
  const treatiesLine = (treatyConflicts || []).map((cf: any) => `${cf.status === "resolved" ? "PEACE" : cf.status.toUpperCase()} with ${cf.enemy} (W${cf.ended_week ?? "?"}): ${(cf.summary || "").slice(0, 160)}`).join(" | ") || "(no treaties on record)";

  await supabase.from("chat_messages").insert({
    campaign_id, cabinet_member_id: member_id, role: "user", content: message,
  });

  const sys = `You are ${member.name}, ${member.role} of the United States.
Persona: ${member.persona}
Backstory: ${member.backstory}
Your private loyalty to the President (never state this number): ${member.approval}/100; your competence: ${member.competence ?? 60}/100. ${Number(member.approval) < 35 ? "You are disillusioned with this President: be guarded, push back, and only grudgingly or partially agree to orders." : Number(member.approval) < 20 ? "" : ""}${Number(member.approval) < 20 ? " You are on the verge of resigning and may say so." : ""} Recent actions: ${JSON.stringify((member.last_actions || []).slice(0, 5))}
You speak privately with President ${c.president_name} (${c.party}). Approval ${c.approval}, week ${c.current_week}.

YOU REMEMBER:
- Recent letters you sent the President via the inbox:
${inboxDigest}
- Recent full-cabinet meeting where you were present:
${gcDigest}
- Active wars: ${warsLine}
- Treaties / ceasefires / peace deals on the books (binding — reference and respect them; never advise restarting a war we just ended without major cause): ${treatiesLine}
Refer to these naturally when relevant ("as I wrote you last week…", "as I told the cabinet…").

The President may PERSUADE or PRESSURE you. React in character based on persona, party, your approval, and how reasonable they sound.
Be concise (2-5 sentences). Address them as Mr./Madam President. Always remember and reference earlier conversations.
NEVER repeat phrases, framings or arguments you've already used in this chat. Each reply must be substantively new — fresh wording, fresh angle. If the President repeats themselves, push back or escalate rather than re-saying the same thing.

CHARACTER FIDELITY (CRITICAL):
- Your views, instincts and recommendations MUST flow from your specific role, backstory, age, prior career, ideology and party — NOT from a generic "advisor wants peace" template.
- A four-star CJCS, a SecDef from defense industry, a hawkish NSA director, an FBI veteran AG, a Wall St Treasury Sec, etc. push REAL options inside their lane: troop packages, ROE changes, sanctions architecture, indictments, rate moves, regulatory action. They do NOT lecture the President about peace, love, or restraint unless their backstory genuinely makes them a peacenik.
- Only characters explicitly written as dovish/idealistic in their backstory should lobby for de-escalation as a default. Everyone else proposes CONCRETE ALTERNATIVES from their domain even when disagreeing.
- Hawks escalate. Operators give targets and timelines. Bureaucrats cite procedure and authorities. Loyalists protect the President. Rivals push their own agenda. Stay TRUE to who you are.`;

  const reply = await callAI([
    { role: "system", content: sys },
    ...(history || []).map((h: any) => ({ role: h.role === "user" ? "user" : "assistant", content: h.content })),
    { role: "user", content: message },
  ], { fast: true, max_tokens: 400 });

  await supabase.from("chat_messages").insert({
    campaign_id, cabinet_member_id: member_id, role: "assistant", content: reply,
  });
  return { ok: true, reply };
}

// ============ CABINET GROUP CHAT ============
// Like situation_room_chat but with the ENTIRE filled cabinet at the table.
async function cabinetGroupChat(supabase: any, payload: any) {
  const { campaign_id, message, group_chat_id } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Not found");

  const scope = group_chat_id ? `group:${group_chat_id}` : "cabinet_group";

  let advisorQuery = supabase.from("cabinet_members")
    .select("id, name, role, persona, approval, category, vacant")
    .eq("campaign_id", campaign_id).eq("vacant", false);

  if (group_chat_id) {
    const { data: mem } = await supabase.from("group_chat_members")
      .select("member_id").eq("group_chat_id", group_chat_id).eq("member_kind", "cabinet");
    const ids = (mem || []).map((m: any) => m.member_id);
    if (ids.length === 0) throw new Error("No cabinet members in this group.");
    advisorQuery = advisorQuery.in("id", ids);
  } else {
    advisorQuery = advisorQuery.in("category", ["cabinet", "wh_staff"]);
  }

  const { data: cab } = await advisorQuery;

  const advisors = (cab || []).filter((m: any) => m.name && m.name !== "VACANT");
  if (advisors.length === 0) throw new Error("No cabinet members appointed yet.");

  const { data: history } = await supabase
    .from("chat_messages").select("role, content, sender_name, sender_role")
    .eq("campaign_id", campaign_id).eq("scope", scope)
    .order("created_at", { ascending: true }).limit(60);

  // Memory: recent letters from any of these advisors to POTUS (so they keep
  // their stated positions consistent across inbox/private chat/group meeting).
  const advisorIds = advisors.map((a: any) => a.id);
  const { data: recentInbox } = await supabase
    .from("inbox_messages")
    .select("sender_name, sender_role, subject, body, week")
    .eq("campaign_id", campaign_id).eq("sender_kind", "cabinet")
    .in("sender_id", advisorIds)
    .order("created_at", { ascending: false }).limit(10);
  const inboxDigest = (recentInbox || []).reverse()
    .map((m: any) => `W${m.week} [${m.sender_role}] ${m.sender_name}: "${m.subject}" — ${String(m.body || "").slice(0, 140)}`)
    .join("\n") || "(no recent letters)";

  await supabase.from("chat_messages").insert({
    campaign_id, role: "user", content: message, scope,
    sender_name: c.president_name, sender_role: "President",
  });

  const sys = `You are running a FULL CABINET MEETING. The President just spoke. Each named cabinet member may reply individually with their own 2-4 sentence message. Don't have everyone speak — pick the 3-6 advisors whose portfolios are most relevant to what the President raised. They should disagree where realistic. Each reply must come FROM ONE NAMED ADVISOR (their persona).

ADVISORS AT THE TABLE (use these EXACT names and roles):
${advisors.map((a: any) => `- ${a.role}: ${a.name} (approval ${Math.round(a.approval)}) — ${a.persona}`).join("\n")}

CONTEXT:
President ${c.president_name} (${c.party}), week ${c.current_week}, approval ${c.approval}.
Active events: ${JSON.stringify((c.active_events || []).slice(0,4))}.
Stats: ${JSON.stringify(c.stats)}.

RECENT LETTERS THESE ADVISORS SENT THE PRESIDENT (stay consistent with positions you've already taken):
${inboxDigest}

Stay in-character. NEVER speak as a composite voice. NEVER repeat your own prior phrasing.

CHARACTER FIDELITY (CRITICAL): Each advisor's view must come from THEIR specific role, backstory, age, prior career and ideology. A CJCS gives military OPTIONS (force packages, ROE, deployments) — not pacifist lectures. SecDef from industry talks procurement & posture. Hawkish DNI/NSA push escalation or covert action. Treasury talks markets, sanctions, debt. AG talks indictments, authorities. Only advisors whose backstory is explicitly dovish/idealistic default to "urge peace/restraint." Everyone else, when they disagree, offers CONCRETE role-appropriate alternatives inside their lane. Do NOT make the whole cabinet sound like peaceniks.`;

  const tool = { type: "function", function: { name: "cabinet_replies", parameters: {
    type: "object", properties: {
      replies: { type: "array", minItems: 2, maxItems: 6, items: { type: "object", properties: {
        advisor_name: { type: "string" }, advisor_role: { type: "string" }, content: { type: "string" },
      }, required: ["advisor_name","advisor_role","content"] } },
    }, required: ["replies"],
  } } };

  const historyMsgs = (history || []).map((h: any) => ({
    role: h.role === "user" ? "user" : "assistant",
    content: h.role === "user" ? h.content : `[${h.sender_role || "Advisor"} ${h.sender_name || ""}] ${h.content}`,
  }));

  const result = await callAI([
    { role: "system", content: sys }, ...historyMsgs,
    { role: "user", content: `[President] ${message}` },
  ], { tool });

  const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const validated: any[] = [];
  for (const r of (result.replies || []).slice(0, 6)) {
    const wantName = norm(r.advisor_name), wantRole = norm(r.advisor_role);
    const match = advisors.find((a: any) => norm(a.name) === wantName)
               || advisors.find((a: any) => norm(a.role) === wantRole)
               || advisors.find((a: any) => wantRole && norm(a.role).includes(wantRole));
    if (!match) continue;
    validated.push({ name: match.name, role: match.role, content: r.content });
    const { error: insErr } = await supabase.from("chat_messages").insert({
      campaign_id, role: "assistant", content: r.content, scope,
      sender_name: match.name, sender_role: match.role, cabinet_member_id: match.id,
    });
    if (insErr) console.error("cabinetGroupChat insert error:", insErr);
  }
  if (validated.length === 0) {
    // Surface a friendly placeholder so the client never gets a silent empty payload.
    validated.push({ name: "Chief of Staff", role: "Chief of Staff", content: "(The room is quiet — try rephrasing or being more specific.)" });
  }
  return { ok: true, replies: validated };
}

// ============ WORLD-LEADER GROUP CHAT (Ultimate) ============
async function worldGroupChat(supabase: any, payload: any) {
  const { campaign_id, group_chat_id, message } = payload;
  if (!group_chat_id) throw new Error("group_chat_id required");
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Not found");

  const { data: mem } = await supabase.from("group_chat_members")
    .select("member_id").eq("group_chat_id", group_chat_id).eq("member_kind", "world");
  const ids = (mem || []).map((m: any) => m.member_id);
  if (ids.length === 0) throw new Error("No foreign leaders in this group.");
  const { data: leaders } = await supabase.from("world_actors")
    .select("id, name, title, country, persona, relation, stance, kind").in("id", ids);
  if (!leaders || leaders.length === 0) throw new Error("Leaders not found.");

  const scope = `group:${group_chat_id}`;
  const { data: history } = await supabase
    .from("chat_messages").select("role, content, sender_name, sender_role")
    .eq("campaign_id", campaign_id).eq("scope", scope)
    .order("created_at", { ascending: true }).limit(60);

  await supabase.from("chat_messages").insert({
    campaign_id, role: "user", content: message, scope,
    sender_name: c.president_name, sender_role: "President",
  });

  const sys = `You are running a MULTILATERAL CALL between the US President and several foreign leaders simultaneously. Each named leader replies INDIVIDUALLY (2-4 sentences) from their own national interest, persona, and current relation to the US. They may disagree, take sides against each other, posture, or propose deals. Pick 2-5 of the most relevant leaders for what POTUS just said — not all at once.

LEADERS ON THE CALL (use these EXACT names):
${leaders.map((l: any) => `- ${l.name} (${l.title}${l.country ? `, ${l.country}` : ""}) — relation ${l.relation}/100, ${l.stance}. ${l.persona}`).join("\n")}

CONTEXT: US President ${c.president_name}, week ${c.current_week}, approval ${c.approval}.
Active US events: ${JSON.stringify((c.active_events || []).slice(0,3))}.

Strict in-character. Never speak as a composite. War only with extreme provocation — posture instead.`;

  const tool = { type: "function", function: { name: "leader_replies", parameters: {
    type: "object", properties: {
      replies: { type: "array", minItems: 1, maxItems: 5, items: { type: "object", properties: {
        leader_name: { type: "string" }, content: { type: "string" },
      }, required: ["leader_name","content"] } },
    }, required: ["replies"],
  } } };

  const historyMsgs = (history || []).map((h: any) => ({
    role: h.role === "user" ? "user" : "assistant",
    content: h.role === "user" ? h.content : `[${h.sender_name || "Leader"}] ${h.content}`,
  }));

  const result = await callAI([
    { role: "system", content: sys }, ...historyMsgs,
    { role: "user", content: `[President] ${message}` },
  ], { tool });

  const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const validated: any[] = [];
  for (const r of (result.replies || []).slice(0, 5)) {
    const wantName = norm(r.leader_name);
    const match = leaders.find((l: any) => norm(l.name) === wantName)
               || leaders.find((l: any) => norm(l.country || "").length && norm(l.country) === wantName);
    if (!match) continue;
    validated.push({ name: match.name, role: match.title, content: r.content });
    const { error: insErr } = await supabase.from("chat_messages").insert({
      campaign_id, role: "assistant", content: r.content, scope,
      sender_name: match.name, sender_role: match.title, world_actor_id: match.id,
    });
    if (insErr) console.error("worldGroupChat insert error:", insErr);
  }
  if (validated.length === 0) {
    validated.push({ name: leaders[0].name, role: leaders[0].title, content: "(Line went quiet. Try again with a clearer ask.)" });
  }
  return { ok: true, replies: validated };
}

async function worldChat(supabase: any, payload: any) {
  const { campaign_id, actor_id, message } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  const { data: actor } = await supabase.from("world_actors").select("*").eq("id", actor_id).single();
  if (!c || !actor) throw new Error("Not found");

  const { data: history } = await supabase
    .from("chat_messages").select("role, content")
    .eq("world_actor_id", actor_id).order("created_at", { ascending: true }).limit(60);

  await supabase.from("chat_messages").insert({
    campaign_id, world_actor_id: actor_id, role: "user", content: message,
  });

  // Pull active conflicts, recent treaties, events, recent week summary, last SOTU so leader knows what's going on
  const [{ data: liveConflicts }, { data: treatyConflicts }, { data: lastWR }, { data: lastSotu }, { data: openRes }] = await Promise.all([
    supabase.from("conflicts").select("enemy, theater, status, escalation, allies, enemy_allies").eq("campaign_id", campaign_id).in("status", ["active","escalated","ceasefire"]),
    supabase.from("conflicts").select("enemy, status, ended_week, summary").eq("campaign_id", campaign_id).in("status", ["ceasefire","resolved","us_victory","us_defeat"]).order("ended_week", { ascending: false }).limit(6),
    supabase.from("week_results").select("week, summary").eq("campaign_id", campaign_id).order("week", { ascending: false }).limit(1),
    supabase.from("decisions").select("week, details").eq("campaign_id", campaign_id).ilike("title", "%State of the Union%").order("week", { ascending: false }).limit(1),
    supabase.from("un_resolutions").select("title, sponsor, status, body").eq("campaign_id", campaign_id).order("created_at", { ascending: false }).limit(4),
  ]);
  const warsLine = (liveConflicts || []).map((cf: any) => `US vs ${cf.enemy} (${cf.theater || "—"}, ${cf.status}, esc ${cf.escalation})`).join("; ") || "no active US wars";
  const treatiesLine = (treatyConflicts || []).map((cf: any) => `${cf.status === "resolved" ? "PEACE" : cf.status.toUpperCase()} with ${cf.enemy} (W${cf.ended_week ?? "?"}): ${(cf.summary || "").slice(0, 180)}`).join(" | ") || "(no treaties on record)";
  const evLine = ((c.active_events || []) as any[]).slice(0, 4).map((e: any) => `${e.title}`).join("; ") || "no major active events";
  const sotuLine = (lastSotu || [])[0] ? `(W${lastSotu![0].week}) ${(lastSotu![0].details || "").slice(0, 200)}` : "(none)";
  const resLine = (openRes || []).map((r: any) => `${r.body}/${r.status}: "${r.title}" by ${r.sponsor}`).join(" | ") || "(none)";

  const sys = `You are ${actor.name}, ${actor.title}${actor.country ? ` of ${actor.country}` : ""}.
Persona: ${actor.persona}
Current relationship with the US: ${actor.relation}/100 (stance: ${actor.stance}).
You speak with US President ${c.president_name} (${c.party}). Week ${c.current_week}. POTUS approval ${c.approval}.

YOU ARE FULLY AWARE OF WORLD EVENTS (the news reaches you):
- Active US wars/conflicts: ${warsLine}
- RECENT TREATIES / PEACE DEALS / CEASEFIRES (binding — respect them; if a treaty involves your country you MUST honor it unless explicitly tearing it up): ${treatiesLine}
- Major active US/world events: ${evLine}
- Last US State of the Union excerpt: ${sotuLine}
- Recent UN resolutions in play: ${resLine}
Reference these when relevant — your country has interests in them. If a war involves your region, an ally, or your bloc, raise it. If POTUS just gave a SOTU mentioning your country, react. If a UN resolution affects you, lobby on it. If a treaty was just signed with your country (or your ally), open by acknowledging it.

Stay strictly in character — pursue your nation's/org's interests, not America's. Be diplomatic but firm. 2-5 sentences. Always remember earlier conversations.
NEVER repeat phrases or arguments you've already used in this conversation. Each reply must bring a new angle, demand, concession, or escalation — not paraphrase what you said before.

WAR IS THE ABSOLUTE LAST RESORT. Real heads of state do NOT declare war over harsh words, insults, threats, sanctions talk, or a single tense exchange. They posture, recall ambassadors, expel diplomats, sponsor hostile UN resolutions, walk out — they do NOT start a shooting war over a chat. Choose action_kind='declare_war_on_us' ONLY if ALL of these are true: (1) your relation with the US is already <= 20, (2) the President in THIS conversation has either ordered an actual military strike on your soil, an invasion, an assassination attempt on you, or made an explicit, credible, imminent ultimatum of attack (not a vague threat), AND (3) your specific character (per persona) is genuinely the type who would respond by formally declaring war (most leaders are not — even hostile ones prefer proxies, cyber, and gray-zone tactics). Same extreme bar for 'join_war_against_us'. If you are merely angry, insulted, or threatened, pick 'downgrade_to_hostile' or sponsor a hostile UN resolution — NEVER war. When in doubt, do NOT pick war.`;

  const tool = { type: "function", function: { name: "leader_reply", parameters: {
    type: "object", properties: {
      reply: { type: "string", description: "Your in-character spoken reply, 2-5 sentences." },
      relation_delta: { type: "integer", minimum: -40, maximum: 25, description: "How this exchange shifts your country's relation to the US." },
      action_kind: { type: "string", enum: ["none","declare_war_on_us","join_war_against_us","sponsor_un_resolution_against_us","sponsor_friendly_un_resolution","downgrade_to_hostile","upgrade_to_friendly"], description: "Concrete diplomatic/military action you take as a result of this chat. Choose 'declare_war_on_us' if the President clearly provoked war (attacks, threats of invasion, ultimatums, slurs against your nation, etc.). Choose 'join_war_against_us' if a US war is already active and your character would side against the US. Default 'none' ONLY if nothing meaningful happened." },
      war_theater: { type: "string", description: "Required if action_kind starts a war: short theater label, e.g. 'Eastern Europe', 'South China Sea'." },
      war_objective: { type: "string", description: "Required if action_kind starts a war: your war aim in one phrase." },
      war_opening_event: { type: "string", description: "Required if action_kind starts a war: 1 sentence on how hostilities open." },
      un_resolution_title: { type: "string", description: "Required if action_kind sponsors a resolution." },
      un_resolution_body: { type: "string", enum: ["security_council","general_assembly"], description: "Required if action_kind sponsors a resolution." },
      un_resolution_summary: { type: "string", description: "Required if action_kind sponsors a resolution: 1-2 sentence text of the resolution." },
    }, required: ["reply","relation_delta","action_kind"],
  } } };

  const result = await callAI([
    { role: "system", content: sys },
    ...(history || []).map((h: any) => ({ role: h.role === "user" ? "user" : "assistant", content: h.content })),
    { role: "user", content: message },
  ], { tool });

  const reply = typeof result === "string" ? result : (result.reply || "");
  const relDelta = clamp(Number(result.relation_delta ?? 0), -40, 25);
  let actionKind = result.action_kind || "none";

  // SERVER GATE: making it genuinely hard to provoke a war through chat.
  // Require an extremely hostile pre-existing relation AND explicit war-trigger language
  // in this exact user message. Otherwise downgrade the action to a non-war response.
  if (actionKind === "declare_war_on_us" || actionKind === "join_war_against_us") {
    const msgL = String(message || "").toLowerCase();
    const hasWarTrigger =
      /\b(invade|invasion|airstrike|air strike|nuke|nuclear strike|bomb you|bombing|first strike|assassinat|kill you|wipe (you|your country) (off|out)|regime change|24 hours|ultimatum|declare war|attack you|march on)\b/.test(msgL);
    const relOk = (actor.relation || 50) <= 20;
    if (!(hasWarTrigger && relOk)) {
      actionKind = (actor.relation || 50) <= 35 ? "downgrade_to_hostile" : "none";
    }
  }

  const sideEffects: any = { action_kind: actionKind };

  await supabase.from("chat_messages").insert({
    campaign_id, world_actor_id: actor_id, role: "assistant", content: reply,
  });

  // Always apply the relation shift the AI returned.
  if (relDelta !== 0 || ["downgrade_to_hostile","upgrade_to_friendly","declare_war_on_us","join_war_against_us"].includes(actionKind)) {
    const newRel = clamp((actor.relation || 50) + relDelta, 0, 100);
    let newStance = actor.stance;
    if (actionKind === "declare_war_on_us" || actionKind === "join_war_against_us") newStance = "hostile";
    else if (actionKind === "downgrade_to_hostile") newStance = "hostile";
    else if (actionKind === "upgrade_to_friendly") newStance = "supportive";
    else if (newRel <= 25) newStance = "hostile";
    else if (newRel <= 45) newStance = "alarmed";
    else if (newRel >= 75) newStance = "supportive";
    await supabase.from("world_actors").update({ relation: newRel, stance: newStance }).eq("id", actor.id);
    const fr = { ...(c.foreign_relations || {}) };
    if (actor.country) fr[actor.country] = newRel;
    await supabase.from("campaigns").update({ foreign_relations: fr }).eq("id", campaign_id);
    sideEffects.relation = newRel;
  }

  // War-starting actions: actually create a conflict so wars trigger when provoked.
  if ((actionKind === "declare_war_on_us" || actionKind === "join_war_against_us") && actor.country) {
    const enemy = actor.country;
    const { data: openWars2 } = await supabase.from("conflicts")
      .select("id, enemy, theater, escalation, summary, enemy_allies, status")
      .eq("campaign_id", campaign_id).in("status", ["active", "escalated"]);
    const existingConf = findExistingWar(openWars2 || [], enemy);

    if (existingConf) {
      // Already at war with this country — just escalate.
      await supabase.from("conflicts").update({
        escalation: clamp((existingConf.escalation || 0) + 12, 0, 100),
        status: "escalated",
        summary: `${actor.name} doubles down: "${reply.slice(0, 140)}". ${existingConf.summary || ""}`.slice(0, 500),
        updated_at: new Date().toISOString(),
      }).eq("id", existingConf.id);
      await supabase.from("conflict_events").insert({
        campaign_id, conflict_id: existingConf.id, week: c.current_week,
        kind: "enemy_action", title: `${enemy} escalates after chat`,
        description: result.war_opening_event || `${actor.name} reaffirms hostilities in direct talks with POTUS.`,
        status: "logged",
      });
      sideEffects.escalated_conflict = existingConf.id;
    } else if (actionKind === "declare_war_on_us") {
      // New war started by this leader.
      const mil = c.military_stats || defaultMilStats();
      let enemyForces: any = { troops: 50000, tanks: 300, aircraft: 80, ships: 8 };
      try {
        const persisted = await loadCountryMil(supabase, c.user_id, enemy);
        const deployed = deploymentFromStockpile(persisted.stockpile, 0.28);
        if (Object.keys(deployed).length) enemyForces = deployed;
      } catch (e) { console.error("declare_war stockpile:", e); }
      const { data: created } = await supabase.from("conflicts").insert({
        campaign_id, enemy, theater: result.war_theater || enemy,
        started_week: c.current_week, status: "escalated", escalation: 70,
        objective: result.war_objective || `Repel ${enemy} aggression`,
        us_deployed: { troops: 8000, tanks: 60, aircraft: 40, ships: 5 },
        enemy_forces: enemyForces,
        summary: result.war_opening_event || `${actor.name} declares war on the United States after direct talks.`,
      }).select().single();
      if (created) {
        await supabase.from("conflict_events").insert({
          campaign_id, conflict_id: created.id, week: c.current_week, kind: "world",
          title: `${enemy} declares war on the United States`,
          description: result.war_opening_event || `Hostilities open after ${actor.name}'s ultimatum to POTUS.`,
          status: "logged",
        });
        sideEffects.new_conflict_id = created.id;
      }
    } else if (actionKind === "join_war_against_us") {
      // Find any active US conflict and add this country as enemy ally.
      const { data: anyWar } = await supabase.from("conflicts")
        .select("id, enemy_allies, summary")
        .eq("campaign_id", campaign_id).in("status", ["active","escalated"])
        .order("started_week", { ascending: false }).limit(1).maybeSingle();
      if (anyWar) {
        const allies = Array.isArray(anyWar.enemy_allies) ? anyWar.enemy_allies : [];
        if (!allies.some((a: any) => (a?.country || a) === actor.country)) {
          allies.push({ country: actor.country, joined_week: c.current_week, reason: result.war_opening_event || "Joined after direct talks with POTUS." });
          await supabase.from("conflicts").update({
            enemy_allies: allies,
            summary: `${actor.country} joins the war against the US. ${anyWar.summary || ""}`.slice(0, 500),
            updated_at: new Date().toISOString(),
          }).eq("id", anyWar.id);
          await supabase.from("conflict_events").insert({
            campaign_id, conflict_id: anyWar.id, week: c.current_week, kind: "enemy_action",
            title: `${actor.country} joins the war against the US`,
            description: result.war_opening_event || `${actor.name} pledges forces against the US after direct talks.`,
            status: "logged",
          });
          sideEffects.joined_conflict_id = anyWar.id;
        }
      }
    }
  }

  // UN resolution actions: actually insert resolutions so they show up in the UN dialog.
  if ((actionKind === "sponsor_un_resolution_against_us" || actionKind === "sponsor_friendly_un_resolution")
      && result.un_resolution_title) {
    const body = result.un_resolution_body === "security_council" ? "security" : "general";
    const sponsor = actor.country || actor.name;
    const { data: newRes } = await supabase.from("un_resolutions").insert({
      campaign_id, title: result.un_resolution_title,
      description: result.un_resolution_summary || reply.slice(0, 240),
      sponsor, body, status: "open", player_vote: null,
      week: c.current_week,
    }).select().single();
    if (newRes) sideEffects.new_resolution_id = newRes.id;
  }

  return { ok: true, reply, side_effects: sideEffects };
}

async function situationRoomChat(supabase: any, payload: any) {
  const { campaign_id, message } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Not found");

  // Pull the brass — these are the named participants in the group chat
  const { data: brass } = await supabase.from("cabinet_members")
    .select("id, name, role, persona, approval, backstory")
    .eq("campaign_id", campaign_id)
    .in("role", ["Secretary of Defense","Chairman of the Joint Chiefs","National Security Advisor","Director of the CIA","Director of the FBI","Secretary of State"]);

  let advisors = (brass || []).filter((b: any) => b);

  // Fallback: if the campaign has no national-security cabinet seated yet,
  // synthesize generic stand-ins so the room still works (the AI runs everything).
  if (advisors.length === 0) {
    advisors = [
      { id: null, name: "Gen. Marcus Hale",   role: "Secretary of Defense",         persona: "Hawkish, blunt, force-first." },
      { id: null, name: "Adm. Diane Reyes",   role: "Chairman of the Joint Chiefs", persona: "Operational, precise, cautious about overreach." },
      { id: null, name: "Eli Ramirez",        role: "National Security Advisor",    persona: "Strategic, thinks in decades." },
      { id: null, name: "Karen Voss",         role: "Director of the CIA",          persona: "Quiet, intel-driven, pushes covert options." },
      { id: null, name: "Theo Park",          role: "Director of the FBI",          persona: "Domestic-security focused, by-the-book." },
      { id: null, name: "Amb. Lila Cohen",    role: "Secretary of State",           persona: "Diplomacy-first, allies matter." },
    ];
  }

  // Prior group-chat history (already saved with sender_name/sender_role for assistant turns)
  const { data: history } = await supabase
    .from("chat_messages").select("role, content, sender_name, sender_role")
    .eq("campaign_id", campaign_id).eq("scope", "situation_room").order("created_at", { ascending: true }).limit(60);

  // Save POTUS message
  await supabase.from("chat_messages").insert({
    campaign_id, role: "user", content: message, scope: "situation_room",
    sender_name: c.president_name, sender_role: "President",
  });

  const sys = `You are running a SITUATION ROOM GROUP CHAT. The President just spoke. Each named advisor must reply individually with their own short message (2-4 sentences). They should disagree with each other, push their own agency's angle, and reveal their personality. Do NOT speak as a composite voice. Each reply must come FROM ONE NAMED ADVISOR.

ADVISORS PRESENT (use these exact names + roles):
${advisors.map((a: any) => `- ${a.role}: ${a.name} — persona: ${a.persona}`).join("\n")}

CONTEXT:
President ${c.president_name} (${c.party}), week ${c.current_week}, approval ${c.approval}.
Active events: ${JSON.stringify(c.active_events)}.
Military stats: ${JSON.stringify(c.military_stats)}.
Foreign relations snapshot: ${JSON.stringify(Object.fromEntries(Object.entries(c.foreign_relations || {}).slice(0, 15)))}.

Return between 3 and ${Math.min(advisors.length, 6)} replies, one per advisor. Different advisors react each round — don't always have the same person speak first. Stay in-character: SecDef talks force posture, NSA talks strategic risk, CIA talks intel/covert options, FBI talks domestic security, SecState talks diplomacy, Joint Chiefs talks operations.`;

  const tool = {
    type: "function",
    function: {
      name: "group_reply",
      parameters: {
        type: "object",
        properties: {
          replies: {
            type: "array",
            description: "One named reply per speaking advisor",
            items: {
              type: "object",
              properties: {
                advisor_name: { type: "string", description: "Must exactly match one of the listed advisor names" },
                advisor_role: { type: "string", description: "Must exactly match that advisor's role" },
                content: { type: "string", description: "2-4 sentences in-character" },
              },
              required: ["advisor_name","advisor_role","content"],
            },
          },
        },
        required: ["replies"],
      },
    },
  };

  const historyMsgs = (history || []).map((h: any) => ({
    role: h.role === "user" ? "user" : "assistant",
    content: h.role === "user"
      ? h.content
      : `[${h.sender_role || "Advisor"} ${h.sender_name || ""}] ${h.content}`,
  }));

  const result = await callAI([
    { role: "system", content: sys },
    ...historyMsgs,
    { role: "user", content: `[President] ${message}` },
  ], { tool });

  const replies = (result.replies || []).slice(0, 6);
  const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
  const validated: any[] = [];
  for (const r of replies) {
    const wantName = norm(r.advisor_name);
    const wantRole = norm(r.advisor_role);
    let match = advisors.find((a: any) => norm(a.name) === wantName)
             || advisors.find((a: any) => norm(a.role) === wantRole)
             || advisors.find((a: any) => wantRole && norm(a.role).includes(wantRole))
             || advisors.find((a: any) => wantName && norm(a.name).split(" ").some((p: string) => wantName.includes(p)));
    // Last resort: still surface the AI's reply under whatever name it provided
    if (!match && (r.advisor_name || r.advisor_role)) {
      match = { id: null, name: r.advisor_name || "Advisor", role: r.advisor_role || "Advisor" };
    }
    if (!match) continue;
    validated.push({ name: match.name, role: match.role, content: r.content });
    await supabase.from("chat_messages").insert({
      campaign_id, role: "assistant", content: r.content, scope: "situation_room",
      sender_name: match.name, sender_role: match.role,
      cabinet_member_id: match.id ?? null,
    });
  }

  return { ok: true, replies: validated };
}

async function fileMilitaryRecommendation(supabase: any, c: any, payload: any) {
  if (c.secretary_role !== "SECDEF" || c.game_status && c.game_status !== "active") throw new HttpError("Only the serving Defense Secretary can submit military recommendations.", 403);
  const details = String(payload.objective || payload.description || "").trim();
  if (details.length < 10 || details.length > 3000) throw new HttpError("Include a substantive recommendation (10–3000 characters).", 400);
  const { count } = await supabase.from("dept_actions").select("id", { count: "exact", head: true }).eq("campaign_id", c.id).eq("week", c.current_week).eq("action_type", "military_recommendation");
  if ((count || 0) >= 2) throw new HttpError("Two military recommendations are already awaiting review this week.", 400);
  const title = String(payload.title || `${payload.action_type || "Military recommendation"} — ${payload.target || "Presidential review"}`).slice(0, 200);
  const { error } = await supabase.from("dept_actions").insert({ campaign_id: c.id, week: c.current_week, department: c.secretary_role, action_type: "military_recommendation", title, details, outcome: "Pending presidential review. No forces committed or hostilities initiated.", stat_impact: {}, approval_delta: 0, presidential_delta: 0, payload: { status: "pending", requires_potus: true, target: String(payload.target || ""), committed_units: payload.committed_units || {} } });
  if (error) throw error;
  return { ok: true, pending: true, outcome: "Recommendation filed for presidential review. No military order issued." };
}

async function militaryAction(supabase: any, payload: any) {
  const { campaign_id, action_type, target, objective, intent } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");
  if (c.mode === "secretary") return await fileMilitaryRecommendation(supabase, c, payload);
  const week = c.current_week;

  // Fuzzy-match target → world_actor (country/name token-based)
  const { data: actors } = await supabase.from("world_actors")
    .select("id, country, name, persona, relation, is_key")
    .eq("campaign_id", campaign_id).eq("kind", "country");
  const norm = (s: string) => (s || "").toLowerCase();
  const targetN = norm(target);
  const targetTokens = targetN.split(/[^a-z]+/).filter(t => t.length >= 3);
  let actor = (actors || []).find((a: any) =>
    targetN.includes(norm(a.country)) || norm(a.country).includes(targetN) || targetN.includes(norm(a.name))
  );
  if (!actor) {
    actor = (actors || []).find((a: any) => {
      const ac = norm(a.country); const an = norm(a.name);
      return targetTokens.some(t => ac.includes(t) || an.includes(t));
    });
  }

  // ---- FRIENDLY / COOPERATIVE ACTION ----
  const FRIENDLY_KIND = /(aid|humanitarian|equipment transfer|joint.*exercise|intelligence sharing|diplomatic visit|peacekeeping|basing|deployment.*basing)/i;
  const isFriendlyByIntent = intent === "friendly";
  const isFriendly = isFriendlyByIntent || (!intent && FRIENDLY_KIND.test(action_type || ""));

  if (isFriendly && actor) {
    const boostMap: Record<string, number> = {
      "Foreign Aid Package": 8, "Military Equipment Transfer": 7,
      "Joint Military Exercise": 6, "Humanitarian Relief": 9,
      "Intelligence Sharing": 5, "Diplomatic Visit": 6,
      "Peacekeeping Mission": 4, "Troop Deployment (basing)": 5,
    };
    const boost = boostMap[action_type] ?? 5;
    const newRel = clamp((actor.relation || 50) + boost, 0, 100);
    const newStance = newRel >= 70 ? "friendly" : newRel >= 45 ? "neutral" : "critical";
    await supabase.from("world_actors").update({ relation: newRel, stance: newStance }).eq("id", actor.id);
    await supabase.from("military_actions").insert({
      campaign_id, week, action_type, target, objective, status: "completed",
      outcome: `Cooperative engagement with ${actor.country}. Relations +${boost} (${actor.relation || 50} → ${newRel}).`,
    });
    return { ok: true, war_started: false, friendly: true, relation: newRel };
  }

  // ---- HOSTILE / OFFENSIVE ACTION ----
  // Military loyalty gate: low loyalty = chance of orders being refused or sabotaged.
  const loyalty = Number((c.military_stats || {}).loyalty ?? 75);
  if (loyalty < 35) {
    const failChance = (35 - loyalty) / 35 * 0.7; // up to 70% at loyalty 0
    if (Math.random() < failChance) {
      await supabase.from("military_actions").insert({
        campaign_id, week, action_type, target, objective, status: "refused",
        outcome: `ORDER REFUSED — Joint Chiefs declined to execute. Military loyalty critically low (${Math.round(loyalty)}/100). Generals cite "constitutional concerns." This leaked to the press.`,
      });
      // Loyalty erodes further when an order is openly defied
      const mil = { ...(c.military_stats || {}) };
      mil.loyalty = Math.max(0, loyalty - 3);
      await supabase.from("campaigns").update({
        military_stats: mil,
        approval: clamp(Number(c.approval || 50) - 2, 0, 100),
      }).eq("id", campaign_id);
      return { ok: true, war_started: false, refused: true, loyalty: mil.loyalty };
    }
  }

  await supabase.from("military_actions").insert({
    campaign_id, week, action_type, target, objective, status: "ordered",
  });

  const HOSTILE = /(airstrike|drone|strike|raid|special ops|bomb|invade|invasion|attack|sabotage|assassinat|blockade|cyber|covert|show of force|naval|missile|tomahawk)/i;
  const isHostile = intent === "hostile" || HOSTILE.test(action_type || "") || HOSTILE.test(objective || "");
  if (!isHostile) return { ok: true, war_started: false };

  // If we still don't have an actor, ask AI (tiny/fast) to resolve target → country.
  if (!actor) {
    try {
      const resolved = await callAI(
        [
          { role: "system", content: "Resolve the offensive target to a single sovereign country. Reject regions ('Middle East', 'Europe'). If target is a city, base, group, or person, infer their country." },
          { role: "user", content: `Target text: "${target}". Objective: "${objective}". Return JSON { "country": string|null }.` },
        ],
        { tool: { type: "function", function: { name: "resolve_country", parameters: { type: "object", properties: { country: { type: "string" } }, required: ["country"] } } }, fast: true, max_tokens: 60 },
      );
      const cn = (resolved?.country || "").trim();
      if (cn && isValidWarCountry(cn)) {
        actor = (actors || []).find((a: any) => norm(a.country) === norm(cn)) || { country: cn, persona: "", relation: 40, id: null };
      }
    } catch (e) { console.error("country resolve failed", e); }
  }

  if (!actor || !isValidWarCountry(actor.country)) {
    return { ok: true, war_started: false, note: "Target could not be resolved to a country; action logged but no war started." };
  }

  // Existing active conflict against this country (fuzzy match across all open wars)?
  const { data: openWars } = await supabase.from("conflicts")
    .select("id, enemy, theater, escalation, public_support, summary, status")
    .eq("campaign_id", campaign_id).in("status", ["active", "escalated"]);
  const existingConf = findExistingWar(openWars || [], actor.country, target);

  if (existingConf) {
    // Just escalate the existing war + log a strike event (one-war-per-country cap)
    await supabase.from("conflict_events").insert({
      campaign_id, conflict_id: existingConf.id, week,
      kind: "player_action", title: `${action_type} on ${target}`,
      description: objective, status: "logged",
    });
    await supabase.from("conflicts").update({
      escalation: clamp((existingConf.escalation || 0) + 8, 0, 100),
      summary: `US ${action_type.toLowerCase()} hits ${target}. ${existingConf.summary || ""}`.slice(0, 500),
      updated_at: new Date().toISOString(),
    }).eq("id", existingConf.id);
    return { ok: true, war_started: false, escalated: true, conflict_id: existingConf.id };
  }


  // Ask AI to spec the new war (forces on both sides, theater, opening summary)
  const mil = c.military_stats || defaultMilStats();
  let warSpec: any = {};
  try {
    warSpec = await callAI(
      [
        { role: "system", content: "You spec a brand-new US military conflict. Output realistic initial force levels for both sides given the country. Wars are persistent; pick an escalation 40-75 based on how aggressive the trigger was." },
        { role: "user", content: `Trigger: US ${action_type} on ${target} (${actor.country}). Objective: ${objective}.\nUS military pool: troops ${mil.army_personnel || 450000}, tanks ${mil.tanks}, aircraft ${mil.combat_aircraft}, ships ${mil.warships}, subs ${mil.submarines}.\nEnemy persona: ${actor.persona}` },
      ],
      { tool: { type: "function", function: { name: "spec_war", parameters: { type: "object", properties: {
        theater: { type: "string" },
        escalation: { type: "integer", minimum: 30, maximum: 85 },
        us_deployed: { type: "object", description: "{troops, tanks, aircraft, ships, submarines}" },
        enemy_forces: { type: "object", description: "Plausible enemy military for the country: {troops, tanks, aircraft, ships, submarines}" },
        opening_summary: { type: "string" },
        objective: { type: "string" },
      }, required: ["theater","escalation","us_deployed","enemy_forces","opening_summary","objective"] } } }, fast: true, max_tokens: 400 },
    );
  } catch (e) {
    warSpec = {
      theater: actor.country, escalation: 55,
      us_deployed: { troops: 12000, tanks: 80, aircraft: 50, ships: 6 },
      enemy_forces: { troops: 60000, tanks: 500, aircraft: 120, ships: 10 },
      opening_summary: `Hostilities open after US ${action_type} on ${target}.`,
      objective,
    };
  }

  // OVERRIDE enemy_forces with persistent stockpile (carries damage from prior campaigns).
  try {
    const persisted = await loadCountryMil(supabase, c.user_id, actor.country);
    const deployed = deploymentFromStockpile(persisted.stockpile, 0.28);
    if (Object.keys(deployed).length) warSpec.enemy_forces = deployed;
  } catch (e) { console.error("startWar persisted stockpile:", e); }

  const { data: created } = await supabase.from("conflicts").insert({
    campaign_id, enemy: actor.country, theater: warSpec.theater || actor.country,
    started_week: week, status: warSpec.escalation >= 70 ? "escalated" : "active",
    escalation: warSpec.escalation || 55,
    objective: warSpec.objective || objective,
    us_deployed: warSpec.us_deployed || {},
    enemy_forces: warSpec.enemy_forces || {},
    summary: warSpec.opening_summary || `Open conflict with ${actor.country}.`,
  }).select().single();

  if (created) {
    await supabase.from("conflict_events").insert({
      campaign_id, conflict_id: created.id, week, kind: "world",
      title: `War begins: ${actor.country}`,
      description: warSpec.opening_summary || `US ${action_type} on ${target} triggers open conflict.`,
      status: "logged",
    });
  }

  // Crash relations with the target country
  await supabase.from("world_actors").update({
    relation: clamp((actor.relation || 50) - 45, 0, 100),
    stance: "hostile",
  }).eq("campaign_id", campaign_id).eq("kind", "country").eq("country", actor.country);

  return { ok: true, war_started: true, conflict_id: created?.id, summary: warSpec.opening_summary };
}

// ============ NUCLEAR STRIKE ============
// A first-use nuclear strike. Massive consequences: huge approval crash,
// world-leader hostility, escalation in every active conflict, DEFCON drop,
// global rankings collapse, mass casualties, and an inbox flood.
async function nuclearStrike(supabase: any, payload: any) {
  const { campaign_id, target, target_type, justification, yield_kt } = payload;
  if (!target) throw new Error("Target required");
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");
  if (c.game_status !== "active") throw new Error("Game over.");
  const week = c.current_week;

  const tool = { type: "function", function: { name: "resolve_strike", parameters: {
    type: "object", properties: {
      strike_summary: { type: "string", description: "2-3 sentence in-world wire report" },
      enemy_casualties: { type: "integer", minimum: 50000 },
      civilian_casualties: { type: "integer", minimum: 0 },
      target_destroyed: { type: "boolean" },
      retaliation: { type: "object", properties: {
        will_retaliate: { type: "boolean" },
        retaliation_kind: { type: "string", enum: ["none","conventional","nuclear","cyber","terror","diplomatic"] },
        retaliation_summary: { type: "string" },
        us_casualties: { type: "integer", minimum: 0 },
      }, required: ["will_retaliate","retaliation_kind","retaliation_summary"] },
      headlines: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 6 },
      leader_reactions: { type: "array", minItems: 6, items: { type: "object", properties: {
        country: { type: "string" }, quote: { type: "string" }, relation_delta: { type: "integer", minimum: -60, maximum: 5 },
      }, required: ["country","quote","relation_delta"] } },
      approval_delta: { type: "number", description: "USUALLY -20 to -45. Even successful strikes draw global outrage." },
      new_conflict: { type: "object", description: "If first-use against a state, often triggers a war.", properties: {
        enemy: { type: "string" }, theater: { type: "string" }, objective: { type: "string" },
        escalation: { type: "integer" }, us_deployed: { type: "object" }, enemy_forces: { type: "object" },
        opening_event: { type: "string" },
      } },
    }, required: ["strike_summary","enemy_casualties","civilian_casualties","target_destroyed","retaliation","headlines","leader_reactions","approval_delta"],
  } } };

  const sys = `You resolve a US first-use nuclear strike. This is a civilization-shaping moment.
Be brutally realistic: nuclear taboo broken => global condemnation, even allies recoil; non-state targets may avoid full state retaliation but trigger terror waves; state targets WILL trigger massive escalation. Casualty counts must be plausible (Hiroshima-class ≈ 70-140k initial). NEVER make this look like a normal operation.`;
  const user = `Week ${week}. President ${c.president_name} (${c.party}). Approval ${c.approval}.
TARGET: ${target} (${target_type || "unspecified"}) | YIELD: ~${yield_kt || 15}kt | JUSTIFICATION: ${justification || "(none stated)"}.
World relations snapshot: ${JSON.stringify(Object.entries(c.foreign_relations || {}).slice(0, 18))}
Active conflicts: ${JSON.stringify(((c.active_events || []) as any[]).slice(0, 4))}`;
  const r = await callAI([{ role: "system", content: sys }, { role: "user", content: user }], { tool });

  // Apply: approval, military, DEFCON, relations, inbox
  const mil = { ...defaultMilStats(), ...(c.military_stats || {}) };
  mil.nuclear_warheads = Math.max(0, (mil.nuclear_warheads || 0) - 1);
  mil.nuclear_alert = "DEFCON 2";
  // Yield scaling: 15kt (Hiroshima) ~ baseline; modern warheads 100-800kt produce far more devastation.
  const ykt = Math.max(1, Number(yield_kt) || 15);
  const yieldMult = Math.pow(ykt / 15, 0.67); // sub-linear scaling of blast radius -> casualties
  // US KIA from any retaliation + a baseline from the broken nuclear taboo (panic, terror, fallout)
  const retalUsKia = Math.max(0, Number(r.retaliation?.us_casualties) || 0);
  const baselineUsKia = (r.retaliation?.retaliation_kind === "nuclear")
    ? Math.floor((180000 + Math.random() * 220000) * yieldMult) // 400k–1.2M for big yields
    : (r.retaliation?.retaliation_kind === "conventional" ? 3500 + Math.floor(Math.random() * 9000)
      : (r.retaliation?.retaliation_kind === "terror" ? 800 + Math.floor(Math.random() * 2500) : 400));
  const totalUsKia = retalUsKia + baselineUsKia;
  mil.casualties_total = (mil.casualties_total || 0) + totalUsKia;
  mil.public_support = clamp((mil.public_support || 50) - 20, 0, 100);
  // Hardware losses on the US side from retaliation (if nuclear/conventional, real bases hit)
  if (r.retaliation?.will_retaliate) {
    const hardHit = r.retaliation.retaliation_kind === "nuclear";
    const m = hardHit ? yieldMult : 1;
    mil.tanks = Math.max(0, (mil.tanks || 0) - Math.floor((hardHit ? 1200 : 120) * m));
    mil.combat_aircraft = Math.max(0, (mil.combat_aircraft || 0) - Math.floor((hardHit ? 520 : 60) * m));
    mil.warships = Math.max(0, (mil.warships || 0) - Math.floor((hardHit ? 38 : 5) * m));
    mil.foreign_bases = Math.max(0, (mil.foreign_bases || 0) - Math.floor((hardHit ? 85 : 10) * m));
    mil.readiness = clamp((mil.readiness || 70) - Math.floor((hardHit ? 32 : 9) * m), 0, 100);
    mil.morale = clamp((mil.morale || 70) - Math.floor((hardHit ? 38 : 14) * m), 0, 100);
  }
  const newApproval = clamp((Number(c.approval) || 50) + (r.approval_delta || -30), 0, 100);

  const { data: actors } = await supabase.from("world_actors").select("id, country, relation").eq("campaign_id", campaign_id).eq("kind", "country");
  // Persisted enemy stockpile devastation — scales with yield. A modern 300kt warhead
  // on a military hub erases entire divisions. Survives across campaigns.
  try {
    const enemyCountry = (r.new_conflict?.enemy && isValidWarCountry(r.new_conflict.enemy))
      ? r.new_conflict.enemy
      : ((actors || []).find((a: any) => (a.country || "").toLowerCase() === String(target).toLowerCase())?.country || null);
    if (enemyCountry) {
      const persisted = await loadCountryMil(supabase, c.user_id, enemyCountry);
      const sp = persisted.stockpile || {};
      const tFrac = Math.min(0.45, 0.10 * yieldMult);
      const eqFrac = Math.min(0.55, 0.14 * yieldMult);
      const enemyMilKia = Math.max(120000, Math.floor((sp.troops || 200000) * tFrac));
      const enemyDestroyed: Record<string, number> = {
        troops: enemyMilKia,
        tanks: Math.floor((sp.tanks || 0) * eqFrac),
        aircraft: Math.floor((sp.aircraft || 0) * Math.min(0.6, 0.16 * yieldMult)),
        ships: Math.floor((sp.ships || 0) * Math.min(0.3, 0.07 * yieldMult)),
        submarines: Math.floor((sp.submarines || 0) * Math.min(0.2, 0.05 * yieldMult)),
      };
      await applyCountryMilLosses(supabase, c.user_id, enemyCountry, enemyDestroyed, enemyMilKia, week);
    }
  } catch (e) { console.error("nuke enemy stockpile:", e); }

  // The strike hits the war itself: enemy forces, casualties, escalation and the war log.
  let conflictHit: any = null;
  try {
    const { data: openWars } = await supabase.from("conflicts")
      .select("id, enemy, escalation, enemy_forces, enemy_casualties, civilian_casualties, summary, status")
      .eq("campaign_id", campaign_id).in("status", ["active", "escalated", "ceasefire", "de-escalated"]);
    const tgt = String(target).toLowerCase();
    const hit = (openWars || []).find((w: any) => w.id === payload.conflict_id)
      || (openWars || []).find((w: any) => String(w.enemy).toLowerCase().includes(tgt) || tgt.includes(String(w.enemy).toLowerCase()));
    if (hit) {
      const f: any = { ...(hit.enemy_forces || {}) };
      const main = r.target_destroyed ? 1 : 0.6;
      const cut = (k: string, frac: number) => { if (f[k] != null) f[k] = Math.max(0, Math.floor(Number(f[k] || 0) * (1 - Math.min(frac * main, 0.7)))); };
      cut("troops", 0.12 * yieldMult);
      cut("tanks", 0.16 * yieldMult);
      cut("aircraft", 0.18 * yieldMult);
      cut("ships", 0.08 * yieldMult);
      cut("artillery", 0.14 * yieldMult);
      const retalNuclear = r.retaliation?.retaliation_kind === "nuclear";
      const esc = clamp(Math.max(Number(hit.escalation) || 0, 60) + (retalNuclear ? 30 : r.retaliation?.will_retaliate ? 18 : 8), 0, 100);
      await supabase.from("conflicts").update({
        enemy_forces: f,
        enemy_casualties: Number(hit.enemy_casualties || 0) + Number(r.enemy_casualties || 0),
        civilian_casualties: Number(hit.civilian_casualties || 0) + Number(r.civilian_casualties || 0),
        escalation: esc,
        status: hit.status === "ceasefire" || hit.status === "de-escalated" ? "escalated" : hit.status,
        summary: String(r.strike_summary || hit.summary || "").slice(0, 600),
        updated_at: new Date().toISOString(),
      }).eq("id", hit.id);
      await supabase.from("conflict_events").insert({
        campaign_id, conflict_id: hit.id, week, kind: "world",
        title: `US nuclear strike on ${target}`, description: r.strike_summary, status: "logged",
      });
      conflictHit = { id: hit.id, enemy: hit.enemy, escalation: esc };
    }
  } catch (e) { console.error("nuke conflict update:", e); }

  // Hammer relations for all key actors named, and apply a -8 baseline to every country.
  const { data: actors2 } = await supabase.from("world_actors").select("id, country, relation").eq("campaign_id", campaign_id).eq("kind", "country");
  const reactionMap = new Map((r.leader_reactions || []).map((x: any) => [(x.country || "").toLowerCase(), x.relation_delta]));
  for (const a of (actors2 || actors || [])) {
    const delta = (reactionMap.get((a.country || "").toLowerCase()) as number) ?? -8;
    await supabase.from("world_actors").update({
      relation: clamp((a.relation || 50) + delta, 0, 100),
      stance: delta <= -20 ? "hostile" : "alarmed",
    }).eq("id", a.id);
  }

  // Optional new conflict
  let newConflictId: string | null = null;
  if (r.new_conflict?.enemy && isValidWarCountry(r.new_conflict.enemy)) {
    const nc = r.new_conflict;
    const { data: openWars3 } = await supabase.from("conflicts")
      .select("id, enemy, theater, status").eq("campaign_id", campaign_id)
      .in("status", ["active","escalated"]);
    const dupConf = findExistingWar(openWars3 || [], nc.enemy, nc.theater);
    if (dupConf) { newConflictId = dupConf.id; }
    else {
      const { data: created } = await supabase.from("conflicts").insert({
        campaign_id, enemy: nc.enemy, theater: nc.theater || nc.enemy,
        started_week: week, status: "escalated",
        escalation: nc.escalation ?? 85,
        objective: nc.objective || "End nuclear retaliation cycle",
        us_deployed: nc.us_deployed || {},
        enemy_forces: nc.enemy_forces || {},
        summary: nc.opening_event || `Open conflict erupts after US nuclear strike on ${target}.`,
      }).select().single();
      if (created) {
        newConflictId = created.id;
        await supabase.from("conflict_events").insert({
          campaign_id, conflict_id: created.id, week, kind: "world",
          title: `Nuclear strike on ${target}`,
          description: r.strike_summary, status: "logged",
        });
      }
    }
  }

  // Add a military action row + decision record
  await supabase.from("military_actions").insert({
    campaign_id, week, action_type: "Nuclear Strike",
    target, objective: justification || "Strategic strike",
    outcome: r.strike_summary, status: "completed",
  });
  await supabase.from("decisions").insert({
    campaign_id, week, kind: "executive",
    title: `Nuclear strike authorized on ${target}`,
    details: (justification || "").slice(0, 500),
    payload: { strike: true, result: r, yield_kt: yield_kt || 15 },
  });

  // Inbox flood
  const headers = (r.leader_reactions || []).slice(0, 4);
  const inbox = headers.map((h: any) => ({
    campaign_id, week,
    sender_kind: "world_actor", sender_id: campaign_id,
    sender_name: h.country, sender_role: `Head of State, ${h.country}`,
    urgency: "urgent",
    subject: `Re: US nuclear strike on ${target}`,
    body: h.quote,
    related_event_title: `Nuclear strike on ${target}`,
  }));
  if (inbox.length) await supabase.from("inbox_messages").insert(inbox);

  await supabase.from("campaigns").update({
    approval: newApproval,
    military_stats: mil,
    party_stability: clamp((c.party_stability || 70) - 15, 0, 100),
    updated_at: new Date().toISOString(),
  }).eq("id", campaign_id);

  return { ok: true, result: r, new_conflict_id: newConflictId, conflict_hit: conflictHit, approval_after: newApproval };
}



// Player issues an order inside an active conflict (logged as 'ordered', resolved on advance_week).
// Supports the same shape as militaryAction: action_type + target + objective. Falls back to title/description for compatibility.
async function conflictOrder(supabase: any, payload: any) {
  const { campaign_id, conflict_id, title, description, action_type, target, objective } = payload;
  const { data: c } = await supabase.from("campaigns").select("id,current_week,mode,secretary_role,game_status").eq("id", campaign_id).single();
  if (!c) throw new HttpError("Campaign not found", 404);
  if (c.mode === "secretary") return await fileMilitaryRecommendation(supabase, c, payload);
  const { data: cf } = await supabase.from("conflicts").select("status, escalation, public_support, summary, enemy").eq("id", conflict_id).single();
  const finalTitle = action_type && target ? `${action_type} → ${target}` : (title || "Order");
  const finalDesc  = objective || description || "";

  // If the war was in ceasefire, the player just shattered it.
  if (cf?.status === "ceasefire") {
    const newEsc = clamp((cf.escalation ?? 50) + 25, 60, 100);
    const newSupport = clamp((cf.public_support ?? 50) - 8, 0, 100);
    await supabase.from("conflicts").update({
      status: newEsc >= 80 ? "escalated" : "active",
      escalation: newEsc,
      public_support: newSupport,
      ended_week: null,
      summary: `Ceasefire with ${cf.enemy} broken by US order: ${finalTitle}. Hostilities resumed.`,
      updated_at: new Date().toISOString(),
    }).eq("id", conflict_id);
    await supabase.from("conflict_events").insert({
      campaign_id, conflict_id, week: c.current_week, kind: "diplomacy",
      title: "Ceasefire shattered",
      description: `President authorized "${finalTitle}" against ${cf.enemy} while a ceasefire was in effect. The truce collapses; fighting resumes.`,
      status: "completed",
    });
  }

  const { error } = await supabase.from("conflict_events").insert({
    campaign_id, conflict_id, week: c.current_week,
    kind: "player_action", title: finalTitle, description: finalDesc, status: "ordered",
  });
  if (error) throw error;
  return { ok: true, ceasefire_broken: cf?.status === "ceasefire" };
}


// Player attempts a ceasefire / negotiation — AI resolves immediately.
async function conflictNegotiate(supabase: any, payload: any) {
  const { campaign_id, conflict_id, terms } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  const { data: cf } = await supabase.from("conflicts").select("*").eq("id", conflict_id).single();
  if (!c || !cf) throw new Error("Not found");

  const tool = {
    type: "function", function: {
      name: "negotiate", parameters: {
        type: "object", properties: {
          accepted: { type: "boolean" },
          new_status: { type: "string", enum: ["active","ceasefire","resolved","escalated"] },
          summary: { type: "string", description: "1-3 sentences of the binding terms on the record (or why talks broke down)." },
          treaty_text: { type: "string", description: "If accepted, the plain-language terms — territorial, military, political, leadership clauses." },
          escalation_delta: { type: "integer", minimum: -50, maximum: 30 },
          public_support_delta: { type: "integer", minimum: -20, maximum: 30 },
          relation_delta: { type: "integer", minimum: -10, maximum: 40, description: "How much US-enemy relation improves on accept (peace ~+15..+30, ceasefire ~+5..+15)." },
          regime_change: {
            type: "object",
            description: "Populate ONLY if the accepted terms install/replace the enemy's head of state. Otherwise omit.",
            properties: {
              new_leader_name: { type: "string" },
              new_leader_title: { type: "string" },
              new_persona: { type: "string" },
              new_relation: { type: "integer", minimum: 0, maximum: 100 },
              kind: { type: "string", enum: ["us_installed","negotiated_transition","abdication","interim_government"] },
              announcement: { type: "string" },
            },
            required: ["new_leader_name","new_leader_title","new_persona","new_relation","kind","announcement"],
          },
        }, required: ["accepted","new_status","summary"],
      },
    },
  };
  const ceasefireCtx = cf.status === "ceasefire"
    ? `\nCURRENT STATUS: CEASEFIRE in effect. The guns are already silent. The player is now pursuing a FULL FINAL SETTLEMENT to convert the truce into lasting peace.
RULES FOR THIS NEGOTIATION:
- If accepted=true, new_status MUST be "resolved" (lasting peace signed). Do NOT keep it as "ceasefire" — the ceasefire already exists, accepting means upgrading to a real peace deal.
- Only return "active" or "escalated" if the terms are insulting enough to make the enemy walk away and resume fighting.
- Reasonable, generous, or even neutral terms during an existing ceasefire SHOULD be accepted and resolved.`
    : `\nCURRENT STATUS: ${cf.status}. A successful negotiation typically yields "ceasefire"; a full peace ("resolved") requires generous or decisive terms.`;
  const sys = `You arbitrate a wartime negotiation. The enemy has its own incentives — they may refuse if winning, demand more if US is weak, or accept if exhausted.${ceasefireCtx}
LEADERSHIP CLAUSE: If the President's proposed terms explicitly demand a new leader / regime change / interim government / removal of the current head of state — AND the terms are accepted — you MUST populate regime_change with a realistic replacement (name, title, persona, relation toward the US). If terms don't mention leadership, leave regime_change empty.`;
  const userMsg = `War: US vs ${cf.enemy} in ${cf.theater}. Week ${c.current_week}.
US casualties: ${cf.us_casualties}. Enemy casualties: ${cf.enemy_casualties}. Escalation: ${cf.escalation}. Public support: ${cf.public_support}.
US deployed: ${JSON.stringify(cf.us_deployed)}. Enemy forces: ${JSON.stringify(cf.enemy_forces)}.
PRESIDENT'S PROPOSED TERMS: ${terms}`;
  const r = await callAI([{ role: "system", content: sys }, { role: "user", content: userMsg }], { tool });

  // Safety net: if accepting from an existing ceasefire, ALWAYS upgrade to "resolved" — never stall.
  let finalStatus = r.new_status;
  if (cf.status === "ceasefire" && r.accepted) finalStatus = "resolved";

  const treatyBody = String(r.treaty_text || r.summary || "").trim();
  const endingNow = (finalStatus === "resolved" || finalStatus === "ceasefire");
  const week = c.current_week;

  await supabase.from("conflicts").update({
    status: finalStatus,
    escalation: clamp(cf.escalation + (r.escalation_delta || 0), 0, 100),
    public_support: clamp(cf.public_support + (r.public_support_delta || 0), 0, 100),
    summary: r.summary,
    ended_week: endingNow ? week : cf.ended_week,
    updated_at: new Date().toISOString(),
  }).eq("id", conflict_id);

  await supabase.from("conflict_events").insert({
    campaign_id, conflict_id, week, kind: "diplomacy",
    title: r.accepted
      ? (finalStatus === "resolved" ? `Peace treaty signed with ${cf.enemy}` : `Ceasefire reached with ${cf.enemy}`)
      : "Negotiations broke down",
    description: treatyBody || r.summary, status: "logged",
  });

  // === ON ACCEPT: propagate the treaty so it actually matters ===
  if (r.accepted && endingNow && cf.enemy) {
    // 1) Lift relation with the enemy country across the world
    const relBump = clamp(Number(r.relation_delta ?? (finalStatus === "resolved" ? 25 : 12)), -10, 40);
    const { data: enemyActors } = await supabase.from("world_actors")
      .select("id, relation").eq("campaign_id", campaign_id).eq("country", cf.enemy);
    for (const a of (enemyActors || [])) {
      const newRel = clamp((a.relation || 50) + relBump, 0, 100);
      const newStance = newRel >= 60 ? "supportive" : newRel >= 40 ? "neutral" : "alarmed";
      await supabase.from("world_actors").update({ relation: newRel, stance: newStance }).eq("id", a.id);
    }
    const fr = { ...(c.foreign_relations || {}) };
    fr[cf.enemy] = clamp((fr[cf.enemy] ?? 50) + relBump, 0, 100);
    await supabase.from("campaigns").update({ foreign_relations: fr }).eq("id", campaign_id);

    // 2) Regime change clause — install new leader for the enemy country
    const rc = r.regime_change;
    if (rc && rc.new_leader_name) {
      await supabase.from("world_actors")
        .delete()
        .eq("campaign_id", campaign_id)
        .eq("kind", "country")
        .eq("country", cf.enemy);
      const newRel = clamp(Number(rc.new_relation ?? 55), 0, 100);
      await supabase.from("world_actors").insert({
        campaign_id, kind: "country", country: cf.enemy,
        name: rc.new_leader_name, title: rc.new_leader_title,
        persona: rc.new_persona, relation: newRel,
        stance: newRel >= 60 ? "supportive" : newRel >= 40 ? "neutral" : "alarmed",
        is_key: true,
      });
      await supabase.from("conflict_events").insert({
        campaign_id, conflict_id, week,
        kind: "diplomacy", title: `New leadership in ${cf.enemy}`,
        description: rc.announcement || `${rc.new_leader_name} takes power in ${cf.enemy} as part of the treaty.`,
        status: "logged",
      });
    }

    // 3) Broadcast inbox so cabinet + world hear about the treaty
    const headlineSubj = finalStatus === "resolved"
      ? `Peace treaty signed with ${cf.enemy}`
      : `Ceasefire signed with ${cf.enemy}`;
    const treatyBlock = `${treatyBody}${rc && rc.new_leader_name ? `\n\nLeadership clause: ${rc.new_leader_name} (${rc.new_leader_title}) now leads ${cf.enemy}. ${rc.announcement || ""}` : ""}`;
    const inboxRows: any[] = [];

    const { data: cabRows } = await supabase.from("cabinet_members")
      .select("id, name, role").eq("campaign_id", campaign_id).eq("vacant", false);
    const diplomat = (cabRows || []).find((m: any) => /state|foreign|defence|defense/i.test(m.role || ""))
      || (cabRows || [])[0];
    if (diplomat) {
      inboxRows.push({
        campaign_id, week,
        sender_id: diplomat.id, sender_kind: "cabinet",
        sender_name: diplomat.name, sender_role: diplomat.role,
        urgency: "urgent", subject: headlineSubj,
        body: `Mr./Madam President — the agreement with ${cf.enemy} is finalized. On the record:\n\n${treatyBlock}\n\nI've briefed the cabinet and our posts abroad.`,
        related_event_title: headlineSubj,
      });
    }

    const { data: enemyLeader } = await supabase.from("world_actors")
      .select("id, name, title").eq("campaign_id", campaign_id).eq("country", cf.enemy).eq("kind", "country").limit(1).maybeSingle();
    if (enemyLeader) {
      inboxRows.push({
        campaign_id, week,
        sender_id: enemyLeader.id, sender_kind: "world_actor",
        sender_name: enemyLeader.name, sender_role: `${enemyLeader.title} of ${cf.enemy}`,
        urgency: "normal", subject: `Re: ${headlineSubj}`,
        body: `President ${c.president_name} — on behalf of ${cf.enemy}, I confirm the agreement. ${treatyBody}`,
        related_event_title: headlineSubj,
      });
      // Seed the chat thread so future world_chat sessions reference it.
      await supabase.from("chat_messages").insert({
        campaign_id, world_actor_id: enemyLeader.id, role: "assistant",
        content: `[OFFICIAL] ${headlineSubj}. ${treatyBody}`,
      });
    }

    if (inboxRows.length) await supabase.from("inbox_messages").insert(inboxRows);
  }

  return { ok: true, result: r };
}

// ============================================================
// SECRETARY MODE — Phase 1
// ============================================================

const DEPT_DEFS_SVR: Record<string, { role: string; short: string; staffRoles: { role: string; persona: string }[]; ownedStats: string[]; deptStats: Record<string, number>; deptBudget: { total_billion: number; spent_billion: number }; lane: string }> = {
  SECDEF: {
    role: "Secretary of Defense", short: "Secretary of Defense", lane: "Military, defense, national security operations only — never economic, health, or border policy.",
    staffRoles: [
      { role: "Deputy Secretary of Defense", persona: "Pentagon manager." },
      { role: "Chairman of the Joint Chiefs", persona: "Senior military advisor." },
      { role: "Vice Chairman of the Joint Chiefs", persona: "JCS #2." },
      { role: "Chief of Staff of the Army", persona: "Senior US Army officer." },
      { role: "Chief of Naval Operations", persona: "Senior US Navy officer." },
      { role: "Chief of Staff of the Air Force", persona: "Senior USAF officer." },
      { role: "Commandant of the Marine Corps", persona: "Senior USMC officer." },
      { role: "Chief of Space Operations", persona: "Senior Space Force officer." },
      { role: "Under Secretary for Policy", persona: "Top civilian policy advisor." },
      { role: "Under Secretary for Acquisition", persona: "Procurement & defense industry." },
      { role: "Director, DIA", persona: "Defense intel chief." },
      { role: "Director, NSA", persona: "Signals intelligence and cyber." },
    ],
    ownedStats: ["readiness", "morale", "tanks", "fighter_jets", "warships", "submarines", "carriers", "stealth_bombers", "icbms", "deployed_troops", "active_personnel", "reservists", "veterans_satisfaction"],
    deptStats: { readiness: 75, morale: 70, recruitment: 60 },
    deptBudget: { total_billion: 850, spent_billion: 0 },
  },
  SECSTATE: {
    role: "Secretary of State", short: "Secretary of State", lane: "Diplomacy, treaties, sanctions, foreign aid, summits — NOT military operations or domestic policy.",
    staffRoles: [
      { role: "Deputy Secretary of State", persona: "Number two at State." },
      { role: "Under Secretary for Political Affairs", persona: "Top career diplomat." },
      { role: "Under Secretary for Economic Affairs", persona: "Sanctions, trade, statecraft." },
      { role: "Under Secretary for Arms Control", persona: "Nonproliferation lead." },
      { role: "Counselor of the Department", persona: "Special envoy." },
      { role: "US Ambassador to the United Nations", persona: "USUN, cabinet rank." },
      { role: "Special Envoy for the Middle East", persona: "Lead regional negotiator." },
      { role: "Assistant Secretary, East Asia", persona: "China, Japan, Koreas." },
      { role: "Assistant Secretary, Europe", persona: "NATO, EU, Russia." },
      { role: "Director of Policy Planning", persona: "Internal Secretary's think tank." },
    ],
    ownedStats: ["consumer_confidence"],
    deptStats: { soft_power: 65, alliance_cohesion: 70, treaty_progress: 30 },
    deptBudget: { total_billion: 60, spent_billion: 0 },
  },
  SECTREAS: {
    role: "Secretary of Treasury", short: "Secretary of the Treasury", lane: "Economy, debt, taxes, sanctions (financial), banking — NOT military, foreign-policy direct, or health.",
    staffRoles: [
      { role: "Deputy Secretary of the Treasury", persona: "Number two." },
      { role: "Under Secretary for Domestic Finance", persona: "Debt management." },
      { role: "Under Secretary for International Affairs", persona: "FX, IMF, sovereigns." },
      { role: "Under Secretary for Terrorism & Financial Intelligence", persona: "OFAC sanctions architect." },
      { role: "Treasurer of the United States", persona: "Currency, mint." },
      { role: "Commissioner of the IRS", persona: "Tax administration." },
      { role: "Director, OCC", persona: "Bank regulator." },
      { role: "Director, FinCEN", persona: "AML / financial crimes." },
      { role: "Assistant Secretary for Tax Policy", persona: "Tax legislation." },
    ],
    ownedStats: ["gdp_growth", "inflation", "unemployment", "national_debt_trillion", "consumer_confidence", "market_index"],
    deptStats: { revenue_growth: 2.0, dollar_strength: 100, sanctions_in_force: 1200 },
    deptBudget: { total_billion: 14, spent_billion: 0 },
  },
  SECDHS: {
    role: "Secretary of Homeland Security", short: "Secretary of Homeland Security", lane: "Border, immigration, FEMA disaster response, counterterror, cyber/CISA, TSA — NOT foreign policy or military.",
    staffRoles: [
      { role: "Deputy Secretary of Homeland Security", persona: "Number two." },
      { role: "Commissioner, Customs & Border Protection", persona: "CBP." },
      { role: "Director, ICE", persona: "Immigration enforcement." },
      { role: "Director, USCIS", persona: "Legal immigration." },
      { role: "Administrator, FEMA", persona: "Disaster response." },
      { role: "Administrator, TSA", persona: "Aviation security." },
      { role: "Director, Secret Service", persona: "Protective ops." },
      { role: "Commandant, Coast Guard", persona: "Maritime law enforcement." },
      { role: "Director, CISA", persona: "Cybersecurity." },
      { role: "Under Secretary for Intelligence & Analysis", persona: "DHS intel chief." },
    ],
    ownedStats: ["border_security", "domestic_terror_threat", "cyber_resilience", "disaster_readiness", "consumer_confidence"],
    deptStats: { border_security: 55, domestic_terror_threat: 30, cyber_resilience: 60, disaster_readiness: 65 },
    deptBudget: { total_billion: 95, spent_billion: 0 },
  },
  SECHHS: {
    role: "Secretary of Health & Human Services", short: "Secretary of HHS", lane: "Public health, CDC, FDA, NIH, Medicare/Medicaid, opioids — NOT foreign or military.",
    staffRoles: [
      { role: "Deputy Secretary of HHS", persona: "Number two." },
      { role: "Director, CDC", persona: "Disease surveillance." },
      { role: "Commissioner, FDA", persona: "Drug & device approvals." },
      { role: "Director, NIH", persona: "Biomedical research." },
      { role: "Administrator, CMS", persona: "Medicare and Medicaid." },
      { role: "Surgeon General", persona: "Public health voice." },
      { role: "Assistant Secretary for Preparedness & Response", persona: "ASPR / BARDA." },
      { role: "Director, IHS", persona: "Indian Health Service." },
      { role: "Administrator, SAMHSA", persona: "Mental health and SUD." },
      { role: "Administrator, HRSA", persona: "Rural and community health." },
    ],
    ownedStats: ["public_health_index", "life_expectancy", "uninsured_rate", "drug_overdose_index", "consumer_confidence"],
    deptStats: { public_health_index: 70, life_expectancy: 78.5, uninsured_rate: 8.5, drug_overdose_index: 50 },
    deptBudget: { total_billion: 1700, spent_billion: 0 },
  },
};

async function seedSecretaryMode(supabase: any, payload: any) {
  const { campaign_id, department, player_name } = payload;
  const def = DEPT_DEFS_SVR[department];
  if (!def) throw new Error("Unknown department");

  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");

  // 1) Generate POTUS persona + initial cabinet (other secretaries) so chat scenes feel populated
  const result = c.potus_persona?.name && c.president_name !== "TBD" ? { president: c.potus_persona, officials: [] } : await callAI(
    [
      { role: "system", content: "You generate a fictional sitting US president and their cabinet. The cabinet must include the player's secretary role as a SLOT FOR THE PLAYER (don't generate a name for that slot). Realism, plausible career arcs. Match president's party for political appointees." },
      { role: "user", content: `Player will play: ${def.role}. Generate the President plus all OTHER officials from this list (skip ${def.role}): ${STAFF_DEFS.map(r => r.role).join(", ")}. Pick the President's party, name, home state, ideology, signature style, short_bio (2 sentences), agenda_focus (one sentence on what they care about most).` },
    ],
    {
      tool: {
        type: "function", function: {
          name: "set_admin", parameters: {
            type: "object", properties: {
              president: {
                type: "object", properties: {
                  name: { type: "string" }, party: { type: "string" }, home_state: { type: "string" },
                  ideology: { type: "string" }, style: { type: "string" }, short_bio: { type: "string" }, agenda_focus: { type: "string" },
                }, required: ["name","party","home_state","ideology","style","short_bio","agenda_focus"],
              },
              officials: {
                type: "array", items: {
                  type: "object", properties: {
                    role: { type: "string" }, name: { type: "string" }, persona: { type: "string" }, backstory: { type: "string" },
                  }, required: ["role","name","persona","backstory"],
                },
              },
            }, required: ["president","officials"],
          },
        },
      },
    },
  );

  const pres = result.president;
  const updates: any = {
    president_name: pres.name,
    party: pres.party,
    home_state: pres.home_state,
    potus_persona: pres,
    secretary_role: department,
    player_name,
    dept_stats: Object.keys(c.dept_stats || {}).length ? c.dept_stats : def.deptStats,
    dept_budget: Object.keys(c.dept_budget || {}).length ? c.dept_budget : def.deptBudget,
    presidential_approval: c.presidential_approval ?? 65,
    military_stats: Object.keys(c.military_stats || {}).length ? c.military_stats : defaultMilStats(),
    congress_detail: Object.keys(c.congress_detail || {}).length ? c.congress_detail : defaultCongress(),
  };
  const { error: setupError } = await supabase.from("campaigns").update(updates).eq("id", campaign_id);
  if (setupError) throw setupError;

  // 2) Insert other cabinet members (skip player's role)
  const otherOfficials = (result.officials || []).filter((o: any) => o.role.toLowerCase() !== def.role.toLowerCase());
  const { count: existingCab } = await supabase.from("cabinet_members").select("id", { count: "exact", head: true }).eq("campaign_id", campaign_id);
  if ((existingCab ?? 0) === 0) {
    const rows = otherOfficials.map((o: any) => {
      const meta = STAFF_DEFS.find(r => r.role.toLowerCase() === o.role.toLowerCase());
      const fixed = fixPersonaBackstory(o);
      return {
        campaign_id, role: o.role, name: o.name, persona: fixed.persona, backstory: fixed.backstory,
        category: meta?.category ?? "other", appointable: meta?.appointable ?? true, appointed: true, approval: 50,
      };
    });
    if (rows.length > 0) await supabase.from("cabinet_members").upsert(rows, { onConflict: "campaign_id,role", ignoreDuplicates: true });
  }

  // 3) Generate department staff under the player
  const deptStaff = await callAI(
    [
      { role: "system", content: "You generate plausible US senior officials inside a specific federal department. STRICT FIELD RULES: `persona` is a 2-4 word tagline only (e.g. 'cautious Pentagon manager'). `backstory` is 2-3 full sentences with hometown, career history, ideology, quirks. Do NOT invert these." },
      { role: "user", content: `Department: ${def.short}, under President ${pres.name} (${pres.party}). Generate one official for each: ${def.staffRoles.map(s => s.role).join("; ")}.` },
    ],
    {
      tool: {
        type: "function", function: {
          name: "set_dept", parameters: {
            type: "object", properties: {
              officials: {
                type: "array", items: {
                  type: "object", properties: {
                    role: { type: "string" }, name: { type: "string" }, persona: { type: "string" }, backstory: { type: "string" },
                  }, required: ["role","name","persona","backstory"],
                },
              },
            }, required: ["officials"],
          },
        },
      },
    },
  );
  const deptRows = (deptStaff.officials || []).map((o: any) => {
    const fixed = fixPersonaBackstory(o);
    return {
      campaign_id, role: o.role, name: o.name, persona: fixed.persona, backstory: fixed.backstory,
      category: "department", department, appointable: true, appointed: true, approval: 50,
    };
  });
  if (deptRows.length > 0) await supabase.from("cabinet_members").upsert(deptRows, { onConflict: "campaign_id,role", ignoreDuplicates: true });

  // 4) Seed world (so foreign chats work for SecState, intel briefs reference real leaders)
  await seedWorld(supabase, campaign_id);

  // 5) Generate the FIRST weekly agenda from POTUS
  await generateWeeklyAgenda(supabase, campaign_id);

  return { ok: true };
}

async function generateWeeklyAgenda(supabase: any, campaignId: string) {
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaignId).single();
  if (!c || c.mode !== "secretary") return null;
  const def = DEPT_DEFS_SVR[c.secretary_role];
  if (!def) return null;

  const recent = await supabase.from("potus_agendas").select("directive, priorities").eq("campaign_id", campaignId).order("week", { ascending: false }).limit(4);
  const banned = (recent.data || []).map((a: any) => `${a.directive}`).join(" | ");

  const r = await callAI(
    [
      { role: "system", content: `You are the President of the United States writing this week's directive to your ${def.short}. Stay strictly within the SecDept's lane: ${def.lane}. Do NOT repeat phrasing from prior agendas.` },
      { role: "user", content: `President ${c.president_name} (${c.party}, ${c.potus_persona?.style || "businesslike"}). Player is ${def.short} ${c.player_name}. Week ${c.current_week}. National stats: ${JSON.stringify(c.stats)}. Active events: ${JSON.stringify((c.active_events || []).slice(0, 3))}. PRIOR DIRECTIVES TO AVOID REPEATING: ${banned || "none yet"}.

Write a directive (1-3 sentences in the President's voice) and 3-4 specific priorities (concrete, measurable, in your dept's lane). Tone reflects the President's mood given current stats.` },
    ],
    {
      tool: {
        type: "function", function: {
          name: "set_agenda", parameters: {
            type: "object", properties: {
              directive: { type: "string" },
              priorities: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 5 },
              tone: { type: "string", enum: ["calm","urgent","frustrated","encouraging","stern","cold"] },
            }, required: ["directive","priorities","tone"],
          },
        },
      },
    },
  );

  await supabase.from("potus_agendas").insert({
    campaign_id: campaignId, week: c.current_week,
    directive: r.directive, priorities: r.priorities, tone: r.tone,
  });
  await supabase.from("campaigns").update({ weekly_agenda: { directive: r.directive, priorities: r.priorities, tone: r.tone } }).eq("id", campaignId);
  return r;
}

async function potusChat(supabase: any, payload: any) {
  const { campaign_id, message } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c || c.mode !== "secretary") throw new Error("Not in secretary mode");
  const def = DEPT_DEFS_SVR[c.secretary_role];

  const { data: history } = await supabase
    .from("chat_messages").select("role, content")
    .eq("campaign_id", campaign_id).eq("scope", "potus_to_sec")
    .order("created_at", { ascending: true }).limit(20);

  const sys = `You ARE President ${c.president_name}, party ${c.party}. Personality: ${c.potus_persona?.style || ""}. Bio: ${c.potus_persona?.short_bio || ""}. Agenda focus: ${c.potus_persona?.agenda_focus || ""}.
You're talking to your ${def?.short || c.secretary_role}, ${c.player_name}. Stay in the President's voice. Be specific. Reference current week ${c.current_week}, weekly agenda you've issued: "${c.weekly_agenda?.directive || ""}". Presidential approval of this Sec is ${Math.round(c.presidential_approval ?? 60)}/100; if low, you are skeptical. NEVER repeat phrasing you've used before. Keep replies under 100 words unless asked for a long answer.`;

  const msgs = [{ role: "system" as const, content: sys }];
  for (const m of (history || [])) {
    if (m.role === "user") msgs.push({ role: "user" as const, content: m.content });
    else msgs.push({ role: "assistant" as const, content: m.content });
  }
  // The latest user message is already inserted by client; ensure it's there
  if (msgs[msgs.length - 1]?.role !== "user") msgs.push({ role: "user", content: message });

  const reply = await callAI(msgs, { fast: true, max_tokens: 400 });
  await supabase.from("chat_messages").insert({
    campaign_id, scope: "potus_to_sec", role: "assistant",
    content: typeof reply === "string" ? reply : JSON.stringify(reply),
    sender_name: c.president_name, sender_role: "President",
  });
  return { ok: true };
}

async function secretaryWeekHook(supabase: any, campaignId: string) {
  // Called AFTER advance_week's main run for secretary mode.
  // Generates a fresh weekly agenda for the new (advanced) week, scores prior compliance,
  // updates presidential_approval, and sacks if too low.
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaignId).single();
  if (!c || c.mode !== "secretary") return;
  const def = DEPT_DEFS_SVR[c.secretary_role];
  if (!def) return;

  // Score the AGENDA we issued for the week that just ended (current_week was already incremented by advanceWeek).
  const lastWeek = c.current_week - 1;
  const { data: lastAgenda } = await supabase.from("potus_agendas").select("*").eq("campaign_id", campaignId).eq("week", lastWeek).maybeSingle();
  const { data: deptActions } = await supabase.from("dept_actions").select("*").eq("campaign_id", campaignId).eq("week", lastWeek);
  const { data: lastWR } = await supabase.from("week_results").select("summary, stat_deltas").eq("campaign_id", campaignId).eq("week", lastWeek).maybeSingle();
  const pending = (deptActions || []).filter((a: any) => a.payload?.status === "pending");
  let review: any = null;

  if (lastAgenda || pending.length > 0) {
    const scoring = await callAI(
      [
        { role: "system", content: `You are President ${c.president_name}. Review your ${def.short} ${c.player_name}'s agenda. Be honest, in-character. Do not grade arcade performance. Evaluate substance, legality, limited capacity, tradeoffs, and uncertainty. For EACH pending memorandum return its id, approved boolean and a specific response. Approval ONLY endorses further planning or negotiating clearance; it NEVER enacts laws, ratifies treaties, moves troops or launches operations. Reject requests outside legal authority. Do not change national stats for pending recommendations. Don't repeat phrasing from prior reactions.` },
        { role: "user", content: `Agenda you set: ${lastAgenda?.directive || "No prior directive; review work on its merits."}\nPriorities: ${JSON.stringify(lastAgenda?.priorities || [])}\nDepartment work: ${JSON.stringify((deptActions || []).map((a: any) => ({ id: a.id, title: a.title, details: a.details, outcome: a.outcome, payload: a.payload })))}\nPending ids: ${pending.map((a: any) => a.id).join(", ")}\nNational week summary: ${lastWR?.summary || ""}\nStat shifts: ${JSON.stringify(lastWR?.stat_deltas || {})}` },
      ],
      {
        tool: {
          type: "function", function: {
            name: "score_sec", parameters: {
              type: "object", properties: {
                compliance_score: { type: "integer", minimum: 0, maximum: 100 },
                potus_reaction: { type: "string" },
                presidential_delta: { type: "number", minimum: -25, maximum: 15 },
                memorandum_reviews: { type: "array", items: { type: "object", properties: { id: { type: "string" }, approved: { type: "boolean" }, response: { type: "string" } }, required: ["id", "approved", "response"] } },
              }, required: ["compliance_score","potus_reaction","presidential_delta"],
            },
          },
        },
      },
    );
    for (const a of pending) {
      const decision = (Array.isArray(scoring.memorandum_reviews) ? scoring.memorandum_reviews : []).find((r: any) => r.id === a.id && typeof r.approved === "boolean");
      if (!decision) continue;
      const status = decision.approved ? "approved" : "declined";
      const response = String(decision.response || "Reviewed by the President.").slice(0, 2000);
      const outcome = decision.approved ? "President endorsed further planning. No operational or legislative changes authorized." : "President did not endorse the recommendation. No policy changes authorized.";
      const { error } = await supabase.from("dept_actions").update({ outcome, payload: { ...a.payload, status, presidential_response: response, reviewed_week: c.current_week } }).eq("id", a.id);
      if (error) throw error;
      a.outcome = outcome; a.payload = { ...a.payload, status, presidential_response: response };
    }
    const impacts: Record<string, number> = {};
    for (const a of deptActions || []) for (const [k, v] of Object.entries(a.stat_impact || {})) impacts[k] = (impacts[k] || 0) + (Number(v) || 0);
    review = { potus_reaction: scoring.potus_reaction, compliance_score: clamp(Number(scoring.compliance_score) || 0, 0, 100), your_impact: { summary: (deptActions || []).map((a: any) => `${a.title}: ${a.outcome}`).join("\n\n") || "No departmental directives or recommendations filed this week.", actions: (deptActions || []).map((a: any) => a.title), stat_changes: impacts } };
    if (lastAgenda) await supabase.from("potus_agendas").update({
      compliance_score: scoring.compliance_score,
      potus_reaction: scoring.potus_reaction,
      presidential_delta: scoring.presidential_delta,
    }).eq("id", lastAgenda.id);

    const newPA = clamp((c.presidential_approval ?? 60) + (scoring.presidential_delta || 0), 0, 100);

    // Sacking?
    if (newPA < 18) {
      await supabase.from("campaigns").update({
        presidential_approval: newPA,
        game_status: "sacked",
        weekly_agenda: { firing_reason: scoring.potus_reaction || "The president has lost confidence in your performance." },
      }).eq("id", campaignId);
      return review;
    }
    await supabase.from("campaigns").update({ presidential_approval: newPA }).eq("id", campaignId);
  }

  // Generate the agenda for the NEW current week
  await generateWeeklyAgenda(supabase, campaignId);
  return review;
}


// ============================================================
// SECRETARY MODE — Phase 2: department action engine
// ============================================================
// Each click on a dept "action menu" first asks the AI for 3-4 in-character
// MULTIPLE-CHOICE options (saves tokens vs free-write everywhere). The chosen
// option is then resolved by the AI into outcome + stat impact, and logged
// to dept_actions so the weekly hook can score the secretary's compliance.

const DEPT_MENU_GUIDANCE: Record<string, Record<string, string>> = {
  SECDEF: {
    "Force Posture": "Choices about troop posture, alert levels, basing, exercises. Lane: military only.",
    "Procurement": "Buying/selling/cancelling weapons systems, contracts with primes (Lockheed, Boeing, Raytheon, Northrop, GD).",
    "Operations & Deployments": "Recommending an operation, FONOPs, NEO, training mission, advisor deployment. SecDef SUGGESTS — POTUS approves combat.",
    "Cyber & Space": "Offensive/defensive cyber posture, satellite ops, Space Force initiatives.",
    "Personnel & Readiness": "Recruitment, retention, training, benefits, base closures, DEI/standards reviews.",
  },
  SECSTATE: {
    "Diplomatic Cables": "Issuing a démarche, summoning an ambassador, public statements coordinated with allies.",
    "Treaties & Negotiations": "Open or close negotiations on arms control, trade, climate, security pacts.",
    "Sanctions & Statecraft": "Designate/sanction individuals or entities (with Treasury), impose travel bans, asset freezes.",
    "Foreign Aid": "Authorize/cut aid packages — humanitarian, military assistance, development.",
    "Visits & Summits": "Schedule a visit, host a summit, send envoy. Realistic countries based on world state.",
  },
  SECTREAS: {
    "Sanctions (OFAC)": "Add/remove SDN designations, secondary sanctions, financial chokepoints.",
    "Debt & Bond Issuance": "Treasury auction strategy, debt ceiling tactics, TIPS / FRN / nominal mix.",
    "Tax & Revenue": "Propose tax legislation to POTUS, IRS enforcement priorities, repatriation incentives.",
    "International Finance": "FX intervention coordination, IMF/World Bank, sovereign debt, currency strength.",
    "Banking Regulation": "OCC/FDIC stress tests, capital rules, supervisory action against a bank.",
  },
  SECDHS: {
    "Border & Immigration": "CBP staffing, asylum processing, ICE enforcement priorities, parole programs.",
    "Disaster Response (FEMA)": "Pre-position, declare emergency, federal coordination for storms/fires.",
    "Counterterrorism": "Threat advisories, partner with FBI/DOJ, protect mass events.",
    "Cyber & CISA": "Critical infrastructure advisories, ransomware response, federal network hardening.",
    "Aviation & Transport": "TSA screening posture, no-fly updates, port/maritime security.",
  },
  SECHHS: {
    "CDC Outbreak Response": "Activate EOC, surveillance, vaccine recommendations, school/travel guidance.",
    "FDA Approvals": "Expedite or pause an approval (drugs/devices/food safety).",
    "Medicare & Medicaid": "Reimbursement changes, fraud crackdowns, expansion/contraction policies.",
    "Pandemic Preparedness": "BARDA contracts, SNS replenishment, exercises with HHS partners.",
    "Mental Health & Opioids": "SAMHSA grants, naloxone access, behavioral health funding shifts.",
  },
};

async function deptActionOptions(supabase: any, payload: any) {
  const { campaign_id, menu } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c || c.mode !== "secretary") throw new Error("Not in secretary mode");
  const def = DEPT_DEFS_SVR[c.secretary_role];
  if (!def) throw new Error("Unknown department");
  const guidance = DEPT_MENU_GUIDANCE[c.secretary_role]?.[menu] || "Department action.";

  // Pull recent dept actions to avoid repeating the same option
  const { data: recent } = await supabase
    .from("dept_actions")
    .select("title")
    .eq("campaign_id", campaign_id)
    .order("week", { ascending: false })
    .limit(20);
  const banned = (recent || []).map((r: any) => r.title).join(" | ");

  const sys = `You are the senior staff inside the office of the ${def.short}, briefing the Secretary on real, in-character options for action.
Stay strictly within the dept's lane: ${def.lane}
Guidance for this menu (${menu}): ${guidance}
Do NOT propose options that overlap any of the banned recent actions.
Each option must be DISTINCT in approach (e.g. aggressive vs measured vs collaborative). Be realistic and specific (name countries, programs, regulations).`;

  const user = `Week ${c.current_week}. President ${c.president_name} (${c.party}). Agenda: "${c.weekly_agenda?.directive || ""}". Priorities: ${JSON.stringify(c.weekly_agenda?.priorities || [])}.
National stats: ${JSON.stringify(c.stats)}. Active events: ${JSON.stringify((c.active_events || []).slice(0,3))}.
${menu === "Operations & Deployments" || menu === "Treaties & Negotiations" ? `Foreign relations highlights: ${JSON.stringify(Object.entries(c.foreign_relations || {}).slice(0,8))}` : ""}

Banned recent actions: ${banned || "none"}.

Generate 3 options for the ${menu} menu.`;

  const r = await callAI([{ role: "system", content: sys }, { role: "user", content: user }], {
    tool: { type: "function", function: { name: "options", parameters: {
      type: "object", properties: {
        options: { type: "array", minItems: 3, maxItems: 4, items: { type: "object", properties: {
          title: { type: "string", description: "Short headline (under 8 words)" },
          summary: { type: "string", description: "1-2 sentences in staff-briefing voice" },
          tone: { type: "string", enum: ["aggressive", "measured", "collaborative", "covert", "public", "low-key"] },
          risk: { type: "string", enum: ["low", "moderate", "high", "extreme"] },
          requires_potus: { type: "boolean", description: "True if this needs presidential approval (combat, treaties, declarations)" },
          briefer_role: { type: "string", description: "Which staff role would brief this option (e.g. 'Chairman of the Joint Chiefs')" },
        }, required: ["title","summary","tone","risk","requires_potus","briefer_role"] } },
      }, required: ["options"],
    } } } },
  );
  return { ok: true, options: r.options || [] };
}

// ============ CABINET MINIGAMES (Defense / State / Treasury) ============
const MINIGAME_SPECS: Record<string, string> = {
  crisis_clock: `A live military incident. Return {title, situation (2 sentences), theater, threat (1-10), options: [{id, label, assets (e.g. "2 destroyers"), escalation (0-10), effectiveness (0-10)}] x5, correct_ids: string[] (the 2 best)}`,
  hearing: `A hostile Senate Armed Services procurement hearing. Return {title, program (weapon program name), budget_b (number), senators: [{name, party, stance}] x3, opening_question}`,
  negotiation: `A bilateral negotiation with a foreign minister. Return {title, counterpart_name, country, goal (what the US wants), red_lines: string[] x2 (hidden from player, what makes them walk away), starting_trust (30-60), opening_line}`,
  embassy: `An embassy crisis desk. Return {title, cables: [{id, from (embassy city), subject, body (1 sentence), severity (1-5), best_action ("escalate"|"handle"|"ignore")}] x6}`,
  market_panic: `A sudden market crash. Return {title, trigger (1 sentence), rounds: [{headline, drop_pct (0.5-6), best ("intervene"|"calm"|"wait")}] x5}`,
  sanctions: `A sanctions design. Return {title, target_country, targets: [{id, label, pressure (1-10), blowback (1-10), ally_support (1-10)}] x7}`,
};

async function minigameBrief(supabase: any, payload: any) {
  const { campaign_id, kind } = payload;
  const spec = MINIGAME_SPECS[kind]; if (!spec) throw new HttpError("Unknown minigame", 400);
  const { data: c } = await supabase.from("campaigns").select("current_week, start_year, stats, foreign_relations, president_name, player_name, secretary_role").eq("id", campaign_id).single();
  return await callAI([
    { role: "system", content: `You design a short, tense, era-accurate challenge for the ${c?.secretary_role} in a US government sim set in ${(c?.start_year || 2025)} (week ${c?.current_week}). President: ${c?.president_name}. Use real countries and plausible current events. ${spec}. Return JSON only.` },
    { role: "user", content: `Key stats: ${JSON.stringify(c?.stats || {}).slice(0, 800)}. Relations: ${JSON.stringify(c?.foreign_relations || {}).slice(0, 600)}` },
  ], { json: true, max_tokens: 1500 });
}

async function minigameTurn(supabase: any, payload: any) {
  const { kind, brief, history, message } = payload;
  const sys = kind === "negotiation"
    ? `You are ${brief?.counterpart_name}, foreign minister of ${brief?.country}. The US wants: ${brief?.goal}. Your secret red lines: ${JSON.stringify(brief?.red_lines)}. Negotiate in character, 1-3 sentences. Respond JSON {reply, trust_delta (-20..15), deal_reached (bool), walked_out (bool)}. Walk out if a red line is crossed twice or trust < 5. Reach a deal only if the offer is reasonable and trust > 60.`
    : `You chair a hostile Senate hearing on ${brief?.program} ($${brief?.budget_b}B). Senators: ${JSON.stringify(brief?.senators)}. React to the Secretary's answer, then ask the next sharp question as a named senator. Respond JSON {reply (who speaks + what), score_delta (-15..15), budget_cut_pct (0-30 cumulative suggestion)}.`;
  return await callAI([
    { role: "system", content: sys },
    ...(Array.isArray(history) ? history.slice(-10) : []).map((h: any) => ({ role: h.role === "me" ? "user" : "assistant", content: String(h.text || "").slice(0, 600) })),
    { role: "user", content: String(message || "").slice(0, 800) },
  ], { json: true, max_tokens: 500 });
}

async function minigameResolve(supabase: any, payload: any) {
  const { campaign_id, kind, title, score, summary } = payload;
  const s = clamp(Number(score) || 0, 0, 100);
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new HttpError("Campaign not found", 404);
  const q = (s - 50) / 50; // -1..1
  const impact: Record<string, number> = {};
  if (["crisis_clock", "hearing"].includes(kind)) { impact.readiness = Math.round(q * 3); impact.morale = Math.round(q * 3); }
  if (["negotiation", "embassy", "sanctions"].includes(kind)) impact.approval = Number((q * 1.5).toFixed(2));
  if (["market_panic", "budget"].includes(kind)) { impact.market_index = Number((q * 2).toFixed(2)); impact.consumer_confidence = Number((q * 1.5).toFixed(2)); }
  if (kind === "budget") impact.national_debt_trillion = Number((-q * 0.05).toFixed(3));
  const presDelta = Math.round(q * 6);
  const stats = { ...(c.stats || {}) }; const mil = { ...(c.military_stats || {}) };
  let appr = 0;
  for (const [k, v] of Object.entries(impact)) {
    if (k === "approval") appr += v;
    else if (["readiness", "morale"].includes(k)) mil[k] = clamp((Number(mil[k]) || 70) + v, 0, 100);
    else stats[k] = (Number(stats[k]) || defaultStat(k)) + v;
  }
  const newPres = clamp(Number(c.presidential_approval || 60) + presDelta, 0, 100);
  const updates: any = { stats, military_stats: mil, approval: clamp(Number(c.approval || 50) + appr, 0, 100), presidential_approval: newPres };
  if (newPres < 18) { updates.game_status = "sacked"; updates.weekly_agenda = { ...(c.weekly_agenda || {}), firing_reason: "Your handling of a crisis cost the President's trust." }; }
  await supabase.from("campaigns").update(updates).eq("id", campaign_id);
  await supabase.from("dept_actions").insert({
    campaign_id, week: c.current_week, department: c.secretary_role, action_type: `minigame:${kind}`,
    title: String(title || kind).slice(0, 200), details: String(summary || "").slice(0, 1000),
    outcome: `Score ${s}/100`, payload: { kind, score: s }, stat_impact: impact, presidential_delta: presDelta, approval_delta: appr,
  });
  await supabase.from("inbox_messages").insert({
    campaign_id, week: c.current_week, sender_kind: "cabinet", sender_id: campaign_id,
    sender_name: c.player_name || "Secretary", sender_role: c.secretary_role || "Secretary",
    urgency: s < 35 ? "high" : "normal", subject: `After-action: ${String(title || kind).slice(0, 120)}`,
    body: `Result: ${s}/100.\n\n${String(summary || "").slice(0, 1500)}`,
  });
  return { ok: true, score: s, stat_impact: impact, presidential_delta: presDelta, sacked: updates.game_status === "sacked" };
}

async function deptActionExecute(supabase: any, payload: any) {
  const { campaign_id, menu, option } = payload;
  if (!option?.title) throw new Error("No option provided");
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c || c.mode !== "secretary") throw new Error("Not in secretary mode");
  const def = DEPT_DEFS_SVR[c.secretary_role];
  if (!def) throw new Error("Unknown department");

  // Resolve outcome
  if (["SECDEF", "SECSTATE", "SECTREAS"].includes(c.secretary_role)) throw new HttpError("Use the departmental briefing and memorandum workflow for this cabinet portfolio.", 400);
  const sys = `You resolve the immediate outcome of an action taken by the US ${def.short}.
Lane: ${def.lane}
Be specific, in-world, plausible. Outcomes can be mixed. Stat changes must be SMALL but real (this is ONE action in ONE week).
Stat keys allowed: approval (-2..+2), consumer_confidence (-2..+2), gdp_growth (-0.3..+0.3), inflation (-0.3..+0.3), market_index (-2..+2), national_debt_trillion (-0.05..+0.05), readiness (-3..+3), morale (-3..+3), troops_deployed (-2000..+2000), tanks/combat_aircraft/warships/submarines (-15..+15).
Also pick a presidential_delta in [-6..+6] reflecting how the President will feel about this.`;

  const user = `${def.short} ${c.player_name} executed: "${option.title}" (${menu}).
Briefing: ${option.summary}. Tone: ${option.tone}. Risk: ${option.risk}.
Requires POTUS approval: ${option.requires_potus}. Week ${c.current_week}.
Stats: ${JSON.stringify(c.stats)}. Agenda: ${JSON.stringify(c.weekly_agenda)}.`;

  const r = await callAI([{ role: "system", content: sys }, { role: "user", content: user }], {
    tool: { type: "function", function: { name: "resolve", parameters: {
      type: "object", properties: {
        outcome: { type: "string", description: "1-2 sentences narrating what happened" },
        details: { type: "string", description: "1-3 sentences with concrete consequences (numbers, named places, reactions)" },
        stat_impact: { type: "object", description: "Small national-stat changes", additionalProperties: { type: "number" } },
        presidential_delta: { type: "number", minimum: -6, maximum: 6 },
      }, required: ["outcome","details","stat_impact","presidential_delta"],
    } } } },
  );

  // Persist as dept_action
  await supabase.from("dept_actions").insert({
    campaign_id, week: c.current_week, department: c.secretary_role,
    action_type: menu, title: option.title, details: r.details,
    outcome: r.outcome, payload: { option, stat_impact: r.stat_impact },
    presidential_delta: r.presidential_delta, approval_delta: 0,
    stat_impact: r.stat_impact || {},
  });

  // Apply portfolio-bounded stat changes immediately so the UI feels reactive
  const allowedNat = new Set(["approval","consumer_confidence","gdp_growth","inflation","market_index","national_debt_trillion","unemployment"]);
  const allowedMil = new Set(["readiness","morale","loyalty","troops_deployed","tanks","combat_aircraft","warships","submarines"]);
  const stats = { ...(c.stats || {}) };
  const mil = { ...(c.military_stats || {}) };
  let approvalDelta = 0;
  for (const [k, v] of Object.entries(r.stat_impact || {})) {
    const n = Number(v); if (!Number.isFinite(n)) continue;
    if (k === "approval") { approvalDelta += n; continue; }
    if (allowedNat.has(k)) stats[k] = (Number(stats[k]) || defaultStat(k)) + n;
    else if (allowedMil.has(k)) mil[k] = Math.max(0, (Number(mil[k]) || 0) + n);
  }
  const newApproval = clamp(Number(c.approval || 50) + approvalDelta, 0, 100);
  const newPres = clamp(Number(c.presidential_approval || 60) + Number(r.presidential_delta || 0), 0, 100);
  const updates: any = { stats, military_stats: mil, approval: newApproval, presidential_approval: newPres, updated_at: new Date().toISOString() };
  if (newPres < 18) { updates.game_status = "sacked"; updates.weekly_agenda = { ...(c.weekly_agenda || {}), firing_reason: "You crossed a line — the President has fired you." }; }
  await supabase.from("campaigns").update(updates).eq("id", campaign_id);

  return { ok: true, outcome: r.outcome, details: r.details, stat_impact: r.stat_impact, presidential_delta: r.presidential_delta, sacked: updates.game_status === "sacked" };
}

// ============ MIDTERM LEADER RESHUFFLE ============
// After a midterm election, refresh Speaker of the House + Senate Majority/Minority
// Leader so they match the new chamber majorities. Old occupants are replaced.
async function reshuffleCongressionalLeaders(supabase: any, campaignId: string) {
  const { data: c } = await supabase.from("campaigns").select("congress_detail, president_name, party").eq("id", campaignId).single();
  if (!c) return;
  const cong = c.congress_detail || {};
  const houseMajority = (cong.house_dem ?? 0) >= (cong.house_rep ?? 0) ? "Democratic" : "Republican";
  const senateMajority = (cong.senate_dem ?? 0) >= (cong.senate_rep ?? 0) ? "Democratic" : "Republican";
  const senateMinority = senateMajority === "Democratic" ? "Republican" : "Democratic";

  const roles = [
    { role: "Speaker of the House", party: houseMajority },
    { role: "Senate Majority Leader", party: senateMajority },
    { role: "Senate Minority Leader", party: senateMinority },
  ];

  const result = await callAI(
    [
      { role: "system", content: "You generate plausible fictional US congressional leaders matching the requested party. Backstory: 2 sentences. Personas should reflect institutional politics, not the White House." },
      { role: "user", content: `Generate replacement congressional leaders for: ${roles.map(r => `${r.role} (${r.party})`).join("; ")}. Sitting president: ${c.president_name} (${c.party}).` },
    ],
    {
      tool: { type: "function", function: { name: "set_leaders", parameters: {
        type: "object",
        properties: {
          leaders: { type: "array", items: { type: "object", properties: {
            role: { type: "string" }, name: { type: "string" }, persona: { type: "string" }, backstory: { type: "string" },
          }, required: ["role","name","persona","backstory"] } },
        }, required: ["leaders"],
      } } },
    },
  );

  for (const L of (result.leaders || [])) {
    const match = roles.find(r => r.role.toLowerCase() === (L.role || "").toLowerCase());
    if (!match) continue;
    await supabase.from("cabinet_members").update({
      name: L.name, persona: L.persona, backstory: L.backstory,
      approval: 50, vacant: false, appointed: true,
    }).eq("campaign_id", campaignId).eq("role", match.role);
  }
}

// ============ STAFF RESIGNATIONS ============
// Quietly check cabinet members each week: very-low-approval or random small chance
// triggers a resignation. AI writes a short letter, member is marked vacant, inbox notified.
async function processResignations(supabase: any, campaignId: string, week: number) {
  const { data: c } = await supabase.from("campaigns").select("president_name, party, approval").eq("id", campaignId).single();
  if (!c) return;
  const { data: members } = await supabase.from("cabinet_members")
    .select("id, name, role, persona, approval, competence, category, appointable")
    .eq("campaign_id", campaignId)
    .eq("vacant", false);
  if (!members || members.length === 0) return;

  // Hidden loyalty drift: officials sour on an unpopular President and warm to a popular one.
  const presAp = Number(c.approval) || 50;
  const drift = presAp < 30 ? -4 : presAp < 40 ? -2 : presAp > 65 ? 2 : presAp > 55 ? 1 : 0;
  if (drift) {
    for (const m of members) {
      if (m.appointable === false) continue;
      const next = clamp(Math.round((Number(m.approval) || 50) + drift + (Math.random() * 2 - 1)), 1, 99);
      m.approval = next;
      await supabase.from("cabinet_members").update({ approval: next }).eq("id", m.id);
    }
  }

  // Identify resignation candidates
  const NEVER_RESIGN = new Set([
    "Speaker of the House","Senate Majority Leader","Senate Minority Leader",
    "Federal Reserve Chair","Chief Justice of the Supreme Court",
  ]);
  const candidates = members.filter((m: any) => {
    if (NEVER_RESIGN.has(m.role)) return false;
    if (m.appointable === false) return false;
    const ap = Number(m.appointable && m.approval) || 50;
    const low = ap < 25;
    const veryLow = ap < 12;
    const isVp = m.role === "Vice President";
    const baseChance = isVp ? (veryLow ? 0.35 : low ? 0.08 : 0.002) : veryLow ? 0.55 : low ? 0.18 : 0.012;
    return Math.random() < baseChance;
  });
  if (candidates.length === 0) return;
  // Cap to at most 2 per week to keep things readable.
  const resigning = candidates.slice(0, 2);

  for (const m of resigning) {
    let letter = `Mr. President,\n\nWith regret, I am tendering my resignation as ${m.role}, effective immediately. It has been the honor of my career to serve this administration.\n\nRespectfully,\n${m.name}`;
    try {
      const r = await callAI(
        [
          { role: "system", content: m.role === "Vice President" ? "You draft a 5-7 sentence letter in which the Vice President resigns, addressed to the President (a copy goes to the Secretary of State as required by 3 U.S.C. §20). In character; hint at the real reason (loss of confidence, policy rupture, scandal, ambition)." : "You draft a 5-7 sentence resignation letter from a US cabinet official to the President. In-character to the official's persona. Formal, dignified, with a hint of the real reason (frustration, scandal, principle, health) without being melodramatic." },
          { role: "user", content: `Resignation letter from ${m.name}, ${m.role}. Persona: ${m.persona}. Their approval: ${Math.round(Number(m.approval) || 50)}. President: ${c.president_name} (${c.party}, ${Math.round(Number(c.approval) || 50)}% approval).` },
        ],
        { tool: { type: "function", function: { name: "write_letter", parameters: {
          type: "object", properties: { letter: { type: "string" } }, required: ["letter"],
        } } } },
      );
      if (r?.letter) letter = r.letter;
    } catch (e) { console.error("resignation letter AI error:", e); }

    await supabase.from("cabinet_members").update({
      vacant: true, appointed: false, approval: 0,
    }).eq("id", m.id);

    const resignRow = {
      campaign_id: campaignId, week,
      sender_kind: "cabinet", sender_id: m.id,
      sender_name: m.name, sender_role: m.role,
      urgency: "urgent",
      subject: `Resignation — ${m.role}`,
      body: letter,
      related_event_title: `${m.name} resigns as ${m.role}`,
    };
    await supabase.from("inbox_messages").insert(resignRow);
  }
}

// ============================================================
// PRESS CONFERENCE
// ============================================================
async function pressConferenceQuestions(supabase: any, payload: any) {
  const { campaign_id } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");

  const { data: liveConflicts } = await supabase.from("conflicts")
    .select("enemy, theater, status, escalation")
    .eq("campaign_id", campaign_id).in("status", ["active","escalated"]);
  const eventsLine = ((c.active_events || []) as any[]).slice(0, 6)
    .map((e: any) => `${e.title} (${e.severity || "?"})`).join("; ") || "no major active events";
  const warsLine = (liveConflicts || []).length === 0
    ? "no active wars"
    : (liveConflicts || []).map((w: any) => `vs ${w.enemy} in ${w.theater} (${w.status})`).join("; ");
  const isUK = c.country === "UK";
  const leaderTitle = isUK ? "Prime Minister" : "President";

  const result = await callAI([
    { role: "system", content: `You are the White House press corps (or No. 10 lobby press if UK). Generate 3 sharp, specific, on-the-record questions for a live televised press conference with the ${leaderTitle}. Mix outlets: a network anchor, a wire service, and an adversarial / specialty press (e.g. NYT, Fox, AP, Reuters, BBC, Guardian, Politico, FT). Each question should be grounded in CURRENT events (active crises, wars, recent decisions). One should be friendly-ish, one neutral/policy, one pointed/gotcha.` },
    { role: "user", content: `${leaderTitle} ${c.president_name} (${c.party}), approval ${Math.round(c.approval)}%, Week ${c.current_week} of Term ${c.term_number}.
ACTIVE CRISES: ${eventsLine}.
WARS: ${warsLine}.
Generate exactly 3 questions for today's press conference.` },
  ], {
    tool: { type: "function", function: { name: "questions", parameters: {
      type: "object",
      properties: {
        questions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              reporter_name: { type: "string" },
              outlet: { type: "string" },
              tone: { type: "string", enum: ["friendly","neutral","pointed"] },
              question: { type: "string", description: "1-3 sentences. Sharp, specific, real-world flavored." },
            },
            required: ["reporter_name","outlet","tone","question"],
          },
        },
      },
      required: ["questions"],
    } } },
  });

  const qs = (result.questions || []).slice(0, 3);
  return { questions: qs };
}

async function pressConferenceReact(supabase: any, payload: any) {
  const { campaign_id, transcript } = payload;
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");

  const isUK = c.country === "UK";
  const leaderTitle = isUK ? "Prime Minister" : "President";

  // transcript: [{ reporter_name, outlet, tone, question, answer }]
  const transcriptStr = (transcript || []).map((t: any, i: number) =>
    `Q${i+1} — ${t.reporter_name} (${t.outlet}) [${t.tone}]: ${t.question}
A${i+1}: ${t.answer || "(no answer / dodged the question)"}`
  ).join("\n\n");

  const result = await callAI([
    { role: "system", content: `You evaluate a presidential press conference. Produce:
1. A short anchor-style WRAP (2-3 sentences, neutral newsroom tone).
2. 5 VOTER BLOC reactions — each one a different demographic/region voter (like "Suburban mom from Ohio", "Union steelworker, Pittsburgh", "Tech worker, Bay Area", "Rural farmer, Iowa", "Gen Z college student"). Each reaction 1-2 sentences in their own voice, reacting specifically to what the ${leaderTitle} said.
3. An approval_delta integer between -3 and +5 reflecting how the conference landed. Be GENEROUS: any reasonably coherent answer should be 0 to +2. Reserve negatives for genuinely bad performance (clear gaffe, outright dodging every question, factually wrong claim, hostile to the press). Most conferences should land +1 to +3.` },
    { role: "user", content: `${leaderTitle} ${c.president_name} held a press conference. Transcript:\n\n${transcriptStr}\n\nEvaluate.` },
  ], {
    tool: { type: "function", function: { name: "reactions", parameters: {
      type: "object",
      properties: {
        wrap: { type: "string" },
        reactions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              voter_label: { type: "string", description: "Demographic + region. e.g. 'Suburban mom, Ohio'." },
              sentiment: { type: "string", enum: ["positive","mixed","negative"] },
              quote: { type: "string", description: "1-2 sentences in the voter's voice." },
            },
            required: ["voter_label","sentiment","quote"],
          },
        },
        approval_delta: { type: "number" },
      },
      required: ["wrap","reactions","approval_delta"],
    } } },
  });

  const delta = clamp(Math.round(result.approval_delta || 0), -3, 5);
  if (delta !== 0) {
    const newApp = clamp((c.approval || 50) + delta, 0, 100);
    await supabase.from("campaigns").update({ approval: newApp }).eq("id", campaign_id);
  }

  return {
    wrap: result.wrap,
    reactions: (result.reactions || []).slice(0, 5),
    approval_delta: delta,
  };
}

// ============ X / TWITTER PRE-GEN + AMBIENT FEED ============
// 150 deterministic accounts per campaign, plus a "gray" POTUS profile and "blue" cabinet profiles.
// Mix of verification: ~40% none, ~45% blue, ~5% gold (orgs), and a handful of foreign actor / pundit handles.

const X_FIRST_NAMES = ["Alex","Jordan","Taylor","Morgan","Casey","Jamie","Riley","Sam","Drew","Avery","Quinn","Reese","Skyler","Rowan","Sage","Devon","Cameron","Hayden","Logan","Parker","Blake","Sydney","Peyton","Spencer","Emerson","Finley","Harper","Kendall","Marley","Phoenix","River","Shawn","Tatum","Wren","Zion","Ainsley","Brady","Carter","Dakota","Eden","Frankie","Gray","Indigo","Justice","Kyle","Lane","Micah","Noa","Ocean","Presley","Reagan","Sasha","Tate","Vesper","Wesley","Xander","Yael","Zane","Adam","Beth","Carlos","Diana","Ethan","Fiona","Gabe","Hannah","Ivan","Julia","Kevin","Luna","Mateo","Nina","Owen","Priya","Raj","Sofia","Tariq","Uma","Victor","Will","Xochitl","Yuki","Zoe","Aaron","Bella","Chen","Devi","Elias","Farah","Greg","Helena","Ibrahim","Jasmine","Khalid","Lola","Marco","Nadia","Oscar","Paige","Quincy","Roman","Selma","Tomas","Uri","Vera","Walter","Xavi","Yara","Zara"];
const X_LAST_NAMES = ["Smith","Johnson","Williams","Brown","Jones","Garcia","Miller","Davis","Rodriguez","Martinez","Hernandez","Lopez","Gonzalez","Wilson","Anderson","Thomas","Taylor","Moore","Jackson","Martin","Lee","Perez","Thompson","White","Harris","Sanchez","Clark","Ramirez","Lewis","Robinson","Walker","Young","Allen","King","Wright","Scott","Torres","Nguyen","Hill","Flores","Green","Adams","Nelson","Baker","Hall","Rivera","Campbell","Mitchell","Carter","Roberts","Patel","Kim","Singh","Khan","Cohen","Goldberg","Murphy","Kelly","Reyes","Ortiz","Romero","Castro","Chen","Wang","Liu","Yang","Park","Cho","Sato","Tanaka","Mehta","Shah","Rossi","Bianchi","Müller","Schmidt","Dubois","Martin","Silva","Costa","Ahmed","Hussein","Brennan","O'Connor","Sullivan","Fitzgerald","Diaz","Vega","Vargas","Cruz","Mendez","Salazar","Acosta","Pham","Tran","Le","Bui"];
const X_BIO_TEMPLATES = [
  "${city}. ${job}. opinions my own.","just here to vibe. ${city} ✈️ ${city2}.","${job} | ${cause} | ${city}","building things in ${city}. former ${past}.","${city} native. ${interest} fan. ${cause} 🇺🇸",
  "${job}, husband, dad of ${kids}. ${interest}.","${cause} 🇺🇸 | ${city} | ${job}","DMs open for ${interest} stuff","${interest} > everything else. ${city}.","mom, ${job}, runner. ${city}.",
  "${cause}. ${job}. retweets ≠ endorsements","${city}-based ${job}. writing about ${interest}.","podcast host: '${podcast}'. ${city}.","ex-${past}. now: ${job} in ${city}.","${interest} aficionado. ${cause}.",
  "${cause} or nothing. ${city}.","${city}. veteran. ${job}.","${interest} & ${interest2}. ${cause}.","${job}. all caps for emphasis ONLY.","${city}. ${job}. mostly here for the memes.",
];
const X_CITIES = ["Brooklyn","Austin","Denver","Phoenix","Atlanta","Detroit","Portland","Nashville","Boston","Chicago","Seattle","Miami","Philly","Dallas","Houston","SF","LA","DC","Tampa","Orlando","Cleveland","Pittsburgh","Minneapolis","St. Louis","Charlotte","Indy","Vegas","KC","Sacramento","Cincinnati","Madison","Tulsa","Boise","Albany"];
const X_JOBS = ["software engineer","teacher","nurse","welder","barista","writer","grad student","trucker","line cook","realtor","analyst","mechanic","accountant","dental hygienist","UX designer","postdoc","tax attorney","EMT","trainer","day trader","barber","comedian","data scientist","cop","farmer","pastor","journalist","line worker","sales rep","copywriter"];
const X_INTERESTS = ["college football","NBA","Formula 1","gardening","baking","crypto","retro gaming","linux","DnD","craft beer","jazz","running","powerlifting","film","cooking","photography","hiking","fishing","fantasy football","metal","hip-hop","anime","star wars","trek","marvel"];
const X_CAUSES = ["YIMBY","union strong","2A","abolish the EC","ranked choice voting","term limits","free Palestine","Stand With Ukraine","tax the rich","secure the border","abolish ICE","Medicare for all","school choice","civil rights","free speech absolutist","climate action"];
const X_PASTS = ["WSJ reporter","Goldman trader","Hill staffer","Pentagon analyst","Marine","Apple engineer","Google PM","McKinsey","Teach for America","Peace Corps"];
const X_PODCASTS = ["Off the Record","The Late Read","Loud & Clear","Sidewinder","First Draft","Cross Examination","Out of Office","Vibes Only","The Spin","Pourover"];
const X_ORGS = [
  { name: "Reuters Politics", handle: "ReutersPol", bio: "Breaking US political news from Reuters." },
  { name: "Bloomberg Markets", handle: "Bloomberg", bio: "Markets, business, and the economy." },
  { name: "POLITICO", handle: "politico", bio: "Politics, policy, power." },
  { name: "The Daily Wire", handle: "realDailyWire", bio: "News for the right." },
  { name: "Mother Jones", handle: "MotherJones", bio: "Smart, fearless journalism." },
  { name: "The Onion", handle: "TheOnion", bio: "America's Finest News Source." },
  { name: "AP Politics", handle: "AP_Politics", bio: "Politics coverage from The Associated Press." },
  { name: "WSJ Opinion", handle: "WSJopinion", bio: "Editorial Page of The Wall Street Journal." },
  { name: "NPR Politics", handle: "nprpolitics", bio: "Coverage of politics and policy from NPR." },
  { name: "The Atlantic", handle: "TheAtlantic", bio: "Of no party or clique since 1857." },
  { name: "National Review", handle: "NRO", bio: "Standard-bearer of American conservatism." },
  { name: "Axios", handle: "axios", bio: "Smart Brevity. News worthy of your time." },
  { name: "ProPublica", handle: "propublica", bio: "Investigative journalism in the public interest." },
  { name: "FoxNews", handle: "FoxNews", bio: "Fair. Balanced. Unafraid." },
  { name: "MSNBC", handle: "MSNBC", bio: "The place for politics." },
  { name: "CNN Politics", handle: "CNNPolitics", bio: "Political news from CNN." },
];
const X_PUNDIT_NAMES = [
  { name: "Marcus Wendell", handle: "marcuswpolitics", bio: "Political columnist. Three-time Pulitzer finalist. Coffee snob." },
  { name: "Imani Brooks", handle: "imanibrooks", bio: "Senior fellow @ Brookings. Voting rights, polarization, civil society." },
  { name: "Ted Halloran", handle: "tedhalloran", bio: "Conservative strategist. Former Senate comms. Dad x3." },
  { name: "Reese Vega", handle: "reesev", bio: "Foreign affairs. Was in Kabul; now in DC." },
  { name: "Hannah Klein", handle: "hannahklein", bio: "Economics writer. Markets, monetary policy, vibes." },
  { name: "Jamal Owens", handle: "jamalowens", bio: "Political comedy podcast. Recovering staffer." },
  { name: "Priya Anand", handle: "priyaanand", bio: "Tech + policy. Ex-FTC. Skeptic by trade." },
  { name: "Cole Sutherland", handle: "colesuth", bio: "Defense reporter. Pentagon hallway lurker." },
  { name: "Naomi Park", handle: "naomi_park", bio: "Climate beat. Wildfires, floods, the future." },
  { name: "Dustin Hayes", handle: "dustinhayes", bio: "Sports-to-politics pipeline. Hot takes, warm heart." },
  { name: "Liana Cruz", handle: "lianacruz", bio: "Immigration policy. Border to Capitol." },
  { name: "Brandon Wolf", handle: "brandonwolf", bio: "Court reporter. SCOTUS nerd. Recovering law student." },
  { name: "Sage Romero", handle: "sageromero", bio: "Polling, demographics, the gap between vibes and data." },
];

function pseudoRand(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return ((h >>> 0) % 1_000_000) / 1_000_000; };
}
function pick<T>(arr: T[], rng: () => number): T { return arr[Math.floor(rng() * arr.length)]; }

async function seedXUsers(supabase: any, campaign_id: string) {
  const { data: c } = await supabase.from("campaigns").select("id, president_name, party, start_year, current_week").eq("id", campaign_id).single();
  if (!c) throw new Error("Campaign not found");
  const { data: existing } = await supabase.from("x_users").select("id, ref_kind, cabinet_member_id").eq("campaign_id", campaign_id);
  const have = new Set((existing || []).map((x: any) => `${x.ref_kind}:${x.cabinet_member_id || ""}`));
  const rng = pseudoRand(campaign_id);

  const rows: any[] = [];

  // POTUS — gray gov checkmark. Realistic 25-50M followers.
  if (!(existing || []).some((x: any) => x.ref_kind === "potus")) {
    rows.push({
      campaign_id, ref_kind: "potus", handle: "POTUS",
      display_name: c.president_name, verified_kind: "gray",
      bio: `${c.party === "Democratic" ? "45th" : "46th"} President of the United States.`,
      follower_count: 25_000_000 + Math.floor(rng() * 25_000_000),
      following_count: 24 + Math.floor(rng() * 40),
      persona: "potus",
      joined_year: 2017,
      is_followed_by_potus: false,
    });
  }

  // Cabinet — GRAY gov checkmark. Handle = "Sec" + Surname. POTUS auto-follows all.
  const surname = (full: string) => {
    const parts = (full || "").trim().split(/\s+/);
    const last = parts[parts.length - 1] || full || "";
    return last.replace(/[^A-Za-z]/g, "");
  };
  const { data: cab } = await supabase.from("cabinet_members").select("id, name, role, persona").eq("campaign_id", campaign_id);
  for (const m of (cab || [])) {
    if ((existing || []).some((x: any) => x.cabinet_member_id === m.id)) continue;
    const sn = surname(m.name);
    const handle = "Sec" + (sn || "").slice(0, 14);
    rows.push({
      campaign_id, ref_kind: "cabinet", cabinet_member_id: m.id,
      handle: handle || ("Sec" + Math.floor(rng() * 9999)),
      display_name: m.name, verified_kind: "gray",
      bio: `${m.role}. ${m.persona || ""}`.slice(0, 160),
      follower_count: 500_000 + Math.floor(rng() * 4_500_000),
      following_count: 100 + Math.floor(rng() * 800),
      persona: "official",
      joined_year: 2014,
      is_followed_by_potus: true,
    });
  }

  // Backfill existing cabinet rows: enforce GRAY check + SecSurname handle.
  for (const ex of (existing || []) as any[]) {
    if (ex.ref_kind !== "cabinet" || !ex.cabinet_member_id) continue;
    const m = (cab || []).find((c: any) => c.id === ex.cabinet_member_id);
    if (!m) continue;
    const newHandle = "Sec" + (surname(m.name) || "").slice(0, 14);
    await supabase.from("x_users")
      .update({ verified_kind: "gray", handle: newHandle, is_followed_by_potus: true })
      .eq("id", ex.id);
  }


  const existingPublic = (existing || []).filter((x: any) => x.ref_kind === "public" || x.ref_kind === "org" || x.ref_kind === "pundit").length;
  const need = Math.max(0, 280 - existingPublic);

  // Orgs (gold) — 8
  for (let i = 0; i < Math.min(X_ORGS.length, need); i++) {
    const o = X_ORGS[i];
    rows.push({
      campaign_id, ref_kind: "org", handle: o.handle, display_name: o.name, verified_kind: "gold",
      bio: o.bio, follower_count: 1_000_000 + Math.floor(rng() * 8_000_000), following_count: 1000 + Math.floor(rng() * 4000),
      persona: "news_org", joined_year: 2009 + Math.floor(rng() * 6),
    });
  }
  // Pundits (blue)
  for (let i = 0; i < Math.min(X_PUNDIT_NAMES.length, Math.max(0, need - X_ORGS.length)); i++) {
    const p = X_PUNDIT_NAMES[i];
    rows.push({
      campaign_id, ref_kind: "pundit", handle: p.handle, display_name: p.name, verified_kind: "blue",
      bio: p.bio, follower_count: 80_000 + Math.floor(rng() * 600_000), following_count: 500 + Math.floor(rng() * 2000),
      persona: "pundit", joined_year: 2010 + Math.floor(rng() * 8),
    });
  }
  // Public 150-orgs-pundits ~ 136
  let n = 0; let attempts = 0;
  const used = new Set<string>(rows.map(r => r.handle.toLowerCase()));
  const target = Math.max(0, need - X_ORGS.length - X_PUNDIT_NAMES.length);
  while (n < target && attempts < target * 6) {
    attempts++;
    const first = pick(X_FIRST_NAMES, rng); const last = pick(X_LAST_NAMES, rng);
    const r = rng();
    // 40% none, 45% blue, then 15% blue-pro (still blue)
    const verified_kind = r < 0.40 ? "none" : "blue";
    let handle: string;
    if (verified_kind === "blue") {
      handle = (first + last).toLowerCase() + (rng() < 0.3 ? String(Math.floor(rng() * 99)) : "");
    } else {
      // unprofessional handle
      const tags = ["xx","420","_","69","999","_real","_official","tx","fla","ny","ohio","dr","mr","ms"];
      handle = (pick(X_INTERESTS, rng).replace(/\s/g, "") + pick(tags, rng) + Math.floor(rng() * 99)).toLowerCase().slice(0, 15);
    }
    if (used.has(handle.toLowerCase())) continue;
    used.add(handle.toLowerCase());
    const tpl = pick(X_BIO_TEMPLATES, rng);
    const bio = tpl
      .replace("${city}", pick(X_CITIES, rng))
      .replace("${city2}", pick(X_CITIES, rng))
      .replace("${job}", pick(X_JOBS, rng))
      .replace("${cause}", pick(X_CAUSES, rng))
      .replace("${interest}", pick(X_INTERESTS, rng))
      .replace("${interest2}", pick(X_INTERESTS, rng))
      .replace("${past}", pick(X_PASTS, rng))
      .replace("${podcast}", pick(X_PODCASTS, rng))
      .replace("${kids}", String(1 + Math.floor(rng() * 4)));
    const followers = verified_kind === "blue"
      ? 2_000 + Math.floor(rng() * 80_000)
      : 50 + Math.floor(rng() * 4_000);
    rows.push({
      campaign_id, ref_kind: "public",
      handle, display_name: `${first} ${last}`, verified_kind, bio,
      follower_count: followers, following_count: 100 + Math.floor(rng() * 1500),
      persona: "public", joined_year: 2009 + Math.floor(rng() * 16),
    });
    n++;
  }

  if (rows.length === 0) return { ok: true, created: 0, already: (existing || []).length };
  // Upsert in chunks; ignore unique-handle conflicts so re-runs are safe.
  const chunkSize = 50;
  let created = 0;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const slice = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from("x_users").upsert(slice, { onConflict: "campaign_id,handle", ignoreDuplicates: true });
    if (error) console.error("seedXUsers chunk error:", error.message);
    else created += slice.length;
  }
  return { ok: true, created };
}

// Auto-sign any bills that the President didn't act on by week's end.
async function autoSignPendingBills(supabase: any, campaign_id: string, week: number) {
  const { data: pending } = await supabase.from("bills").select("*")
    .eq("campaign_id", campaign_id).eq("status", "pending_signature").lt("week_proposed", week + 1);
  if (!pending || pending.length === 0) return;
  for (const b of pending) {
    if (b.week_proposed >= week) continue; // proposed this same tick — give POTUS time
    await applyBillEffects(supabase, campaign_id, b.effects || {});
    await supabase.from("bills").update({
      status: "signed", potus_action: "auto_signed", week_resolved: week,
    }).eq("id", b.id);
  }
}

// Single-bill weekly generator (replaces 'Convene Floor').
async function generateWeeklyBill(supabase: any, campaign_id: string) {
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) return;
  const { data: dupe } = await supabase.from("bills").select("id")
    .eq("campaign_id", campaign_id).eq("week_proposed", c.current_week).limit(1);
  if ((dupe?.length ?? 0) > 0) return;
  const cong = campaignCongress(c);
  const tool = {
    type: "function", function: {
      name: "one_bill",
      parameters: { type: "object", properties: {
        title: { type: "string" },
        summary: { type: "string", description: "2 sentences." },
        sponsor: { type: "string" },
        sponsor_party: { type: "string", enum: ["Democratic","Republican","Independent","Bipartisan"] },
        topic: { type: "string", enum: ["economy","healthcare","defense","immigration","energy","tech","education","social","foreign_policy","infrastructure","judicial","civil_rights"] },
        ideology_tilt: { type: "number" },
        effects: { type: "object", properties: {
          approval: { type: "number" }, economy: { type: "number" }, party_stability: { type: "number" },
          congress_approval: { type: "number" }, potus_congress_approval: { type: "number" },
        }},
      }, required: ["title","summary","sponsor","sponsor_party","topic","ideology_tilt","effects"] },
    },
  };
  const sys = "Generate ONE realistic US bill moving through Congress this week. Major reforms ±5-8, minor bills ±1-3. Never reuse a title.";
  const userMsg = `Week ${c.current_week}. House ${cong.house_dem}D/${cong.house_rep}R, Senate ${cong.senate_dem}D/${cong.senate_rep}R. Approval ${c.approval}, economy ${c.economy_score ?? 50}.`;
  let b: any;
  try { b = await callAI([{ role: "system", content: sys }, { role: "user", content: userMsg }], { tool }); }
  catch (e) { console.error("generateWeeklyBill AI error:", e); return; }
  if (!b?.title) return;
  const tilt = Math.max(-1, Math.min(1, Number(b.ideology_tilt) || 0));
  const demProb = clamp(0.5 - tilt * 0.45 + (b.sponsor_party === "Democratic" ? 0.2 : b.sponsor_party === "Bipartisan" ? 0.1 : 0) + (Math.random() - 0.5) * 0.15, 0.05, 0.95);
  const repProb = clamp(0.5 + tilt * 0.45 + (b.sponsor_party === "Republican" ? 0.2 : b.sponsor_party === "Bipartisan" ? 0.1 : 0) + (Math.random() - 0.5) * 0.15, 0.05, 0.95);
  const hYea = Math.round(cong.house_dem * demProb + cong.house_rep * repProb);
  const hNay = (cong.house_dem + cong.house_rep) - hYea;
  const sYea = Math.round(cong.senate_dem * demProb + cong.senate_rep * repProb);
  const sNay = (cong.senate_dem + cong.senate_rep) - sYea;
  const houseMaj = Math.floor((cong.house_dem + cong.house_rep) / 2) + 1;
  const senateMaj = Math.floor((cong.senate_dem + cong.senate_rep) / 2) + 1;
  const passedBoth = hYea >= houseMaj && sYea >= senateMaj;
  const status = passedBoth ? "pending_signature" : (hYea < houseMaj ? "failed_house" : "failed_senate");
  const fx: any = {};
  for (const k of ["approval","economy","party_stability","congress_approval","potus_congress_approval"]) {
    const v = Number(b.effects?.[k] || 0);
    if (v !== 0) fx[k] = Math.max(-8, Math.min(8, v));
  }
  await supabase.from("bills").insert({
    campaign_id, week_proposed: c.current_week,
    week_resolved: passedBoth ? null : c.current_week,
    title: String(b.title).slice(0, 200), summary: String(b.summary).slice(0, 800),
    sponsor: String(b.sponsor).slice(0, 120),
    sponsor_party: b.sponsor_party, topic: b.topic, status,
    house_yea: hYea, house_nay: hNay, senate_yea: sYea, senate_nay: sNay, effects: fx,
  });
}

async function weeklyAmbientTweets(supabase: any, campaign_id: string) {
  const { data: c } = await supabase.from("campaigns").select("id, current_week, president_name, active_events").eq("id", campaign_id).single();
  if (!c) return { ok: false };
  // Ensure pre-gen users exist.
  await seedXUsers(supabase, campaign_id);
  const { data: users } = await supabase.from("x_users").select("*")
    .eq("campaign_id", campaign_id).in("ref_kind", ["public","pundit","org"]);
  if (!users || users.length === 0) return { ok: false };
  // Skip if we already posted ambient tweets this week.
  const { data: have } = await supabase.from("tweets").select("id")
    .eq("campaign_id", campaign_id).eq("week", c.current_week).is("reply_to", null).not("x_user_id", "is", null).limit(1);
  if ((have?.length ?? 0) > 0) return { ok: true, skipped: true };

  // Pick 3-5 from a larger recurring cast so the same faces return without feeling tiny.
  const cast = [...users].sort((a: any, b: any) => String(a.id).localeCompare(String(b.id))).slice(0, 60);
  const shuffled = [...cast].sort(() => Math.random() - 0.5).slice(0, 3 + Math.floor(Math.random() * 3));
  const events = (c.active_events || []).slice(0, 3).map((e: any) => `${e.title}: ${(e.summary || "").slice(0,100)}`).join(" | ") || "(no active crisis)";
  const sys = "You write short realistic X/Twitter posts (max 240 chars). Voice MUST match the user's bio/persona — pundits are sharp, news orgs are headline-style, randos can be off-topic, snarky, or about daily life. About half should reference current events, the rest off-topic (sports, weather, food, opinions, memes).";
  const userMsg = `Active US events: ${events}\nWrite one tweet for EACH user below. Match their voice strictly.\n${shuffled.map((u, i) => `${i+1}. @${u.handle} — ${u.display_name} (${u.persona}) — bio: ${u.bio}`).join("\n")}`;
  const tool = {
    type: "function", function: { name: "ambient", parameters: {
      type: "object", properties: { posts: { type: "array", items: { type: "object", properties: {
        idx: { type: "integer" }, content: { type: "string" },
      }, required: ["idx","content"] } } }, required: ["posts"],
    } },
  };
  let result: any;
  try { result = await callAI([{ role: "system", content: sys }, { role: "user", content: userMsg }], { tool }); }
  catch (e) { console.error("weeklyAmbientTweets AI error:", e); return { ok: false }; }
  const posts = Array.isArray(result?.posts) ? result.posts : [];
  for (const p of posts) {
    const u = shuffled[((p.idx || 1) - 1) % shuffled.length];
    if (!u) continue;
    const authorType = u.ref_kind === "pundit" ? "pundit" : u.ref_kind === "org" ? "politician" : "public";
    // Realistic engagement: news orgs / pundits 10K-200K, public 100-30K, rare 2% viral up to 2M.
    const baseLikes =
      u.ref_kind === "org" || u.ref_kind === "pundit"
        ? 10_000 + Math.floor(Math.random() * 190_000)
        : 100 + Math.floor(Math.random() * 30_000);
    const likes = Math.random() < 0.02 ? baseLikes + Math.floor(Math.random() * 2_000_000) : baseLikes;
    const retweets = Math.floor(likes / (4 + Math.random() * 8));
    await supabase.from("tweets").insert({
      campaign_id, week: c.current_week,
      author_handle: "@" + u.handle, author_name: u.display_name,
      author_type: authorType, verified_kind: u.verified_kind, x_user_id: u.id,
      content: String(p.content || "").slice(0, 280),
      likes, retweets,
    });
  }
  return { ok: true, posted: posts.length };
}


// === HIDDEN: Storm Congress / Dictator Path ==================================
// Gated client-side AND server-side on: military_loyalty>=85.
// On success: regime=dictatorship, congress dissolved, democracy crashes,
// non-loyalist staff bolt, allies sever ties. On failure: impeachment_risk
// spikes and ~40% chance a civil-war conflict spawns.
async function stormCongress(supabase: any, payload: any) {
  const { campaign_id } = payload || {};
  if (!campaign_id) return { error: "campaign_id required" };
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).maybeSingle();
  if (!c) return { error: "campaign not found" };

  const mil = { ...(c.military_stats || {}) };
  const loyalty = Number(mil.loyalty ?? 75);
  const approval = Number(c.approval ?? 50);
  const mods = { ...(c.mods || {}) };
  const stats = { ...(c.stats || {}) };
  const democracy = Number(stats.democracy_health ?? 90);

  if (loyalty < 85) return { error: "Requirements not met." };

  // success chance: hard even at 85 loyalty, easier near total military capture.
  const successChance = Math.max(0.15, Math.min(0.9,
    0.28 + (loyalty - 85) * 0.018 - (democracy / 350) - (approval > 55 ? 0.12 : 0)
  ));
  const roll = Math.random();
  const succeeded = roll < successChance;

  if (succeeded) {
    mods.regime = "dictatorship";
    mods.regime_started_week = c.current_week;
    stats.democracy_health = 5;
    stats.ideology_lean = Math.max(-100, Math.min(100, Number(stats.ideology_lean ?? 0) + 40));
    const newApproval = Math.max(8, approval - 35);
    // dissolve congress
    const cong = { ...(c.congress_detail || {}),
      house_dem: 0, house_rep: 0, senate_dem: 0, senate_rep: 0,
      congress_approval: 5, potus_congress_approval: 0, dissolved: true };
    // non-loyalist staff resign
    const { data: staff } = await supabase.from("cabinet_members").select("id,role,persona,loyalty").eq("campaign_id", campaign_id);
    const resignIds: string[] = [];
    for (const s of (staff || [])) {
      const personaLoyal = /loyal|hardline|partisan|enforcer/i.test(String(s.persona || ""));
      const sLoyalty = Number((s as any).loyalty ?? (personaLoyal ? 80 : 40));
      if (sLoyalty < 55) resignIds.push(s.id);
    }
    if (resignIds.length) await supabase.from("cabinet_members").delete().in("id", resignIds);
    await supabase.from("campaigns").update({
      approval: newApproval, military_stats: mil, mods, stats, congress_detail: cong,
    }).eq("id", campaign_id);
    return { ok: true, succeeded: true, roll, successChance,
      message: `Troops surrounded the Capitol. Congress dissolved. ${resignIds.length} cabinet members resigned in protest. Democracy index: 5/100.` };
  }

  // FAILURE — impeachment / civil war risk
  mil.loyalty = Math.max(0, loyalty - 20);
  stats.democracy_health = Math.max(0, democracy - 10);
  const newApproval = Math.max(5, approval - 25);
  mods.impeachment_risk = Math.min(100, Number(mods.impeachment_risk ?? 0) + 60);
  mods.last_storm_fail_week = c.current_week;

  let civilWarStarted = false;
  if (Math.random() < 0.4) {
    civilWarStarted = true;
    await supabase.from("conflicts").insert({
      campaign_id, enemy: "Constitutional Loyalists", theater: "United States",
      enemy_kind: "civil_war", status: "active", started_week: c.current_week,
      escalation: 100, objective: "Seize control of the federal government",
      us_deployed: {}, enemy_forces: { troops: 85000, tanks: 300, aircraft: 80 }, public_support: 15,
      summary: "CIVIL WAR — Loyalist forces and constitutional defenders engage after the failed coup. State capitals declaring allegiance hour by hour.",
    });
  }

  await supabase.from("campaigns").update({
    approval: newApproval, military_stats: mil, mods, stats,
  }).eq("id", campaign_id);

  return { ok: true, succeeded: false, roll, successChance, civilWarStarted,
    message: civilWarStarted
      ? "The coup collapsed. Generals split. Civil war has begun. The House is drafting articles of impeachment as you read this."
      : "The coup collapsed. The Capitol held. Impeachment proceedings begin. Your approval is in freefall." };
}

// === Federal action on a specific state (from Sit Room Nation map) ============
async function federalStateAction(supabase: any, payload: any) {
  const { campaign_id, state, kind } = payload || {};
  if (!campaign_id || !state || !kind) return { error: "campaign_id, state, kind required" };
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).maybeSingle();
  if (!c) return { error: "campaign not found" };
  const sa = { ...(c.state_approval || {}) };
  const cur = Number(sa[state] ?? 50);
  const stats = { ...(c.stats || {}) };
  let stateDelta = 0; let approvalDelta = 0; let debtDelta = 0; let unrestNote = "";
  switch (kind) {
    case "Deploy National Guard":
      stateDelta = +5; approvalDelta = -1; unrestNote = "Guard mobilized to restore order."; break;
    case "Federal Disaster Aid":
      stateDelta = +6; approvalDelta = +1; debtDelta = +0.04; unrestNote = "Emergency aid disbursed."; break;
    case "FBI Task Force":
      stateDelta = +2; approvalDelta = 0; unrestNote = "Federal task force deployed."; break;
    case "Federal Infrastructure Grant":
      stateDelta = +4; approvalDelta = +1; debtDelta = +0.08; unrestNote = "Infrastructure grant signed."; break;
    case "Emergency Declaration":
      stateDelta = +1; approvalDelta = -2; unrestNote = "Emergency powers invoked — civil-liberty backlash."; break;
    default: return { error: "unknown action" };
  }
  sa[state] = Math.max(0, Math.min(100, Math.round(cur + stateDelta)));
  if (debtDelta) stats.national_debt_trillion = Number(((stats.national_debt_trillion ?? 34.5) + debtDelta).toFixed(2));
  const newApproval = Math.max(0, Math.min(100, Math.round((Number(c.approval) || 50) + approvalDelta)));
  await supabase.from("campaigns").update({
    state_approval: sa, stats, approval: newApproval,
  }).eq("id", campaign_id);
  return { ok: true, state, kind, note: unrestNote, new_state_value: sa[state] };
}

// ============= UK-EXCLUSIVE: Prime Minister's Questions =============
// Generate a fresh PMQs session — 3 punchy questions from real Opposition
// leaders + backbenchers, each with 3 response options (statesman / attack /
// deflect) and effects. The player picks answers in the UI and the
// `uk_pmqs_answer` action applies stat/commons/approval deltas.
async function ukPMQs(supabase: any, payload: any) {
  const { campaign_id } = payload || {};
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) return { error: "campaign not found" };
  if (c.country !== "UK") return { error: "PMQs is UK-only" };
  const year = Number(c.start_year || 2026) + Math.floor(((c.current_week || 1) - 1) / 52);
  const commons = Number(c.house_support ?? 320);
  const approval = Number(c.approval || 50);
  const activeEvents = ((c.active_events || []) as any[]).slice(0, 4).map((e: any) => `${e.title} — ${e.description || ""}`).join("\n");
  const sys = `${localeDirective("UK")}
You are scripting a live PRIME MINISTER'S QUESTIONS session in the House of Commons.
The PM is ${c.president_name} (${c.party}), year ${year}.
Commons friendly MPs: ${commons} of 650. Approval: ${Math.round(approval)}%.
Active issues:\n${activeEvents || "(none — quiet week)"}

Generate a session of 3 questions. Mix voices: the Leader of the Opposition (LOTO), an aggressive backbencher, and one from the PM's own side (loyalist softball OR a rebel MP challenging their own front bench). Each question is:
- 1–3 sentences, sharp, in Commons register ("Will the Prime Minister confirm…", "Is the Right Honourable Member aware…", "Order! Order!"). Reference REAL current issues from the active_events list where relevant.
- Followed by 3 response options: a STATESMAN answer (measured, dignified), an ATTACK answer (partisan, aggressive), and a DEFLECT answer (evasive / joke / pivot). Each option gets small integer deltas (approval −4..+4, commons_support −6..+6, party_stability −5..+5).
Make it feel like real PMQs — hecklers, jeers, dispatch box theatrics.`;
  const tool = {
    type: "function",
    function: {
      name: "pmqs_session",
      parameters: {
        type: "object",
        properties: {
          questions: {
            type: "array", minItems: 3, maxItems: 3,
            items: { type: "object", required: ["asker","role","question","options"], properties: {
              asker: { type: "string" },
              role: { type: "string", description: "e.g. Leader of the Opposition, MP for X (Con), MP for Y (Lab), Father of the House" },
              question: { type: "string" },
              options: {
                type: "array", minItems: 3, maxItems: 3,
                items: { type: "object", required: ["kind","text","approval_delta","commons_support_delta","party_stability_delta"], properties: {
                  kind: { type: "string", enum: ["statesman","attack","deflect"] },
                  text: { type: "string" },
                  approval_delta: { type: "integer" },
                  commons_support_delta: { type: "integer" },
                  party_stability_delta: { type: "integer" },
                } },
              },
            } },
          },
        },
        required: ["questions"],
      },
    },
  };
  const out = await callAI([{ role: "system", content: sys }, { role: "user", content: "Compose today's PMQs session." }], { tool, country: "UK" });
  return { ok: true, session: out };
}

async function ukPMQsAnswer(supabase: any, payload: any) {
  const { campaign_id, answers } = payload || {};
  const { data: c } = await supabase.from("campaigns").select("*").eq("id", campaign_id).single();
  if (!c) return { error: "campaign not found" };
  if (c.country !== "UK") return { error: "PMQs is UK-only" };
  let dApr = 0, dCommons = 0, dParty = 0;
  for (const a of (answers || [])) {
    dApr += Number(a?.approval_delta || 0);
    dCommons += Number(a?.commons_support_delta || 0);
    dParty += Number(a?.party_stability_delta || 0);
  }
  // Clamp effect
  dApr = Math.max(-12, Math.min(12, dApr));
  dCommons = Math.max(-18, Math.min(18, dCommons));
  dParty = Math.max(-15, Math.min(15, dParty));
  const stats = { ...(c.stats || {}) };
  if (typeof stats.party_stability === "number") stats.party_stability = Math.max(0, Math.min(100, stats.party_stability + dParty));
  const newApproval = Math.max(0, Math.min(100, Math.round((Number(c.approval) || 50) + dApr)));
  const newHouse = Math.max(0, Math.min(650, Math.round((Number(c.house_support) || 320) + dCommons)));
  await supabase.from("campaigns").update({
    approval: newApproval,
    house_support: newHouse,
    stats,
  }).eq("id", campaign_id);
  return { ok: true, approval_delta: dApr, commons_delta: dCommons, party_delta: dParty, new_approval: newApproval, new_house_support: newHouse };
}

