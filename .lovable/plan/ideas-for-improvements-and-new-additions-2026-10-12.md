# Ideas for improvements and new additions

Pick any you like; approving this plan starts with "Batch 1" unless you tell me otherwise.

## A. Make what exists solid (recommended first)

1. Play-test pass on recent features: monthly rounds, inherited starting wars, running-mate picker, Intelligence, Supreme Court, Strategic Mode, overseas bases. Fix whatever breaks.
2. Let the AI see your overseas bases and Strategic Mode losses, so news and war screens match what happened on the map.
3. Round speed: show a live "what's happening" progress strip while the week is written, and prefetch the next week's events while you read results.
4. Save/resume safety: clear "saved" indicator and a one-click "undo last turn" for mistakes.

## B. New mods (each toggled at career creation)

1. Natural disasters: hurricanes, earthquakes, wildfires; FEMA response choices, visits to the area, blame and approval swings.
2. Pandemic: outbreak timeline, lockdown vs. open choices, vaccine funding, state-by-state spread on the map.
3. Impeachment and coup crises: House inquiry stages, Senate trial, military loyalty checks.
4. Resource crises: oil shocks, food shortages, rationing, strategic reserves.
5. Media and celebrity: talk-show appearances, endorsements, feuds, viral moments.
6. Economy deep-dive: interest rates, Fed chair appointments, recessions, trade deals and tariffs with named partners.

## C. Gameplay depth

1. Treaties and alliances: negotiate NATO-style pacts, arms-control deals, trade agreements; allies can be called on in wars.
2. Summits and state visits: travel itinerary, host leaders, deals with consequences.
3. Campaign trail for re-election: rallies, debates (scored on prepared answers), ad buying by state.
4. Domestic crises: strikes, riots, shutdowns, with National Guard and negotiation options.
5. Advisors with personalities: rivalries and leaks inside the cabinet, tied to the hidden loyalty system.
6. Post-presidency: memoir, library, foundation, elder-statesman role, with a legacy score.

## D. Presentation and social

1. Daily briefing screen: a one-page morning summary of top threats, pending decisions, and what changed.
2. Historical "scenario cards": start in famous moments (Cuban Missile Crisis, 9/11 week) with the right pressure.
3. Shareable career recap image and the Wikipedia-style biography as a downloadable page.
4. Leaderboards by era and difficulty, with friendly challenge seeds.
5. Sound and subtle motion: seal chimes, Situation Room hum, off by default.

## E. Quality of life

1. Search and filter across inbox, X, and chats.
2. Keyboard shortcuts for the Oval Office dialogs on desktop.
3. A tutorial overlay for first-time players, skippable.
4. Accessibility: larger-text option, color-blind-safe map palette.

## Batch 1 (what I will build if you approve)

- A1 play-test and fix pass
- A2 AI awareness of bases and Strategic Mode results
- D1 daily briefing screen
- B1 natural disasters mod

## Technical notes

- New mods follow the existing pattern: pure logic in `src/lib/`, state saved in campaign mods, toggle in career creation, context line added to the weekly AI request, small automated tests for the rules.
- Disaster and briefing features need no new database tables.

Any AI-function change is redeployed afterwards. ieverything ive commented into batch 1 (unless i specified otherwise)