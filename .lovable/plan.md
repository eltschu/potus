# Plan: Premium Tier, Career Creation Overhaul, Mods & Polish

## 1. Premium account tier (DB + hook)
- Migration: new table `premium_users (user_id uuid PK, source text [purchase|admin_gift], granted_at, expires_at nullable)` + GRANTs + RLS (user reads own; service_role all; admin manages via SECURITY DEFINER fn).
- Functions: `is_premium(_uid)`, `admin_grant_premium(_uid)`, `admin_revoke_premium(_uid)`.
- Update `try_consume_week_advance`: premium → 15/24h cap (instead of 5); admin still unlimited.
- New `useIsPremium()` hook (mirrors `useIsAdmin`).

## 2. Remove paywall on Cabinet & Situation Room
- `Oval.tsx`: drop `premiumGate` from those two tiles — fully open to all.
- New gates **always visible** with 🔒 Premium tag and click → `PremiumLockDialog`:
  - "Air Force One Diplomacy" tile (placeholder — opens dialog)
  - "Camp David Retreats" tile (placeholder)
  - "Classified PDB" tile (placeholder)
  - "Historical Mode" inside Campaigns creation (locked years)
  - "Real President presets" in creation (locked)
  - Premium scenarios in event picker
- All premium-locked items render with badge; non-premium clicks → upsell.

## 3. Wire actually-functional premium perks
- **Unlimited week advances**: handled by step 1 (15 vs 5, admin unlimited).
- **Premium AI model on decisions**: edge function reads `is_premium` and switches `model` to a stronger one for that user's calls (flag in body, validated server-side via service-role lookup).
- **Third-term unlock**: campaign creation/election logic allows `term_number > 2` only if premium.
- **Premium-only achievements + end-of-term legacy report**: badge in `GameOverDialog` for premium.
- **Press conference transcript download**: button in archive entry (premium gated).
- **Custom presidential seal accents (gold)**: CSS class toggled when premium.
- **15 rounds/week** (already covered).
- Leave Air Force One, Camp David, PDB, multi-language ambassador chats as "coming soon" upsell tiles per user instruction.

## 4. Career creation overhaul (POTUS mode)
New multi-step flow `src/pages/CreatePotus.tsx` (replaces inline creation in Campaigns for POTUS path):

```
Step 1: Preset vs Custom
  ┌─ Real President (PREMIUM)
  │   Trump '17, Obama '09, Bush '01, Reagan '81, FDR '45, JFK '61, Clinton '93
  │   Each prewires: name, party, state, year, era leaders/maps
  └─ Build Your Own
Step 2 (custom only): Profile (name, party, state) — existing UI, polished
Step 3: Starting Year
  • 2026 (free)
  • 1945, 1963, 1991, 2001 (PREMIUM, locked tiles open upsell)
  • Year writes `campaign.start_year` and seeds era-appropriate world_actors snapshot
Step 4: Starting Event/Situation (existing scenario picker, polished)
Step 5: Mods
  • Lucky Streak — all decisions auto-succeed (geeky)
  • God Mode — edit your own stats (premium)
  • Iron Will — no approval drops from negative events
  • Speedrun — 2x week advances
  • Election Minigame Enabled (default ON, toggleable)
  • Admin Mode — visible only if isAdmin; unlocks god + week-skip + stat edits
  Stored in `campaign.mods jsonb`.
```
Each step: animated gradient bg, framer-style transitions via tailwind classes, "majestic" title.

## 5. Year display
- Add `start_year` (int default 2026) + `mods jsonb default '{}'` columns to `campaigns`.
- Display computed year in header: `Week {w}, {start_year + floor((w-1)/52)}`.
- Helper `getCampaignYear(c)`.

## 6. Election minigame
- New `src/components/oval/ElectionMinigame.tsx`.
- Trigger condition: `campaign.mods.election_minigame !== false` AND within last 26 weeks of term (term_length 208) AND not yet played.
- Mini-game: 5 rapid swing-state decisions (debate clip, ad buy, rally pick, gaffe response, October surprise). Each affects 3 swing states (PA, MI, WI, GA, AZ). Result feeds into election outcome.
- New `electionMinigame` button surfaces on Oval when eligible.

## 7. UI polish — Cabinet / Opinions / Events
- `CabinetDialog`: card grid with avatar gradient rings, status pills, hover lift, animated empty states. Group by Cabinet / Staff / Replacements.
- `ActiveEvents`: pulsing severity dot, gradient border by severity, count-up animation, "Respond" CTA accent.
- Public Opinion (StatsDialog approval block + voter bloc reactions): new "Opinions" card with animated bars, sparkline, demographic chips.

## 8. Campaigns screen redesign
- Bigger animated gradient hero title ("Choose Your Path to Power") with shimmer + sparkles + ornament rule.
- New ambient bg: layered radial gradients, dot-grid, slow drifting orbs.
- Path cards: tall hero cards with gradient border, hover tilt, country flag wash.

## Technical Section
- Migration adds: `campaigns.start_year int`, `campaigns.mods jsonb`, table `premium_users`, fns `is_premium`, `admin_grant_premium`, `admin_revoke_premium`. Updates `try_consume_week_advance` (15 cap when premium).
- Files new: `src/hooks/useIsPremium.ts`, `src/pages/CreatePotus.tsx`, `src/components/oval/ElectionMinigame.tsx`, `src/lib/eras.ts` (preset POTUSes + era worldActor seeds).
- Files edited: `src/pages/Oval.tsx`, `src/pages/Campaigns.tsx`, `src/components/oval/CabinetDialog.tsx`, `src/components/oval/ActiveEvents.tsx`, `src/components/oval/StatsDialog.tsx`, `src/components/PremiumLockDialog.tsx` (route Admin gift hint), `src/components/AdminPanel.tsx` (gift premium button), `supabase/functions/potus-ai/index.ts` (premium model switch + minigame action).
- Era seeding: when `start_year` is historical, on first advance edge function seeds `world_actors` & leaders for that era (Brezhnev '63, Gorbachev '91, etc.).

## Questions before I build
1. **Election minigame trigger** — last 26 weeks of a 208-week term sound right (4-year US term)? UK uses different cycle — should I skip minigame for UK?
2. **Preset real POTUSes** — keep my 7 above, or do you want more/fewer? (Bush Sr, Carter, Nixon, LBJ, Eisenhower available)
3. **God Mode UX** — a "Cheat Console" button in Oval header when mod enabled, letting you set approval/economy/military sliders directly. Sound good?
4. **Premium price stays $5.99/mo** and "Go Premium" still toasts "coming soon" since Stripe isn't enabled yet — or should I enable Stripe payments now?
