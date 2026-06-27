## Goal

Ship every requested system across multiple turns. This plan is the roadmap — each phase is one or more turns. I'll wait for your "go" after each phase before starting the next, so we can verify things work and you can course-correct.

## Phase 1 — Bugfixes & quick wins (1 turn)

- **Fix secretary tweets**: re-enable cabinet-member tweet generation in `potus-ai/index.ts` and persist to `tweets` table with their `@SecSurname` handle + gov check. Surface them in their X profile (same display as old "Statements" list, just rendered as tweets).
- **Remove Organizations menu** from Oval; keep UN as-is.
- **Replace newspapers** in `WeekResultDialog.tsx` with 3 custom mastheads:
  - **The Liberty Tribune** (blue, liberal)
  - **The National Register** (grey, center)
  - **The Patriot Post** (red, right-wing)
  - Each shows headline + 1–3 sentence article body summarizing the week's actions, with partisan tone keyed off POTUS party (friendly to same-party president, critical to opposite, neutral center). AI returns `{paper, headline, body}` triples.
- **Reactive weekly approval**: weekly approval delta becomes a function of *this week's* actions + stat deltas only (not cumulative drift). Display the weekly delta prominently.
- **Delayed event consequences**: add `trigger_week` to events; decisions made in week N can schedule a follow-up event for week N+2 to N+5. Edge function reads pending scheduled events and surfaces them. But certain actions can trigger immediate effect
- **Rotating banners**: pool of career-themed X banners that rotate based on weeks-in-office.

## Phase 2 — POTUS pfps & presets (1 turn)

- Generate **8 exclusive custom POTUS profile pictures** (premium image gen, presidential portrait style) and wire them into the X picker.
- Generate **Trump** and **Obama** lookalike pfps for those presets, auto-assigned.
- Add **Kanye West** preset with realistic staff roster (Yeezy-era execs, music industry, controversial picks).

## Phase 3 — Social Stats mod (1 turn)

- New mod toggle "Social Stats" in campaign mods.
- Adds stats: homelessness rate, poverty rate, crime index, education index, **population (millions)**, **population growth %**, demographic breakdown (age/race/urban-rural). Stored in `campaign.mods.social_stats`.
- AI reads/writes these on weekly resolve. New panel in Stats dialog.
- Add more playable parties (Libertarian, Green, Constitution, Forward, PSL, etc.) with their official colors propagated to election & congress maps.
- Add **congress party-support slider** in new-game flow (none → supermajority) affecting friendliness, impeachment risk, war-powers compliance.
- Add **senate confirmation** for new staff appointments (probability based on party balance, nominee profile, scandals).

## Phase 4 — Dictator path foundation (2 turns)

Turn A — schema & ideology:

- New columns: `military_loyalty` (0–100), `ideology` (enum: democratic, communist, fascist, theocratic, monarchist…), `regime_type` (democracy/dictatorship), `national_control` (0–100).
- Staff get `loyalty` + `ideology_alignment` fields.
- New action category "Pursue Ideology" — push staff/congress to align; over weeks increases pool of aligned hires.
- Coup logic: if `military_loyalty < 20`, weekly chance of coup ending the game.

Turn B — civilian conflict & storm congress:

- "Attack your own country" in war menu → unlocks domestic actions (patrol, suppress, mass arrests).
- At ≥70% military loyalty, unlock hidden **Storm Congress** action → temporarily disbands congress, mass cabinet resignations, country severs ties, uprising risk spikes → triggers dictatorship transition.

## Phase 5 — Dictator regime mode (2 turns)

Turn A — National Security menu:

- ALWAYS VISIBLE IN SITUATION ROOM BUT LABELED NATIONAL SECURITY WHEN REGULAR AND DICTATOR HAS CONTROL. AND IN CIVIL WAR REMEMBER THAT STATES UNDER ENEMY CONTROL ARENT AVAIL.ON THE CONTROL MAP. Replaces normal Oval flow once you're dictator. US control map (state-by-state control % WITH COLOR ON MAPA), recent news (protests, uprisings).
- Actions per state: crack down, propaganda, deploy guard, martial law.
- Control too low → civil war event.

Turn B — Restructure government:

- Reopened Congress dialog lets dictator: rename party, choose 1 or 2 chambers, seats per chamber, one-party vs multi-party, ban specific parties. Updates congress visuals.
- Loyalist hiring pool; staff betrayal logic; orders auto-followed unless control too low.

## Phase 6 — Civil War system (1–2 turns)

- New `civil_war` table: factions, stockpile splits (not always 50/50 — 30/70, 60/40 possible), territory control.
- Wars menu shows US civil war map with colored factions.
- Click state → order assault. Outcomes resolve weekly.
- Win → restored regime. Lose → game over.

## Technical notes

- **AI prompt size**: we already hit 9608 TPM. Each phase that adds AI context must be additive carefully — I'll prune older context to keep us under 8k tokens.
- **Migrations**: phases 3, 4, 5, 6 each need at least one migration. I'll bundle related columns into single migrations to minimize approvals.
- **Secrecy**: dictator/civil-war systems will not appear in any visible help, settings copy, tutorial, or AI-narrated text unless the player has triggered them.
- **Backward compat**: every new column gets a default so existing campaigns keep working.

## What I need from you

Just reply **"go phase 1"** (or "go phase 2", etc.) when you want me to start each phase. I'll ship → you test → we move on. If something in a later phase changes priority, tell me and I'll reshuffle.