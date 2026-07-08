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
- **Display/Hero:** Lemon Milk — bold geometric display face, used for headers, nav tabs, buttons. Commercial license (Marsnev); self-hosted via `@font-face` in `src/index.css`, files in `/public/fonts`. Falls back to Bebas Neue (still loaded from Google Fonts) if it ever fails to load. Sized and tracked conservatively (`tracking-normal`, one step down from the initial rebrand pass) — Lemon Milk's letterforms aren't condensed like Bebas Neue's, so it reads larger than other display faces at the same size/tracking.
- **Body:** Raleway — elegant geometric sans with distinctive character, clear at small sizes. Used for labels, descriptions, form inputs, data/tables.
- **UI/Labels:** Raleway 600 weight
- **Loading:** Google Fonts (`Raleway:wght@400;500;600;700`) + self-hosted Lemon Milk
- **Scale:** Fixed rem, not fluid. Tight 1.125-1.2 ratio.
  - Display: 16-20px (Lemon Milk, nav/buttons), 18-20px (H1)
  - H2: 14px (Lemon Milk, month headers)
  - Body: 14px (Raleway)
  - Label: 12px 600wt uppercase (Raleway)
  - Small/timestamp: 10-11px (Raleway)

## Color
- **Approach:** Restrained — deep forest green primary for authority, neutrals with green tint, warm gold as the singular non-green accent
- **Primary Dark:** #12301C (hunter-700)
- **Primary:** #183F26 (hunter-600) — header, primary buttons, active tabs
- **Primary Light:** #306F44 (hunter-500) — hover states
- **Accent:** #E8B14D (brand gold) — secondary actions, public-holiday markers
- **Background:** #F7F8F7 (hunter-50) — near-white with a whisper of green tint
- **Surface:** #FFFFFF — cards, modals, panels
- **Ink:** #091A0F (hunter-900) — primary text
- **Ink Muted:** #5A6B5E — secondary text, labels
- **Ink Faint:** #8A9A8E — timestamps, placeholders
- **Border:** #D4DDD6 — card borders, dividers
- **Full hunter scale** (rebuilt in HSL at a consistent ~140° hue, anchored to the brand's three given greens — 600/500/300 are their exact hex, the rest interpolated for a smooth ramp): 50 `#F7F8F7`, 100 `#E8EDEA`, 200 `#C4D4C9`, 300 `#98B5A1`, 400 `#589D6F`, 500 `#306F44`, 600 `#183F26`, 700 `#12301C`, 800 `#0E2516`, 900 `#091A0F`, 950 `#06110A`.
- **Leave type colors — muted "ink" register, rebuilt around the forest-green + gold identity:** all 8 pulled into the same low-chroma, deep-toned family. OFF intentionally reuses the brand's own pale-sage accent (#98B5A1) since "day off" is the most neutral type; every other type sits off the brand hue so a leave-type chip never reads as UI chrome. Every pair verified ≥4.5:1 contrast.
  - Shift A: #2E4A45 (deep teal) — white text (Shift B was retired)
  - Shift C: #6B4E36 (umber) — white text
  - OFF (Day Off): #98B5A1 (brand pale sage) — dark text (#1F2E22)
  - AL (Annual Leave): #31628C (steel blue) — white text
  - PH (Public Holiday): #5F6B3A (moss) — white text
  - BL (Birthday Leave): #B08A3D (muted gold) — dark text (#241A06)
  - CCL (Child Care Leave): #8C5F76 (muted plum) — white text
  - RO (Time in-lieu Off): #A34E3C (terracotta) — white text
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
- **Buttons:** Lemon Milk display font, letter-spacing 0.06em. Primary (hunter-700 bg), secondary (border only), danger (red border), ghost (text only). 2px radius.
- **Inputs:** Raleway 14px, 1px border, 2px radius, hunter focus ring (#589D6F, in index.css).
- **Cards/Panels:** White surface, 1px slate border, 2px radius, subtle `shadow-sm` only.
- **Chips:** Leave type color bg, white text, pill radius, 10-11px Raleway bold.
- **Modals:** Fixed overlay, white surface, 2px radius, plain `bg-black/40` scrim (no backdrop blur), Esc + backdrop-click to close.
- **Toast:** Slate-800 bg, white text, 2px radius, fixed bottom-center. 3s auto-dismiss, or 5s with an inline Undo action for reversible bulk/destructive commits.
- **Calendar label markers:** PH labels use the brand gold accent (#E8B14D); event labels use a vivid violet (#7C3AED) — deliberately not part of the green/gold family so a day-level marker never reads as just another leave chip. Distinct from leave-type chips.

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
| 2026-07-06 | Rebrand: hunter scale rebuilt around #183F26/#306F44/#98B5A1, gold accent #E8B14D added, Bebas Neue -> Lemon Milk, Montserrat -> Instrument Sans | User-directed identity refresh. Deeper forest green + gold reads warmer/more premium than the original slate-leaning green. Lemon Milk needs a commercial license per-seat; self-hosted with a Bebas Neue fallback so the app degrades gracefully until the licensed files are supplied. |
| 2026-07-08 | Fixed 640-1024px calendar dead zone (2-col breakpoint sm->lg), contrast fixes (header subtitle, day-capacity text), 44px nav touch targets, Lemon Milk sized down + detracked (reads large uncondensed vs Bebas Neue), body font Instrument Sans -> Raleway | Post-rebrand critique pass + user feedback that Lemon Milk still read oversized after the first size pass. |
