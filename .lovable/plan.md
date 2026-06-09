## 1. Space budget — editable on first open, with consequences

**Where:** `src/components/oval/SpaceAgencyDialog.tsx`, `src/lib/eras.ts`, `supabase/functions/potus-ai/index.ts` (advance_week extra_context).

- On first open of the Space Agency in a career (no prior budget set), show a **mandatory setup card** with a slider 1–300 $B (default = `defaultSpaceBudgetBillions(year)`, marked "realistic"). User confirms once; persisted to existing `space_budget_${campaignId}` localStorage + new column on campaigns (`space_budget_billions int`).
- Subsequent opens: budget is shown read-only with a "Request change for next fiscal year" button (existing flow).
- New helper `spaceBudgetImpact(billions, year)` returning `{ debtAdd, approvalDelta, headline | null }`:
  - realistic band = ±50% of `defaultSpaceBudgetBillions`. Inside → no penalty.
  - way too high (>2× realistic, capped 300) → adds annual `debtAdd` to a new `campaigns.extra_debt_billions` counter, `approvalDelta = -3..-8`, emits headline ("Congress revolts over $XXXB space boondoggle").
  - way too low (<25% realistic, but >0 when program is active) → `approvalDelta = -2..-4`, headline ("NASA workers furloughed — public outraged").
  - zero with `spaceProgramAvailable(year)` true → small one-time `-2` approval, no debt.
- Apply approval delta + push headline on confirm (single SQL update on campaigns).
- `advance_week` reads `space_budget_billions` already via extra_context; we add the impact summary string so AI knows it's straining the budget.

## 2. Group chats menu (Premium)

**Tables (migration):**
```
group_chats(id, campaign_id, name, scope 'cabinet'|'foreign', created_at)
group_chat_members(id, group_chat_id, member_kind 'cabinet'|'world', member_id uuid)
```
RLS + GRANT to authenticated/service_role scoped via campaign ownership.

`chat_messages` already has `scope` text; we reuse it with `scope = 'group:<group_chat_id>'`.

**UI:** New `src/components/oval/GroupChatsDialog.tsx`.
- Replaces the inline "Group Chat" button in `CabinetDialog`. The cabinet button on the Oval now opens a **chooser**:
  - Card list of group chats (Cabinet default always pinned first, non-deletable).
  - `+` button top-right → modal: name input, segmented selector (Cabinet members | Foreign leaders — foreign tab gated to Ultimate), checkbox list of selectable participants, "Create".
- Selecting a GC opens a chat surface using AI Elements primitives (Conversation/Message/PromptInput) consistent with existing CabinetDialog look.
- Premium-gated (locked screen for non-premium when clicking "+" / opening Group Chats menu). Cabinet GC remains free.

**Edge function:** extend `cabinet_group_chat` action to accept `group_chat_id`; load members from `group_chat_members` and route to either cabinet-style or world-style group reply. New action `world_group_chat` for foreign-leader GCs (Ultimate).

## 3. Air Force One mod

**New mod toggle** `mods.air_force_one` on campaign creation (Premium-gated card on the mods step in `Campaigns.tsx`).

**Schema:** add `campaigns.af1_state jsonb` `{ pending_meeting: { actor_id, mode 'visit'|'invite', requested_week } | null, in_session: { actor_id } | null, used_this_week: bool }`.

**ForeignDialog gating** (`src/components/oval/ForeignDialog.tsx` + WorldCountryMap click handler):
- When `mod.air_force_one` is on:
  - Clicking a foreign leader from the map or list **does not open a chat**. Instead opens a "Diplomatic Engagement" sheet with two buttons:
    - **Travel to [country] aboard AF1** (always succeeds, unless already met this week).
    - **Invite to White House** (calls AI; if relation < 30 or active war/hostile → decline with snippet; else accept).
  - Selecting one sets `af1_state.pending_meeting`; submit "Confirm — advance week to meet".
  - Block any other foreign leader pick that week (disabled state + "Air Force One can only engage one leader per week").
- On `advance_week` recap: if pending_meeting exists → mark `in_session`, clear pending. Oval auto-pops a special "Aboard Air Force One" / "Oval Meeting" chat dialog (one-shot per week) after recap finishes.
- Closing the chat clears `in_session` and marks `used_this_week=true`. Next `advance_week` resets the flag.

When mod is off, foreign chats work exactly as today.

## 4. Ultimate: foreign group chats

- In Group Chats `+` modal, the "Foreign leaders" tab is unlocked only with `isUltimate`.
- Foreign GCs use new `world_group_chat` action that runs each selected actor through their own persona reply, similar to `cabinetGroupChat`. Bypasses AF1 single-leader-per-week rule (it's diplomacy, not bilateral travel) — but only Ultimate users can create them.

## Technical details

- New migration: `group_chats`, `group_chat_members`, `campaigns.space_budget_billions int`, `campaigns.extra_debt_billions numeric default 0`, `campaigns.af1_state jsonb`. GRANTs + RLS via `campaign_id → owner`.
- New edge action `world_group_chat` parallel to `cabinetGroupChat`, reading members from `group_chat_members` joined on `world_actors`.
- New helpers in `src/lib/spaceBudget.ts` (`spaceBudgetImpact`) used by SpaceAgencyDialog and the edge function context block.
- `useIsPremium`/`useIsUltimate` hooks already exist; reuse for gating.
- `PremiumLockDialog` reused for the GC `+` button (Premium) and the foreign-tab inside it (Ultimate).
- Update `Oval.tsx` to listen for `af1_state.in_session` after week advance and auto-open the meeting dialog. Disable map clicks when AF1 mod is on by passing a click interceptor to `WorldCountryMap` / `ForeignDialog`.

## Out of scope

- No payments work (still deferred per earlier message).
- AF1 visual cinematics — text-based only: a "✈ En route to Tokyo" splash before the chat opens.
- No retroactive migration of existing campaigns' space_budget (they keep the localStorage value; first re-open initializes the column).
