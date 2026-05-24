# Plan: Six gameplay additions

This is a broad batch touching the Oval UI, Secretary mode, the `potus-ai` edge function (advanceWeek logic), and `src/lib/departments.ts`. I'd like to confirm scope before writing code, especially around how "nuclear" and "resignations" should behave mechanically.

## 1. Nuclear button on Situation Room conflict cards

- Add a red **"Launch Nuclear Strike"** button on each active conflict card in `SituationRoomDialog.tsx`.
- Confirmation dialog ("This cannot be undone").
- Posts a high-impact military decision through the existing decision pipeline so `advanceWeek` resolves it. Effects: massive approval drop, world standing collapse, target country defeated, global stability hit, possible "nuclear retaliation" follow-up event if target has nukes.
- Gated by `nuclear_arsenal > 0`.

## 2. SVG hemicycle for both chambers in `CongressDialog.tsx`

- Replace/augment the current text breakdown with two semicircular SVG hemicycles (House: 435 seats, Senate: 100 seats).
- Seats are dots arranged in arcs, colored by party (Dem blue, Rep red, Ind gray), counts pulled from existing state.
- Pure presentational — no logic changes.

## 3. Cabinet Meeting button in `SecDeptBoard.tsx`

- Wire the currently inert button to open a dialog where the Secretary drafts a meeting agenda + summary that posts a memo to POTUS (uses existing inbox/memo channel).
- Optional: queues a small morale/coordination bump on the dept resolved next week.

## 4. Staff resignations + resignation letter in `advanceWeek`

- In `potus-ai/index.ts` `advanceWeek`, after stat changes each week, evaluate cabinet/staff for resignations based on:
  - Sustained low approval / public scandals
  - Ideological clash with recent decisions
  - Random small chance otherwise
- On resignation, AI generates a short resignation letter (existing Lovable AI gateway), removed from `cabinet_members`, dropped into inbox as `resignation_letter`.

## 5. Midterm leader reshuffle

- When the midterm election resolves in `advanceWeek`, recompute:
  - **Speaker of the House** = majority-party leader in House
  - **Senate Majority/Minority Leader** = match new Senate majority
- Update the relevant fields (likely on `campaigns` or a `congress_state` JSON column — I'll follow the existing shape).

## 6. SECCOM + SECEDU added to POTUS mode

- Extend `DeptKey` and `DEPARTMENTS` in `src/lib/departments.ts` with:
  - **SECCOM** — Secretary of Commerce (Herbert C. Hoover Building)
  - **SECEDU** — Secretary of Education (LBJ Building)
- They become assignable in `CabinetDialog` and selectable when switching to Secretary mode.

## Questions before I build

1. **Nuclear strike** — should it always end the war instantly and trigger an automatic Game Over check (e.g. if target had nukes → mutual destruction), or just deal massive damage and let the conflict continue?
2. **Resignations** — should the player be able to *refuse* a resignation (e.g. plead/persuade), or is it final once submitted?
3. **SECCOM/SECEDU stats** — any specific stats you want them to own, or should I infer reasonable ones (SECCOM: gdp, trade, business_confidence; SECEDU: education_quality, literacy, student_debt)? none needed, they just need to be staff secretaries in Potus mode

Once you confirm 1–3 I'll implement all six in one pass.