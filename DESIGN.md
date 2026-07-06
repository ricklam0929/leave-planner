# Design System — Team Leave Planner

## Product Context
- **What this is:** A focused team leave planner for small retail businesses
- **Who it's for:** Store managers (admin) and staff (5-15 people), used on desktop/tablet in-store
- **Space/industry:** Retail workforce scheduling (peers: Deputy, When I Work, Planday)
- **Project type:** Web app (product register)
- **Memorable thing:** Built for the store floor, not the HR department

## Aesthetic Direction
- **Direction:** Industrial/Utilitarian
- **Decoration level:** Minimal — typography and color do all the work
- **Mood:** Dense, functional, no-nonsense. The calendar grid IS the design. Feels like a shift board, not a SaaS dashboard.
- **Anti-references:** BambooHR/Workday (enterprise bloat), Notion-adjacent tools (pastel/playful)

## Typography
- **Display/Hero:** Bebas Neue — condensed, industrial signage feel. Used for headers, nav tabs, buttons.
- **Body:** Montserrat — geometric sans, clear at small sizes. Used for labels, descriptions, form inputs.
- **UI/Labels:** Montserrat 600 weight
- **Data/Tables:** Montserrat (tabular figures) — slot counters, balances, timestamps. (Geist Mono was specced originally but never shipped; the app uses Montserrat throughout for body + data.)
- **Loading:** Google Fonts (`Bebas Neue`, `Montserrat:wght@400;500;600;700`)
- **Scale:** Fixed rem, not fluid. Tight 1.125-1.2 ratio.
  - Display: 40-56px (Bebas Neue)
  - H2: 24-28px (Bebas Neue)
  - Body: 14px (Montserrat)
  - Label: 12px 600wt uppercase (Montserrat)
  - Small/timestamp: 10-11px (Montserrat)

## Color
- **Approach:** Restrained — hunter green primary for authority, neutrals with green tint
- **Primary Dark:** #2D4F33 (hunter-700)
- **Primary:** #355E3B (hunter-600) — header, primary buttons, active tabs
- **Primary Light:** #3E7045 (hunter-500) — hover states
- **Accent:** #B8860B (dark goldenrod) — secondary actions, export buttons
- **Background:** #F0F7F1 (hunter-50) — subtle green-tinted off-white
- **Surface:** #FFFFFF — cards, modals, panels
- **Ink:** #1A2E1D (hunter-900) — primary text
- **Ink Muted:** #5A6B5E — secondary text, labels
- **Ink Faint:** #8A9A8E — timestamps, placeholders
- **Border:** #D4DDD6 — card borders, dividers
- **Leave type colors — muted "ink" register, cohesive with the brand:** all 8 pulled into the same low-chroma, deep-toned family instead of mixing vivid signal colors (old #006af2 blue, #FE6F61 coral) next to muted ones. None sit on the brand's own hunter hue, so a leave-type chip never reads as UI chrome. Every pair verified ≥4.5:1 contrast.
  - Shift A: #3B5257 (muted slate-teal) — white text (Shift B was retired)
  - Shift C: #6B5A42 (muted umber) — white text
  - OFF (Day Off): #B7C9BE (pale muted sage) — dark text (#1F2E27)
  - AL (Annual Leave): #3D6B85 (muted steel blue) — white text
  - PH (Public Holiday): #5C6A3F (muted olive) — white text
  - BL (Birthday Leave): #B68A3D (muted gold) — dark text (#241A06)
  - CCL (Child Care Leave): #8C5F76 (muted plum) — white text
  - RO (Time in-lieu Off): #A24B3D (muted terracotta) — white text
- **Semantic:** success #16A34A, warning #D97706, error #DC2626, info #2563EB
- **Dark mode:** Not currently implemented. Strategy: flip to bright green on near-black with green-tinted surfaces.

## Spacing
- **Base unit:** 4px
- **Density:** Compact — retail tools need information density over breathing room
- **Scale:** 2xs(2) xs(4) sm(8) md(16) lg(24) xl(32) 2xl(48) 3xl(64)

## Layout
- **Approach:** Grid-disciplined
- **Grid:** 7-column calendar grid (the hero), 2-month side-by-side on desktop, single swipeable on mobile
- **Max content width:** 1152px (max-w-6xl)
- **Border radius:** 2px on all rectangular elements (buttons, inputs, cards, modals, panels). 9999px on pills/tags only. Sharp corners are a deliberate choice — instrument panel, not SaaS dashboard. Inspired by Customer.io's 2px-radius-law.

## Motion
- **Approach:** Minimal-functional
- **Easing:** ease-out for transitions
- **Duration:** 150-250ms for state changes. No entrance animations, no choreography.
- **Principle:** "Quiet until needed" — hover states and focus rings are the only motion day-to-day.

## Components
All rectangular surfaces follow the 2px-radius law (`rounded-sm`); only pills/tags are fully rounded.
- **Buttons:** Bebas Neue display font, letter-spacing 0.06em. Primary (hunter-700 bg), secondary (border only), danger (red border), ghost (text only). 2px radius.
- **Inputs:** Montserrat 14px, 1px border, 2px radius, hunter focus ring (#4E9A58, in index.css).
- **Cards/Panels:** White surface, 1px slate border, 2px radius, subtle `shadow-sm` only.
- **Chips:** Leave type color bg, white text, pill radius, 10-11px Montserrat bold.
- **Modals:** Fixed overlay, white surface, 2px radius, plain `bg-black/40` scrim (no backdrop blur), Esc + backdrop-click to close.
- **Toast:** Slate-800 bg, white text, 2px radius, fixed bottom-center. 3s auto-dismiss, or 5s with an inline Undo action for reversible bulk/destructive commits.
- **Calendar label markers:** PH labels use the goldenrod accent (#B8860B); event labels use #4F7396. Distinct from leave-type chips.

## Design Principles
1. **The calendar is the hero.** All other UI serves the 2-month grid.
2. **Density with clarity.** Legible at-a-glance over whitespace for its own sake.
3. **Manager confidence.** Authoritative, controlled, not playful.
4. **Quiet until needed.** Chrome stays recessed until engaged.
5. **One action per screen moment.** Modals surface exactly what's needed, then disappear.

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-06-28 | Hunter green (#355E3B) primary | Feels grounded, like a store noticeboard. Differentiates from blue/indigo competitors (Deputy, Planday). |
| 2026-06-28 | Bebas Neue + Montserrat pairing | Condensed display + geometric body creates industrial signage feel. Already shipped and working. |
| 2026-06-28 | Compact 4px spacing, no decorative motion | Retail tools need density. Users are on their feet, not browsing. |
| 2026-06-28 | Restrained color strategy | Color is information (leave types), never decoration. One accent (hunter green) for authority. |
