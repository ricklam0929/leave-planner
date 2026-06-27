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
- **Data/Tables:** Geist Mono (tabular-nums) — aligned slot counters, balances, timestamps
- **Loading:** Google Fonts (`Bebas Neue`, `Montserrat:wght@400;500;600;700`, `Geist Mono:wght@400;500`)
- **Scale:** Fixed rem, not fluid. Tight 1.125-1.2 ratio.
  - Display: 40-56px (Bebas Neue)
  - H2: 24-28px (Bebas Neue)
  - Body: 14px (Montserrat)
  - Label: 12px 600wt uppercase (Montserrat)
  - Small/timestamp: 10-11px (Montserrat)
  - Data: 13px (Geist Mono)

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
- **Leave type colors (Customer.io-inspired accent palette):**
  - Shift A: #354d51 (Slate Ink) — cool neutral, white text
  - Shift B: #437278 (Patina Teal) — mid teal, white text
  - Shift C: #4f6466 (Dove) — warm gray, white text
  - OFF (Day Off): #a1c2c6 (Sea Mist) — light teal, dark text (#00262b)
  - AL (Annual Leave): #0a3890 (Cobalt Indigo) — white text
  - PH (Public Holiday): #abffae (Sulfur Glow) — dark text (#00262b)
  - BL (Birthday Leave): #8b3911 (Rust Oxide) — white text
  - CCL (Child Care Leave): #0b363b (Botanical Teal) — white text
  - RO (Time in-lieu Off): #006af2 (Signal Blue) — white text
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
- **Buttons:** Bebas Neue display font, letter-spacing 0.06em. Primary (hunter-600 bg), secondary (border only), danger (red border), ghost (text only).
- **Inputs:** Montserrat 13px, 1px border, 8px radius, hunter-600 focus ring.
- **Cards/Panels:** White surface, 1px slate border, 12px radius, no shadow beyond subtle sm.
- **Chips:** Leave type color bg, white text, pill radius, 10-11px Montserrat bold.
- **Modals:** Fixed overlay, white surface, 16px radius, backdrop blur.
- **Toast:** Slate-800 bg, white text, 8px radius, fixed bottom-center, 3s auto-dismiss.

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
