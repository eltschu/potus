# Speed up weekly recap

Target: cut `advance_week` from 60s+ to ~20–30s. No gameplay/feature changes — same data is produced, same UI, same balance.

## Where the time goes today

Confirmed from `supabase/functions/potus-ai/index.ts`:

1. **One huge LLM call** generates the entire recap (summary, narrative, headlines, state approval for all 50 states, leader reactions, voter comments, staff actions for every cabinet member, stat deltas, situation report, global rankings, events, ai_resolutions, conflict updates…). Massive prompt + massive output schema → high token count → slow.
2. **Groq key #1 always 401s** on every request before rotating to key #2 (~0.5–1s wasted every call). Seen repeatedly in logs.
3. **Sequential follow-up AI calls inside `advance_week**`: each AI-sponsored UN resolution calls `tallyResolution` (another AI call) one after another, plus optional war-spec and other helpers — all awaited serially.
4. **Lovable AI fallback only triggers after all 6 Groq keys are exhausted**, with 1.5s+3.5s+7s backoff rounds in between. When Groq is degraded this alone adds 10s+.
5. Prompt carries lots of context the model doesn't strictly need each week (full foreign-chat digest, cabinet-chat digest, full world-actor list trim, etc.).

## Changes (all server-side, no UI/gameplay impact)

### B. Parallelize follow-up AI calls in `advanceWeek`

- `tallyResolution` for each AI-sponsored resolution → run with `Promise.all` instead of `for … await`.
- Run independent post-processing blocks (resolution tally, conflict order resolution where it calls AI, any optional war-spec call) concurrently with each other once the main recap result is in hand.
- No behavior change — same writes, just unordered.

### C. Trim the main recap prompt/schema (same outputs)

- Keep all fields the UI consumes; drop fields nothing reads (verify by grep against `WeekResultDialog`, `week_results` selects).
- Cap `state_approval` request: ask the model to return ONLY states whose approval changed meaningfully this week (≥3pt swing). Server fills the rest by carrying previous values forward + tiny jitter (already done as backstop — make it the default path). Removes ~50 numeric fields from output.
- Get rid of the voter bloc and foreign reaction prompts. Only foreign reaction needed is the ones they might send to inbox
- Expected: ~30–50% fewer output tokens, which is the dominant latency factor.

### D. Faster model tier for the main recap

- Switch the primary recap call to a faster Groq model (e.g. `llama-3.1-8b-instant` or current "fast" path) **only if** the trimmed schema fits its tool-calling reliability. Keep llama-3.3-70b as automatic retry on parse failure.
- If reliability is a concern we skip D and keep just A–C, which alone should hit the target.
- I want reliability, speed and not token eating, you firgure

### E. Faster Lovable AI fallback when Groq is degraded

- Detect Groq-wide failure earlier: if 2 consecutive keys return 5xx/429, jump straight to Lovable AI Gateway instead of trying all 6 keys + 3 backoff rounds.
- Use `gemini-2.5-flash` for the recap on fallback (already wired).

### F. Pre-warm in parallel with the main call

- Kick off `generateWeeklyAgenda` (secretary mode only) and the next-week seeding side-effects in parallel with the main recap, not after it.

## Out of scope

- No changes to what events/stats/headlines look like to the player.
- No streaming/partial-render UX changes (could be a follow-up).
- No DB schema changes.

## Files touched

- `supabase/functions/potus-ai/index.ts` — `callAI`, `advanceWeek`, prompt/tool schema, fallback logic.

## How we'll verify

- Run `advance_week` 3× before/after via `supabase--curl_edge_functions`, log wall time.
- Confirm `WeekResultDialog` still renders: stat deltas, events, headlines, state map, top/bottom states, newspapers, leader reactions, inbox.