## Goal

Gate signup behind admin-issued access codes, throttle non-admins to 5 week-advances per 24h (admins can grant more), make `eltschu897@gmail.com` admin, and extend the admin console to manage codes, credits, bans, and game deletion.

## Database changes (one migration)

1. **`access_codes`** table — `code text primary key`, `created_by uuid`, `used_by uuid null`, `used_at timestamptz null`, `created_at`. RLS: admins manage all; anyone can SELECT unused codes (needed to validate pre-signup, leaks only that a code exists).
2. **`week_advance_log`** — `id, user_id, campaign_id, advanced_at`. Used to count advances in last 24h.
3. **`user_credits`** — `user_id pk, extra_week_credits int default 0`. Admins update; users read own.
4. **Functions** (security definer):
   - `validate_access_code(_code)` → boolean (public, pre-signup check)
   - `redeem_access_code(_code)` → boolean (auth required, marks code used by auth.uid())
   - `admin_create_access_code()` → text (admin only, random 10-char code)
   - `admin_grant_weeks(_user_id, _amount)` (admin only)
   - `admin_list_access_codes()` → table (admin only)
   - `can_advance_week(_user_id)` → boolean (admin bypass; else <5 in last 24h OR credits>0; consumes a credit if quota used up)
5. **Seed**: insert `admin` role for `eltschu897@gmail.com` if user exists; otherwise a trigger on `auth.users` insert auto-grants admin to that email.

## Edge function change (`potus-ai`)

In `advanceWeek`: look up campaign's `user_id`, call `can_advance_week(user_id)`. On false, return 429 with `{ error: "Weekly advance limit reached (5/24h). Ask an admin for more." }`. On success, insert into `week_advance_log`. Admin bypass already inside the function.

## Frontend changes

- **`src/pages/Auth.tsx`**: add **Access Code** field on signup; call `validate_access_code` before `signUp`; after signUp success, call `redeem_access_code`. If redeem fails, sign out + error.
- **`src/components/AdminPanel.tsx`**: add tabs **Users** (existing) and **Access Codes**.
  - Users tab: new buttons per row — **+5 weeks** (granular input), **Revoke** (ban shorthand kept).
  - Access Codes tab: **Generate code** button; list with status (unused / used by email / when); copy-to-clipboard.
- **`src/pages/Oval.tsx`** (or wherever advance-week is invoked): surface 429 error toast cleanly.

## Technical details

- Access code format: 10 chars `A-Z0-9`, generated via `substring(md5(random()), 1, 10)`.
- `can_advance_week` runs in a single SQL function: counts `week_advance_log` rows where `user_id = _user_id AND advanced_at > now() - interval '24h'`. If `>=5`, tries `update user_credits set extra_week_credits = extra_week_credits - 1 where user_id = _user_id and extra_week_credits > 0 returning 1`; falls back to `false`.
- Log insert happens after the function returns true (or inside it for atomicity — will inline).
- For `eltschu897@gmail.com` admin seed: migration does `insert into user_roles select id, 'admin' from auth.users where email = 'eltschu897@gmail.com' on conflict do nothing;` and creates a trigger on `auth.users` for future re-creates.

## Out of scope

- "Revoke access" interpreted as ban (same effect: blocks all writes via existing RLS). If you want hard-delete the account, that requires the Supabase admin API in an edge function — say the word and I'll add it.
- Email-confirmation flow untouched (uses current project auth settings).