import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PresidentialSeal } from "@/components/PresidentialSeal";
import flagUS from "@/assets/flag-us.png";
import flagUK from "@/assets/flag-uk.png";
import sealCabinet from "@/assets/seal-cabinet.png";



import { Plus, LogOut, ChevronRight, Shield, Trash2, Crown, Briefcase, Sparkles, Lock, Calendar, Wand as Wand2, Settings2, Star } from "lucide-react";
import { toast } from "sonner";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useIsPremium } from "@/hooks/useIsPremium";
import { useIsUltimate } from "@/hooks/useIsUltimate";
import { AdminPanel } from "@/components/AdminPanel";
import { PremiumLockDialog } from "@/components/PremiumLockDialog";
import { HighlightSettingsDialog } from "@/components/HighlightSettingsDialog";
import { ViewModeSwitcher } from "@/components/ViewModeSwitcher";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DEPT_LIST, DeptKey } from "@/lib/departments";
import { INHERITED_WARS, POTUS_PRESETS, ERA_YEARS, UK_PM_PRESETS, UK_ERA_YEARS, UK_SCENARIOS, type PotusPreset, type UKPMPreset } from "@/lib/eras";
import { PARTY_COLORS } from "@/lib/parties";

const FREE_CAMPAIGN_CAP = 3;
const PREMIUM_CAMPAIGN_CAP = 5;
const PARTIES_US = ["Democratic", "Republican", "Independent", "Libertarian", "Green", "Forward", "Constitution", "Socialist"];
const PARTIES_UK = ["Labour", "Conservative", "Liberal Democrat", "Reform UK", "Green", "SNP"];
const STATES = ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia","Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"];
const UK_REGIONS = ["London","South East","South West","East of England","East Midlands","West Midlands","Yorkshire & Humber","North East","North West","Scotland","Wales","Northern Ireland"];

type Step = "list" | "mode" | "dept" | "preset" | "country" | "form" | "values" | "cabinet" | "scenario" | "year" | "mods";
type Mode = "potus" | "secretary" | "uk";
type Stance = "agree" | "neutral" | "disagree";

type ModFlags = {
  lucky_streak?: boolean;
  god_mode?: boolean;
  iron_will?: boolean;
  speedrun?: boolean;
  election_minigame?: boolean;
  admin_mode?: boolean;
  air_force_one?: boolean;
  hardcore?: boolean;
  social_stats?: boolean;
  space_agency?: boolean;
  nsfw_mode?: boolean;
  chaos_mode?: boolean;
  alt_history?: boolean;
  paranormal?: boolean;
  spy_mode?: boolean;
  supreme_court?: boolean;
  strategic_mode?: boolean;
  natural_disasters?: boolean;
  lobbies?: boolean;
  congress_support?: number; // 0 = no presence, 50 = neutral split, 100 = supermajority
};

const ISSUES_US: { key: string; label: string; agree: string; disagree: string }[] = [
  { key: "abortion", label: "Abortion rights", agree: "Pro-choice", disagree: "Pro-life" },
  { key: "guns", label: "Stricter gun control", agree: "Stricter laws", disagree: "Protect 2A" },
  { key: "healthcare", label: "Universal healthcare", agree: "Single-payer", disagree: "Private market" },
  { key: "immigration", label: "Open immigration", agree: "More open", disagree: "Restrict" },
  { key: "climate", label: "Aggressive climate action", agree: "Green New Deal", disagree: "Drill, baby, drill" },
  { key: "taxes", label: "Higher taxes on the wealthy", agree: "Tax the rich", disagree: "Cut taxes" },
  { key: "military", label: "Larger military budget", agree: "Boost defense", disagree: "Cut Pentagon" },
  { key: "trade", label: "Free trade & globalism", agree: "Free trade", disagree: "Protectionism" },
  { key: "lgbtq", label: "Expand LGBTQ+ rights", agree: "Expand", disagree: "Roll back" },
  { key: "deathpenalty", label: "Death penalty", agree: "Support", disagree: "Abolish" },
];

const ISSUES_UK: { key: string; label: string; agree: string; disagree: string }[] = [
  { key: "nhs", label: "NHS funding & structure", agree: "Fund & protect", disagree: "Reform & marketise" },
  { key: "immigration", label: "Immigration policy", agree: "Openness", disagree: "Cap & control" },
  { key: "brexit_eu", label: "Relationship with the EU", agree: "Rejoin / align", disagree: "Full sovereignty" },
  { key: "monarchy", label: "The monarchy", agree: "Reform / abolish", disagree: "Defend the Crown" },
  { key: "tax_rich", label: "Tax the wealthy more", agree: "Soak the rich", disagree: "Lower taxes" },
  { key: "climate", label: "Net Zero by 2050", agree: "Accelerate", disagree: "Slow down" },
  { key: "unions", label: "Trade union rights", agree: "Strengthen", disagree: "Restrict strikes" },
  { key: "defence", label: "Defence & Trident", agree: "Full modernisation", disagree: "Cut / abolish" },
  { key: "scotland", label: "Scottish independence", agree: "Allow IndyRef2", disagree: "Never" },
  { key: "housing", label: "House-building & planning", agree: "Build baby build", disagree: "Protect the greenbelt" },
];

// Default alias; UK campaigns will override at runtime.
const ISSUES = ISSUES_US;

const CABINET_ARCHETYPES: { key: string; label: string; desc: string; emoji: string }[] = [
  { key: "experienced", label: "Experienced Veterans", desc: "Seasoned hands. Competent, low drama, sometimes boring.", emoji: "🎖️" },
  { key: "young", label: "Young & Hungry", desc: "Fresh faces, big ideas, frequent rookie mistakes.", emoji: "🚀" },
  { key: "mixed", label: "Mixed Team of Rivals", desc: "A balance of vets, rising stars, and outsiders.", emoji: "⚖️" },
  { key: "populist", label: "Populist Outsiders", desc: "Celebrities, CEOs, podcasters. Loud, unpredictable, gaffe-prone.", emoji: "📣" },
  { key: "loyalists", label: "Loyalists First", desc: "Devoted to you. Some skilled, many not — blinded by loyalty.", emoji: "🤝" },
];

const VP_CHOICES = [
  { key: "senator", label: "Senate veteran", desc: "Experienced dealmaker with an independent streak." },
  { key: "governor", label: "Swing-state governor", desc: "Executive record and a regional base." },
  { key: "loyalist", label: "Campaign loyalist", desc: "Fiercely loyal, thin on governing." },
  { key: "general", label: "Retired general", desc: "Strong on security, new to politics." },
  { key: "outsider", label: "Celebrity outsider", desc: "Popular, unpredictable, inexperienced." },
  { key: "rival", label: "Former rival", desc: "Capable and ambitious, not close to you." },
];

type Scenario = {
  key: string; label: string; emoji: string; desc: string;
  statOverrides?: Record<string, number>;
  relationOverrides?: Record<string, number>;
  approval?: number;
  premium?: boolean;
  years?: number[]; // if set, only available when startYear is one of these
  events: { title: string; description: string; severity: string }[];
};

const SCENARIOS: Scenario[] = [
  { key: "peacetime", label: "Peace & Prosperity", emoji: "🌅",
    desc: "Stable economy, friendly allies, no crises. A clean slate to build your legacy.", events: [] },
  { key: "recession", label: "Great Recession", emoji: "📉",
    desc: "Markets crashed weeks before inauguration. Unemployment surging, debt out of control.",
    statOverrides: { gdp_growth: -2.4, unemployment: 8.7, inflation: 6.5, consumer_confidence: 32, market_index: -18, national_debt_trillion: 38.2 },
    approval: 44,
    years: [2008, 2026],
    events: [
      { title: "Banking Sector in Freefall", description: "Three regional banks collapsed last week. Treasury demands an emergency response.", severity: "critical" },
      { title: "Mass Layoffs Sweep the Rust Belt", description: "Major auto and steel employers announce 80,000+ job cuts.", severity: "high" },
    ] },
  { key: "wwii", label: "WWII Endgame", emoji: "🪖",
    desc: "Allied victory in sight in Europe. Pacific war still raging. The bomb is months away.",
    statOverrides: { gdp_growth: 8.1, unemployment: 1.9, inflation: 2.3, consumer_confidence: 71, market_index: 12 },
    relationOverrides: { "United Kingdom": 96, "Soviet Union": 60, Germany: 5, Japan: 4, France: 88 },
    approval: 66,
    years: [1944],
    events: [
      { title: "Pacific Invasion Plans on Your Desk", description: "Joint Chiefs request a decision on Operation Downfall vs. continued bombing.", severity: "critical" },
      { title: "Manhattan Project Brief", description: "Oppenheimer reports the device is ready for the Trinity test.", severity: "critical" },
      { title: "Stalin Tests Yalta Lines", description: "Soviet forces push past agreed occupation zones in Poland.", severity: "high" },
    ] },
  { key: "cold_war", label: "Cold War Brink", emoji: "☢️",
    desc: "Two superpowers, one trigger. Berlin, Cuba, and Moscow all blink at once.",
    statOverrides: { market_index: -4, consumer_confidence: 51 },
    relationOverrides: { "Soviet Union": 8, Cuba: 5, "United Kingdom": 88, France: 78, Germany: 70 },
    approval: 60,
    years: [1960, 1964],
    events: [
      { title: "Soviet Missiles Spotted", description: "U-2 photos show medium-range nuclear missiles staging within strike range.", severity: "critical" },
      { title: "Berlin Crossing Closed", description: "East German guards seal the last corridor. Tanks face off at Checkpoint Charlie.", severity: "high" },
    ] },
  { key: "terror", label: "War on Terror", emoji: "💣",
    desc: "Coordinated attacks on US soil. Intelligence agencies scrambling, civil liberties on the line.",
    statOverrides: { consumer_confidence: 40, market_index: -6 },
    relationOverrides: { "Saudi Arabia": 45, Israel: 78, Afghanistan: 5, Iraq: 10 },
    approval: 58,
    years: [2000, 2004],
    events: [
      { title: "Coordinated Attacks Hit Three Cities", description: "Death toll rising. FBI requests sweeping surveillance powers.", severity: "critical" },
      { title: "Sleeper Cells Identified in Suburbs", description: "DHS demands warrantless detention authority.", severity: "high" },
      { title: "Public Demands Retaliation", description: "Polls show 71% support military strikes — target unclear.", severity: "high" },
    ] },
  { key: "civil_unrest", label: "Civil Unrest", emoji: "🔥",
    desc: "Cities on fire. Polarization at historic highs. Half the country thinks you stole the election.",
    statOverrides: { consumer_confidence: 35 }, approval: 41,
    years: [2026],
    events: [
      { title: "National Guard Deployed in 6 States", description: "Governors split on federal intervention. Protests turning violent.", severity: "critical" },
      { title: "Domestic Extremism Surges", description: "FBI warns of armed militias organizing openly.", severity: "high" },
    ] },
  { key: "gilded_calm", label: "End of History", emoji: "🕊️",
    desc: "Soviet Union gone. America unrivaled. Surplus on the books, only opportunity ahead.",
    statOverrides: { gdp_growth: 3.8, unemployment: 4.1, inflation: 2.1, consumer_confidence: 73, market_index: 14 },
    relationOverrides: { Russia: 65, China: 55 }, approval: 60,
    years: [1992],
    events: [
      { title: "Balkans on the Brink", description: "Ethnic cleansing reports out of Bosnia. UN paralyzed; allies look to Washington.", severity: "high" },
    ] },
  { key: "america_first", label: "America First", emoji: "🏛️",
    desc: "Populist mandate, trade wars on three fronts, the press at war with the West Wing.",
    statOverrides: { consumer_confidence: 49, market_index: 6 },
    relationOverrides: { China: 28, Mexico: 38, Canada: 70, "North Korea": 8 }, approval: 46,
    years: [2016, 2020, 2026],
    events: [
      { title: "Travel Ban Litigation", description: "Federal judges block the executive order. Base wants escalation.", severity: "high" },
      { title: "China Tariff Retaliation", description: "Beijing slaps $50B in counter-tariffs on soybeans and Boeing.", severity: "moderate" },
    ] },
  // ───── Premium scenarios ─────
  { key: "epidemic", label: "Global Pandemic", emoji: "🦠", premium: true,
    desc: "A novel pathogen is spreading fast. Hospitals overwhelmed, schools shuttered, public terrified.",
    statOverrides: { gdp_growth: -1.2, unemployment: 6.5, consumer_confidence: 38 },
    relationOverrides: { China: 25 }, approval: 48,
    years: [2026],
    events: [
      { title: "Outbreak Declared National Emergency", description: "CDC reports exponential case growth in 14 states. ICU capacity at 90%.", severity: "critical" },
      { title: "Vaccine Race Underway", description: "Pharma giants compete for federal contracts.", severity: "high" },
    ] },
  { key: "worldwar", label: "Brink of World War", emoji: "⚔️", premium: true,
    desc: "Great powers mobilizing. Treaty obligations dragging the US toward open conflict.",
    statOverrides: { market_index: -8, consumer_confidence: 42 },
    relationOverrides: { Russia: 12, China: 22, "United Kingdom": 88, France: 84, Germany: 80, Japan: 86 },
    approval: 55,
    years: [2026],
    events: [
      { title: "Russian Forces Cross NATO Border", description: "Article 5 invoked. Allies demand US troop commitments within 72 hours.", severity: "critical" },
      { title: "Chinese Naval Buildup in Taiwan Strait", description: "Pacific Command requests rules of engagement.", severity: "critical" },
    ] },
  { key: "climate", label: "Climate Catastrophe", emoji: "🌪️", premium: true,
    desc: "Once-a-century storms every month. Coastal cities flooding, breadbaskets drying, refugees in the millions.",
    statOverrides: { gdp_growth: -0.4, consumer_confidence: 39, market_index: -5 }, approval: 50,
    years: [2026],
    events: [
      { title: "Cat-6 Hurricane Strikes Gulf Coast", description: "Three states declare emergency. FEMA already overstretched.", severity: "critical" },
      { title: "Western Mega-Drought", description: "Lake Mead at dead pool. Seven states demand federal water rationing.", severity: "high" },
    ] },
  { key: "cyber", label: "Cyber Pearl Harbor", emoji: "💻", premium: true,
    desc: "Coordinated cyberattack just took down the grid, banks, and 911 across half the country.",
    statOverrides: { market_index: -14, consumer_confidence: 30 },
    relationOverrides: { Russia: 10, China: 18, "North Korea": 5 }, approval: 49,
    years: [2026],
    events: [
      { title: "East Coast Grid Dark", description: "NSA traces attack to a state actor. The Pentagon wants kinetic options on the table.", severity: "critical" },
      { title: "Banking System Frozen", description: "ATMs offline for 48 hours. Treasury fears bank runs when systems reboot.", severity: "critical" },
    ] },
  { key: "asteroid", label: "Planet Killer Inbound", emoji: "☄️", premium: true,
    desc: "NASA confirmed last night: a 2km object will impact Earth in 18 months. You haven't told the public.",
    statOverrides: { market_index: -2, consumer_confidence: 60 }, approval: 62,
    years: [2026],
    events: [
      { title: "Classified NASA Briefing", description: "Probability of impact: 97%. Decision needed on disclosure and deflection.", severity: "critical" },
      { title: "Russia and China Want In", description: "Foreign intel picked up the signal. They demand a joint mission — or they'll go public.", severity: "high" },
    ] },
  { key: "civil_war_2", label: "Second Civil War", emoji: "🏴", premium: true,
    desc: "Three states have refused federal court orders. Militias controlling counties. The Republic is fraying.",
    statOverrides: { consumer_confidence: 24, market_index: -22 }, approval: 38,
    years: [2026],
    events: [
      { title: "Texas Mobilizes State Guard", description: "Governor orders troops to block federal agents. Standoff at the border.", severity: "critical" },
      { title: "Joint Chiefs Request Clarity", description: "Pentagon brass quietly asks who they're supposed to obey if it comes to that.", severity: "critical" },
    ] },
];


export default function Campaigns() {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const { isAdmin, realAdmin } = useIsAdmin();
  const { isPremium } = useIsPremium();
  const { isUltimate } = useIsUltimate();
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<Step>("list");
  const [showSettings, setShowSettings] = useState(false);
  const [mode, setMode] = useState<Mode>("potus");
  const [deptKey, setDeptKey] = useState<DeptKey | null>(null);
  const [name, setName] = useState("");
  const [party, setParty] = useState("Democratic");
  const [state, setState] = useState("California");
  const [showAdmin, setShowAdmin] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<any>(null);
  const [values, setValues] = useState<Record<string, Stance>>(() => Object.fromEntries(ISSUES.map(i => [i.key, "neutral" as Stance])));
  const [archetype, setArchetype] = useState<string>("mixed");
  const [scenarioKey, setScenarioKey] = useState<string>("peacetime");
  const [customScenario, setCustomScenario] = useState<string>("");
  const [customScenarioOpen, setCustomScenarioOpen] = useState(false);
  const [startYear, setStartYear] = useState<number>(2026);
  const [presetKey, setPresetKey] = useState<string | null>(null);
  const [mods, setMods] = useState<ModFlags>({ election_minigame: true, lobbies: true });
  const [timeScale, setTimeScale] = useState<"week" | "month">("week");
  const [inheritWars, setInheritWars] = useState(true);
  const [vpName, setVpName] = useState("");
  const [vpProfile, setVpProfile] = useState("senator");
  const [vpOptions, setVpOptions] = useState<any[]>([]);
  const [vpPick, setVpPick] = useState<number | null>(null);
  const [vpLoading, setVpLoading] = useState(false);
  const generateVps = async () => {
    setVpLoading(true); setVpPick(null); setVpName("");
    const { data, error } = await supabase.functions.invoke("potus-ai", { body: { action: "generate_vp_options", president_name: name, party, home_state: state, start_year: startYear, values_positions: values } });
    setVpLoading(false);
    if (error || !data?.options?.length) { toast.error("Couldn't draft running mates. Try again."); return; }
    setVpOptions(data.options);
  };
  const pickVp = (i: number) => { const o = vpOptions[i]; setVpPick(i); setVpName(o.name); setVpProfile(o.profile); };
  const [premiumLock, setPremiumLock] = useState<{ feature: string; tier?: "premium" | "ultimate" } | null>(null);
  useEffect(() => { sessionStorage.removeItem("potus-intro"); }, []);
  useEffect(() => { if (step === "mods" && mode === "potus" && !presetKey && !vpOptions.length && !vpLoading) generateVps(); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  const [hoverState, setHoverState] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<string | null>(null);

  const cap = isUltimate ? Infinity : isPremium ? PREMIUM_CAMPAIGN_CAP : FREE_CAMPAIGN_CAP;
  const atCap = !isAdmin && campaigns.length >= cap;

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("campaigns").select("*").eq("user_id", user!.id).order("updated_at", { ascending: false });
    setCampaigns(data || []);
    setLoading(false);
  };
  useEffect(() => { if (user) load(); }, [user]);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    const { error } = await supabase.from("campaigns").delete().eq("id", confirmDelete.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`${confirmDelete.president_name}'s administration archived`);
    setConfirmDelete(null);
    load();
  };

  const isUK = mode === "uk";
  const PARTIES = isUK ? PARTIES_UK : PARTIES_US;
  const REGIONS = isUK ? UK_REGIONS : STATES;
  const activeIssues = isUK ? ISSUES_UK : ISSUES_US;
  const activeEraYears = isUK ? UK_ERA_YEARS : ERA_YEARS;
  const activeScenarios = isUK
    ? UK_SCENARIOS.map(s => ({ ...s, events: s.events || [] })) as unknown as Scenario[]
    : SCENARIOS;
  const activePresets = isUK ? UK_PM_PRESETS : POTUS_PRESETS;
  const defaultScenarioKey = isUK ? "uk_peacetime" : "peacetime";

  const reset = () => { setStep("list"); setMode("potus"); setDeptKey(null); setName(""); setArchetype("mixed"); setScenarioKey("peacetime"); setStartYear(2026); setPresetKey(null); setMods({ election_minigame: true }); setTimeScale("week"); setInheritWars(true); setVpName(""); setVpProfile("senator"); setVpOptions([]); setVpPick(null); setValues(Object.fromEntries(ISSUES_US.map(i => [i.key, "neutral" as Stance]))); };

  const applyPreset = (p: PotusPreset) => {
    setPresetKey(p.key);
    setName(p.name);
    setParty(p.party);
    setState(p.state);
    setStartYear(p.year);
    setArchetype(p.cabinetArchetype);
    setScenarioKey(p.scenarioKey);
  };

  const applyUKPreset = (p: UKPMPreset) => {
    setPresetKey(p.key);
    setName(p.name);
    setParty(p.party);
    setState(p.region);
    setStartYear(p.year);
    setArchetype(p.cabinetArchetype);
    setScenarioKey(p.scenarioKey);
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (atCap) { toast.error(`Limit of ${cap} active games reached.`); return; }
    if (mode === "secretary" && !deptKey) { toast.error("Pick a department first."); return; }
    setBusy(true);
    try {
      const isCustom = scenarioKey === "__custom__";
      const scenarioPool = activeScenarios;
      const scenario = isCustom
        ? { key: "custom", label: "Custom (Ultimate)", emoji: "✦", desc: customScenario, events: [], approval: 50 } as Scenario
        : (scenarioPool.find(s => s.key === scenarioKey) || scenarioPool[0]);
      const baseStatsUS = {
        gdp_growth: 2.1, unemployment: 4.0, inflation: 3.0,
        national_debt_trillion: 34.5, consumer_confidence: 65,
        market_index: 0, house_support: 215, senate_support: 50,
      };
      const baseStatsUK = {
        gdp_total_trillion: 2.7, gdp_growth: 1.1, unemployment: 4.2, inflation: 2.3,
        national_debt_trillion: 2.6, consumer_confidence: 58,
        market_index: 0, house_support: 330, senate_support: 420,
      };
      const baseRelationsUS = { China: 45, Russia: 30, "United Kingdom": 80, France: 75, Germany: 78, Japan: 82, Israel: 70, "Saudi Arabia": 60, Mexico: 65, Canada: 88 };
      const baseRelationsUK = { "United States": 85, France: 72, Germany: 74, China: 35, Russia: 18, Ireland: 80, India: 68, Japan: 75, Israel: 65, "Saudi Arabia": 60, Australia: 90, Canada: 92, "European Union": 70 };
      const baseStats = isUK ? baseStatsUK : baseStatsUS;
      const baseRelations = isUK ? baseRelationsUK : baseRelationsUS;
      const country = isUK ? "UK" : "US";
      const stableMode = isUK ? "potus" : mode; // UK runs the POTUS game loop
      const isPlayerHead = stableMode === "potus";

      const baseInsert: any = {
        user_id: user!.id,
        party,
        home_state: state,
        country,
        approval: isPlayerHead ? (scenario.approval ?? 52) : 52,
        stats: { ...baseStats, ...(isPlayerHead ? (scenario.statOverrides || {}) : {}) },
        foreign_relations: { ...baseRelations, ...(isPlayerHead ? (scenario.relationOverrides || {}) : {}) },
        congress: (() => {
          // Translate congress_support (0–100) into seat counts. 50 = baseline.
          // UK: Commons has 650 seats; Lords ≈ 800 (upper).
          const s = Math.max(0, Math.min(100, Number(mods.congress_support ?? 50)));
          const ownShare = s / 100;
          if (isUK) {
            const totalCommons = 650, totalLords = 800;
            const ownC = Math.round(totalCommons * ownShare);
            const ownL = Math.round(totalLords * ownShare);
            // Reuse the dem/rep columns as "own party" / "opposition" for UK.
            return { house_dem: ownC, house_rep: totalCommons - ownC, senate_dem: ownL, senate_rep: totalLords - ownL };
          }
          const totalHouse = 435, totalSenate = 100;
          const ownHouse = Math.round(totalHouse * ownShare);
          const ownSenate = Math.round(totalSenate * ownShare);
          const isDem = /dem/i.test(party);
          return isDem
            ? { house_dem: ownHouse, house_rep: totalHouse - ownHouse, senate_dem: ownSenate, senate_rep: totalSenate - ownSenate }
            : { house_dem: totalHouse - ownHouse, house_rep: ownHouse, senate_dem: totalSenate - ownSenate, senate_rep: ownSenate };
        })(),
        polling: {},
        state_approval: {},
        active_events: isPlayerHead ? (scenario.events || []) : [],
        mode: stableMode,
        values_positions: isPlayerHead ? values : {},
        cabinet_archetype: isPlayerHead ? archetype : "mixed",
        start_year: startYear,
        mods: isPlayerHead ? {
          ...mods,
          time_scale: timeScale,
          inherit_wars: inheritWars,
          ...(!isUK && vpName.trim() ? { chosen_vp: { name: vpName.trim(), profile: vpProfile, ...(vpPick != null && vpOptions[vpPick] ? { title: vpOptions[vpPick].title, bio: vpOptions[vpPick].bio } : {}) } } : {}),
          ...(mods.social_stats ? { social: isUK ? {
            homelessness_per_10k: 12, poverty_rate_pct: 22, violent_crime_per_100k: 220,
            literacy_rate_pct: 99, life_expectancy: 81.3, median_income_k: 34.5,
            population_m: 67.6, pop_growth_pct: 0.5,
            demographics: { white: 82, asian: 9, black: 4, mixed: 3, other: 2 },
          } : {
            homelessness_per_10k: 18, poverty_rate_pct: 11.5, violent_crime_per_100k: 380,
            literacy_rate_pct: 99, life_expectancy: 78.4, median_income_k: 74.6,
            population_m: 333, pop_growth_pct: 0.4,
            demographics: { white: 58, hispanic: 19, black: 13, asian: 6, other: 4 },
          } } : {}),
        } : { time_scale: timeScale },
        preset_key: isPlayerHead ? presetKey : null,
      };
      if (stableMode === "potus") {
        baseInsert.president_name = name;
        baseInsert.player_name = name;
      } else {
        baseInsert.president_name = "TBD";
        baseInsert.player_name = name;
        baseInsert.secretary_role = deptKey;
      }
      const { data, error } = await supabase.from("campaigns").insert(baseInsert).select().single();
      if (error) throw error;
      if (stableMode === "potus") {
        const usPreset = !isUK ? POTUS_PRESETS.find(p => p.key === presetKey) : null;
        const ukPreset = isUK ? UK_PM_PRESETS.find(p => p.key === presetKey) : null;
        const historicalContext = ukPreset
          ? `HISTORICAL UK CAMPAIGN — accuracy critical. The player is ${ukPreset.name} (${ukPreset.shortName}), ${ukPreset.party}, taking office as Prime Minister of the United Kingdom in ${ukPreset.year} (${ukPreset.era}). Cabinet picks, world leaders, foreign relations, military posture, and active crises MUST match ${ukPreset.year} reality. Use the actual people who served in ${ukPreset.name}'s Cabinet (real Chancellor of the Exchequer, Foreign Secretary, Home Secretary, Defence Secretary, Chief Whip, etc.) and the actual heads of state who governed other nations in ${ukPreset.year}. Sterling, tech level, empire/decolonisation status, and economic numbers should reflect ${ukPreset.year}, not present day.`
          : usPreset
          ? `HISTORICAL CAMPAIGN — accuracy critical. The player is ${usPreset.name} (${usPreset.shortName}), ${usPreset.party}, taking office in ${usPreset.year} (${usPreset.era}). Cabinet picks, world leaders, foreign relations, military posture, and active crises MUST match ${usPreset.year} reality. Use the actual people who served under ${usPreset.name} (real VP, SecState, SecDef, Chief of Staff, etc.) and the actual heads of state who governed other nations in ${usPreset.year}. Nuclear posture, tech level, and economic numbers should reflect ${usPreset.year}, not present day.`
          : isUK
          ? `UK campaign starting in ${startYear}. The player is the Prime Minister of the United Kingdom. World leaders, cabinet pool, relations, military tech and economic baseline MUST match ${startYear} reality (British perspective) — not present day.`
          : `Custom campaign starting in ${startYear}. World leaders, cabinet pool, relations, military tech and economic baseline MUST match ${startYear} reality — not present day.`;
        supabase.functions.invoke("potus-ai", { body: { action: "seed_cabinet", campaign_id: data.id, archetype, values_positions: values, historical_context: historicalContext, start_year: startYear, preset_key: presetKey, country } });
        supabase.functions.invoke("potus-ai", { body: { action: "seed_world", campaign_id: data.id, scenario: scenario.key, scenario_label: scenario.label, custom_scenario_prompt: isCustom ? customScenario : undefined, historical_context: historicalContext, start_year: startYear, preset_key: presetKey, country } });
        toast.success(isUK ? `${name} kisses hands at the Palace` : `${name} sworn in as President`);
      } else {
        const { data: setup, error: setupError } = await supabase.functions.invoke("potus-ai", {
          body: { action: "seed_secretary_mode", campaign_id: data.id, department: deptKey, player_name: name },
        });
        if (setupError || setup?.error) {
          toast.error("Your career was saved, but the administration is not ready. Use Complete administration setup inside your career to retry.");
          navigate(`/oval/${data.id}`);
          return;
        }
        toast.success(`${name} confirmed as ${DEPT_LIST.find(d => d.key === deptKey)?.short}`);
      }
      navigate(`/oval/${data.id}`);
    } catch (e: any) {
      toast.error(e.message);
    } finally { setBusy(false); }
  };

  return (
    <main className="min-h-screen p-6 sm:p-12 max-w-5xl mx-auto relative">

      {/* Ambient backdrop */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[480px] h-[480px] rounded-full bg-accent/10 blur-3xl animate-glow-pulse" />
        <div className="absolute -bottom-40 -right-40 w-[520px] h-[520px] rounded-full bg-primary/10 blur-3xl animate-glow-pulse" style={{ animationDelay: "2s" }} />
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, hsl(var(--foreground)) 1px, transparent 0)", backgroundSize: "32px 32px" }} />
      </div>

      <header className="flex flex-wrap items-center justify-between gap-3 mb-6 animate-fade-in">
        <div className="flex items-center gap-3">
          <div className="relative animate-float">
            <div className="absolute inset-0 bg-accent/30 blur-xl rounded-full animate-glow-pulse" />
            <PresidentialSeal className="w-10 h-10 relative" />
          </div>
          <p className="text-xs text-muted-foreground">{user?.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ViewModeSwitcher compact />
          <Button variant="outline" size="icon" onClick={() => setShowSettings(true)} title="UI Settings">
            <Settings2 className="w-4 h-4" />
          </Button>
          {realAdmin && (
            <Button variant="outline" onClick={() => setShowAdmin(true)} className="border-accent text-accent hover-scale">
              <Shield className="w-4 h-4 mr-2" />Admin Console
            </Button>
          )}
          <Button variant="ghost" onClick={signOut}><LogOut className="w-4 h-4 mr-2" />Sign out</Button>
        </div>
      </header>
      <HighlightSettingsDialog open={showSettings} onClose={() => setShowSettings(false)} />

      {/* Custom scenario dialog (Ultimate) */}
      <AlertDialog open={customScenarioOpen} onOpenChange={setCustomScenarioOpen}>
        <AlertDialogContent className="max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="serif text-2xl flex items-center gap-2">
              ✍️ Write Your Own Scenario
              <span className="text-[9px] font-black uppercase tracking-[0.2em] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[hsl(280_90%_60%)] to-[hsl(220_85%_55%)] text-white">✦ Ultimate</span>
            </AlertDialogTitle>
            <AlertDialogDescription>
              Describe the world you inherit. The AI will seed starting events, foreign relations, economy and active crises to match. Be specific — names, dates, factions, threats.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <textarea
            value={customScenario}
            onChange={(e) => setCustomScenario(e.target.value)}
            placeholder="e.g. It's day one. A rogue AI in Geneva has hijacked the EU power grid. Markets are crashing. Russia mobilizes near Estonia. Congress is split 50-50 and demands action…"
            maxLength={1200}
            rows={7}
            className="w-full p-3 rounded-md border bg-background text-sm font-mono resize-none"
          />
          <div className="text-[10px] text-right text-muted-foreground">{customScenario.length} / 1200</div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={customScenario.trim().length < 30}
              onClick={() => { setScenarioKey("__custom__"); setCustomScenarioOpen(false); toast.success("Custom scenario locked in — AI will apply it on creation."); }}
              className="bg-gradient-to-r from-[hsl(280_85%_55%)] to-[hsl(220_85%_55%)] text-white"
            >
              Apply Scenario
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
      {premiumLock && <PremiumLockDialog feature={premiumLock.feature} tier={premiumLock.tier} onClose={() => setPremiumLock(null)} />}

      {/* Persistent creation progress ribbon (card-stack chapter markers) */}
      {/* List view renders inline; all other career-creation steps render inside a modal. */}
      {step === "list" && (

        <>
          {/* Big centered gradient title */}
          <div className="text-center mb-10 mt-4 relative">
            <div className="pointer-events-none absolute inset-0 -top-10 flex justify-center">
              <div className="w-[560px] h-[220px] bg-accent/20 blur-3xl rounded-full animate-glow-pulse" />
            </div>
            <div className="relative inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.4em] text-accent mb-4">
              <span className="h-px w-10 bg-accent/60" />
              <Sparkles className="w-3 h-3 animate-glow-pulse" />
              Your Administrations
              <Sparkles className="w-3 h-3 animate-glow-pulse" />
              <span className="h-px w-10 bg-accent/60" />
            </div>
            <h1 className="relative serif font-black leading-[0.92] tracking-tight text-6xl sm:text-7xl lg:text-8xl animate-slide-up">
              <span className="block bg-[linear-gradient(90deg,hsl(220_85%_35%),hsl(var(--foreground)),hsl(0_75%_45%))] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer">
                The Oval
              </span>
              <span className="block italic bg-[linear-gradient(90deg,hsl(var(--accent)),hsl(220_85%_45%),hsl(var(--accent)))] bg-[length:200%_100%] bg-clip-text text-transparent animate-shimmer" style={{ animationDelay: "0.9s" }}>
                Office.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground italic serif mt-5 animate-fade-in" style={{ animationDelay: "200ms" }}>
              Pick up where you left off — or begin a new career.
            </p>
          </div>

          <div className="mb-8 flex items-center justify-center gap-3 flex-wrap animate-fade-in" style={{ animationDelay: "300ms" }}>
            <Button onClick={() => setStep("mode")} disabled={atCap} size="lg" className="h-14 px-8 text-base font-bold bg-gradient-to-r from-[hsl(220_85%_45%)] via-white to-[hsl(0_75%_50%)] text-[hsl(220_85%_15%)] shadow-2xl hover:scale-[1.03] transition-transform rounded-full">
              <Plus className="w-5 h-5 mr-2" /> Begin a New Career
            </Button>
            {!isAdmin && (
              <span className="text-xs text-muted-foreground">
                {isUltimate
                  ? <>♾️ <b>Ultimate</b> — unlimited careers ({campaigns.length} active)</>
                  : <>{campaigns.length} of {cap} games used{atCap && " — delete one to start a new career"}</>}
              </span>
            )}
          </div>
        </>
      )}

      <Dialog open={step !== "list"} onOpenChange={(o) => { if (!o) reset(); }}>
        <DialogContent onOpenAutoFocus={event => event.preventDefault()} className="career-dialog max-w-5xl w-[95vw] max-h-[90dvh] overflow-y-auto p-4 sm:p-8">
          <DialogTitle className="serif text-xl pr-8">New career</DialogTitle>
          {(() => {
        const chapters = mode === "secretary"
          ? [
              { k: "mode", label: "Path" },
              { k: "dept", label: "Dept" },
              { k: "form", label: "Identity" },
            ]
          : mode === "uk"
          ? [
              { k: "mode", label: "Path" },
              { k: "form", label: "Identity" },
              { k: "values", label: "Platform" },
              { k: "cabinet", label: "Cabinet" },
              { k: "year", label: "Era" },
              { k: "scenario", label: "World" },
              { k: "mods", label: "Rules" },
            ]
          : [
              { k: "mode", label: "Path" },
              { k: "preset", label: "History" },
              { k: "form", label: "Identity" },
              { k: "values", label: "Platform" },
              { k: "cabinet", label: "Cabinet" },
              { k: "year", label: "Era" },
              { k: "scenario", label: "World" },
              { k: "mods", label: "Rules" },
            ];
            const idx = chapters.findIndex(c => c.k === step);
            return <div className="border-b border-border pb-4 space-y-3">
              <div className="flex justify-between text-xs text-muted-foreground"><span>{mode === "uk" ? "Prime Minister" : mode === "secretary" ? "Cabinet secretary" : "President"}</span><span>Step {Math.max(1, idx + 1)} of {chapters.length}</span></div>
              <ol className="flex flex-wrap gap-x-4 gap-y-2 text-xs" aria-label="Career progress">{chapters.map((chapter, i) => <li key={chapter.k} aria-current={chapter.k === step ? "step" : undefined} className={chapter.k === step ? "text-foreground font-bold border-b-2 border-accent pb-1" : "text-muted-foreground"}>{i < idx ? "✓" : i + 1} {chapter.label}</li>)}</ol>
            </div>;
          })()}
          <div key={step} className="animate-scale-in">



      {step === "mode" && (
        <div className="mb-8 animate-fade-in">
          <div className="mb-5 relative">
            <div className="pointer-events-none absolute inset-0 -top-10 flex justify-center">
              <div className="w-[420px] h-[180px] bg-accent/20 blur-3xl rounded-full animate-glow-pulse" />
            </div>
            <div className="relative inline-flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.4em] text-accent mb-4">
              <span className="h-px w-10 bg-accent/60" />
              <Sparkles className="w-3 h-3 animate-glow-pulse" />
              Choose Your Path
              <Sparkles className="w-3 h-3 animate-glow-pulse" />
              <span className="h-px w-10 bg-accent/60" />
            </div>
            <h2 className="serif text-2xl sm:text-3xl font-bold">Choose your office</h2>
            <div className="flex items-center justify-center gap-3 mt-5 animate-fade-in" style={{ animationDelay: "200ms" }}>
              <div className="h-px w-12 bg-gradient-to-r from-transparent to-accent/60" />
              <p className="text-sm text-muted-foreground italic serif">Pick the seat of power you'll occupy.</p>
              <div className="h-px w-12 bg-gradient-to-l from-transparent to-accent/60" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
            {[
              { key: "potus", icon: Crown, title: "President", subtitle: "of the United States", desc: "Command the executive branch. Run the world. Win re-election or get crushed.", flag: flagUS, ring: "ring-blue-600/40", badge: null,
                onClick: () => { setMode("potus"); setParty("Democratic"); setState("California"); setStep("preset"); } },
              { key: "uk", icon: Crown, title: "Prime Minister", subtitle: "of the United Kingdom", desc: "Lead His Majesty's Government from No. 10. Cabinet, Commons, Crown.", flag: flagUK, ring: "ring-rose-700/40", badge: !realAdmin ? "🔒 ADMIN" : "BETA",
                onClick: () => {
                  if (!realAdmin) { toast.error("Prime Minister mode is admin-only", { description: "UK career creation is currently restricted to admins while it's in beta." }); return; }
                  setMode("uk"); setParty("Labour"); setState("London"); setStep("preset");
                } },
              { key: "secretary", icon: Crown, title: "Cabinet Secretary", subtitle: "Defense · State · Treasury", desc: "Manage departmental priorities, submit policy memoranda and answer to the President.", flag: flagUS, ring: "ring-amber-600/40", badge: "NEW",
                onClick: () => { setMode("secretary"); setStep("dept"); } },
            ].map((opt, i) => (
              <Button variant="outline"
                key={opt.key}
                onClick={opt.onClick}
               
                className="group relative h-auto whitespace-normal p-4 rounded-md text-left justify-start border-border hover:border-accent overflow-hidden"
              >
                {/* Faint flag-fill on hover */}
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-25 transition-opacity duration-500 bg-cover bg-center"
                  style={{ backgroundImage: `url(${opt.flag})`, filter: "saturate(1.1)" }}
                />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-gradient-to-t from-card via-card/70 to-transparent transition-opacity duration-500" />
                {opt.badge && (
                  <span className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-widest bg-accent text-accent-foreground px-2 py-0.5 rounded shadow z-10">{opt.badge}</span>
                )}
                <div className="relative z-10">
                  <div className={`w-14 h-10 rounded-md overflow-hidden ring-2 ${opt.ring} shadow-md mb-3 group-hover:scale-110 transition-transform bg-white`}>
                    <img src={opt.flag} alt={`${opt.title} flag`} loading="lazy" width={1024} height={1024} className="w-full h-full object-cover" />
                  </div>
                  <h3 className="serif text-xl font-bold leading-tight flex items-center gap-2">
                    <opt.icon className="w-5 h-5 text-accent" /> {opt.title}
                  </h3>
                  <div className="text-[11px] uppercase tracking-wider text-accent/80 font-semibold mb-3">{opt.subtitle}</div>
                  <p className="text-sm text-muted-foreground">{opt.desc}</p>
                </div>
                <ChevronRight className="absolute bottom-4 right-4 w-5 h-5 text-muted-foreground group-hover:text-accent group-hover:translate-x-1 transition-all z-10" />
              </Button>
            ))}
          </div>

          <div className="mt-6 text-center"><Button variant="ghost" onClick={reset}>← Cancel</Button></div>
        </div>
      )}

      {step === "dept" && (
        <Card className="paper p-8 mb-8 seal-border">
          <h2 className="serif text-2xl font-bold mb-1">Pick Your Department</h2>
          <p className="text-sm text-muted-foreground mb-6">Each cabinet seat is a completely different game.</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {DEPT_LIST.map(d => (
              <button
                key={d.key}
                onClick={() => { setDeptKey(d.key); setStep("form"); }}
                className="paper p-5 rounded-md text-left hover:shadow-presidential transition-all border-2 border-transparent hover:border-accent"
              >
                <div className="text-3xl mb-2">{d.theme.sealEmoji}</div>
                <div className="serif font-bold">{d.short}</div>
                <div className="text-xs text-muted-foreground mt-1">{d.buildingName}</div>
                <div className="text-[11px] text-accent mt-2 font-semibold uppercase tracking-wider">{d.abbr}</div>
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setStep("mode")}>← Back</Button>
            <Button variant="ghost" onClick={reset}>Cancel</Button>
          </div>
        </Card>
      )}

      {["form","values","cabinet","year","scenario","mods"].includes(step) && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px]" aria-label="Your choices so far">
          <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-foreground mr-1">Your choices</span>
          {[
            name.trim() && `👤 ${name.trim()}`,
            `🏛 ${party}`,
            `📍 ${state}`,
            ["cabinet","year","scenario","mods"].includes(step) && `⚖ ${Object.values(values).filter(v => v !== "neutral").length} stances`,
            ["year","scenario","mods"].includes(step) && `🧑‍💼 ${CABINET_ARCHETYPES.find(a => a.key === archetype)?.label ?? ""}`,
            ["scenario","mods"].includes(step) && `📅 ${startYear}`,
            step === "mods" && `🌐 ${activeScenarios.find(x => x.key === scenarioKey)?.label ?? (scenarioKey === "__custom__" ? "Custom scenario" : "")}`,
            step === "mods" && (timeScale === "month" ? "⏱ Monthly" : "⏱ Weekly"),
          ].filter(Boolean).map((t, i) => (
            <span key={i} className="pick-chip">{t as string}</span>
          ))}
        </div>
      )}

      {step === "form" && (
        <Card className="paper p-8 mb-8 seal-border rounded-2xl animate-fade-in">
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.35em] text-accent mb-2">
              <Sparkles className="w-3 h-3 animate-glow-pulse" />
              {mode === "uk" ? "Kiss Hands" : mode === "potus" ? "Take the Oath" : "Confirmation"}
              <Sparkles className="w-3 h-3 animate-glow-pulse" />
            </div>
            <h2 className="serif text-3xl sm:text-4xl font-black">
              {mode === "uk" ? "Enter No. 10" : mode === "potus" ? "Swear In" : `${DEPT_LIST.find(d => d.key === deptKey)?.short}`}
            </h2>
            {mode === "secretary" && (
              <p className="text-sm text-muted-foreground mt-2 italic">The president will be generated for you and will issue your weekly agenda.</p>
            )}
            {mode === "uk" && (
              <p className="text-sm text-muted-foreground mt-2 italic">You enter No. 10 as Prime Minister. Whitehall and the Cabinet will be generated for you.</p>
            )}
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); if (!name.trim()) { toast.error("Name required"); return; } if (mode === "potus") setStep("values"); else if (mode === "uk") setStep("values"); else create(e); }}
            className="space-y-5 max-w-2xl mx-auto"
          >
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">{mode === "secretary" ? "Your name" : mode === "uk" ? "Prime Minister's name" : "President's name"}</Label>
              <Input required value={name} onChange={e => setName(e.target.value)} placeholder={mode === "uk" ? "Rt. Hon. Alex Whitfield MP" : mode === "potus" ? "Jane Q. Liberty" : "Alex Morgan"} className="rounded-lg text-lg serif h-12 mt-1" />
            </div>

            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">{mode === "potus" ? "Party" : mode === "uk" ? "Party" : "Party affiliation"}</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1">
                {PARTIES.map(p => {
                  const c = (PARTY_COLORS as any)[p] || PARTY_COLORS.Independent;
                  const selected = party === p;
                  return (
                    <button
                      type="button"
                      key={p}
                      data-picked={selected}
                      onClick={() => setParty(p)}
                      style={selected ? { background: `linear-gradient(135deg, ${c.primary}33, ${c.dark}22)`, borderColor: c.primary, boxShadow: `0 4px 18px -6px ${c.primary}80` } : { borderColor: `${c.primary}55` }}
                      className={`pick p-3 rounded-lg border-2 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:shadow-md relative overflow-hidden ${selected ? "scale-[1.02]" : "hover:border-opacity-100"}`}
                    >
                      <span className="absolute left-0 top-0 bottom-0 w-1" style={{ background: c.primary }} />
                      {p}
                    </button>
                  );
                })}
                {isUltimate && (
                  <button
                    type="button"
                    onClick={() => {
                      const name = window.prompt("Name your party (e.g. 'New Patriot Front'). Ideology is set by your stance answers on the next screen.", PARTIES.includes(party) ? "" : party);
                      if (name && name.trim()) setParty(name.trim().slice(0, 40));
                    }}
                    className={`p-3 rounded-lg border-2 text-sm font-semibold transition-all hover:-translate-y-0.5 border-dashed ${!PARTIES.includes(party) ? "bg-gradient-to-br from-amber-500/30 to-amber-700/10 border-amber-500 shadow-md" : "border-amber-500/60 hover:border-amber-500"}`}
                  >
                    ✦ {PARTIES.includes(party) ? "Custom Party" : party}
                  </button>
                )}
              </div>
              {!PARTIES.includes(party) && (
                <p className="text-[11px] text-amber-500 mt-1">Custom party — your ideology will be locked in by your stance answers on the next screen.</p>
              )}
            </div>

            <div>
              <div className="flex items-end justify-between mb-1">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">{isUK ? "Constituency region" : "Home state"}</Label>
                <span className="text-xs text-accent font-semibold">
                  {hoverState ? <span className="animate-fade-in">📍 {hoverState}</span> : <span className="pick-chip">★ {state}</span>}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-1.5">
                {REGIONS.map(s => {
                  const isSel = state === s;
                  const isHov = hoverState === s;
                  return (
                    <button
                      type="button"
                      key={s}
                      data-picked={isSel}
                      onMouseEnter={() => setHoverState(s)}
                      onMouseLeave={() => setHoverState(null)}
                      onClick={() => { setState(s); setConfirmState(s); setTimeout(() => setConfirmState(null), 1200); }}
                      className={`pick-state relative text-[11px] font-semibold px-2 py-2 rounded-md transition-all duration-200 border ${
                        isSel
                          ? "border-transparent"
                          : isHov
                          ? "bg-accent/30 border-accent/60"
                          : "bg-card border-border hover:bg-accent/10 hover:border-accent/40"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" disabled={busy} className="bg-gradient-presidential text-primary-foreground rounded-full px-6">
                {busy ? "Confirming…" : mode === "potus" ? "Next: Your values →" : "Accept the appointment"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setStep(mode === "secretary" ? "dept" : "preset")}>← Back</Button>
              <Button type="button" variant="ghost" onClick={reset}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {step === "values" && (
        <Card className="paper p-8 mb-8 seal-border rounded-2xl animate-fade-in">
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.35em] text-accent mb-2">
              <Sparkles className="w-3 h-3 animate-glow-pulse" /> Where You Stand <Sparkles className="w-3 h-3 animate-glow-pulse" />
            </div>
            <h2 className="serif text-3xl sm:text-4xl font-black">Pick Your Battles</h2>
            <p className="text-sm text-muted-foreground mt-2 italic max-w-xl mx-auto">Your positions shape how voters, states, and groups see you. Going against your party is allowed — but costly.</p>
          </div>
          <div className="space-y-2 max-w-3xl mx-auto">
            {activeIssues.map((iss, i) => (
              <div key={iss.key} style={{ animationDelay: `${i * 30}ms` }} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 paper p-3 rounded-lg border border-border/60 hover:border-accent/40 transition-all animate-fade-in">
                <div className="text-sm font-semibold flex-1 min-w-0">{iss.label}</div>
                <div className="grid grid-cols-3 sm:flex w-full sm:w-auto gap-1">
                  {([
                    { v: "agree", label: iss.agree, c: "from-emerald-500/30 to-emerald-600/10 border-emerald-500" },
                    { v: "neutral", label: "Neutral", c: "from-slate-500/30 to-slate-600/10 border-slate-500" },
                    { v: "disagree", label: iss.disagree, c: "from-rose-500/30 to-rose-600/10 border-rose-500" },
                  ] as { v: Stance; label: string; c: string }[]).map(opt => (
                    <button
                      key={opt.v}
                      type="button"
                      data-picked={values[iss.key] === opt.v}
                      onClick={() => setValues(v => ({ ...v, [iss.key]: opt.v }))}
                      className={`text-[11px] px-2.5 py-1.5 rounded border-2 transition-all hover:-translate-y-0.5 ${
                        values[iss.key] === opt.v
                          ? `bg-gradient-to-br ${opt.c} shadow-md scale-105 font-bold ring-2 ring-foreground/30`
                          : "border-border hover:border-accent/50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => setStep("cabinet")} className="bg-gradient-presidential text-primary-foreground">Next: Build your cabinet →</Button>
            <Button variant="ghost" onClick={() => setStep("form")}>← Back</Button>
            <Button variant="ghost" onClick={reset}>Cancel</Button>
          </div>
        </Card>
      )}

      {step === "cabinet" && (
        <Card className="paper p-8 mb-8 seal-border rounded-2xl animate-fade-in">
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.35em] text-accent mb-2">
              <Sparkles className="w-3 h-3 animate-glow-pulse" /> Build Your Cabinet <Sparkles className="w-3 h-3 animate-glow-pulse" />
            </div>
            <h2 className="serif text-3xl sm:text-4xl font-black">Who's in the Room</h2>
            <p className="text-sm text-muted-foreground mt-2 italic">Different styles bring different competence — and very different drama.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 max-w-3xl mx-auto">
            {CABINET_ARCHETYPES.map((a, i) => (
              <button
                key={a.key}
                type="button"
                data-picked={archetype === a.key}
                onClick={() => setArchetype(a.key)}
               
                className={`pick paper p-5 rounded-xl text-left transition-all border-2 hover:-translate-y-1 hover:shadow-presidential animate-fade-in ${
                  archetype === a.key ? "border-accent shadow-presidential scale-[1.02] bg-accent/5" : "border-transparent hover:border-accent/50"
                }`}
              >
                <div className="text-3xl mb-2">{a.emoji}</div>
                <div className="serif font-bold">{a.label}</div>
                <div className="text-xs text-muted-foreground mt-1">{a.desc}</div>
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => setStep("year")} className="bg-gradient-presidential text-primary-foreground">
              Next: Choose your era →
            </Button>
            <Button variant="ghost" onClick={() => setStep("values")}>← Back</Button>
            <Button variant="ghost" onClick={reset}>Cancel</Button>
          </div>
        </Card>
      )}

      {step === "scenario" && (
        <Card className="paper p-8 mb-8 seal-border">
          <h2 className="serif text-2xl font-bold mb-1">The State of the Union</h2>
          <p className="text-sm text-muted-foreground mb-6">Choose the world you inherit on day one. Each starting scenario changes opening stats, foreign relations, and the crises already on your desk.</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {activeScenarios.map(s => {
              const yearLocked = !!(s.years && !s.years.includes(startYear));
              const premLocked = !!s.premium && !isPremium;
              const locked = premLocked || yearLocked;
              const sel = scenarioKey === s.key;
              return (
                <button
                  key={s.key}
                  type="button"
                  data-picked={sel}
                  onClick={() => {
                    if (premLocked) { setPremiumLock({ feature: `${s.label} Scenario` }); return; }
                    if (yearLocked) { toast.error(`${s.label} only available starting in ${s.years!.join(" or ")}.`); return; }
                    setScenarioKey(s.key);
                  }}
                  className={`pick relative paper p-5 rounded-md text-left transition-all border-2 overflow-hidden ${
                    sel ? "border-accent shadow-presidential" : "border-transparent hover:border-accent/50"
                  } ${locked ? "opacity-70" : ""}`}
                >
                  {premLocked && (
                    <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-gradient-to-r from-[hsl(220_85%_30%)] via-white to-[hsl(0_75%_45%)] text-[hsl(220_85%_15%)] shadow border border-white/40">
                      🔒 Premium
                    </span>
                  )}
                  {!premLocked && yearLocked && (
                    <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                      🔒 {s.years!.join("/")}
                    </span>
                  )}
                  <div className="text-3xl mb-2">{s.emoji}</div>
                  <div className="serif font-bold">{s.label}</div>
                  <div className="text-xs text-muted-foreground mt-1">{s.desc}</div>
                  {s.events.length > 0 && (
                    <div className="mt-2 text-[10px] uppercase tracking-wider text-accent font-semibold">
                      Starts with {s.events.length} active crisis{s.events.length > 1 ? "es" : ""}
                    </div>
                  )}
                </button>
              );
            })}

            {/* Custom Scenario — Ultimate only */}
            <button
              type="button"
              onClick={() => {
                if (!isUltimate) { setPremiumLock({ feature: "Custom Scenario Builder", tier: "ultimate" }); return; }
                setCustomScenarioOpen(true);
              }}
              className={`relative p-5 rounded-md text-left transition-all border-2 overflow-hidden ${scenarioKey === "__custom__" ? "border-[hsl(280_90%_65%)] shadow-[0_0_30px_-6px_hsl(270_80%_55%/0.6)]" : "border-transparent hover:border-[hsl(280_90%_65%)]/60"} bg-gradient-to-br from-[hsl(270_60%_15%)] via-[hsl(250_60%_20%)] to-[hsl(220_70%_22%)] text-white`}
            >
              <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-[0.2em] px-1.5 py-0.5 rounded-full bg-gradient-to-r from-[hsl(280_90%_60%)] to-[hsl(220_85%_55%)] text-white ring-1 ring-white/30 shadow">
                ✦ Ultimate
              </span>
              <div className="text-3xl mb-2">✍️</div>
              <div className="serif font-bold">Write Your Own</div>
              <div className="text-xs text-white/70 mt-1">Describe any starting world. AI seeds events, relations, and crises to match.</div>
              {scenarioKey === "__custom__" && customScenario && (
                <div className="mt-2 text-[10px] uppercase tracking-wider text-[hsl(280_100%_80%)] font-semibold">✓ "{customScenario.slice(0, 50)}{customScenario.length > 50 ? "…" : ""}"</div>
              )}
            </button>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => setStep("mods")} className="bg-gradient-presidential text-primary-foreground">
              Next: Mods & rules →
            </Button>
            <Button variant="ghost" onClick={() => setStep("year")}>← Back</Button>
            <Button variant="ghost" onClick={reset}>Cancel</Button>
          </div>
        </Card>
      )}

      {step === "preset" && (
        <Card className="paper p-8 mb-8 seal-border rounded-2xl animate-fade-in relative overflow-hidden">
          <div className="absolute inset-0 -z-0 bg-gradient-to-br from-blue-600/5 via-transparent to-red-600/5 pointer-events-none" />
          <div className="text-center mb-6 relative">
            <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.35em] text-accent mb-2">
              <Sparkles className="w-3 h-3 animate-glow-pulse" /> Start Your Career <Sparkles className="w-3 h-3 animate-glow-pulse" />
            </div>
            <h2 className="serif text-2xl sm:text-3xl font-bold">
              Choose your identity
            </h2>
            <p className="text-sm text-muted-foreground mt-3 italic">{isUK ? "Forge an original Prime Minister, or take office as one of Britain's giants." : "Forge an original POTUS, or take command as one of history's giants."}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 relative">
            <button
              type="button"
              onClick={() => { setPresetKey(null); setName(""); setStartYear(2026); setStep("form"); }}
              className="group relative paper p-6 rounded-xl text-left border-2 border-transparent hover:border-accent transition-all hover:-translate-y-1 hover:shadow-presidential overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-accent/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <Wand2 className="w-9 h-9 text-accent mb-3 relative" />
              <h3 className="serif text-2xl font-bold relative">Build Your Own</h3>
              <p className="text-sm text-muted-foreground mt-2 relative">Original name, party, values, cabinet. Full creative control. Free.</p>
              <ChevronRight className="absolute bottom-4 right-4 w-5 h-5 text-muted-foreground group-hover:text-accent group-hover:translate-x-1 transition-all" />
            </button>

            <div className="paper p-6 rounded-xl border-2 border-accent/30 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-[hsl(220_85%_20%)]/5 via-transparent to-[hsl(0_75%_45%)]/5 pointer-events-none" />
              <div className="flex items-center gap-2 mb-3 relative">
                <Star className="w-6 h-6 text-accent" />
                <h3 className="serif text-2xl font-bold">{isUK ? "Real Prime Minister" : "Real President"}</h3>
                {!isPremium && (
                  <span className="ml-auto text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-gradient-to-r from-[hsl(220_85%_30%)] via-white to-[hsl(0_75%_45%)] text-[hsl(220_85%_15%)] shadow border border-white/40">
                    🔒 Premium
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mb-3 relative">Pre-wired era, stats, opening crises. Take office as a giant.</p>
              <div className="grid grid-cols-2 gap-1.5 relative">
                {activePresets.map((p: any) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => {
                      if (!isPremium) { setPremiumLock({ feature: `${p.shortName} Preset` }); return; }
                      if (isUK) applyUKPreset(p as UKPMPreset);
                      else applyPreset(p as PotusPreset);
                      setStep("mods");
                    }}
                    className="group relative flex items-center gap-2 text-left p-2 rounded-md border border-border hover:border-accent hover:bg-accent/5 transition-all overflow-hidden"
                  >
                    {/* Flag thumbnail */}
                    <div className="w-9 h-7 rounded-sm overflow-hidden ring-1 ring-border shrink-0 bg-white shadow-sm group-hover:scale-110 transition-transform">
                      <img src={isUK ? flagUK : flagUS} alt={isUK ? "UK flag" : "US flag"} loading="lazy" width={1024} height={1024} className="w-full h-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold truncate">{p.shortName}</span>
                        {!isPremium && <Lock className="w-2.5 h-2.5 ml-auto text-muted-foreground shrink-0" />}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">{p.era}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setStep("mode")}>← Back</Button>
            <Button variant="ghost" onClick={reset}>Cancel</Button>
          </div>
        </Card>
      )}

      {step === "year" && (
        <Card className="paper p-8 mb-8 seal-border rounded-2xl animate-fade-in relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-accent/10 rounded-full blur-3xl animate-glow-pulse pointer-events-none" />
          <div className="text-center mb-6 relative">
            <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.35em] text-accent mb-2">
              <Calendar className="w-3 h-3" /> Set the Clock <Calendar className="w-3 h-3" />
            </div>
            <h2 className="serif text-4xl sm:text-5xl font-black">Choose Your Era</h2>
            <p className="text-sm text-muted-foreground mt-3 italic">What year do you take the oath?</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 relative">
            {activeEraYears.map(y => {
              const locked = y.premium && !isPremium;
              const sel = startYear === y.year;
              return (
                <button
                  key={y.year}
                  type="button"
                  data-picked={sel}
                  onClick={() => {
                    if (locked) { setPremiumLock({ feature: `Historical Year ${y.year}` }); return; }
                    setStartYear(y.year);
                  }}
                  className={`pick relative text-left paper p-5 rounded-xl border-2 transition-all overflow-hidden ${
                    sel ? "border-accent shadow-presidential -translate-y-0.5" : "border-transparent hover:border-accent/60"
                  } ${locked ? "opacity-90" : "hover:-translate-y-0.5"}`}
                >
                  {locked && (
                    <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-gradient-to-r from-[hsl(220_85%_30%)] via-white to-[hsl(0_75%_45%)] text-[hsl(220_85%_15%)] shadow border border-white/40">
                      🔒 Premium
                    </span>
                  )}
                  <div className="serif text-3xl font-black text-accent">{y.year}</div>
                  <div className="font-bold text-sm mt-1">{y.label}</div>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-snug">{y.blurb}</p>
                  {!isUK && INHERITED_WARS[y.year] && (
                    <p className="text-[11px] mt-2 text-destructive font-semibold leading-snug">⚔ Inherits: {INHERITED_WARS[y.year].join(" · ")}</p>
                  )}
                </button>
              );
            })}
          </div>
          {!isUK && (
            <label className="mt-5 flex items-start gap-3 text-sm cursor-pointer">
              <input type="checkbox" className="mt-1 accent-[hsl(var(--accent))]" checked={inheritWars} onChange={e => setInheritWars(e.target.checked)} />
              <span><span className="font-semibold">Inherit the wars of the era</span><span className="block text-xs text-muted-foreground">Start with the real conflicts the previous administration left behind, with historical troop levels and casualties.</span></span>
            </label>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <Button onClick={() => { setScenarioKey("peacetime"); setStep("scenario"); }} className="bg-gradient-presidential text-primary-foreground">
              Next: Choose your scenario →
            </Button>
            <Button variant="ghost" onClick={() => setStep("cabinet")}>← Back</Button>
            <Button variant="ghost" onClick={reset}>Cancel</Button>
          </div>
        </Card>
      )}

      {step === "mods" && (
        <Card className="paper p-8 mb-8 seal-border rounded-2xl animate-fade-in relative overflow-hidden">
          <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-glow-pulse pointer-events-none" />
          <div className="text-center mb-6 relative">
            <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.35em] text-accent mb-2">
              <Settings2 className="w-3 h-3" /> Final Step <Settings2 className="w-3 h-3" />
            </div>
            <h2 className="serif text-4xl sm:text-5xl font-black">Pick Your Mods</h2>
            <p className="text-sm text-muted-foreground mt-3 italic">Bend the rules — or play it straight.</p>
          </div>
          <div className="mb-5 paper rounded-xl p-4 border border-border/60">
            <div className="serif font-bold text-sm mb-1">Game pace</div>
            <p className="text-[11px] text-muted-foreground mb-3">How much time passes each time you advance. Monthly turns move the story faster with bigger shifts per turn.</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Game pace">
              {([["week", "Week by week", "Detailed, 52 turns a year"], ["month", "Month by month", "Faster, 12 turns a year"]] as const).map(([k, label, desc]) => (
                <button key={k} type="button" role="radio" aria-checked={timeScale === k} data-picked={timeScale === k} onClick={() => setTimeScale(k)}
                  className={`pick text-left p-3 rounded-md border transition-colors ${timeScale === k ? "border-accent bg-accent/10" : "border-border hover:border-accent/50"}`}>
                  <div className="font-semibold text-sm">{label}</div>
                  <div className="text-xs text-muted-foreground">{desc}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="mb-5 paper rounded-xl p-4 border border-border/60 relative">
            <div className="flex items-baseline justify-between mb-1">
              <span className="serif font-bold text-sm">{isUK ? "Commons Support for Your Party" : "Congressional Support for Your Party"}</span>
              <span className="text-xs font-mono text-accent">
                {(() => {
                  const v = mods.congress_support ?? 50;
                  if (v <= 5) return "No presence";
                  if (v <= 25) return "Deep minority";
                  if (v <= 45) return "Minority";
                  if (v <= 55) return "Even split";
                  if (v <= 75) return "Majority";
                  if (v <= 95) return "Strong majority";
                  return "Supermajority";
                })()} · {mods.congress_support ?? 50}%
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mb-2">{isUK ? "Determines how many Commons & Lords seats your party starts with. Affects passing bills, confidence votes, whip discipline, and coalition risk." : "Determines how many House & Senate seats your party starts with. Affects passing bills, confirming nominees, impeachment risk, and war powers cooperation."}</p>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={mods.congress_support ?? 50}
              onChange={(e) => setMods(s => ({ ...s, congress_support: Number(e.target.value) }))}
              className="w-full accent-accent"
            />
            <div className="flex justify-between text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
              <span>{isUK ? "Opposition runs both Houses" : "Opposition runs both chambers"}</span>
              <span>{isUK ? "Landslide majority" : "Supermajority"}</span>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 relative">
            {([
              { key: "election_minigame", label: "Election Minigame", desc: "Last 6 months before the election trigger a swing-state sprint.", emoji: "🗳️", premium: false, ultimate: false },
              { key: "lucky_streak", label: "Lucky Streak", desc: "Every decision works out exactly as you'd hope. Geeky / chill mode.", emoji: "🍀", premium: false, ultimate: false },
              { key: "social_stats", label: "Social Stats", desc: "Tracks homelessness, poverty, crime, life expectancy, demographics & population growth — affected by your policies.", emoji: "📊", premium: false, ultimate: false },
              { key: "iron_will", label: "Iron Will", desc: "No approval losses from negative events. The country can't quit you.", emoji: "🛡️", premium: true, ultimate: false },
              { key: "hardcore", label: "Hardcore", desc: "All negative effects are multiplied ×10. One bad week can ruin you.", emoji: "💀", premium: true, ultimate: false },
              { key: "speedrun", label: "Speedrun", desc: "AI is faster and snappier. Less reading, more deciding.", emoji: "⚡", premium: true, ultimate: false },
              { key: "god_mode", label: "God Mode", desc: "Cheat console in the Oval — edit your own stats live. Ultimate only.", emoji: "✨", premium: false, ultimate: true },
              { key: "space_agency", label: "Space Agency", desc: "Unlock NASA-style command: launch satellites, build a Moon base, run deep-space ops (era-gated). Ultimate only.", emoji: "🚀", premium: false, ultimate: true },
              { key: "air_force_one", label: "Air Force One", desc: "Talk to foreign leaders only in person — fly there on AF1, or invite them over. One leader per week.", emoji: "✈️", premium: true, ultimate: false },
              { key: "chaos_mode", label: "Chaos Mode", desc: "One wild, unpredictable curveball event injected every single week. Nothing is off the table.", emoji: "🌪️", premium: true, ultimate: false },
              { key: "alt_history", label: "Alt-History", desc: "Unhinged what-if branches: aliens land, Napoleon returns, the internet in 1920. History is a suggestion.", emoji: "🕰️", premium: false, ultimate: true },
              { key: "paranormal", label: "Paranormal", desc: "UFOs, cryptids, occult briefings from Area 51. Weekly weird intel drops. Ultimate only.", emoji: "👽", premium: false, ultimate: true },
              { key: "spy_mode", label: "Spy & Intelligence", desc: "Covert operations, moles, defectors, leaks and foreign coups. Every op carries exposure risk.", emoji: "🕵️", premium: false, ultimate: false },
              { key: "supreme_court", label: "Supreme Court", desc: "Justices retire or die, you nominate replacements, and landmark rulings can strike down your laws.", emoji: "⚖️", premium: false, ultimate: false },
              { key: "lobbies", label: "Lobbies & Interest Groups", desc: "Unions, industry, faith and advocacy groups track your record. Endorsers lift approval and funds; opponents run attack ads.", emoji: "🤝", premium: false, ultimate: false },
              { key: "natural_disasters", label: "Natural Disasters", desc: "Hurricanes, earthquakes, wildfires and floods strike in season. Declare disasters, deploy troops, visit, and ask Congress for funds.", emoji: "🌪️", premium: false, ultimate: false },
              { key: "strategic_mode", label: "Strategic Mode", desc: "Wars get a regional map with cities. Form armored divisions, air wings and carrier groups and order operations region by region. Ultimate only.", emoji: "🗺️", premium: false, ultimate: true },
              { key: "nsfw_mode", label: "NSFW Mode", desc: "Adult filter off: crude language, sex scandals, drug references, mature humor in news & events. 18+. Ultimate only.", emoji: "🔞", premium: false, ultimate: true },
              ...(isAdmin ? [{ key: "admin_mode" as const, label: "Admin Mode", desc: "Full god mode plus skip-weeks. Admins only.", emoji: "🛠️", premium: false, ultimate: false }] : []),
            ] as { key: keyof ModFlags; label: string; desc: string; emoji: string; premium: boolean; ultimate: boolean }[]).map(m => {
              const lockedUlt = m.ultimate && !isUltimate;
              const lockedPrem = m.premium && !isPremium;
              const locked = lockedUlt || lockedPrem;
              const on = !!mods[m.key];
              return (
                <button
                  key={m.key}
                  type="button"
                  data-picked={on}
                  onClick={() => {
                    if (lockedUlt) { setPremiumLock({ feature: m.label, tier: "ultimate" }); return; }
                    if (lockedPrem) { setPremiumLock({ feature: m.label }); return; }
                    setMods(s => ({ ...s, [m.key]: !on }));
                  }}
                  className={`pick relative text-left paper p-4 rounded-xl border-2 transition-all hover:-translate-y-0.5 overflow-hidden ${
                    on ? "border-accent shadow-presidential bg-accent/5" : "border-transparent hover:border-accent/40"
                  }`}
                >
                  {locked && (
                    <span className={`absolute top-2 right-2 text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded shadow border ${
                      lockedUlt
                        ? "bg-gradient-to-r from-[hsl(270_80%_35%)] via-[hsl(250_85%_45%)] to-[hsl(220_85%_45%)] text-white border-[hsl(280_90%_70%)]/60"
                        : "bg-gradient-to-r from-[hsl(45_95%_55%)] via-[hsl(40_100%_65%)] to-[hsl(35_95%_55%)] text-[hsl(30_60%_15%)] border-white/40"
                    }`}>
                      🔒 {lockedUlt ? "Ultimate" : "Premium"}
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{m.emoji}</span>
                    <span className="serif font-bold">{m.label}</span>
                    {on && <span className="ml-auto text-[10px] font-black uppercase tracking-wider text-accent">ON</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">{m.desc}</p>
                </button>
              );
            })}
          </div>
          {mode === "potus" && !presetKey && (
            <div className="mt-6 paper rounded-xl p-4 border border-border/60 animate-fade-in">
              <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                <div className="serif font-bold text-sm">Choose your running mate</div>
                <Button type="button" size="sm" variant="outline" disabled={vpLoading} onClick={generateVps}>
                  {vpLoading ? "Vetting candidates…" : vpOptions.length ? "Draft 3 new options" : "Draft 3 candidates"}
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground mb-3">Your team vets three running mates. Leave unpicked to let the party choose.</p>
              {vpLoading && <div className="grid sm:grid-cols-3 gap-3">{[0,1,2].map(i => <div key={i} className="h-44 rounded-lg bg-muted/40 animate-pulse" />)}</div>}
              {!vpLoading && vpOptions.length > 0 && (
                <div className="grid sm:grid-cols-3 gap-3" role="radiogroup" aria-label="Running mate">
                  {vpOptions.map((o, i) => (
                    <button key={o.name + i} type="button" role="radio" aria-checked={vpPick === i} data-picked={vpPick === i} onClick={() => pickVp(i)}
                      style={{ animationDelay: `${i * 80}ms` }}
                      className={`pick text-left p-3 rounded-lg border-2 text-xs transition-all hover:-translate-y-0.5 hover:shadow-md animate-fade-in ${vpPick === i ? "border-accent bg-accent/10 scale-[1.02]" : "border-border hover:border-accent/50"}`}>
                      <div className="serif font-bold text-sm">{o.name}</div>
                      <div className="text-muted-foreground">{o.title}{o.age ? ` · ${o.age}` : ""}{o.home_state ? ` · ${o.home_state}` : ""}</div>
                      <p className="mt-2 leading-snug">{o.bio}</p>
                      {o.strengths?.length > 0 && <div className="mt-2 text-success">+ {o.strengths.join(" · ")}</div>}
                      {o.weaknesses?.length > 0 && <div className="mt-1 text-destructive">− {o.weaknesses.join(" · ")}</div>}
                      {o.ticket_effect && <div className="mt-2 italic text-muted-foreground">{o.ticket_effect}</div>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <Button disabled={busy} onClick={(e) => create(e as any)} className="bg-gradient-presidential text-primary-foreground">
              {busy ? "Confirming…" : "I do solemnly swear"}
            </Button>
            <Button variant="ghost" onClick={() => setStep(presetKey ? "preset" : "year")}>← Back</Button>
            <Button variant="ghost" onClick={reset}>Cancel</Button>
          </div>
        </Card>
      )}
          </div>
        </DialogContent>
      </Dialog>




      {loading ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : campaigns.length === 0 && step === "list" ? (
        <Card className="paper p-12 text-center">
          <p className="text-muted-foreground">No careers yet. Begin one above.</p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {campaigns.map((c, idx) => {
            const isSec = c.mode === "secretary";
            const dept = DEPT_LIST.find(d => d.key === c.secretary_role);
            const appr = Math.round(isSec ? (c.presidential_approval ?? 60) : (c.approval ?? 50));
            const apprTone = appr >= 55 ? "bg-success/15 text-success border-success/30"
              : appr >= 40 ? "bg-accent/15 text-accent border-accent/30"
              : "bg-destructive/15 text-destructive border-destructive/30";
            const startYear = c.start_year || 2026;
            const currentYear = startYear + Math.floor(((c.current_week || 1) - 1) / 52);
            const partyHue = c.party === "Republican" ? "0 75% 50%"
              : c.party === "Democratic" ? "220 85% 45%"
              : c.party === "Green" ? "150 70% 40%"
              : c.party === "Libertarian" ? "42 90% 50%"
              : "220 25% 35%";
            const stripeStyle = isSec ? undefined : { borderLeftColor: `hsl(${partyHue})` };
            return (
              <div
                key={c.id}
                style={{ ...stripeStyle, animationDelay: `${idx * 40}ms` }}
                className={`paper p-5 rounded-lg hover:shadow-presidential hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-between gap-3 group border-l-4 ${isSec ? "border-l-accent/60" : ""} animate-fade-in`}
              >
                <button onClick={() => navigate(`/oval/${c.id}`)} className="text-left flex-1 min-w-0 flex items-center gap-4">
                  <div className="text-3xl shrink-0 w-12 h-12 rounded-full bg-secondary flex items-center justify-center ring-2 ring-border group-hover:ring-accent transition-colors">
                    {isSec ? dept?.theme.sealEmoji ?? "🏛️" : c.country === "UK" ? "🇬🇧" : "🇺🇸"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="serif text-xl font-bold truncate">
                        {isSec ? c.player_name : c.president_name}
                      </div>
                      {isSec && <span className="text-[10px] font-bold uppercase tracking-wider bg-accent text-accent-foreground px-1.5 py-0.5 rounded">BETA</span>}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${apprTone}`}>{appr}% appr</span>
                    </div>
                    <div className="text-sm text-muted-foreground truncate">
                      {isSec
                        ? `${dept?.short ?? c.secretary_role} · serving Pres. ${c.president_name}`
                        : <><span className="font-semibold" style={{ color: `hsl(${partyHue})` }}>{c.party}</span> · {c.home_state}</>
                      }
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        Week {c.current_week} · {currentYear}
                      </div>
                      <div className="flex-1 h-1 bg-muted rounded-full overflow-hidden max-w-[160px]">
                        <div
                          className="h-full transition-all"
                          style={{
                            width: `${appr}%`,
                            background: appr >= 55 ? "hsl(var(--success))" : appr >= 40 ? "hsl(var(--accent))" : "hsl(var(--destructive))",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(c)} title="Delete career" className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-accent group-hover:translate-x-1 transition-all" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End {confirmDelete?.player_name || confirmDelete?.president_name}'s career?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the career and all associated data. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete forever
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
