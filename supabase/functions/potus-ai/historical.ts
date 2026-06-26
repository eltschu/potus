// Hardcoded historical cabinets + era-accurate world leaders.
// Used by seedCabinet / seedWorld when campaign.preset_key is a real-president preset
// (or simply when start_year matches a historical era).

export type HistCabRow = {
  role: string;
  name: string;
  persona: string;     // 2-4 word tagline
  backstory: string;   // 2-3 sentences
  vacant?: boolean;    // true => slot is intentionally empty (dept didn't exist)
};

export type HistLeader = {
  country: string;
  name: string;
  title: string;
  persona: string;
  relation: number;
  is_key: boolean;
  is_p5?: boolean;
};

// ===========================================================================
// CABINETS BY PRESET
// ===========================================================================
// Roles that didn't exist in a given year are emitted with vacant=true and a
// "Department not yet established" name so seedCabinet treats them as filled
// and skips the AI call.

const V = (role: string, when: string): HistCabRow => ({
  role, name: `— (${when})`, persona: "did not exist", backstory: `This role/department had not been established in this era. ${when}`, vacant: true,
});

export const HISTORICAL_CABINETS: Record<string, HistCabRow[]> = {
  // ---------------- FDR — January 1945 ----------------
  fdr_45: [
    { role: "Vice President", name: "Harry S. Truman", persona: "plainspoken Missouri senator", backstory: "Former Missouri farmer, haberdasher, and World War I artillery captain. Rose through the Pendergast machine and chaired the Truman Committee exposing wartime waste. Kept in the dark about the Manhattan Project on inauguration day." },
    { role: "Secretary of State", name: "Edward R. Stettinius Jr.", persona: "corporate diplomat", backstory: "Ex-US Steel and General Motors executive who ran Lend-Lease. Smooth, photogenic, but viewed in Foggy Bottom as a lightweight next to Hopkins and the President himself." },
    { role: "Secretary of Treasury", name: "Henry Morgenthau Jr.", persona: "New Deal financier", backstory: "Hudson Valley neighbor and old friend of FDR. Architect of war bond drives and the Bretton Woods system; pushing a hard de-industrialization plan for postwar Germany." },
    { role: "Secretary of Defense", name: "Henry L. Stimson", persona: "Republican war elder", backstory: "Secretary of War (the DoD does not yet exist). Yale-Skull and Bones lawyer, former Sec of State under Hoover. Oversees the Manhattan Project from Washington with austere New England gravitas." },
    { role: "Attorney General", name: "Francis Biddle", persona: "patrician civil libertarian", backstory: "Philadelphia Main Line Democrat, ex-Solicitor General. Privately uneasy about Japanese internment he was forced to defend; champions a Nuremberg-style war crimes process." },
    V("Secretary of Homeland Security", "DHS created 2002"),
    V("Secretary of Energy", "DOE created 1977"),
    { role: "Secretary of Health & Human Services", name: "Frances Perkins", persona: "New Deal architect", backstory: "Secretary of Labor — HHS will not exist for decades. First woman in any US Cabinet, social-work pioneer behind Social Security, the 40-hour week, and unemployment insurance." },
    { role: "Secretary of Commerce", name: "Henry A. Wallace", persona: "agrarian visionary", backstory: "Iowa plant geneticist and former VP just dumped from the ticket. Mystic, free-trader, and crusader for the 'Century of the Common Man'; conservatives loathe him." },
    V("Secretary of Education", "Dept. of Education created 1979"),
    { role: "White House Chief of Staff", name: "Adm. William D. Leahy", persona: "icy four-star gatekeeper", backstory: "Chief of Staff to the Commander-in-Chief, the closest thing to a modern COS. Old-line Navy man, deeply skeptical of the atomic bomb and of Stalin." },
    { role: "Press Secretary", name: "Stephen T. Early", persona: "Virginia newsman", backstory: "AP wire veteran who invented the modern White House press briefing. Loyal, profane, and the President's gatekeeper to the radio age." },
    V("National Security Advisor", "NSC/NSA established 1947/53"),
    { role: "Senior Political Advisor", name: "Harry L. Hopkins", persona: "indispensable confidant", backstory: "Former social worker and WPA boss, now living in the Lincoln Bedroom. FDR's personal envoy to Churchill and Stalin; visibly dying of stomach cancer but irreplaceable." },
    { role: "White House Counsel", name: "Samuel I. Rosenman", persona: "speechwriter-lawyer", backstory: "New York judge who has ghost-written every major FDR address since 1928. Coined 'New Deal'; quietly drafts the President's legal opinions." },
    { role: "UN Ambassador", name: "Edward R. Stettinius Jr.", persona: "founding charter steward", backstory: "Same Stettinius — set to move from State to the new UN once the San Francisco conference yields a charter in June. The role is brand-new and undefined." },
    { role: "Speaker of the House", name: "Sam Rayburn", persona: "Texas institutionalist", backstory: "Bonham, Texas Democrat who has run the House since 1940. Master of the back-room deal; the President's most reliable Hill operator." },
    { role: "Senate Majority Leader", name: "Alben W. Barkley", persona: "Kentucky orator", backstory: "Old-school Democratic floor general from Paducah. Famous for the 1944 tax-bill revolt against FDR — and for surviving it." },
    { role: "Senate Minority Leader", name: "Wallace H. White Jr.", persona: "Maine moderate", backstory: "Cautious Republican from Lewiston, more interested in maritime law than war strategy. Will inherit the majority after the 1946 GOP wave." },
    V("Chairman of the Joint Chiefs", "JCS Chair role created 1949"),
    { role: "Federal Reserve Chair", name: "Marriner S. Eccles", persona: "Mormon Keynesian", backstory: "Utah banker who personally redesigned the Fed in 1935. Defends low wartime interest rates and is preparing to fight Truman over central-bank independence." },
    { role: "Director of the CIA", name: "Maj. Gen. William J. Donovan", persona: "swashbuckling spymaster", backstory: "Director of the OSS — the CIA itself will not be born until 1947. Wall Street Republican lawyer, Medal of Honor winner, in love with covert action." },
    { role: "Director of the FBI", name: "J. Edgar Hoover", persona: "permanent secret-keeper", backstory: "Has run the Bureau since 1924 and intends to outlast every president. Obsessed with subversives, builds files on allies and adversaries alike." },
    { role: "Chief Justice of the Supreme Court", name: "Harlan Fiske Stone", persona: "scholarly Republican", backstory: "Coolidge's old Attorney General, elevated by FDR in 1941. Author of Carolene Products footnote four; about to preside over the postwar civil-liberties reckoning." },
  ],

  // ---------------- JFK — January 1961 ----------------
  jfk_61: [
    { role: "Vice President", name: "Lyndon B. Johnson", persona: "caged Texas titan", backstory: "Former Senate Majority Leader who effectively ran Washington for a decade. Now stuck in the vice presidency he reluctantly accepted, plotting how to stay relevant on civil rights and space." },
    { role: "Secretary of State", name: "Dean Rusk", persona: "cautious Cold Warrior", backstory: "Georgia farm boy turned Rhodes Scholar, ex-Truman Asst. Sec for Far East. Believes in containment, the Asia domino, and never embarrassing the President in front of allies." },
    { role: "Secretary of Treasury", name: "C. Douglas Dillon", persona: "patrician Wall Street Republican", backstory: "Eisenhower's Under Secretary of State, scion of Dillon, Read & Co. A symbol of JFK's reach across party lines; quietly designs the Kennedy tax cut." },
    { role: "Secretary of Defense", name: "Robert S. McNamara", persona: "whiz-kid systems analyst", backstory: "Ford Motor Company president for five weeks before JFK poached him. Brings statistical management and PPBS to the Pentagon; will own the Vietnam build-up." },
    { role: "Attorney General", name: "Robert F. Kennedy", persona: "ruthless younger brother", backstory: "37-year-old former McClellan Committee counsel. The President's enforcer on civil rights, Hoffa, organized crime, and (soon) Cuba." },
    V("Secretary of Homeland Security", "DHS created 2002"),
    V("Secretary of Energy", "DOE created 1977"),
    { role: "Secretary of Health & Human Services", name: "Abraham A. Ribicoff", persona: "Connecticut moderate", backstory: "Secretary of Health, Education & Welfare (HEW — HHS will be split off in 1980). Former Connecticut governor who delivered the state for JFK; itching to run for Senate." },
    { role: "Secretary of Commerce", name: "Luther H. Hodges", persona: "Southern textile pragmatist", backstory: "Former North Carolina governor and Marshall Field executive. Champions Research Triangle Park; reassures Dixiecrats that JFK won't move too fast on integration." },
    V("Secretary of Education", "Dept. of Education created 1979"),
    { role: "White House Chief of Staff", name: "Kenneth P. O'Donnell", persona: "Irish Mafia gatekeeper", backstory: "Appointments Secretary functioning as de facto chief of staff (JFK refused a formal one). Harvard football captain, RFK's college roommate, runs the President's schedule and his political shop." },
    { role: "Press Secretary", name: "Pierre Salinger", persona: "cigar-chomping showman", backstory: "Former San Francisco Chronicle reporter and Kennedy campaign aide. Reshapes the press briefing into a daily television event; close to the working press corps." },
    { role: "National Security Advisor", name: "McGeorge Bundy", persona: "Cambridge mandarin", backstory: "32-year-old former Harvard dean of arts and sciences. Brilliant, glacial, runs the NSC as a parallel State Department; quietly hawkish on Cuba and Vietnam." },
    { role: "Senior Political Advisor", name: "Theodore C. Sorensen", persona: "Kennedy's alter ego", backstory: "Nebraska lawyer who has written nearly every JFK speech since 1953. Plays Special Counsel, ghost-author, and policy synthesizer in one." },
    { role: "White House Counsel", name: "Theodore C. Sorensen", persona: "speechwriter-counsel", backstory: "Holds the Special Counsel post as well; legal-political fixer for the President in everything from steel-price showdowns to civil rights drafts." },
    { role: "UN Ambassador", name: "Adlai E. Stevenson II", persona: "twice-defeated idealist", backstory: "Two-time Democratic presidential nominee parked at the UN as a consolation prize. About to be lied to about U-2s and missiles in Cuba; will never forgive the President for it." },
    { role: "Speaker of the House", name: "Sam Rayburn", persona: "Texas institutionalist", backstory: "Bonham Democrat in his fifth decade in the House. Dying of pancreatic cancer; John W. McCormack of Massachusetts is already lining up to succeed him." },
    { role: "Senate Majority Leader", name: "Mike Mansfield", persona: "soft-spoken Montanan", backstory: "Pipe-smoking ex-Marine and East-Asia scholar from Butte. Polar opposite of LBJ's bullying style; values consensus and Senate dignity above scoring points." },
    { role: "Senate Minority Leader", name: "Everett M. Dirksen", persona: "baritone Illinois sage", backstory: "Pekin Republican with a famous oratorical voice. Plays the loyal opposition by day, deal-maker with the White House by night on civil rights and treaties." },
    { role: "Chairman of the Joint Chiefs", name: "Gen. Lyman L. Lemnitzer", persona: "Eisenhower-era warhorse", backstory: "WWII paratrooper, NATO veteran. Out of step with JFK's flexible-response doctrine; will be shipped to Europe within a year over Operation Northwoods." },
    { role: "Federal Reserve Chair", name: "William McChesney Martin Jr.", persona: "punch-bowl conservative", backstory: "Investment banker who has run the Fed since 1951. Famously vowed to 'take away the punch bowl just as the party gets going'; clashes with Kennedy over tight money." },
    { role: "Director of the CIA", name: "Allen W. Dulles", persona: "pipe-smoking spymaster", backstory: "Holdover from Eisenhower, brother of John Foster. Three months from the Bay of Pigs catastrophe that will end his career." },
    { role: "Director of the FBI", name: "J. Edgar Hoover", persona: "permanent secret-keeper", backstory: "Has run the Bureau since 1924. Loathes the Kennedys, maintains a private file on every senior figure in Washington, and answers to no one." },
    { role: "Chief Justice of the Supreme Court", name: "Earl Warren", persona: "activist liberal", backstory: "Former California Republican governor whose Court is rewriting American civil rights, criminal procedure, and political representation." },
  ],

  // ---------------- Reagan — January 1981 ----------------
  reagan_81: [
    { role: "Vice President", name: "George H. W. Bush", persona: "establishment fallback", backstory: "Former CIA director, UN ambassador, RNC chair, China envoy, Texas oilman. The moderate insurance policy on the populist Reagan ticket." },
    { role: "Secretary of State", name: "Alexander M. Haig Jr.", persona: "imperious four-star", backstory: "Nixon's last Chief of Staff and former SACEUR. Famous for declaring 'I am in control here' the day of the assassination attempt; gone within 18 months." },
    { role: "Secretary of Treasury", name: "Donald T. Regan", persona: "blunt Wall Street CEO", backstory: "Chairman of Merrill Lynch. Drives the Reagan tax cuts and deregulation agenda; later swaps jobs with Jim Baker to become chief of staff in 1985." },
    { role: "Secretary of Defense", name: "Caspar W. Weinberger", persona: "budget hawk turned spender", backstory: "Nicknamed 'Cap the Knife' for slashing budgets at HEW under Nixon. Now presides over the biggest peacetime defense buildup in US history, including SDI." },
    { role: "Attorney General", name: "William French Smith", persona: "Reagan family lawyer", backstory: "Reagan's personal attorney from Los Angeles. Cuts the AT&T case loose, lays groundwork for Justice Department conservatism, and recruits the Federalist Society generation." },
    V("Secretary of Homeland Security", "DHS created 2002"),
    { role: "Secretary of Energy", name: "James B. Edwards", persona: "Southern dentist-governor", backstory: "South Carolina dentist and former governor. Reagan promised to abolish his department; instead Edwards quietly nurtures the nuclear weapons complex." },
    { role: "Secretary of Health & Human Services", name: "Richard S. Schweiker", persona: "moderate Pennsylvanian", backstory: "Former Senator, Reagan's surprise 1976 'running mate' pick. Tasked with restraining Medicare and Medicaid growth without political detonation." },
    { role: "Secretary of Commerce", name: "Malcolm Baldrige Jr.", persona: "cowboy executive", backstory: "Bridgeport, Connecticut industrialist who roped steers on weekends. Pushes the Baldrige Quality Award and aggressive Japan trade enforcement until his rodeo death in 1987." },
    { role: "Secretary of Education", name: "Terrel H. Bell", persona: "reluctant abolitionist", backstory: "Utah Mormon educator handed a department Reagan ran on abolishing. Instead delivers 'A Nation at Risk' (1983) and saves the department." },
    { role: "White House Chief of Staff", name: "James A. Baker III", persona: "Houston political surgeon", backstory: "Bush 1980 campaign chair somehow installed atop the Reagan White House. Brilliant operator who, with Meese and Deaver, forms the famous troika." },
    { role: "Press Secretary", name: "James S. Brady", persona: "warm-hearted Illinoisan", backstory: "Veteran GOP press operative. Will be shot in the head outside the Hilton on March 30, 1981; remains technically Press Secretary the rest of the term while Larry Speakes briefs." },
    { role: "National Security Advisor", name: "Richard V. Allen", persona: "Cold War hardliner", backstory: "Hoover Institution scholar and longtime Reagan foreign-policy aide. Gone within a year over a Japanese cash-in-an-envelope scandal." },
    { role: "Senior Political Advisor", name: "Edwin Meese III", persona: "Counselor to the President", backstory: "Reagan's California chief of staff. Conservative movement linchpin, fiercely loyal, drives judicial selection and the social-policy agenda." },
    { role: "White House Counsel", name: "Fred F. Fielding", persona: "discreet GOP lawyer", backstory: "Former Nixon deputy counsel. Vets every appointee and judge; runs ethics for an administration about to be tested by Iran-Contra." },
    { role: "UN Ambassador", name: "Jeane J. Kirkpatrick", persona: "neoconservative scholar", backstory: "Georgetown professor and Democratic defector whose 'Dictatorships and Double Standards' essay won Reagan over. Cabinet-rank; lectures the General Assembly weekly." },
    { role: "Speaker of the House", name: "Thomas P. 'Tip' O'Neill Jr.", persona: "Boston old bull", backstory: "Cambridge Democrat who has run the House since 1977. Reagan's after-hours drinking partner and daytime nemesis on every budget." },
    { role: "Senate Majority Leader", name: "Howard H. Baker Jr.", persona: "Tennessee bridge-builder", backstory: "Former Watergate vice-chair famous for 'What did the President know?' Reasonable, ambitious, will later replace Don Regan as chief of staff." },
    { role: "Senate Minority Leader", name: "Robert C. Byrd", persona: "West Virginia parliamentarian", backstory: "Self-taught classicist, master of Senate rules, and federal-funding hose to West Virginia. Will outwit a generation of GOP whips." },
    { role: "Chairman of the Joint Chiefs", name: "Gen. David C. Jones", persona: "Air Force reformer", backstory: "B-52 pilot and ex-CSAF whose campaign for jointness will yield the Goldwater-Nichols Act after he leaves in 1982." },
    { role: "Federal Reserve Chair", name: "Paul A. Volcker", persona: "inflation-killing giant", backstory: "6-foot-7 Carter appointee strangling inflation with 20% interest rates. Reagan publicly backs him through the brutal 1981-82 recession." },
    { role: "Director of the CIA", name: "William J. Casey", persona: "OSS throwback", backstory: "Reagan campaign manager and WWII spymaster. Cabinet rank; obsessed with rolling back Soviet influence in Central America and Afghanistan." },
    { role: "Director of the FBI", name: "William H. Webster", persona: "judge-turned-cop", backstory: "Carter appointee with a 10-year term; later moves to CIA. Cleans up post-Hoover FBI culture, prosecutes Abscam." },
    { role: "Chief Justice of the Supreme Court", name: "Warren E. Burger", persona: "law-and-order moderate", backstory: "Nixon appointee, white-maned and ceremonial. Court still trends rightward; he will retire in 1986 to chair the Bicentennial Commission." },
  ],

  // ---------------- Clinton — January 1993 ----------------
  clinton_93: [
    { role: "Vice President", name: "Albert A. Gore Jr.", persona: "wonkish reinventor", backstory: "Tennessee senator and Vietnam vet who literally wrote the book on the environment. Leads 'Reinventing Government,' the Information Superhighway, and Russia policy." },
    { role: "Secretary of State", name: "Warren M. Christopher", persona: "lawyerly deal-closer", backstory: "Carter's deputy SecState who negotiated the Iran hostage release. Quiet, methodical Californian; gets boxed in on Bosnia for two years." },
    { role: "Secretary of Treasury", name: "Lloyd M. Bentsen", persona: "courtly Texas dealmaker", backstory: "Senate Finance chair who once told Dan Quayle 'You're no Jack Kennedy.' Locks in the deficit-cutting 1993 budget that defines the early Clinton economy." },
    { role: "Secretary of Defense", name: "Les Aspin", persona: "academic reformer", backstory: "Former House Armed Services chair and OSD whiz kid. Out within a year after the Mogadishu disaster and his armored-vehicle decision." },
    { role: "Attorney General", name: "Janet Reno", persona: "tough Miami prosecutor", backstory: "First female AG; ex-Dade County state attorney. Owns Waco within weeks of taking office and never quite recovers politically." },
    V("Secretary of Homeland Security", "DHS created 2002"),
    { role: "Secretary of Energy", name: "Hazel R. O'Leary", persona: "utilities-industry insider", backstory: "African-American utility executive from New Jersey. Declassifies decades of Cold War radiation experiments; clashes over travel spending." },
    { role: "Secretary of Health & Human Services", name: "Donna E. Shalala", persona: "academic juggernaut", backstory: "Former University of Wisconsin chancellor. Survives the entire Clinton presidency; runs welfare reform implementation and CHIP." },
    { role: "Secretary of Commerce", name: "Ronald H. Brown", persona: "Democratic Party rainmaker", backstory: "Former DNC chair, first Black Commerce Secretary. Turns Commerce into a trade-mission machine; killed in a 1996 plane crash in Croatia." },
    { role: "Secretary of Education", name: "Richard W. Riley", persona: "soft-spoken South Carolinian", backstory: "Two-term former South Carolina governor and education reformer. Quietly serves all eight years; passes Goals 2000 and the modern student-loan overhaul." },
    { role: "White House Chief of Staff", name: "Thomas F. 'Mack' McLarty III", persona: "Arkansas kindergarten friend", backstory: "Former Arkla CEO and Clinton kindergarten classmate. In over his head running the West Wing; replaced by Leon Panetta in mid-1994." },
    { role: "Press Secretary", name: "Dee Dee Myers", persona: "young trailblazer", backstory: "First female White House Press Secretary, at 31. Squeezed between George Stephanopoulos and David Gergen; lasts two years." },
    { role: "National Security Advisor", name: "W. Anthony Lake", persona: "quiet ex-Foreign Service", backstory: "Cambodia-era State resignee turned Mount Holyoke professor. Coined 'enlargement' doctrine; later withdraws his CIA nomination after a brutal confirmation fight." },
    { role: "Senior Political Advisor", name: "George R. Stephanopoulos", persona: "boy-wonder communicator", backstory: "31-year-old former Gephardt aide who ran the war room. Cabinet-adjacent strategist who eventually loses turf to Dick Morris in the 1995 triangulation." },
    { role: "White House Counsel", name: "Bernard W. Nussbaum", persona: "New York litigator", backstory: "Former Watergate impeachment counsel and Hillary Clinton mentor at Rose Law. Resigns within a year over Whitewater file-handling." },
    { role: "UN Ambassador", name: "Madeleine K. Albright", persona: "Czech-born hawk", backstory: "Georgetown professor, Brzezinski protégée, and refugee from Nazi and Soviet Europe. Cabinet rank; will move up to SecState in 1997." },
    { role: "Speaker of the House", name: "Thomas S. Foley", persona: "courtly Washington Democrat", backstory: "Spokane lawyer running the last Democratic House for two more years. Cool, professorial, will become the first sitting Speaker to lose re-election in 1994." },
    { role: "Senate Majority Leader", name: "George J. Mitchell", persona: "Maine arbitrator", backstory: "Federal judge turned Senate leader. Will turn down a Supreme Court seat to broker the Good Friday Agreement after retiring in 1995." },
    { role: "Senate Minority Leader", name: "Robert J. Dole", persona: "Kansas war-wounded veteran", backstory: "WWII-disabled deal-maker plotting the 1996 presidential run. Master of the Senate floor; respected, dry, lethal in negotiation." },
    { role: "Chairman of the Joint Chiefs", name: "Gen. Colin L. Powell", persona: "Gulf War hero", backstory: "Bronx-raised four-star, architect of the 'Powell Doctrine,' face of Desert Storm. Already managing the gays-in-the-military firestorm in week one." },
    { role: "Federal Reserve Chair", name: "Alan Greenspan", persona: "oracular monetarist", backstory: "Reagan appointee and Ayn Rand disciple presiding over the longest expansion in US history. Clinton renominates him three times." },
    { role: "Director of the CIA", name: "R. James Woolsey Jr.", persona: "neoconservative-leaning hawk", backstory: "Yale-educated arms-control lawyer who barely knows Clinton. Memorably says he never had a private meeting with the President; gone in two years." },
    { role: "Director of the FBI", name: "William S. Sessions", persona: "embattled Reagan holdover", backstory: "Federal judge appointed by Reagan; under fire for ethics violations. Reno will demand his resignation in July 1993; replaced by Louis Freeh." },
    { role: "Chief Justice of the Supreme Court", name: "William H. Rehnquist", persona: "states-rights jurist", backstory: "Nixon appointee elevated by Reagan in 1986. Federalism crusader; will preside over Clinton's own impeachment trial in 1999." },
  ],

  // ---------------- Bush — January 2001 ----------------
  bush_01: [
    { role: "Vice President", name: "Richard B. Cheney", persona: "shadow CEO", backstory: "Ex-Ford chief of staff, Wyoming congressman, Bush 41 SecDef, Halliburton CEO. Hand-picked himself for the vice presidency; the most powerful #2 in modern history." },
    { role: "Secretary of State", name: "Colin L. Powell", persona: "moderate war hero", backstory: "Gulf War four-star and Bush 41 JCS chair. Brought in as the diplomatic counterweight to Cheney and Rumsfeld; routinely outflanked." },
    { role: "Secretary of Treasury", name: "Paul H. O'Neill", persona: "blunt-spoken industrialist", backstory: "Former Alcoa CEO and Ford-era OMB veteran. Will be fired in late 2002 for telling Bush a second tax cut was reckless." },
    { role: "Secretary of Defense", name: "Donald H. Rumsfeld", persona: "imperious bureaucrat", backstory: "Youngest-ever and now oldest-ever Secretary of Defense. Pushing 'transformation' of the military, dismissive of allies, allergic to the Army's heavy-force doctrine." },
    { role: "Attorney General", name: "John D. Ashcroft", persona: "Pentecostal culture warrior", backstory: "Former Missouri governor and senator who just lost to a dead man. Drapes a Justice Department statue and writes the Patriot Act." },
    { role: "Secretary of Homeland Security", name: "Tom Ridge", persona: "Pennsylvania moderate", backstory: "Former Pennsylvania governor; will be named Director of Homeland Security in the White House after 9/11, then first DHS Secretary in 2002. Slot currently undefined." },
    { role: "Secretary of Energy", name: "Spencer Abraham", persona: "Lebanese-American senator", backstory: "Just-defeated Michigan Republican senator. Inherits California's electricity crisis and chairs Cheney's secretive energy task force." },
    { role: "Secretary of Health & Human Services", name: "Tommy G. Thompson", persona: "welfare-reform governor", backstory: "Four-term Wisconsin governor and architect of state welfare reform. Will own the early anthrax response and Medicare Part D push." },
    { role: "Secretary of Commerce", name: "Donald L. Evans", persona: "Midland oilman", backstory: "Bush's best friend from the Texas oil business and 2000 campaign finance chair. Pure West Wing access channel for the energy industry." },
    { role: "Secretary of Education", name: "Roderick R. Paige", persona: "former superintendent", backstory: "Ex-Houston schools chief and the first African-American Education Secretary. Quarterback for No Child Left Behind." },
    { role: "White House Chief of Staff", name: "Andrew H. Card Jr.", persona: "reliable inside man", backstory: "Bush 41 deputy chief of staff and former Transportation Secretary. He's the one who whispers in Bush's ear in the Florida classroom on 9/11." },
    { role: "Press Secretary", name: "Ari Fleischer", persona: "disciplined message man", backstory: "Former Elizabeth Dole and Bush campaign spokesman. Master of the non-answer, will dominate post-9/11 briefings until 2003." },
    { role: "National Security Advisor", name: "Condoleezza Rice", persona: "Soviet specialist", backstory: "Stanford provost and Bush 41 NSC Soviet director. Concert pianist, Brent Scowcroft protégée; about to be reshaped by 9/11 into a war-cabinet figure." },
    { role: "Senior Political Advisor", name: "Karl C. Rove", persona: "'the Architect'", backstory: "Bush's strategist since 1973. Senior Adviser/Deputy Chief of Staff who oversees politics, communications, and policy coordination from the West Wing." },
    { role: "White House Counsel", name: "Alberto R. Gonzales", persona: "Bush family loyalist", backstory: "Texas Supreme Court justice and longtime Bush lawyer. Will draft the post-9/11 enemy-combatant and torture memos; later AG." },
    { role: "UN Ambassador", name: "John D. Negroponte", persona: "Reagan-era diplomat", backstory: "Career FSO with a controversial Honduras tour. Cabinet-rank UN seat; will move to be the first Director of National Intelligence in 2005." },
    { role: "Speaker of the House", name: "J. Dennis Hastert", persona: "former wrestling coach", backstory: "Illinois Republican elevated after Livingston/Gingrich implosions. Avuncular front man for the DeLay machine; will become the longest-serving GOP speaker." },
    { role: "Senate Majority Leader", name: "Trent Lott", persona: "Mississippi institutionalist", backstory: "Slick, courtly, runs a 50-50 Senate with VP Cheney as tiebreaker. Loses the gavel in June when Jim Jeffords bolts the GOP." },
    { role: "Senate Minority Leader", name: "Thomas A. Daschle", persona: "soft-spoken Dakotan", backstory: "South Dakota Democrat who will become Majority Leader in June after Jeffords' switch. About to receive an anthrax letter in his office mail." },
    { role: "Chairman of the Joint Chiefs", name: "Gen. Henry H. Shelton", persona: "Special-Operations soldier", backstory: "Former SOCOM commander and former 82nd Airborne CG. Clinton holdover who will retire in October 2001, replaced by Air Force Gen. Richard Myers." },
    { role: "Federal Reserve Chair", name: "Alan Greenspan", persona: "oracular monetarist", backstory: "On his fourth presidential renomination. Cuts rates aggressively into 2001's recession and after 9/11, seeding the housing bubble of mid-decade." },
    { role: "Director of the CIA", name: "George J. Tenet", persona: "loud-talking Queens guy", backstory: "Clinton holdover, son of Greek diners. Authored the 'slam dunk' Iraq WMD line; presides over CIA on 9/11 and over the rendition program." },
    { role: "Director of the FBI", name: "Louis J. Freeh", persona: "ascetic former judge", backstory: "Italian-American Justice Department veteran nearing the end of his 10-year term. Replaced by Robert S. Mueller III on September 4, 2001." },
    { role: "Chief Justice of the Supreme Court", name: "William H. Rehnquist", persona: "states-rights jurist", backstory: "Five years into his post-impeachment-trial chief justiceship. Will preside over Bush v. Gore's aftermath and the war-on-terror docket." },
  ],

  // ---------------- Obama — January 2009 ----------------
  obama_09: [
    { role: "Vice President", name: "Joseph R. Biden Jr.", persona: "Senate foreign-policy graybeard", backstory: "Six-term Delaware senator and former Foreign Relations chair. The 'Amtrak Joe' working-class face on a cerebral Obama ticket; portfolio includes Iraq drawdown and the Recovery Act." },
    { role: "Secretary of State", name: "Hillary Rodham Clinton", persona: "vanquished rival", backstory: "Just lost a brutal primary to Obama. Brings instant global star power and a 'team of rivals' narrative; will rack up a million air miles." },
    { role: "Secretary of Treasury", name: "Timothy F. Geithner", persona: "crisis-managing technocrat", backstory: "President of the New York Fed during the 2008 meltdown. Architect of the bank stress tests and the auto rescue; loathed by both left and right." },
    { role: "Secretary of Defense", name: "Robert M. Gates", persona: "rare Bush holdover", backstory: "Ex-CIA director and Bush 43 SecDef who agreed to stay on. Symbol of continuity in two wars; will preside over the bin Laden raid in 2011." },
    { role: "Attorney General", name: "Eric H. Holder Jr.", persona: "first Black AG", backstory: "Former DC US Attorney and Clinton deputy AG. Will reopen torture inquiries, decline to prosecute Wall Street, and lose a contempt vote over Fast and Furious." },
    { role: "Secretary of Homeland Security", name: "Janet A. Napolitano", persona: "border-state governor", backstory: "Two-term Arizona governor and former US Attorney. Owns immigration, swine flu, and 'see something, say something'; later becomes UC president." },
    { role: "Secretary of Energy", name: "Steven Chu", persona: "Nobel laureate physicist", backstory: "Berkeley physicist who shared the 1997 Nobel for laser cooling of atoms. Drives ARPA-E, the Solyndra loan guarantee, and the BP spill 'top kill' debate." },
    { role: "Secretary of Health & Human Services", name: "Kathleen Sebelius", persona: "Kansas insurance regulator", backstory: "Two-term Kansas governor and former state insurance commissioner. Becomes the public face — and punching bag — of the Affordable Care Act rollout." },
    { role: "Secretary of Commerce", name: "Gary Locke", persona: "soft-spoken Washingtonian", backstory: "Former two-term Washington governor; first Chinese-American Cabinet member. Will leave for the China ambassadorship." },
    { role: "Secretary of Education", name: "Arne Duncan", persona: "Chicago basketball buddy", backstory: "Former Chicago Public Schools CEO and Obama pickup-game regular. Drives Race to the Top, Common Core push, and the for-profit-college crackdown." },
    { role: "White House Chief of Staff", name: "Rahm I. Emanuel", persona: "profane Chicago enforcer", backstory: "Former Clinton political director, Goldman banker, and House Democratic Caucus chair. Famous for 'Never let a serious crisis go to waste'; runs the West Wing like a campaign." },
    { role: "Press Secretary", name: "Robert L. Gibbs", persona: "Alabama loyalist", backstory: "Communications director from the Obama Senate campaign. Quick, combative, dryly funny; the President's longtime media confidant." },
    { role: "National Security Advisor", name: "Gen. James L. Jones", persona: "Marine four-star", backstory: "Former Commandant of the Marine Corps and SACEUR. Brings four-star gravitas but is squeezed out by Tom Donilon and the West Wing inner circle within 20 months." },
    { role: "Senior Political Advisor", name: "David M. Axelrod", persona: "Chicago message-maker", backstory: "Former Chicago Tribune reporter and Obama campaign strategist. Senior Adviser to the President; protector of the Obama brand against the Rahm/Geithner pragmatists." },
    { role: "White House Counsel", name: "Gregory B. Craig", persona: "old-line liberal lawyer", backstory: "Williams & Connolly partner who defended Clinton in the impeachment trial. Lasts a year — clashes over Guantánamo closure timing." },
    { role: "UN Ambassador", name: "Susan E. Rice", persona: "Rhodes Scholar Africa hand", backstory: "Brookings scholar and Clinton-era Africa AS-State. Cabinet rank at the UN; becomes the face of the 2012 Benghazi Sunday-show storm." },
    { role: "Speaker of the House", name: "Nancy Pelosi", persona: "first female Speaker", backstory: "San Francisco Democrat who pushed through Bush bailouts and now pushes the Recovery Act and ACA. Master vote-counter; loses the gavel in the 2010 wipeout." },
    { role: "Senate Majority Leader", name: "Harry M. Reid", persona: "soft-spoken Nevada bruiser", backstory: "Searchlight, Nevada amateur boxer turned Mormon majority leader. Manages a 60-vote supermajority for 11 months that produces the ACA, Dodd-Frank, and the stimulus." },
    { role: "Senate Minority Leader", name: "Addison M. 'Mitch' McConnell", persona: "Kentucky parliamentarian", backstory: "Senate institutionalist whose stated goal is 'to make Obama a one-term president.' Wields filibusters and judicial holds at unprecedented scale." },
    { role: "Chairman of the Joint Chiefs", name: "Adm. Michael G. Mullen", persona: "Annapolis surface warrior", backstory: "Bush appointee who stays on. First Navy CJCS in 25 years; quietly drives the Don't Ask Don't Tell repeal from inside the building." },
    { role: "Federal Reserve Chair", name: "Ben S. Bernanke", persona: "Depression scholar", backstory: "Princeton economist and Bush appointee who has been throwing every tool at the financial crisis. Will be renominated and launch QE2 and QE3." },
    { role: "Director of the CIA", name: "Leon E. Panetta", persona: "California political fixer", backstory: "Former Clinton OMB director and chief of staff, and longtime Monterey congressman. Unconventional pick; presides over the bin Laden hunt." },
    { role: "Director of the FBI", name: "Robert S. Mueller III", persona: "Marine prosecutor", backstory: "Bush appointee in the middle of his 10-year term (extended two years). The unflappable institutionalist who modernized post-9/11 FBI counterterrorism." },
    { role: "Chief Justice of the Supreme Court", name: "John G. Roberts Jr.", persona: "Harvard institutionalist", backstory: "Bush 43 appointee. Will famously save the Affordable Care Act with his 2012 NFIB tax-power opinion, infuriating the right." },
  ],

  // ---------------- Trump 45 — January 2017 ----------------
  trump_17: [
    { role: "Vice President", name: "Michael R. Pence", persona: "evangelical pivot man", backstory: "Former Indiana governor and conservative talk-radio host. The 'normal' anchor of the Trump ticket; loathed by progressives, distrusted by Bannon nationalists, leaned on by establishment." },
    { role: "Secretary of State", name: "Rex W. Tillerson", persona: "introverted oil CEO", backstory: "Long-serving ExxonMobil chairman with Eagle-Scout demeanor and deep Putin ties from Sakhalin. Out within 14 months — by tweet, calling Trump 'a moron' to staff (allegedly)." },
    { role: "Secretary of Treasury", name: "Steven T. Mnuchin", persona: "Goldman-Hollywood hybrid", backstory: "Former Goldman trader, OneWest Bank chairman, and 'Wonder Woman' producer. Sole financier on the inner circle; quarterbacks the 2017 tax cut." },
    { role: "Secretary of Defense", name: "James N. Mattis", persona: "warrior monk", backstory: "Retired Marine Corps four-star and CENTCOM commander known as 'Mad Dog.' The 'adult' on national security until he resigns over the Syria withdrawal in 2018." },
    { role: "Attorney General", name: "Jefferson B. Sessions III", persona: "Alabama nativist", backstory: "First senator to endorse Trump; arch-restrictionist on immigration. Recuses himself from Russia within six weeks and is ridiculed by the President until forced out." },
    { role: "Secretary of Homeland Security", name: "Gen. John F. Kelly", persona: "stoic four-star", backstory: "Retired Marine four-star and former SOUTHCOM commander whose son died in Afghanistan. Will move to chief of staff after Reince Priebus is fired in July." },
    { role: "Secretary of Energy", name: "James R. 'Rick' Perry", persona: "ten-gallon governor", backstory: "Three-term Texas governor who once forgot the name of the department he now runs. Surprises critics with serious work on the nuclear weapons complex." },
    { role: "Secretary of Health & Human Services", name: "Thomas E. Price", persona: "orthopedist congressman", backstory: "Georgia House Budget chair and Obamacare-repeal architect. Resigns in September 2017 over chartered private-jet travel." },
    { role: "Secretary of Commerce", name: "Wilbur L. Ross Jr.", persona: "'King of Bankruptcy'", backstory: "Octogenarian distressed-asset investor and former Rothschild banker. Runs the trade-war operations and the contested 2020 Census citizenship question." },
    { role: "Secretary of Education", name: "Elisabeth 'Betsy' DeVos", persona: "voucher-movement heiress", backstory: "Amway-family billionaire and chair of the Federalist Society alumni's favorite school-choice groups. Confirmed only by Pence's tiebreaking vote." },
    { role: "White House Chief of Staff", name: "Reince Priebus", persona: "establishment liaison", backstory: "Former RNC chair brought in to manage relations with Capitol Hill and Paul Ryan. Famously sidelined; pushed out after 192 days." },
    { role: "Press Secretary", name: "Sean M. Spicer", persona: "embattled gum-chewer", backstory: "Former RNC communications chief. Begins with the disputed inaugural-crowd briefing on day two; lasts about six months." },
    { role: "National Security Advisor", name: "Lt. Gen. Michael T. Flynn", persona: "intelligence iconoclast", backstory: "Former DIA director fired by Obama. Lasts 24 days before being forced out over misleading Pence about Russia contacts." },
    { role: "Senior Political Advisor", name: "Stephen K. Bannon", persona: "nationalist Svengali", backstory: "Former Goldman banker turned Breitbart chief who joined the campaign in August 2016. Chief Strategist; out by August 2017 in a Kelly-led purge." },
    { role: "White House Counsel", name: "Donald F. McGahn II", persona: "FedSoc judicial pipeline", backstory: "Former FEC chair and election-law specialist. Quietly drives the Gorsuch/Kavanaugh nominations and the wholesale appellate-bench remake." },
    { role: "UN Ambassador", name: "Nimrata 'Nikki' Haley", persona: "polished governor", backstory: "Former two-term South Carolina governor. Cabinet-rank UN seat; the only senior figure who manages to leave the administration with her reputation intact." },
    { role: "Speaker of the House", name: "Paul D. Ryan", persona: "wonkish heir-apparent", backstory: "Wisconsin Republican policy-paper enthusiast trapped between his old-school fiscal conservatism and the new Trump GOP. Retires in 2019." },
    { role: "Senate Majority Leader", name: "Addison M. 'Mitch' McConnell", persona: "Kentucky parliamentarian", backstory: "Just blockaded Merrick Garland into oblivion. Owns the federal judiciary's transformation and the Trump tax cut." },
    { role: "Senate Minority Leader", name: "Charles E. Schumer", persona: "Brooklyn tactician", backstory: "Successor to Harry Reid and longtime DSCC chair. Famous for his weekend press conferences; manages an Obamacare-defense rear-guard action." },
    { role: "Chairman of the Joint Chiefs", name: "Gen. Joseph F. Dunford Jr.", persona: "Boston Marine", backstory: "Former Commandant, Obama appointee, will stay until 2019. Calm institutional anchor amid constant Trump-Mattis-Tillerson fire drills." },
    { role: "Federal Reserve Chair", name: "Janet L. Yellen", persona: "labor-focused dove", backstory: "Obama appointee in the final year of her term — Trump will replace her with Jerome Powell in February 2018, breaking the tradition of reappointing the chair." },
    { role: "Director of the CIA", name: "Michael R. Pompeo", persona: "evangelical hawk", backstory: "West Point engineer, Kansas Tea Party congressman, Trump confidant. Will move to State after Tillerson is fired." },
    { role: "Director of the FBI", name: "James B. Comey", persona: "morally certain prosecutor", backstory: "6-foot-8 former US Attorney whose handling of the Clinton email investigation Trump campaigned on praising. Fired on May 9, 2017 over the Russia probe." },
    { role: "Chief Justice of the Supreme Court", name: "John G. Roberts Jr.", persona: "Harvard institutionalist", backstory: "Bush 43 appointee determined to defend the Court's perceived legitimacy. Will preside over Trump's first impeachment trial in 2020." },
  ],

  // ---------------- Trump 47 — January 2025 ----------------
  trump_24: [
    { role: "Vice President", name: "JD Vance", persona: "post-liberal convert", backstory: "Yale Law-educated 'Hillbilly Elegy' author who once called Trump 'America's Hitler' and is now his chosen heir. Marine vet, ex-venture capitalist; the intellectual face of national conservatism." },
    { role: "Secretary of State", name: "Marco Rubio", persona: "China-hawk Cuban", backstory: "Three-term Florida senator and former Trump primary opponent ('Little Marco'). Hardliner on Beijing, Caracas, Havana, and Tehran; first Latino Secretary of State." },
    { role: "Secretary of Treasury", name: "Scott Bessent", persona: "Soros-trained hedge fund manager", backstory: "Key Square Capital founder and former CIO of Soros Fund Management. Macro investor pushing the '3-3-3' growth plan; carries Wall Street's tariff-cushion expectations." },
    { role: "Secretary of Defense", name: "Pete Hegseth", persona: "Fox News populist", backstory: "Army National Guard veteran and 'Fox & Friends Weekend' co-host. Confirmed by Vance's tiebreaker after a brutal personal-conduct fight; pledges to root out 'woke' generals." },
    { role: "Attorney General", name: "Pam Bondi", persona: "Florida prosecutor", backstory: "Former Florida AG and Trump 2020 impeachment defense lawyer. Replaced original nominee Matt Gaetz; tasked with Justice Department 'de-weaponization' and immigration enforcement." },
    { role: "Secretary of Homeland Security", name: "Kristi Noem", persona: "rancher-governor", backstory: "South Dakota governor famous for her anti-mask Covid stance and her own dog-shooting memoir. Quarterback for mass deportation, border-wall sprint, and ICE expansion." },
    { role: "Secretary of Energy", name: "Chris Wright", persona: "fracking evangelist", backstory: "Liberty Energy founder and outspoken climate-policy skeptic. Pushes 'energy dominance,' LNG export approvals, and a nuclear-build revival." },
    { role: "Secretary of Health & Human Services", name: "Robert F. Kennedy Jr.", persona: "anti-establishment Kennedy", backstory: "Environmental lawyer, vaccine skeptic, and 2024 independent candidate who endorsed Trump. Drives the 'Make America Healthy Again' agenda — pesticides, ultra-processed food, agency overhauls." },
    { role: "Secretary of Commerce", name: "Howard Lutnick", persona: "blunt Wall Street CEO", backstory: "Cantor Fitzgerald chairman who lost most of his firm on 9/11 and built it back. Co-chair of the transition; running point on tariffs and US Steel." },
    { role: "Secretary of Education", name: "Linda McMahon", persona: "WWE empire-builder", backstory: "Former WWE CEO, ex-SBA administrator, AFPI chair. Confirmed with an explicit mandate from Trump to 'work herself out of a job' by abolishing the department." },
    { role: "White House Chief of Staff", name: "Susan Wiles", persona: "low-profile Florida operative", backstory: "Veteran Florida campaign strategist and first woman to run the West Wing. The disciplined counterweight to the freelancing Trump inner circle; nicknamed the 'Ice Maiden.'" },
    { role: "Press Secretary", name: "Karoline Leavitt", persona: "Gen-Z combat communicator", backstory: "27-year-old former Trump campaign spokeswoman, youngest White House Press Secretary in history. Brings TikTok-era media strategy and aggressive briefing-room confrontation." },
    { role: "National Security Advisor", name: "Michael Waltz", persona: "Green Beret congressman", backstory: "Florida Republican, decorated Army Special Forces officer, and China hawk. Will be quietly moved to UN Ambassador nomination after a Signal-chat security flap." },
    { role: "Senior Political Advisor", name: "Stephen Miller", persona: "immigration architect", backstory: "Deputy Chief of Staff for Policy. The intellectual engine of Trump-era restrictionism since 2015; runs deportation policy, asylum law, and homeland security messaging." },
    { role: "White House Counsel", name: "David Warrington", persona: "MAGA-movement litigator", backstory: "Former Trump campaign general counsel. Inherits a docket of Justice Department reorganizations, executive-order defenses, and pardon-power expansions." },
    { role: "UN Ambassador", name: "— Vacant", persona: "nomination in flux", backstory: "Initial nominee Elise Stefanik was withdrawn to protect the House majority. Mike Waltz has been re-tapped after losing the NSA portfolio; awaiting Senate confirmation.", vacant: true },
    { role: "Speaker of the House", name: "Mike Johnson", persona: "Louisiana social conservative", backstory: "Constitutional lawyer and Southern Baptist deacon running a paper-thin GOP majority. Survives Trump-orbit pressure to deliver the budget, debt-ceiling, and tax-extender packages." },
    { role: "Senate Majority Leader", name: "John Thune", persona: "South Dakota institutionalist", backstory: "Successor to McConnell, six-foot-four former track star. Pragmatic, less confrontational with the White House than his predecessor; juggles MAGA demands with Senate procedure." },
    { role: "Senate Minority Leader", name: "Charles E. Schumer", persona: "Brooklyn tactician", backstory: "Demoted from majority leader after the 2024 cycle. Holds the line on judicial confirmations and the budget while managing an increasingly restive progressive caucus." },
    { role: "Chairman of the Joint Chiefs", name: "Gen. Dan Caine", persona: "F-16 pilot retiree", backstory: "Trump promoted the retired Air Force three-star past dozens of active four-stars after firing CQ Brown. Known to the President from a 2018 ISIS-fighter briefing in Iraq." },
    { role: "Federal Reserve Chair", name: "Jerome H. Powell", persona: "embattled independent", backstory: "Republican lawyer and Bush 41 Treasury veteran serving out his second term until May 2026. Under unrelenting public pressure from Trump to cut rates immediately." },
    { role: "Director of the CIA", name: "John Ratcliffe", persona: "Texas declassifier", backstory: "Former East Texas congressman and Trump-era Director of National Intelligence. Returns to Langley promising to declassify Russia-investigation and Covid-origins files." },
    { role: "Director of the FBI", name: "Kash Patel", persona: "MAGA loyalist enforcer", backstory: "Former public defender and Devin Nunes Hill staffer who helped author the 'Nunes memo.' Promises to dismantle the 'deep state' and gut the Hoover Building." },
    { role: "Chief Justice of the Supreme Court", name: "John G. Roberts Jr.", persona: "Harvard institutionalist", backstory: "Twenty years into the chief justiceship. Presides over a 6-3 conservative Court and an emergency docket dominated by Trump-era executive-power cases." },
  ],

  // ---------------- Kanye West — January 2020 (alternate history) ----------------
  // Kanye filed FEC paperwork in 2020 with Michelle Tidball as VP. Cabinet below
  // blends his actual 2020 orbit (Tidball, pastors, artist-entrepreneurs, criminal-
  // justice reform allies) with populist-archetype picks. Congressional leadership
  // and institutional roles reflect the REAL 116th Congress (Jan 2020).
  kanye_20: [
    { role: "Vice President", name: "Michelle Tidball", persona: "Wyoming preacher-counselor", backstory: "Mental-health counselor and Christian minister from Cody, Wyoming who ran as Kanye's 2020 running mate. Runs a small Bible-study ministry; zero political experience but deeply trusted by the President." },
    { role: "Secretary of State", name: "Jared Kushner", persona: "family-broker diplomat", backstory: "Trump's son-in-law who ran Middle East peace from the West Wing. Brought into the Kanye orbit through shared criminal-justice-reform work; keeps the Abraham Accords channel alive." },
    { role: "Secretary of Treasury", name: "Ray Dalio", persona: "principles billionaire", backstory: "Founder of Bridgewater Associates and author of 'Principles.' Macro-investor Kanye courted publicly on Twitter to 'fix the economy like a hedge fund'; brings 40 years of market cycles to Treasury." },
    { role: "Secretary of Defense", name: "Gen. (ret.) Michael T. Flynn", persona: "infowars-aligned general", backstory: "Former DIA director and Trump's first NSA, pardoned after the Russia-probe conviction. Attracted to Kanye's anti-establishment rhetoric; the populist right's favorite general." },
    { role: "Attorney General", name: "Kim Kardashian West", persona: "reality-TV prison reformer", backstory: "Media personality who passed the California baby bar in 2021 and lobbied Trump on clemency for Alice Marie Johnson. The President's then-estranged wife; runs DOJ with a criminal-justice-reform mandate." },
    { role: "Secretary of Homeland Security", name: "Kris Jenner", persona: "momager-in-chief", backstory: "Matriarch of the Kardashian-Jenner empire and veteran brand manager. Brought in to 'run DHS like a production company'; zero security background but fierce loyalty to the First Lady." },
    { role: "Secretary of Energy", name: "Elon Musk", persona: "Mars-maximalist disruptor", backstory: "CEO of Tesla and SpaceX, Kanye's longtime friend and Twitter foil. Pushes nuclear-plus-renewables and a Mars mandate; clashes with every utility regulator in the country." },
    { role: "Secretary of Health & Human Services", name: "Dr. Oz (Mehmet Oz)", persona: "TV-doctor populist", backstory: "Cardiothoracic surgeon and daytime-TV fixture for 13 seasons. Nominated to bring 'wellness' to HHS; skeptical of public-health orthodoxy, beloved by the base." },
    { role: "Secretary of Commerce", name: "Shervin Pishevar", persona: "Silicon Valley VC prophet", backstory: "Sherpa Capital founder and early Uber investor. Longtime Kanye confidant; pitches a 'Yeezy industrial policy' — tariffs on fast fashion, subsidies for American manufacturing." },
    { role: "Secretary of Education", name: "Malcolm Jenkins", persona: "athlete-activist educator", backstory: "Three-time Pro Bowl safety and founder of the Malcolm Jenkins Foundation. Pushes vocational training, financial literacy, and HBCU funding; the cabinet's most credible policy mind." },
    { role: "White House Chief of Staff", name: "Justin LaBoy", persona: "podcaster gatekeeper", backstory: "Co-host of 'The Morning Meeting' podcast and Kanye's 2020 campaign confidant. Runs the West Wing schedule like a guest list; no government experience, total loyalty." },
    { role: "Press Secretary", name: "Candace Owens", persona: "Blexit firebrand", backstory: "Conservative commentator and founder of the BLEXIT movement. Kanye's 2018 'free thinker' ally turned communications director; daily briefings are must-see TV." },
    { role: "National Security Advisor", name: "Richard Grenell", persona: "MAGA loyalist envoy", backstory: "Trump's ambassador to Germany and former Acting DNI. Brought over for continuity on China and Iran; the only cabinet member with real NSC experience." },
    { role: "Senior Political Advisor", name: "Chance the Rapper", persona: "Chicago activist-artist", backstory: "Grammy-winning artist and Kanye's hometown friend. Drives Chicago investment, arts funding, and the youth-vote strategy; the West Wing's progressive conscience." },
    { role: "White House Counsel", name: "Robert Kardashian", persona: "posthumous family icon", backstory: "O.J. Simpson defense attorney and father of the First Lady. Slot held symbolically — the actual legal work is done by deputy counsel and outside counsel." },
    { role: "UN Ambassador", name: "Dr. Cornel West", persona: "prophetic public philosopher", backstory: "Harvard philosopher and 2024 third-party candidate. Kanye's intellectual mentor; brings moral-register rhetoric to the UN floor and exasperates the Foreign Service." },
    { role: "Speaker of the House", name: "Nancy Pelosi", persona: "San Francisco iron fist", backstory: "Speaker of the 116th Congress since January 2019. Master vote-counter who ran both Trump impeachments; views the West presidency as a crisis to manage." },
    { role: "Senate Majority Leader", name: "Addison M. 'Mitch' McConnell", persona: "Kentucky parliamentarian", backstory: "Senate Majority Leader since 2015, presiding over a 53-47 GOP majority. The federal-judiciary pipeline operator; treats the West White House as a signature machine." },
    { role: "Senate Minority Leader", name: "Charles E. Schumer", persona: "Brooklyn tactician", backstory: "Senate Minority Leader since 2017. Holds the Democratic caucus together through the 116th Congress; weekly Sunday press conferences framing every West gaffe." },
    { role: "Chairman of the Joint Chiefs", name: "Gen. Mark A. Milley", persona: "Princeton soldier-scholar", backstory: "39th CJCS, sworn in October 2019. Iraq and Afghanistan veteran with a Princeton politics degree. Navigates apolitical service through a chaotic West Wing." },
    { role: "Federal Reserve Chair", name: "Jerome H. Powell", persona: "steady Republican lawyer", backstory: "Fed Chair since February 2018, navigating the 2020 COVID shock. Cuts rates to zero in March and launches unlimited QE; the adult in the room." },
    { role: "Director of the CIA", name: "Gina Haspel", persona: "career clandestine officer", backstory: "Director since May 2018; first woman to lead the Agency, 33-year veteran of the Clandestine Service. Keeps Langley steady through the political turbulence." },
    { role: "Director of the FBI", name: "Christopher A. Wray", persona: "corporate investigator", backstory: "Director since August 2017, appointed by Trump. Former Justice Department prosecutor and King & Spalding partner; under constant pressure from both ends of Pennsylvania Avenue." },
    { role: "Chief Justice of the Supreme Court", name: "John G. Roberts Jr.", persona: "Harvard institutionalist", backstory: "Chief Justice since 2005. Presides over a 5-4 conservative Court (pre-Barrett); the institutional guardian through every West-era constitutional clash." },
  ],
};

// ===========================================================================
// WORLD LEADERS BY START YEAR
// ===========================================================================

const HOS_1945: HistLeader[] = [
  { country: "United Kingdom", name: "Winston S. Churchill", title: "Prime Minister of the United Kingdom", persona: "bulldog wartime PM", relation: 90, is_key: true, is_p5: true },
  { country: "Soviet Union", name: "Joseph Stalin", title: "General Secretary of the CPSU & Premier of the USSR", persona: "ruthless wartime ally", relation: 50, is_key: true, is_p5: true },
  { country: "China", name: "Chiang Kai-shek", title: "Generalissimo of the Republic of China", persona: "nationalist warlord ally", relation: 65, is_key: true, is_p5: true },
  { country: "France", name: "Charles de Gaulle", title: "Chairman of the Provisional Government of the French Republic", persona: "prickly Free French general", relation: 60, is_key: true, is_p5: true },
  { country: "Germany", name: "Adolf Hitler", title: "Führer of Nazi Germany (collapsing)", persona: "doomed genocidal dictator", relation: 0, is_key: true },
  { country: "Japan", name: "Kantarō Suzuki", title: "Prime Minister of the Empire of Japan", persona: "elderly admiral PM", relation: 0, is_key: true },
  { country: "Italy", name: "Ivanoe Bonomi", title: "Prime Minister of Italy (post-Fascist)", persona: "transitional liberal", relation: 60, is_key: false },
  { country: "Canada", name: "William Lyon Mackenzie King", title: "Prime Minister of Canada", persona: "spiritualist Liberal veteran", relation: 88, is_key: false },
  { country: "Australia", name: "John Curtin", title: "Prime Minister of Australia (Labor)", persona: "Pacific-pivot wartime Labor", relation: 85, is_key: false },
  { country: "India", name: "Lord Wavell", title: "Viceroy of India (British Raj)", persona: "transitional viceroy", relation: 70, is_key: true },
  { country: "Mexico", name: "Manuel Ávila Camacho", title: "President of Mexico (PRM)", persona: "unity president", relation: 70, is_key: false },
  { country: "Brazil", name: "Getúlio Vargas", title: "President of Brazil (Estado Novo)", persona: "populist dictator easing out", relation: 60, is_key: false },
  { country: "Turkey", name: "İsmet İnönü", title: "President of the Republic of Türkiye", persona: "neutralist Atatürk heir", relation: 55, is_key: false },
  { country: "Iran", name: "Mohammad Reza Pahlavi", title: "Shah of Iran", persona: "young Allied-installed Shah", relation: 65, is_key: false },
  { country: "Saudi Arabia", name: "King Abdulaziz Ibn Saud", title: "King of Saudi Arabia", persona: "founding desert monarch", relation: 70, is_key: false },
  { country: "Egypt", name: "King Farouk I", title: "King of Egypt and Sudan", persona: "decadent young king", relation: 55, is_key: false },
  { country: "Argentina", name: "Edelmiro Farrell", title: "President of Argentina (military)", persona: "Perón-backed junta head", relation: 40, is_key: false },
];

const HOS_1961: HistLeader[] = [
  { country: "Soviet Union", name: "Nikita S. Khrushchev", title: "First Secretary of the CPSU & Premier of the USSR", persona: "volatile peasant strongman", relation: 25, is_key: true, is_p5: true },
  { country: "United Kingdom", name: "Harold Macmillan", title: "Prime Minister of the United Kingdom", persona: "Edwardian Tory grandee", relation: 88, is_key: true, is_p5: true },
  { country: "France", name: "Charles de Gaulle", title: "President of the French Republic", persona: "imperious Fifth Republic founder", relation: 55, is_key: true, is_p5: true },
  { country: "China", name: "Mao Zedong", title: "Chairman of the CCP (People's Republic of China)", persona: "post-Great-Leap revolutionary", relation: 10, is_key: true, is_p5: true },
  { country: "Republic of China (Taiwan)", name: "Chiang Kai-shek", title: "President of the Republic of China (Taiwan)", persona: "exiled nationalist generalissimo", relation: 80, is_key: true },
  { country: "West Germany", name: "Konrad Adenauer", title: "Chancellor of the Federal Republic of Germany", persona: "rock-ribbed Atlanticist", relation: 85, is_key: true },
  { country: "Japan", name: "Hayato Ikeda", title: "Prime Minister of Japan (LDP)", persona: "income-doubling technocrat", relation: 80, is_key: true },
  { country: "Italy", name: "Amintore Fanfani", title: "Prime Minister of Italy (DC)", persona: "Christian Democrat moderniser", relation: 75, is_key: false },
  { country: "Canada", name: "John Diefenbaker", title: "Prime Minister of Canada (PC)", persona: "prairie populist Tory", relation: 80, is_key: false },
  { country: "India", name: "Jawaharlal Nehru", title: "Prime Minister of India (INC)", persona: "non-aligned Fabian", relation: 60, is_key: true },
  { country: "Cuba", name: "Fidel Castro", title: "Prime Minister of Cuba", persona: "newly-Marxist revolutionary", relation: 5, is_key: true },
  { country: "Egypt (UAR)", name: "Gamal Abdel Nasser", title: "President of the United Arab Republic", persona: "pan-Arab nationalist", relation: 35, is_key: true },
  { country: "Israel", name: "David Ben-Gurion", title: "Prime Minister of Israel (Mapai)", persona: "founding Labor-Zionist", relation: 75, is_key: true },
  { country: "Iran", name: "Mohammad Reza Pahlavi", title: "Shah of Iran", persona: "modernizing autocrat", relation: 80, is_key: false },
  { country: "Saudi Arabia", name: "King Saud", title: "King of Saudi Arabia", persona: "ailing extravagant monarch", relation: 65, is_key: false },
  { country: "Turkey", name: "Cemal Gürsel", title: "President of Turkey (post-coup)", persona: "junta-installed general", relation: 70, is_key: false },
  { country: "Mexico", name: "Adolfo López Mateos", title: "President of Mexico (PRI)", persona: "left-leaning institutionalist", relation: 70, is_key: false },
  { country: "Brazil", name: "Jânio Quadros", title: "President of Brazil", persona: "erratic broom-symbol populist", relation: 60, is_key: false },
  { country: "Argentina", name: "Arturo Frondizi", title: "President of Argentina (UCRI)", persona: "developmentalist civilian", relation: 65, is_key: false },
  { country: "South Vietnam", name: "Ngô Đình Diệm", title: "President of the Republic of Vietnam", persona: "Catholic mandarin client", relation: 70, is_key: true },
  { country: "Yugoslavia", name: "Josip Broz Tito", title: "President of Yugoslavia", persona: "non-aligned partisan", relation: 50, is_key: false },
];

const HOS_1981: HistLeader[] = [
  { country: "Soviet Union", name: "Leonid I. Brezhnev", title: "General Secretary of the CPSU", persona: "decrepit gerontocrat", relation: 25, is_key: true, is_p5: true },
  { country: "United Kingdom", name: "Margaret Thatcher", title: "Prime Minister of the United Kingdom", persona: "iron-willed Tory soulmate", relation: 95, is_key: true, is_p5: true },
  { country: "France", name: "Valéry Giscard d'Estaing", title: "President of the French Republic (UDF)", persona: "patrician technocrat", relation: 70, is_key: true, is_p5: true },
  { country: "China", name: "Deng Xiaoping", title: "Paramount Leader of the People's Republic of China", persona: "pragmatic reformer", relation: 55, is_key: true, is_p5: true },
  { country: "West Germany", name: "Helmut Schmidt", title: "Chancellor of West Germany (SPD)", persona: "chain-smoking Atlanticist", relation: 70, is_key: true },
  { country: "Japan", name: "Zenkō Suzuki", title: "Prime Minister of Japan (LDP)", persona: "consensus-seeking caretaker", relation: 80, is_key: true },
  { country: "Italy", name: "Arnaldo Forlani", title: "Prime Minister of Italy (DC)", persona: "embattled Christian Democrat", relation: 70, is_key: false },
  { country: "Canada", name: "Pierre Elliott Trudeau", title: "Prime Minister of Canada (Liberal)", persona: "cerebral charismatic federalist", relation: 75, is_key: false },
  { country: "India", name: "Indira Gandhi", title: "Prime Minister of India (INC)", persona: "imperious post-Emergency leader", relation: 50, is_key: true },
  { country: "Pakistan", name: "Muhammad Zia-ul-Haq", title: "President of Pakistan (military)", persona: "Islamist general jihad-conduit", relation: 70, is_key: true },
  { country: "Iran", name: "Ayatollah Ruhollah Khomeini", title: "Supreme Leader of the Islamic Republic of Iran", persona: "revolutionary cleric", relation: 5, is_key: true },
  { country: "Iraq", name: "Saddam Hussein", title: "President of Iraq (Ba'ath)", persona: "ruthless Sunni strongman at war with Iran", relation: 35, is_key: true },
  { country: "Saudi Arabia", name: "King Khalid", title: "King of Saudi Arabia", persona: "quiet petro-monarch", relation: 75, is_key: false },
  { country: "Israel", name: "Menachem Begin", title: "Prime Minister of Israel (Likud)", persona: "Irgun veteran hardliner", relation: 80, is_key: true },
  { country: "Egypt", name: "Anwar Sadat", title: "President of Egypt", persona: "Camp David peacemaker (soon assassinated)", relation: 80, is_key: true },
  { country: "Mexico", name: "José López Portillo", title: "President of Mexico (PRI)", persona: "oil-boom spendthrift", relation: 65, is_key: false },
  { country: "Brazil", name: "João Figueiredo", title: "President of Brazil (military)", persona: "last general of the dictatorship", relation: 55, is_key: false },
  { country: "Argentina", name: "Roberto Viola", title: "President of Argentina (military junta)", persona: "junta general", relation: 50, is_key: false },
  { country: "Poland", name: "Wojciech Jaruzelski", title: "First Secretary of the Polish United Workers' Party", persona: "general about to impose martial law", relation: 25, is_key: false },
  { country: "Nicaragua", name: "Daniel Ortega", title: "Coordinator of the Junta of National Reconstruction (FSLN)", persona: "Sandinista revolutionary", relation: 15, is_key: false },
];

const HOS_1993: HistLeader[] = [
  { country: "Russia", name: "Boris N. Yeltsin", title: "President of the Russian Federation", persona: "mercurial reform drunkard", relation: 75, is_key: true, is_p5: true },
  { country: "United Kingdom", name: "John Major", title: "Prime Minister of the United Kingdom (Conservative)", persona: "grey post-Thatcher caretaker", relation: 80, is_key: true, is_p5: true },
  { country: "France", name: "François Mitterrand", title: "President of the French Republic (PS)", persona: "ailing Socialist sphinx", relation: 70, is_key: true, is_p5: true },
  { country: "China", name: "Jiang Zemin", title: "General Secretary of the CCP & President of the PRC", persona: "post-Tiananmen consolidator", relation: 50, is_key: true, is_p5: true },
  { country: "Germany", name: "Helmut Kohl", title: "Chancellor of Germany (CDU)", persona: "reunification giant", relation: 85, is_key: true },
  { country: "Japan", name: "Kiichi Miyazawa", title: "Prime Minister of Japan (LDP)", persona: "English-speaking finance mandarin", relation: 80, is_key: true },
  { country: "Italy", name: "Carlo Azeglio Ciampi", title: "Prime Minister of Italy (technocratic)", persona: "ex-central-banker cleanup PM", relation: 75, is_key: false },
  { country: "Canada", name: "Brian Mulroney", title: "Prime Minister of Canada (PC)", persona: "outgoing NAFTA-era Tory", relation: 88, is_key: false },
  { country: "India", name: "P. V. Narasimha Rao", title: "Prime Minister of India (INC)", persona: "scholarly liberaliser", relation: 60, is_key: true },
  { country: "Israel", name: "Yitzhak Rabin", title: "Prime Minister of Israel (Labor)", persona: "soldier-statesman peace broker", relation: 85, is_key: true },
  { country: "Iraq", name: "Saddam Hussein", title: "President of Iraq", persona: "post-Desert-Storm survivor", relation: 5, is_key: true },
  { country: "Iran", name: "Akbar Hashemi Rafsanjani", title: "President of the Islamic Republic of Iran", persona: "pragmatic-conservative cleric", relation: 15, is_key: true },
  { country: "Saudi Arabia", name: "King Fahd", title: "King of Saudi Arabia", persona: "Gulf War-era monarch", relation: 80, is_key: false },
  { country: "Egypt", name: "Hosni Mubarak", title: "President of Egypt", persona: "stoic air-force dictator", relation: 75, is_key: false },
  { country: "Mexico", name: "Carlos Salinas de Gortari", title: "President of Mexico (PRI)", persona: "NAFTA neoliberal", relation: 75, is_key: false },
  { country: "Brazil", name: "Itamar Franco", title: "President of Brazil (PMDB)", persona: "post-impeachment interim", relation: 60, is_key: false },
  { country: "South Africa", name: "F. W. de Klerk", title: "State President of South Africa", persona: "apartheid's reluctant dismantler", relation: 70, is_key: false },
  { country: "North Korea", name: "Kim Il-sung", title: "Supreme Leader of the DPRK", persona: "founding hermit-state patriarch", relation: 10, is_key: true },
  { country: "South Korea", name: "Kim Young-sam", title: "President of the Republic of Korea", persona: "first civilian post-junta", relation: 80, is_key: false },
  { country: "Ukraine", name: "Leonid Kravchuk", title: "President of Ukraine", persona: "ex-communist nation-builder", relation: 60, is_key: false },
];

const HOS_2001: HistLeader[] = [
  { country: "Russia", name: "Vladimir V. Putin", title: "President of the Russian Federation", persona: "ex-KGB Chechen-war hardener", relation: 55, is_key: true, is_p5: true },
  { country: "United Kingdom", name: "Anthony 'Tony' Blair", title: "Prime Minister of the United Kingdom (Labour)", persona: "Third-Way Atlanticist", relation: 90, is_key: true, is_p5: true },
  { country: "France", name: "Jacques Chirac", title: "President of the French Republic (RPR)", persona: "gaullist cohabitation veteran", relation: 70, is_key: true, is_p5: true },
  { country: "China", name: "Jiang Zemin", title: "President of the PRC & CCP General Secretary", persona: "Shanghai-faction consolidator", relation: 55, is_key: true, is_p5: true },
  { country: "Germany", name: "Gerhard Schröder", title: "Chancellor of Germany (SPD)", persona: "centrist Agenda-2010 reformer", relation: 75, is_key: true },
  { country: "Japan", name: "Junichirō Koizumi", title: "Prime Minister of Japan (LDP)", persona: "rock-star privatizer", relation: 88, is_key: true },
  { country: "Italy", name: "Silvio Berlusconi", title: "Prime Minister of Italy (Forza Italia)", persona: "media-mogul populist", relation: 70, is_key: false },
  { country: "Canada", name: "Jean Chrétien", title: "Prime Minister of Canada (Liberal)", persona: "blue-collar Trois-Rivières veteran", relation: 80, is_key: false },
  { country: "India", name: "Atal Bihari Vajpayee", title: "Prime Minister of India (BJP)", persona: "poet-PM rapprochement seeker", relation: 65, is_key: true },
  { country: "Pakistan", name: "Pervez Musharraf", title: "President of Pakistan", persona: "coup-installed general-turned-WoT ally", relation: 65, is_key: true },
  { country: "Afghanistan", name: "Mullah Mohammed Omar", title: "Supreme Leader of the Islamic Emirate of Afghanistan", persona: "reclusive Taliban founder", relation: 5, is_key: true },
  { country: "Iraq", name: "Saddam Hussein", title: "President of Iraq", persona: "sanctions-besieged Ba'athist", relation: 5, is_key: true },
  { country: "Iran", name: "Mohammad Khatami", title: "President of the Islamic Republic of Iran", persona: "reformist cleric blocked by hardliners", relation: 20, is_key: true },
  { country: "Saudi Arabia", name: "King Fahd / Crown Prince Abdullah", title: "King and Regent of Saudi Arabia", persona: "Crown Prince Abdullah running the day-to-day", relation: 70, is_key: true },
  { country: "Israel", name: "Ariel Sharon", title: "Prime Minister of Israel (Likud)", persona: "tank general turned hawkish PM", relation: 85, is_key: true },
  { country: "Egypt", name: "Hosni Mubarak", title: "President of Egypt", persona: "two-decade air-force autocrat", relation: 75, is_key: false },
  { country: "Mexico", name: "Vicente Fox", title: "President of Mexico (PAN)", persona: "ex-Coca-Cola boots-and-jeans reformer", relation: 80, is_key: false },
  { country: "Brazil", name: "Fernando Henrique Cardoso", title: "President of Brazil (PSDB)", persona: "sociologist plan-Real stabiliser", relation: 70, is_key: false },
  { country: "North Korea", name: "Kim Jong Il", title: "Supreme Leader of the DPRK", persona: "eccentric dynastic dictator", relation: 10, is_key: true },
  { country: "South Korea", name: "Kim Dae-jung", title: "President of the Republic of Korea", persona: "Nobel-laureate sunshine-policy reformer", relation: 80, is_key: false },
  { country: "Venezuela", name: "Hugo Chávez", title: "President of Venezuela", persona: "Bolivarian socialist firebrand", relation: 30, is_key: true },
];

const HOS_2009: HistLeader[] = [
  { country: "Russia", name: "Dmitry A. Medvedev", title: "President of the Russian Federation (Putin as PM)", persona: "Putin's tablet-toting placeholder", relation: 55, is_key: true, is_p5: true },
  { country: "United Kingdom", name: "Gordon Brown", title: "Prime Minister of the United Kingdom (Labour)", persona: "dour Iron Chancellor turned PM", relation: 85, is_key: true, is_p5: true },
  { country: "France", name: "Nicolas Sarkozy", title: "President of the French Republic (UMP)", persona: "hyperactive 'bling-bling' Atlanticist", relation: 75, is_key: true, is_p5: true },
  { country: "China", name: "Hu Jintao", title: "President of the PRC & CCP General Secretary", persona: "colorless 'harmonious society' technocrat", relation: 55, is_key: true, is_p5: true },
  { country: "Germany", name: "Angela Merkel", title: "Chancellor of Germany (CDU)", persona: "physicist consensus-builder", relation: 80, is_key: true },
  { country: "Japan", name: "Tarō Asō", title: "Prime Minister of Japan (LDP)", persona: "manga-loving gaffe-prone LDP veteran", relation: 80, is_key: true },
  { country: "Italy", name: "Silvio Berlusconi", title: "Prime Minister of Italy (PdL)", persona: "third-term scandal-magnet", relation: 65, is_key: false },
  { country: "Canada", name: "Stephen Harper", title: "Prime Minister of Canada (Conservative)", persona: "disciplined Calgary economist", relation: 80, is_key: false },
  { country: "India", name: "Manmohan Singh", title: "Prime Minister of India (INC)", persona: "Sikh reform-era economist", relation: 75, is_key: true },
  { country: "Pakistan", name: "Asif Ali Zardari", title: "President of Pakistan (PPP)", persona: "Bhutto-widower 'Mr 10 Percent'", relation: 55, is_key: true },
  { country: "Afghanistan", name: "Hamid Karzai", title: "President of the Islamic Republic of Afghanistan", persona: "tribal-coalition US client", relation: 65, is_key: true },
  { country: "Iraq", name: "Nouri al-Maliki", title: "Prime Minister of Iraq (Da'wa)", persona: "Shia exile-turned-sectarian PM", relation: 60, is_key: true },
  { country: "Iran", name: "Mahmoud Ahmadinejad", title: "President of the Islamic Republic of Iran", persona: "Holocaust-denying populist hardliner", relation: 10, is_key: true },
  { country: "Saudi Arabia", name: "King Abdullah", title: "King of Saudi Arabia", persona: "modernising desert monarch", relation: 75, is_key: false },
  { country: "Israel", name: "Benjamin Netanyahu", title: "Prime Minister of Israel (Likud) — incoming", persona: "back-for-second-term Likud hawk", relation: 70, is_key: true },
  { country: "Egypt", name: "Hosni Mubarak", title: "President of Egypt", persona: "ailing third-decade autocrat", relation: 70, is_key: false },
  { country: "Mexico", name: "Felipe Calderón", title: "President of Mexico (PAN)", persona: "cartel-war commander-in-chief", relation: 75, is_key: false },
  { country: "Brazil", name: "Luiz Inácio Lula da Silva", title: "President of Brazil (PT)", persona: "rock-star labor populist", relation: 70, is_key: true },
  { country: "Venezuela", name: "Hugo Chávez", title: "President of Venezuela", persona: "anti-American Bolivarian", relation: 25, is_key: true },
  { country: "North Korea", name: "Kim Jong Il", title: "Supreme Leader of the DPRK", persona: "nuclear-test brinkman", relation: 10, is_key: true },
  { country: "South Korea", name: "Lee Myung-bak", title: "President of the Republic of Korea", persona: "Hyundai-era bulldozer conservative", relation: 80, is_key: false },
  { country: "Turkey", name: "Recep Tayyip Erdoğan", title: "Prime Minister of Türkiye (AKP)", persona: "rising Islamist-populist", relation: 70, is_key: false },
];

const HOS_2017: HistLeader[] = [
  { country: "Russia", name: "Vladimir V. Putin", title: "President of the Russian Federation", persona: "Crimea-annexing post-Soviet czar", relation: 50, is_key: true, is_p5: true },
  { country: "United Kingdom", name: "Theresa May", title: "Prime Minister of the United Kingdom (Conservative)", persona: "Brexit-implementing vicar's daughter", relation: 75, is_key: true, is_p5: true },
  { country: "France", name: "François Hollande", title: "President of the French Republic (PS) — outgoing", persona: "deeply unpopular Socialist (Macron will succeed in May)", relation: 65, is_key: true, is_p5: true },
  { country: "China", name: "Xi Jinping", title: "President of the PRC & CCP General Secretary", persona: "anti-corruption strongman consolidator", relation: 45, is_key: true, is_p5: true },
  { country: "Germany", name: "Angela Merkel", title: "Chancellor of Germany (CDU)", persona: "physicist defender of the liberal order", relation: 70, is_key: true },
  { country: "Japan", name: "Shinzō Abe", title: "Prime Minister of Japan (LDP)", persona: "Abenomics nationalist golf-buddy", relation: 90, is_key: true },
  { country: "Italy", name: "Paolo Gentiloni", title: "Prime Minister of Italy (PD)", persona: "post-Renzi technocratic stand-in", relation: 70, is_key: false },
  { country: "Canada", name: "Justin Trudeau", title: "Prime Minister of Canada (Liberal)", persona: "telegenic progressive heir", relation: 80, is_key: false },
  { country: "India", name: "Narendra Modi", title: "Prime Minister of India (BJP)", persona: "Hindu-nationalist personality cult", relation: 70, is_key: true },
  { country: "Pakistan", name: "Nawaz Sharif", title: "Prime Minister of Pakistan (PML-N)", persona: "thrice-PM industrialist (about to be ousted by court)", relation: 50, is_key: true },
  { country: "North Korea", name: "Kim Jong Un", title: "Supreme Leader of the DPRK", persona: "ICBM-testing dynastic dictator", relation: 8, is_key: true },
  { country: "South Korea", name: "Hwang Kyo-ahn (acting)", title: "Acting President of South Korea (post-Park impeachment)", persona: "caretaker PM as Park is removed; Moon Jae-in elected May 2017", relation: 75, is_key: true },
  { country: "Iran", name: "Hassan Rouhani", title: "President of the Islamic Republic of Iran", persona: "JCPOA-era pragmatist cleric", relation: 25, is_key: true },
  { country: "Iraq", name: "Haider al-Abadi", title: "Prime Minister of Iraq (Da'wa)", persona: "anti-ISIS coalition PM", relation: 65, is_key: true },
  { country: "Saudi Arabia", name: "King Salman / Crown Prince Mohammed bin Salman", title: "King and Crown Prince of Saudi Arabia", persona: "MBS consolidating power behind aging Salman", relation: 80, is_key: true },
  { country: "Israel", name: "Benjamin Netanyahu", title: "Prime Minister of Israel (Likud)", persona: "fourth-term Likud survivor", relation: 90, is_key: true },
  { country: "Egypt", name: "Abdel Fattah el-Sisi", title: "President of Egypt", persona: "post-coup field marshal", relation: 70, is_key: false },
  { country: "Mexico", name: "Enrique Peña Nieto", title: "President of Mexico (PRI)", persona: "scandal-battered telegenic PRI president", relation: 55, is_key: true },
  { country: "Brazil", name: "Michel Temer", title: "President of Brazil (PMDB)", persona: "unpopular post-impeachment caretaker", relation: 60, is_key: false },
  { country: "Venezuela", name: "Nicolás Maduro", title: "President of Venezuela", persona: "Chávez heir presiding over collapse", relation: 15, is_key: true },
  { country: "Turkey", name: "Recep Tayyip Erdoğan", title: "President of Türkiye (AKP)", persona: "post-coup-attempt strongman", relation: 60, is_key: true },
  { country: "Syria", name: "Bashar al-Assad", title: "President of Syria", persona: "Russia-Iran-backed civil-war dictator", relation: 5, is_key: true },
];

const HOS_2024: HistLeader[] = [
  { country: "Russia", name: "Vladimir V. Putin", title: "President of the Russian Federation", persona: "isolated Ukraine-war czar", relation: 15, is_key: true, is_p5: true },
  { country: "United Kingdom", name: "Keir Starmer", title: "Prime Minister of the United Kingdom (Labour)", persona: "ex-prosecutor cautious Atlanticist", relation: 78, is_key: true, is_p5: true },
  { country: "France", name: "Emmanuel Macron", title: "President of the French Republic", persona: "centrist EU strategic-autonomy preacher", relation: 70, is_key: true, is_p5: true },
  { country: "China", name: "Xi Jinping", title: "President of the PRC & CCP General Secretary", persona: "third-term paramount leader", relation: 30, is_key: true, is_p5: true },
  { country: "Germany", name: "Friedrich Merz", title: "Chancellor of Germany (CDU)", persona: "conservative business-bloc revivalist", relation: 72, is_key: true },
  { country: "Japan", name: "Shigeru Ishiba", title: "Prime Minister of Japan (LDP)", persona: "defense-wonk LDP veteran", relation: 82, is_key: true },
  { country: "Italy", name: "Giorgia Meloni", title: "Prime Minister of Italy (FdI)", persona: "post-fascist Atlanticist convert", relation: 80, is_key: false },
  { country: "Canada", name: "Mark Carney", title: "Prime Minister of Canada (Liberal)", persona: "ex-central-banker technocrat (tariff-warred)", relation: 70, is_key: true },
  { country: "India", name: "Narendra Modi", title: "Prime Minister of India (BJP)", persona: "third-term Hindu-nationalist", relation: 65, is_key: true },
  { country: "Pakistan", name: "Shehbaz Sharif", title: "Prime Minister of Pakistan (PML-N)", persona: "establishment-backed civilian PM", relation: 50, is_key: true },
  { country: "North Korea", name: "Kim Jong Un", title: "Supreme Leader of the DPRK", persona: "Russia-allied nuclear-brinkmanship dynast", relation: 12, is_key: true },
  { country: "South Korea", name: "Lee Jae-myung", title: "President of the Republic of Korea (Democratic Party)", persona: "populist pragmatist post-Yoon impeachment", relation: 75, is_key: true },
  { country: "Iran", name: "Masoud Pezeshkian", title: "President of the Islamic Republic of Iran", persona: "reformist surgeon under Supreme Leader veto", relation: 18, is_key: true },
  { country: "Saudi Arabia", name: "Mohammed bin Salman", title: "Crown Prince & Prime Minister of Saudi Arabia", persona: "Vision-2030 de-facto ruler", relation: 60, is_key: true },
  { country: "Israel", name: "Benjamin Netanyahu", title: "Prime Minister of Israel (Likud)", persona: "post-Oct-7 wartime survivor", relation: 80, is_key: true },
  { country: "Egypt", name: "Abdel Fattah el-Sisi", title: "President of Egypt", persona: "stability-obsessed field marshal", relation: 60, is_key: false },
  { country: "Mexico", name: "Claudia Sheinbaum", title: "President of Mexico (Morena)", persona: "climate-scientist AMLO heir", relation: 60, is_key: true },
  { country: "Brazil", name: "Luiz Inácio Lula da Silva", title: "President of Brazil (PT)", persona: "veteran leftist Global-South pole", relation: 60, is_key: true },
  { country: "Venezuela", name: "Nicolás Maduro", title: "President of Venezuela (PSUV)", persona: "post-disputed-election autocrat", relation: 12, is_key: true },
  { country: "Turkey", name: "Recep Tayyip Erdoğan", title: "President of Türkiye (AKP)", persona: "mercurial NATO juggler", relation: 55, is_key: true },
  { country: "Ukraine", name: "Volodymyr Zelensky", title: "President of Ukraine", persona: "wartime communicator-in-chief", relation: 60, is_key: true },
  { country: "Syria", name: "Ahmed al-Sharaa", title: "President of Syria (Transitional)", persona: "ex-HTS leader seeking legitimacy", relation: 35, is_key: true },
];

// Default ORG_HEADS for older eras — we keep names abstract or era-correct.
// (UN existed from 1945 onward; NATO from 1949; EU/Commission from 1958.)

const HOS_2020: HistLeader[] = [
  { country: "Russia", name: "Vladimir V. Putin", title: "President of the Russian Federation", persona: "fourth-term autocrat", relation: 35, is_key: true, is_p5: true },
  { country: "United Kingdom", name: "Boris Johnson", title: "Prime Minister of the United Kingdom (Conservative)", persona: "Brexit-bumbling populist Tory", relation: 70, is_key: true, is_p5: true },
  { country: "France", name: "Emmanuel Macron", title: "President of the French Republic", persona: "centrist reformer under siege", relation: 65, is_key: true, is_p5: true },
  { country: "China", name: "Xi Jinping", title: "President of the PRC & CCP General Secretary", persona: "consolidating paramount leader", relation: 40, is_key: true, is_p5: true },
  { country: "Germany", name: "Angela Merkel", title: "Chancellor of Germany (CDU)", persona: "lame-duck physicist steward", relation: 75, is_key: true },
  { country: "Japan", name: "Shinzō Abe", title: "Prime Minister of Japan (LDP)", persona: "Abenomics nationalist (resigning Sept)", relation: 85, is_key: true },
  { country: "Italy", name: "Giuseppe Conte", title: "Prime Minister of Italy (M5S-PD)", persona: "law-professor coalition caretaker", relation: 65, is_key: false },
  { country: "Canada", name: "Justin Trudeau", title: "Prime Minister of Canada (Liberal)", persona: "progressive heir (minority govt)", relation: 78, is_key: false },
  { country: "India", name: "Narendra Modi", title: "Prime Minister of India (BJP)", persona: "Hindu-nationalist second-term", relation: 65, is_key: true },
  { country: "Pakistan", name: "Imran Khan", title: "Prime Minister of Pakistan (PTI)", persona: "cricketer-turned-reformer", relation: 55, is_key: true },
  { country: "North Korea", name: "Kim Jong Un", title: "Supreme Leader of the DPRK", persona: "nuclear-testing dynast", relation: 10, is_key: true },
  { country: "South Korea", name: "Moon Jae-in", title: "President of the Republic of Korea", persona: "sunshine-policy liberal", relation: 80, is_key: true },
  { country: "Iran", name: "Hassan Rouhani", title: "President of the Islamic Republic of Iran", persona: "lame-duck pragmatist cleric", relation: 20, is_key: true },
  { country: "Iraq", name: "Adil Abdul-Mahdi", title: "Prime Minister of Iraq", persona: "caretaker technocrat", relation: 55, is_key: true },
  { country: "Saudi Arabia", name: "King Salman / Crown Prince Mohammed bin Salman", title: "King and Crown Prince of Saudi Arabia", persona: "MBS de-facto ruler behind aging Salman", relation: 75, is_key: true },
  { country: "Israel", name: "Benjamin Netanyahu", title: "Prime Minister of Israel (Likud)", persona: "indicted caretaker PM", relation: 85, is_key: true },
  { country: "Egypt", name: "Abdel Fattah el-Sisi", title: "President of Egypt", persona: "authoritarian field marshal", relation: 65, is_key: false },
  { country: "Mexico", name: "Andrés Manuel López Obrador", title: "President of Mexico (Morena)", persona: "austere leftist populist", relation: 55, is_key: true },
  { country: "Brazil", name: "Jair Bolsonaro", title: "President of Brazil (PSL)", persona: "tropical Trump", relation: 60, is_key: true },
  { country: "Venezuela", name: "Nicolás Maduro", title: "President of Venezuela (PSUV)", persona: "contested narco-state autocrat", relation: 15, is_key: true },
  { country: "Turkey", name: "Recep Tayyip Erdoğan", title: "President of Türkiye (AKP)", persona: "neo-Ottoman strongman", relation: 55, is_key: true },
  { country: "Ukraine", name: "Volodymyr Zelensky", title: "President of Ukraine", persona: "comedian-turned-reformer", relation: 65, is_key: true },
  { country: "Syria", name: "Bashar al-Assad", title: "President of Syria", persona: "Russia-Iran-backed survivor", relation: 5, is_key: true },
];

export function headsOfStateForYear(year: number): HistLeader[] | null {
  // Picks the closest preset year ≤ requested. Returns null for modern (≥2024).
  if (year >= 2024) return HOS_2024;
  if (year >= 2020) return HOS_2020;
  if (year >= 2017) return HOS_2017;
  if (year >= 2009) return HOS_2009;
  if (year >= 2001) return HOS_2001;
  if (year >= 1993) return HOS_1993;
  if (year >= 1981) return HOS_1981;
  if (year >= 1961) return HOS_1961;
  if (year >= 1945) return HOS_1945;
  return null;
}

export function cabinetForPreset(presetKey?: string | null): HistCabRow[] | null {
  if (!presetKey) return null;
  return HISTORICAL_CABINETS[presetKey] || null;
}
