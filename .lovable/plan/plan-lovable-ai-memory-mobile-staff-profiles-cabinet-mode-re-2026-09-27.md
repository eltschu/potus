# Plan: Lovable AI, memory, mobile, staff profiles, Cabinet Mode rework

## 1. Wire the game fully to Lovable AI
- All AI calls (week pass, events, press, X, cabinet) go through Lovable AI only. Groq keys are removed, so no more broken-key failures.
- Streamed requests, automatic JSON repair kept, clear error banners for "out of AI credits" and "busy, retrying".

## 2. Better AI memory
- New per-career "memory" record: a rolling summary of key decisions, laws signed, wars, scandals, promises, and relationships (leaders, cabinet, parties).
- After each week the AI updates this summary briefly (kept short so the week-pass stays fast).
- Every AI request gets the memory summary plus the last 3 weeks of detail, so reactions stay consistent (no more "Putin concerned" style mistakes).

## 3. Mobile fixes
- Go through Oval Office, Situation Room, X, Congress, Election and all popups at phone width: full-screen popups, scrollable tabs, bigger tap targets, maps fit the screen, stats ribbon wraps.

## 4. Staff profiles
- Remove the "View X" button from staff profiles in all eras. Profiles show backstory and statements only.

## 5. Cabinet Mode rework (unhidden once done)
Start with the Big Three. Each department gets its own look and real minigames instead of picking from options:

**Defense (Pentagon)**
- Force Allocation: drag units across a world theater map within a budget; outcome is simulated.
- Crisis Clock: timed response to a live incident (pick assets, rules of engagement) before the timer runs out.
- Procurement Hearing: defend a weapons budget against hostile senators' questions.

**State (Foggy Bottom)**
- Negotiation Table: back-and-forth talks with an AI foreign minister, with a trust meter and red lines; reach a deal or walk away.
- Embassy Crisis: triage several cables at once with limited attention.
- Summit Seating: arrange a summit to keep rivals calm.

**Treasury**
- Budget Balancer: sliders for taxes and spending with a live deficit, growth and approval readout.
- Market Panic: react to a live ticker during a crash (intervene, calm markets, do nothing).
- Sanctions Designer: pick targets and see the economic knock-on effects.

Shared across all three:
- Weekly challenges ("cut the deficit 5% without losing approval") with scores.
- The President's trust meter: good results get you praise and influence, failures risk being fired.
- Results feed back into the national stats and the President's inbox.

Other departments stay on the current system for now and get minigames later.

## Technical details
- `potus-ai` edge function: remove the Groq path; use the Lovable AI gateway with the default model and streaming; add 402/429 handling.
- New table `campaign_memory` (campaign_id PK, summary text, facts jsonb, updated_week), with grants and RLS via campaign ownership; updated inside `advance_week`.
- New components under `src/components/secretary/minigames/` (Defense, State, Treasury); the `SecDeptBoard` action grid is replaced with minigame cards for these three departments.
- New AI actions: `cabinet_minigame_setup`, `cabinet_minigame_resolve`, `negotiation_turn`.
- `CabinetDialog.tsx`: remove the X button. Mobile work is mostly Tailwind breakpoint changes in the dialogs.
