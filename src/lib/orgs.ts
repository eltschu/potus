// Era-aware organization, leader, and broadcast-medium data.
// Pure data + helpers — no React. Imported by AddressDialog, OrganizationsDialog, UNDialog.

export type AddressMedium = "radio" | "tv" | "x";

/** Which medium a sitting president would address the nation through. */
export function mediumForYear(year: number): AddressMedium {
  if (year < 1955) return "radio";
  if (year < 2008) return "tv";
  return "x";
}

export const MEDIUM_META: Record<AddressMedium, { label: string; tag: string; outlet: string; placeholder: string; cta: string; }> = {
  radio: { label: "Fireside Address", tag: "RADIO", outlet: "NBC Red Network · CBS · Mutual",
           placeholder: "My fellow Americans…  (Speak slowly. The whole country is gathered around the wireless.)",
           cta: "Broadcast" },
  tv:    { label: "Address from the Oval Office", tag: "LIVE · TV", outlet: "ABC · NBC · CBS",
           placeholder: "Good evening, my fellow Americans.  Tonight I want to speak to you about…",
           cta: "Go Live" },
  x:     { label: "Post on X", tag: "@POTUS", outlet: "x.com / formerly Twitter",
           placeholder: "What is happening?!",
           cta: "Post" },
};

// ───────────────────────── UN Security Council by era ─────────────────────────
// Permanent Five evolve (Republic of China → PRC in 1971, USSR → Russia in 1991).
export function unscP5(year: number): string[] {
  const out = ["United States"];
  out.push(year < 1971 ? "Republic of China (Taiwan)" : "China");
  out.push(year < 1991 ? "Soviet Union" : "Russia");
  out.push("United Kingdom");
  out.push("France");
  return out;
}

// Historically plausible E10 rosters by era (illustrative, not actual roll calls).
const E10_BY_ERA: { from: number; to: number; e10: string[] }[] = [
  { from: 0, to: 1965, e10: ["Brazil", "Egypt", "Jordan", "Netherlands", "Norway", "Bolivia"] }, // 1946-65 had only 6 elected seats
  { from: 1966, to: 1979, e10: ["Argentina", "Pakistan", "Japan", "Italy", "Tanzania", "Bulgaria", "Mauritania", "Indonesia", "Panama", "Sweden"] },
  { from: 1980, to: 1991, e10: ["Mexico", "Pakistan", "Japan", "Spain", "Zimbabwe", "Hungary", "Senegal", "India", "Venezuela", "Ireland"] },
  { from: 1992, to: 2001, e10: ["Brazil", "Argentina", "Japan", "Germany", "Egypt", "Botswana", "Czech Republic", "Indonesia", "Sweden", "Honduras"] },
  { from: 2002, to: 2015, e10: ["Brazil", "Mexico", "Japan", "Germany", "South Africa", "Nigeria", "Lithuania", "Jordan", "Australia", "Chile"] },
  { from: 2016, to: 2099, e10: ["Algeria", "Guyana", "South Korea", "Sierra Leone", "Slovenia", "Denmark", "Greece", "Pakistan", "Panama", "Somalia"] },
];

export function unscE10(year: number): string[] {
  return (E10_BY_ERA.find(b => year >= b.from && year <= b.to) || E10_BY_ERA[E10_BY_ERA.length - 1]).e10;
}

// ───────────────────────── Organization catalogue ─────────────────────────
export type OrgTheme = {
  primary: string;   // hsl()
  accent: string;
  bg: string;        // bg gradient classes
  border: string;
  emoji: string;
  motto?: string;
  /** Flag image URL — used as the rectangular flag badge on the org list. */
  flag?: string;
};

export type OrgDef = {
  key: string;
  name: string;
  shortName: string;
  founded: number;
  dissolved?: number;
  category: "security" | "economic" | "regional" | "diplomatic" | "energy" | "finance";
  members: { from: number; list: string[] }[];   // membership snapshots
  leaderByEra: { from: number; title: string; name: string }[];
  usMember: boolean;
  usCanJoin: boolean;               // realistic baseline (NATO yes, BRICS no, etc.)
  baselineAcceptance: number;       // 0..100, when US requests to join
  theme: OrgTheme;
  blurb: string;
  features: string[];               // unique UI affordances per org
};

const ALL_ORGS: OrgDef[] = [
  {
    key: "un", name: "United Nations", shortName: "UN",
    founded: 1945, category: "diplomatic",
    members: [{ from: 1945, list: ["51 founding states"] }, { from: 2025, list: ["193 member states"] }],
    leaderByEra: [
      { from: 1946, title: "Secretary-General", name: "Trygve Lie" },
      { from: 1953, title: "Secretary-General", name: "Dag Hammarskjöld" },
      { from: 1961, title: "Secretary-General", name: "U Thant" },
      { from: 1972, title: "Secretary-General", name: "Kurt Waldheim" },
      { from: 1982, title: "Secretary-General", name: "Javier Pérez de Cuéllar" },
      { from: 1992, title: "Secretary-General", name: "Boutros Boutros-Ghali" },
      { from: 1997, title: "Secretary-General", name: "Kofi Annan" },
      { from: 2007, title: "Secretary-General", name: "Ban Ki-moon" },
      { from: 2017, title: "Secretary-General", name: "António Guterres" },
    ],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "207 85% 42%", accent: "207 80% 96%", bg: "from-[hsl(207,85%,42%)] to-[hsl(207,75%,52%)]", border: "hsl(207 30% 80%)", emoji: "🕊️", motto: "To save succeeding generations from the scourge of war.", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/2/2f/Flag_of_the_United_Nations.svg/240px-Flag_of_the_United_Nations.svg.png&w=240&output=webp" },
    blurb: "The chamber. 193 nations, one veto pen.",
    features: ["Resolutions", "Security Council", "US Mission"],
  },
  {
    key: "nato", name: "North Atlantic Treaty Organization", shortName: "NATO",
    founded: 1949, category: "security",
    members: [
      { from: 1949, list: ["US","UK","France","Canada","Italy","Netherlands","Belgium","Luxembourg","Norway","Denmark","Iceland","Portugal"] },
      { from: 1955, list: ["+ West Germany","+ Greece","+ Turkey"] },
      { from: 1982, list: ["+ Spain"] },
      { from: 1999, list: ["+ Poland","+ Czechia","+ Hungary"] },
      { from: 2004, list: ["+ Baltic states","+ Slovakia","+ Slovenia","+ Romania","+ Bulgaria"] },
      { from: 2024, list: ["32 members incl. Finland, Sweden"] },
    ],
    leaderByEra: [
      { from: 1952, title: "Secretary General", name: "Lord Ismay" },
      { from: 1957, title: "Secretary General", name: "Paul-Henri Spaak" },
      { from: 1971, title: "Secretary General", name: "Joseph Luns" },
      { from: 1984, title: "Secretary General", name: "Lord Carrington" },
      { from: 1995, title: "Secretary General", name: "Javier Solana" },
      { from: 2004, title: "Secretary General", name: "Jaap de Hoop Scheffer" },
      { from: 2009, title: "Secretary General", name: "Anders Fogh Rasmussen" },
      { from: 2014, title: "Secretary General", name: "Jens Stoltenberg" },
      { from: 2024, title: "Secretary General", name: "Mark Rutte" },
    ],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "215 70% 30%", accent: "215 50% 90%", bg: "from-[hsl(215,70%,28%)] to-[hsl(215,60%,18%)]", border: "hsl(215 30% 60%)", emoji: "⚔️", motto: "Animus in consulendo liber.", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/4/49/Flag_of_NATO.svg/240px-Flag_of_NATO.svg.png&w=240&output=webp" },
    blurb: "Article 5. An attack on one is an attack on all.",
    features: ["Article 5 alert", "Joint exercises", "SACEUR comms"],
  },
  {
    key: "warsaw", name: "Warsaw Pact", shortName: "Warsaw Pact",
    founded: 1955, dissolved: 1991, category: "security",
    members: [{ from: 1955, list: ["USSR","Poland","East Germany","Czechoslovakia","Hungary","Romania","Bulgaria","Albania (to 1968)"] }],
    leaderByEra: [{ from: 1955, title: "C-in-C, Joint Armed Forces", name: "Marshal Konev" }, { from: 1976, title: "C-in-C", name: "Viktor Kulikov" }, { from: 1989, title: "C-in-C", name: "Pyotr Lushev" }],
    usMember: false, usCanJoin: false, baselineAcceptance: 0,
    theme: { primary: "0 70% 35%", accent: "0 50% 90%", bg: "from-[hsl(0,70%,30%)] to-[hsl(20,60%,20%)]", border: "hsl(0 40% 50%)", emoji: "☭", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Flag_of_the_Soviet_Union.svg/240px-Flag_of_the_Soviet_Union.svg.png&w=240&output=webp" },
    blurb: "The other side of the Iron Curtain.",
    features: ["Eastern Bloc intel"],
  },
  {
    key: "eec", name: "European Economic Community / EU", shortName: "EEC/EU",
    founded: 1957, category: "economic",
    members: [
      { from: 1957, list: ["France","West Germany","Italy","Belgium","Netherlands","Luxembourg"] },
      { from: 1973, list: ["+ UK","+ Ireland","+ Denmark"] },
      { from: 1986, list: ["+ Spain","+ Portugal","+ Greece"] },
      { from: 1995, list: ["+ Austria","+ Finland","+ Sweden"] },
      { from: 2004, list: ["+ 10 Eastern European states"] },
      { from: 2020, list: ["27 members (post-Brexit)"] },
    ],
    leaderByEra: [
      { from: 1958, title: "Commission President", name: "Walter Hallstein" },
      { from: 1985, title: "Commission President", name: "Jacques Delors" },
      { from: 1999, title: "Commission President", name: "Romano Prodi" },
      { from: 2004, title: "Commission President", name: "José Manuel Barroso" },
      { from: 2014, title: "Commission President", name: "Jean-Claude Juncker" },
      { from: 2019, title: "Commission President", name: "Ursula von der Leyen" },
    ],
    usMember: false, usCanJoin: false, baselineAcceptance: 0,
    theme: { primary: "220 75% 38%", accent: "48 95% 60%", bg: "from-[hsl(220,75%,38%)] to-[hsl(220,60%,28%)]", border: "hsl(48 95% 60%)", emoji: "⭐", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/b/b7/Flag_of_Europe.svg/240px-Flag_of_Europe.svg.png&w=240&output=webp" },
    blurb: "Brussels. Single market, single currency, single migraine.",
    features: ["Trade pact lookups", "Commission liaison"],
  },
  {
    key: "g7", name: "Group of Seven", shortName: "G7",
    founded: 1975, category: "economic",
    members: [
      { from: 1975, list: ["US","UK","France","West Germany","Italy","Japan"] },
      { from: 1976, list: ["+ Canada"] },
      { from: 1998, list: ["+ Russia (became G8)"] },
      { from: 2014, list: ["− Russia (back to G7)"] },
    ],
    leaderByEra: [{ from: 1975, title: "Rotating Presidency", name: "Annual host nation" }],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "42 90% 50%", accent: "42 90% 90%", bg: "from-[hsl(42,90%,45%)] to-[hsl(28,85%,40%)]", border: "hsl(42 90% 60%)", emoji: "🏛️", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/a/a2/G7_logo.svg/240px-G7_logo.svg.png&w=240&output=webp" },
    blurb: "Seven economies at a round table. Family photo at the end.",
    features: ["Summit communiqué", "Bilateral pull-asides"],
  },
  {
    key: "g20", name: "Group of Twenty", shortName: "G20",
    founded: 1999, category: "economic",
    members: [{ from: 1999, list: ["G7 + Argentina, Australia, Brazil, China, India, Indonesia, Mexico, Russia, Saudi Arabia, South Africa, S. Korea, Turkey, EU"] }, { from: 2023, list: ["+ African Union"] }],
    leaderByEra: [{ from: 1999, title: "Rotating Presidency", name: "Annual host nation" }],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "190 70% 40%", accent: "190 50% 92%", bg: "from-[hsl(190,75%,38%)] to-[hsl(210,65%,32%)]", border: "hsl(190 60% 60%)", emoji: "🌐", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/2/2c/G20_emblem.svg/240px-G20_emblem.svg.png&w=240&output=webp" },
    blurb: "Where the developed and developing worlds actually sit together.",
    features: ["Currency coordination", "Climate finance"],
  },
  {
    key: "gatt_wto", name: "GATT / World Trade Organization", shortName: "GATT/WTO",
    founded: 1948, category: "economic",
    members: [{ from: 1948, list: ["23 GATT founders"] }, { from: 1995, list: ["WTO established · 164 members today"] }],
    leaderByEra: [{ from: 1948, title: "GATT Director-General", name: "Eric Wyndham White" }, { from: 1995, title: "WTO DG", name: "Renato Ruggiero" }, { from: 2005, title: "WTO DG", name: "Pascal Lamy" }, { from: 2013, title: "WTO DG", name: "Roberto Azevêdo" }, { from: 2021, title: "WTO DG", name: "Ngozi Okonjo-Iweala" }],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "150 50% 35%", accent: "150 40% 90%", bg: "from-[hsl(150,50%,32%)] to-[hsl(170,45%,22%)]", border: "hsl(150 40% 55%)", emoji: "📦", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/e/e0/WTO_logo.svg/240px-WTO_logo.svg.png&w=240&output=webp" },
    blurb: "The global tariff referee.",
    features: ["File trade dispute", "Tariff schedule"],
  },
  {
    key: "opec", name: "Organization of the Petroleum Exporting Countries", shortName: "OPEC",
    founded: 1960, category: "energy",
    members: [{ from: 1960, list: ["Saudi Arabia","Iraq","Iran","Kuwait","Venezuela"] }, { from: 1971, list: ["+ Libya, UAE, Algeria, Nigeria"] }, { from: 2016, list: ["OPEC+ adds Russia, Mexico, Oman, Kazakhstan"] }],
    leaderByEra: [{ from: 1960, title: "Secretary General", name: "Fuad Rouhani" }, { from: 1995, title: "Secretary General", name: "Rilwanu Lukman" }, { from: 2016, title: "Secretary General", name: "Mohammed Barkindo" }, { from: 2022, title: "Secretary General", name: "Haitham Al Ghais" }],
    usMember: false, usCanJoin: false, baselineAcceptance: 0,
    theme: { primary: "30 95% 40%", accent: "0 0% 8%", bg: "from-[hsl(30,95%,40%)] to-[hsl(0,0%,12%)]", border: "hsl(30 90% 55%)", emoji: "🛢️", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/0/05/Flag_of_OPEC.svg/240px-Flag_of_OPEC.svg.png&w=240&output=webp" },
    blurb: "Vienna. They set the price of every gallon you'll ever pump.",
    features: ["Oil price ticker", "Production quota intel"],
  },
  {
    key: "brics", name: "BRICS", shortName: "BRICS",
    founded: 2009, category: "economic",
    members: [{ from: 2009, list: ["Brazil","Russia","India","China"] }, { from: 2011, list: ["+ South Africa"] }, { from: 2024, list: ["+ Iran, UAE, Egypt, Ethiopia"] }],
    leaderByEra: [{ from: 2009, title: "Rotating chair", name: "Annual host" }],
    usMember: false, usCanJoin: false, baselineAcceptance: 0,
    theme: { primary: "350 70% 40%", accent: "350 50% 90%", bg: "from-[hsl(350,70%,38%)] to-[hsl(20,70%,30%)]", border: "hsl(350 60% 55%)", emoji: "🔻", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/1/1f/BRICS_logo.svg/240px-BRICS_logo.svg.png&w=240&output=webp" },
    blurb: "The bloc explicitly not built around Washington.",
    features: ["Counter-bloc intel"],
  },
  {
    key: "asean", name: "Association of Southeast Asian Nations", shortName: "ASEAN",
    founded: 1967, category: "regional",
    members: [{ from: 1967, list: ["Indonesia","Malaysia","Philippines","Singapore","Thailand"] }, { from: 1999, list: ["10 members incl. Vietnam, Laos, Myanmar, Cambodia, Brunei"] }],
    leaderByEra: [{ from: 1976, title: "Secretary-General", name: "Rotating · current: Kao Kim Hourn" }],
    usMember: false, usCanJoin: false, baselineAcceptance: 15, // observer/dialogue partner realistic
    theme: { primary: "170 60% 35%", accent: "170 50% 90%", bg: "from-[hsl(170,60%,32%)] to-[hsl(200,55%,25%)]", border: "hsl(170 50% 55%)", emoji: "🌾", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Flag_of_ASEAN.svg/240px-Flag_of_ASEAN.svg.png&w=240&output=webp" },
    blurb: "Ten Southeast Asian capitals, consensus or nothing.",
    features: ["Dialogue partner status", "South China Sea brief"],
  },
  {
    key: "au", name: "African Union (OAU pre-2002)", shortName: "AU",
    founded: 1963, category: "regional",
    members: [{ from: 1963, list: ["32 founding African states (as OAU)"] }, { from: 2002, list: ["AU established · 55 members"] }],
    leaderByEra: [{ from: 2002, title: "Commission Chairperson", name: "Alpha Oumar Konaré" }, { from: 2017, title: "Chairperson", name: "Moussa Faki" }, { from: 2025, title: "Chairperson", name: "Mahmoud Ali Youssouf" }],
    usMember: false, usCanJoin: false, baselineAcceptance: 5,
    theme: { primary: "120 50% 32%", accent: "48 90% 55%", bg: "from-[hsl(120,50%,30%)] to-[hsl(35,75%,32%)]", border: "hsl(48 90% 55%)", emoji: "🦁", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/5/55/Flag_of_the_African_Union.svg/240px-Flag_of_the_African_Union.svg.png&w=240&output=webp" },
    blurb: "Addis Ababa. 55 African nations, one continental voice.",
    features: ["Continental envoy", "Peacekeeping requests"],
  },
  {
    key: "imf", name: "International Monetary Fund", shortName: "IMF",
    founded: 1945, category: "finance",
    members: [{ from: 1945, list: ["29 founding members"] }, { from: 2000, list: ["189+ members today"] }],
    leaderByEra: [
      { from: 1946, title: "Managing Director", name: "Camille Gutt" },
      { from: 1973, title: "Managing Director", name: "H. Johannes Witteveen" },
      { from: 1987, title: "Managing Director", name: "Michel Camdessus" },
      { from: 2000, title: "Managing Director", name: "Horst Köhler" },
      { from: 2007, title: "Managing Director", name: "Dominique Strauss-Kahn" },
      { from: 2011, title: "Managing Director", name: "Christine Lagarde" },
      { from: 2019, title: "Managing Director", name: "Kristalina Georgieva" },
    ],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "210 60% 35%", accent: "210 50% 90%", bg: "from-[hsl(210,60%,32%)] to-[hsl(220,55%,22%)]", border: "hsl(210 50% 55%)", emoji: "💵", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/4/4f/IMF_logo.svg/240px-IMF_logo.svg.png&w=240&output=webp" },
    blurb: "Washington's other bank. Bailouts, SDRs, and structural adjustment.",
    features: ["Standby arrangement", "Article IV consultation"],
  },
  {
    key: "wb", name: "World Bank Group", shortName: "World Bank",
    founded: 1944, category: "finance",
    members: [{ from: 1944, list: ["IBRD + IDA + IFC"] }, { from: 2024, list: ["189 members"] }],
    leaderByEra: [
      { from: 1968, title: "President", name: "Robert McNamara" },
      { from: 1995, title: "President", name: "James Wolfensohn" },
      { from: 2007, title: "President", name: "Robert Zoellick" },
      { from: 2012, title: "President", name: "Jim Yong Kim" },
      { from: 2019, title: "President", name: "David Malpass" },
      { from: 2023, title: "President", name: "Ajay Banga" },
    ],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "200 65% 32%", accent: "48 90% 60%", bg: "from-[hsl(200,65%,30%)] to-[hsl(210,55%,20%)]", border: "hsl(48 80% 55%)", emoji: "🏦", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/8/87/The_World_Bank_logo.svg/240px-The_World_Bank_logo.svg.png&w=240&output=webp" },
    blurb: "Concessional lending for poverty reduction. The US picks the president — every time.",
    features: ["Project lending", "Country partnership framework"],
  },
  {
    key: "oecd", name: "Organisation for Economic Co-operation and Development", shortName: "OECD",
    founded: 1961, category: "economic",
    members: [{ from: 1961, list: ["20 founding members"] }, { from: 2024, list: ["38 members"] }],
    leaderByEra: [
      { from: 1996, title: "Secretary-General", name: "Donald Johnston" },
      { from: 2006, title: "Secretary-General", name: "Ángel Gurría" },
      { from: 2021, title: "Secretary-General", name: "Mathias Cormann" },
    ],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "220 60% 38%", accent: "0 65% 55%", bg: "from-[hsl(220,60%,35%)] to-[hsl(220,50%,22%)]", border: "hsl(0 65% 55%)", emoji: "📊", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/5/56/Flag_of_the_OECD.svg/240px-Flag_of_the_OECD.svg.png&w=240&output=webp" },
    blurb: "Paris-based club of rich democracies. Sets the rules for global tax & trade.",
    features: ["Tax policy review", "PISA results"],
  },
  {
    key: "commonwealth", name: "Commonwealth of Nations", shortName: "Commonwealth",
    founded: 1949, category: "diplomatic",
    members: [{ from: 1949, list: ["UK + dominions"] }, { from: 2024, list: ["56 member states"] }],
    leaderByEra: [
      { from: 1965, title: "Secretary-General", name: "Arnold Smith" },
      { from: 1990, title: "Secretary-General", name: "Emeka Anyaoku" },
      { from: 2008, title: "Secretary-General", name: "Kamalesh Sharma" },
      { from: 2016, title: "Secretary-General", name: "Patricia Scotland" },
      { from: 2025, title: "Secretary-General", name: "Shirley Botchwey" },
    ],
    usMember: false, usCanJoin: false, baselineAcceptance: 2,
    theme: { primary: "220 60% 35%", accent: "48 95% 60%", bg: "from-[hsl(220,60%,32%)] to-[hsl(220,50%,18%)]", border: "hsl(48 95% 60%)", emoji: "👑", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/a/ad/Flag_of_the_Commonwealth_of_Nations_%282013%29.svg/240px-Flag_of_the_Commonwealth_of_Nations_%282013%29.svg.png&w=240&output=webp" },
    blurb: "London's post-imperial network. Tea, cricket, and trade preference.",
    features: ["CHOGM summit", "Election observation"],
  },
  {
    key: "oas", name: "Organization of American States", shortName: "OAS",
    founded: 1948, category: "regional",
    members: [{ from: 1948, list: ["21 founding republics"] }, { from: 2024, list: ["35 members across the Americas"] }],
    leaderByEra: [
      { from: 1994, title: "Secretary General", name: "César Gaviria" },
      { from: 2005, title: "Secretary General", name: "José Miguel Insulza" },
      { from: 2015, title: "Secretary General", name: "Luis Almagro" },
    ],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "215 75% 32%", accent: "48 90% 55%", bg: "from-[hsl(215,75%,30%)] to-[hsl(0,60%,28%)]", border: "hsl(48 90% 55%)", emoji: "🌎", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/3/3c/Flag_of_the_Organization_of_American_States.svg/240px-Flag_of_the_Organization_of_American_States.svg.png&w=240&output=webp" },
    blurb: "The Western Hemisphere's living room. Washington holds the gavel.",
    features: ["Democratic Charter", "Inter-American Court"],
  },
  {
    key: "arab", name: "Arab League", shortName: "Arab League",
    founded: 1945, category: "regional",
    members: [{ from: 1945, list: ["6 founding states"] }, { from: 2024, list: ["22 member states"] }],
    leaderByEra: [
      { from: 1991, title: "Secretary-General", name: "Esmat Abdel-Meguid" },
      { from: 2001, title: "Secretary-General", name: "Amr Moussa" },
      { from: 2011, title: "Secretary-General", name: "Nabil Elaraby" },
      { from: 2016, title: "Secretary-General", name: "Ahmed Aboul Gheit" },
    ],
    usMember: false, usCanJoin: false, baselineAcceptance: 0,
    theme: { primary: "120 55% 28%", accent: "0 0% 95%", bg: "from-[hsl(120,55%,26%)] to-[hsl(120,45%,16%)]", border: "hsl(120 50% 50%)", emoji: "☪️", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/f/f3/Flag_of_the_Arab_League.svg/240px-Flag_of_the_Arab_League.svg.png&w=240&output=webp" },
    blurb: "Cairo. Twenty-two capitals from Morocco to Oman. Mostly aspirational unity.",
    features: ["Peace plan tracker", "Sanctions vote"],
  },
  {
    key: "sco", name: "Shanghai Cooperation Organisation", shortName: "SCO",
    founded: 2001, category: "security",
    members: [{ from: 2001, list: ["China","Russia","Kazakhstan","Kyrgyzstan","Tajikistan","Uzbekistan"] }, { from: 2017, list: ["+ India, Pakistan"] }, { from: 2023, list: ["+ Iran"] }],
    leaderByEra: [
      { from: 2004, title: "Secretary-General", name: "Zhang Deguang" },
      { from: 2019, title: "Secretary-General", name: "Vladimir Norov" },
      { from: 2022, title: "Secretary-General", name: "Zhang Ming" },
    ],
    usMember: false, usCanJoin: false, baselineAcceptance: 0,
    theme: { primary: "350 65% 32%", accent: "48 95% 55%", bg: "from-[hsl(350,65%,30%)] to-[hsl(0,60%,16%)]", border: "hsl(48 80% 55%)", emoji: "🐉", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/4/4b/Shanghai_Cooperation_Organisation_logo.svg/240px-Shanghai_Cooperation_Organisation_logo.svg.png&w=240&output=webp" },
    blurb: "Beijing's answer to NATO. Counter-terror as cover for strategic alignment.",
    features: ["Annual summit", "Joint exercises"],
  },
  {
    key: "csto", name: "Collective Security Treaty Organization", shortName: "CSTO",
    founded: 2002, category: "security",
    members: [{ from: 2002, list: ["Russia","Belarus","Armenia","Kazakhstan","Kyrgyzstan","Tajikistan"] }],
    leaderByEra: [{ from: 2017, title: "Secretary General", name: "Imangali Tasmagambetov / rotating" }, { from: 2023, title: "Secretary General", name: "Imangali Tasmagambetov" }],
    usMember: false, usCanJoin: false, baselineAcceptance: 0,
    theme: { primary: "0 70% 30%", accent: "210 75% 60%", bg: "from-[hsl(0,70%,28%)] to-[hsl(220,60%,18%)]", border: "hsl(210 70% 55%)", emoji: "🛡️", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Flag_of_the_Collective_Security_Treaty_Organization.svg/240px-Flag_of_the_Collective_Security_Treaty_Organization.svg.png&w=240&output=webp" },
    blurb: "Moscow's mutual defense pact. Activated rarely, ignored often.",
    features: ["Rapid Reaction Force"],
  },
  {
    key: "aukus", name: "AUKUS Security Partnership", shortName: "AUKUS",
    founded: 2021, category: "security",
    members: [{ from: 2021, list: ["Australia","United Kingdom","United States"] }],
    leaderByEra: [{ from: 2021, title: "Trilateral steering group", name: "Defense ministers" }],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "215 75% 32%", accent: "0 70% 50%", bg: "from-[hsl(215,75%,30%)] to-[hsl(0,70%,30%)]", border: "hsl(0 70% 55%)", emoji: "⚓", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/a/a4/Flag_of_the_United_States.svg/240px-Flag_of_the_United_States.svg.png&w=240&output=webp" },
    blurb: "Anglosphere submarine pact. Beijing called it 'dangerous'.",
    features: ["Nuclear-powered sub program", "AI / quantum pillars"],
  },
  {
    key: "quad", name: "Quadrilateral Security Dialogue", shortName: "Quad",
    founded: 2007, category: "diplomatic",
    members: [{ from: 2007, list: ["US","Japan","India","Australia"] }],
    leaderByEra: [{ from: 2017, title: "Leaders summit", name: "Rotating host" }],
    usMember: true, usCanJoin: true, baselineAcceptance: 100,
    theme: { primary: "210 60% 35%", accent: "0 70% 50%", bg: "from-[hsl(210,60%,33%)] to-[hsl(20,75%,30%)]", border: "hsl(0 70% 55%)", emoji: "🌊", flag: "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Quad_logo.svg/240px-Quad_logo.svg.png&w=240&output=webp" },
    blurb: "Indo-Pacific democracies, informally aligned against Beijing's reach.",
    features: ["Maritime domain awareness", "Vaccine partnership"],
  },
];


export function organizationsForYear(year: number): OrgDef[] {
  return ALL_ORGS.filter(o => year >= o.founded && (!o.dissolved || year < o.dissolved));
}

export function orgLeader(org: OrgDef, year: number): { title: string; name: string } | null {
  const sorted = [...org.leaderByEra].sort((a, b) => a.from - b.from);
  let cur = null;
  for (const l of sorted) if (year >= l.from) cur = l;
  return cur;
}

export function orgMembersForYear(org: OrgDef, year: number): string[] {
  const all: string[] = [];
  const snaps = [...org.members].sort((a, b) => a.from - b.from);
  for (const s of snaps) if (year >= s.from) all.push(...s.list);
  return all;
}

/** Computes a fuzzy acceptance % for the US to join a non-member org, given approval/relations.
 *  Realistic — many orgs simply don't admit the US. */
export function acceptanceChance(org: OrgDef, approval: number): number {
  if (org.usMember) return 100;
  if (!org.usCanJoin) {
    // hard cases: regional-only or counter-US blocs
    const baseline = org.baselineAcceptance;
    const swing = Math.round((approval - 50) / 10);  // ±5
    return Math.max(0, Math.min(35, baseline + swing));
  }
  return Math.max(50, Math.min(99, org.baselineAcceptance + Math.round((approval - 50) / 5)));
}
