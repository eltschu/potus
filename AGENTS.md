# UI layout rules
- Shared dialogs own viewport bounds; flex dialogs scroll their content panels while simple dialogs scroll as a whole, preventing competing scroll areas.
- Career headers place identity and status on separate rows on narrow screens so player names remain visible.
- Tooltips render in a viewport-bounded portal so contextual hints cannot widen scrollable dialogs.
- Cabinet portfolios use contextual work orders and persisted memoranda instead of client-scored games, so authority and consequences remain tied to the career.
- Cabinet work is submitted through an owner-scoped row-locked RPC with one order per type per week; this prevents duplicate rewards and partial saves.
- Presidential review endorses planning only, never implicitly executes military orders or legislation; the weekly recap reads the departmental record.