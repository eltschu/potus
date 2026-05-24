## Scope

Five linked changes across the cabinet/staff system, inbox, and weekly AI:

### 1. Cabinet Group Chat
- New "Open Group Chat" button on the Cabinet & Staff dialog header.
- Group chat panel shows full transcript stored in `chat_messages` with `scope = 'cabinet_gc'` (no `cabinet_member_id`).
- New edge action `cabinet_gc_chat`: takes user message → picks 1–3 most relevant cabinet members based on the topic (VP, SecState, SecDef, etc.) → each replies in character, persisted as separate rows with `sender_name`/`sender_role`/`cabinet_member_id`.
- Members in the GC see the prior group transcript + their private chat history + their inbox messages + their `last_actions` so they remember context.

### 2. Cross-context AI memory
`cabinet_chat` and `cabinet_gc_chat` prompts will additionally include:
- Recent inbox messages to/from that member (last 10).
- Recent group-chat snippets involving them.
- Their `last_actions` (already included).

### 3. Inbox ↔ message feed unification
- Every new `inbox_messages` row is also mirrored into `chat_messages` with `scope = 'inbox'` and the matching `cabinet_member_id` when the sender is a cabinet member.
- In a member's private chat view, inbox-scoped messages render inline as system-styled bubbles, threaded by time with regular chat.
- Inbox dialog keeps the unread highlight (already present) but adds an "in feed too" hint.

### 4. UN Ambassador becomes a real staff member
- `seed_cabinet` will create a `cabinet_members` row for `UN Ambassador` (category `wh_staff`, `appointable = true`) populated from `campaigns.un_ambassador`, and keep the JSON snapshot in sync.
- Result: UN Ambassador shows up in the WH Staff tab with full profile (backstory, approval bar, recent actions, tweets, Chat & influence, Replace/Sack).
- Their weekly actions can move `foreign_relations` (existing `stat_impact` channel expanded with a `foreign_relations: {country: delta}` key handled server-side).

### 5. Staff mistakes / amateurishness
- Each cabinet/staff member gets an implicit `competence` score from `approval` (cabinet) or `effectiveness` (campaign staff). Lower = more mistake-prone.
- `advance_week` staff_actions prompt is updated:
  - "AT LEAST one staff member with competence < 55 should make a questionable/amateur move this week. Higher competence = mostly competent."
  - Adds optional `mistake` object: `{ kind: 'gaffe'|'leak'|'insult'|'overreach'|'scandal', severity: 1-3, target_country?, voter_bloc?, target_member_id?, x_backlash?: boolean, agenda_disruption?: boolean }`.
- Server applies effects: presidential approval hit, voter bloc / state approval shift, optional negative tweet storm row in `tweets`, foreign relations drop for `target_country` (UN Ambassador / SecState gaffes), `weekly_agenda` disruption flag, target member approval hit if interfering with another.

### 6. Technical notes
- DB migration: extend `chat_messages.scope` usage (no schema change required — column already exists). No new tables needed.
- Edge function: new handlers `cabinet_gc_chat`, helper `loadMemberMemory`, hook for mirroring inbox rows, extend staff_actions schema + post-processing for `mistake` and `foreign_relations` deltas.
- UI: `CabinetDialog` gets GC button + GC view; private chat view merges inbox-scoped rows; UN ambassador appears automatically because it's now a `cabinet_members` row.

### Out of scope (call out if needed later)
- Real-time push of GC messages (load on open + after send is enough for now).
- A separate UI to author voter-bloc mitigation responses to staff mistakes (mistakes show up as tweets / inbox messages / stat hits only).
