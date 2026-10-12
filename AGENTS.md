# UI layout rules
- Shared dialogs own viewport bounds; flex dialogs scroll their content panels while simple dialogs scroll as a whole, preventing competing scroll areas.
- Career headers place identity and status on separate rows on narrow screens so player names remain visible.
- Tooltips render in a viewport-bounded portal so contextual hints cannot widen scrollable dialogs.