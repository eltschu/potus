# Roadmap: Phases 2-5

A lot remains from your earlier message. I'll ship it in 4 focused phases so each one lands working instead of half-done. Approve and I start Phase 2 immediately.

## Phase 2 — Foundation stats & senate confirmation

- New stats stored on `campaigns.stats`: `military_loyalty` (0-100, starts 70), `democracy_health` (0-100, starts 90), `ideology_lean` (-100 communist … +100 fascist, starts 0).
- AI prompt updated so it's aware of these and adjusts them based on actions (loyalist purges, attacking democracy, populist crackdowns, etc.).
- Military actions: if `military_loyalty < 35`, missions get a failure-chance multiplier; below 15 a coup risk triggers a game-over event.
- Senate confirmation for new staff appointments: when you nominate a cabinet pick, compute approval odds from party balance in `congress_detail`, nominee ideology distance, and your approval. Show a confirmation dialog: Confirmed / Rejected / Sent back. Rejection burns the slot for 2 weeks.

## Phase 3 — Social stats mod + more parties

- New optional mod toggle "Social Stats" at game creation; when on, `stats` carries `homelessness`, `poverty_rate`, `crime_index`, `population_m`, `pop_growth_pct`, `birth_rate`, plus demographic breakdown.
- Stats panel + AI gain awareness; weekly drift driven by economic stats and policy choices.
- Add Libertarian, Green, Constitution, Reform, Working Families, DSA as playable parties with official colors; election map, congress chart, and state approval map use the party color.
- Game setup adds slider: "Your party's congressional support" from `none` to `supermajority`, affecting bill pass odds, impeachment, war powers cooperation.

## Phase 4 — Delayed consequential events + military loyalty UI

- Event scheduler: AI can emit `followup_events[]` with `trigger_week_offset` (e.g. decision in week 4 spawns an event in week 7). Stored on a new `scheduled_events` table; `advance_week` drains due rows into `active_events`.
- Surface `military_loyalty` and `democracy_health` in `StatsRibbon` with warning thresholds.
- Realistic stockpile damage table per war action (already partially in place) — audit and finalize so airstrikes lose 0-2 aircraft, naval lose 0-1 ship, ground lose 0-3 armor depending on enemy strength.

## Phase 5 — Dictator path (hidden track)

This is the big one — gated behind ideology + loyalty progression so it's discoverable, not advertised.

- Pursuing ideology raises hire pool of matching loyalists; raising `military_loyalty` unlocks the "civil deployment" menu (patrol streets / suppress dissidents).
- Hidden action at `military_loyalty ≥ 70`: Storm Congress. Triggers `regime: "dictatorship"` flag, dissolves congress, non-loyalist staff resign, allies sever ties, severe approval cliff, civil-war risk roll.
- New `National Security` tab in Situation Room (replaces nothing — sits beside it): US map of state control, news feed of protests/uprisings. Low control → civil war activates.
- Civil war: map of US with factions (loyalist / rebel / regional), split stockpiles 30-70 random, click state to order assault. Lives in Wars menu.
- Dictator-only Congress screen: rename party, pick chambers/seats, choose one-party or multiparty (and which parties allowed). Updates congress visuals.
- New staff "Loyalty" trait shown in profiles; loyalists won't resign during regime transitions; non-loyalists do.
- Reopen-congress action available to dictator at any time.

## Technical details

- New table `scheduled_events` (campaign_id, due_week, payload jsonb, source). RLS via campaign ownership; service_role for edge fn.
- New table `regime_state` (campaign_id PK, regime, ideology, party_name, state_control jsonb, news jsonb).
- Civil-war state stored on a new `civil_war` row inside `conflicts` with `kind = 'civil_war'` and a factions jsonb (reusing the table avoids a new wars surface).
- All AI prompt edits land in `supabase/functions/potus-ai/index.ts` with the new schema fields and rules. Token budget watched — secret dictator instructions only injected when `regime != 'democracy'` or loyalty/ideology cross thresholds.

Reply "go" and I start Phase 2 (foundation stats + senate confirmation) now. Or tell me to reorder/skip phases.

&nbsp;

note the loyalty shall be a military stat like all other all the time 