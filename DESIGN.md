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
- **Display:** Jost 500-600 (open licence, Google Fonts): app title, month names, balances, panel and modal titles, in sentence case. Replaced Typo Grotesk, whose file was a personal-use demo.
- **Body:** Bricolage Grotesque for everything else, including buttons and numbers (`tabular-nums` where figures line up).
- **Smallest size:** 11px, and only for calendar chips and timestamps. Text is slate-600 or darker on light backgrounds.
- **Loading:** Google Fonts, one request in `index.html`.
- **Scale:** Fixed rem, not fluid. Tight 1.125-1.2 ratio.
  - Display: 12-16px (Typo Grotesk, nav/buttons, uppercase), 16-18px (H1)
  - H2: 14px (Typo Grotesk, month headers)
  - Body: 14px (Bricolage Grotesque)
  - Data: 10-14px (Google Sans Code, tabular numerals)
  - Small/timestamp: 10-11px (Bricolage Grotesque)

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
- **Leave type colors:** defined once in `LEAVE_TYPES`, drawn only through `typeStyle()` / `TypeChip`. Time off is solid, working shifts are outlined, waiting for approval is dashed. Each type has its own hue as a soft fill with dark ink (all 7:1 or better), plus a stronger `dot` tone for small marks: AL blue, PH apricot, CCL rose, PL teal, SPL lime, RO grey, OFF sage, BL pale gold.
- **Semantic:** success #16A34A, warning #D97706, error #DC2626, info #2563EB
- **Dark mode:** Deliberately deferred, not an oversight (revisited 2026-07-22 during a Rams-audit refine pass). Two reasons: (1) this app runs on in-store tablets typically at fixed full brightness, so OS-level dark mode has limited real value for the primary use case; (2) Tailwind's default `media` strategy would apply `dark:` styles instantly and app-wide the moment any exist, for any visitor whose OS is already in dark mode — a partial pass (e.g. just the calendar) would ship a broken mix of dark calendar + bright-white modals to those users immediately. Building it properly means a full-app pass in one go (every modal, panel, form, and button), not an incremental one. If picked up later: either do the full pass, or gate it behind `darkMode: 'class'` in `tailwind.config.js` so nothing changes for real users until an explicit toggle exists. Strategy sketch if built: flip to bright green on near-black with green-tinted surfaces.

## Spacing
- **Base unit:** 4px
- **Density:** Compact — retail tools need information density over breathing room
- **Scale:** 2xs(2) xs(4) sm(8) md(16) lg(24) xl(32) 2xl(48) 3xl(64)

## Layout
- **Approach:** Grid-disciplined
- **Grid:** 7-column calendar grid (the hero), 2-month side-by-side on desktop, single swipeable on mobile
- **Max content width:** 1280px (max-w-7xl), so day cells fit a type code and a name
- **Border radius:** 5px (`rounded-sm`) on buttons, inputs, cards and modals, 3px on calendar names, 9999px on pills. Was 2px until 2026-12-26.

## Motion
- **Approach:** Minimal-functional
- **Easing:** ease-out for transitions
- **Duration:** 150-250ms for state changes. No entrance animations, no choreography.
- **Principle:** "Quiet until needed" — hover states and focus rings are the only motion day-to-day.

## Components
Rectangular surfaces use `rounded-sm` (5px); only pills/tags are fully rounded.
- **Buttons:** `.btn` classes in `index.css`: primary, secondary, danger, alert, link. Sentence case, 44px, or 36px (`btn-sm`) inside rows.
- **Inputs:** Bricolage Grotesque 14px, 1px border, 5px radius, hunter focus ring (#589D6F, in index.css).
- **Cards/Panels:** White surface, 1px slate border, 5px radius, subtle `shadow-sm` only.
- **Chips:** see leave type colors.
- **Modals:** Fixed overlay, white surface, 5px radius, plain `bg-black/40` scrim (no backdrop blur), Esc + backdrop-click to close.
- **Toast:** Slate-800 bg, white text, 5px radius, fixed bottom-center. 3s auto-dismiss, or 5s with an inline Undo action for reversible bulk/destructive commits.
- **Calendar label markers:** PH labels use the brand gold accent (#E8B14D); event labels use a vivid violet (#7C3AED) — deliberately not part of the green/gold family so a day-level marker never reads as just another leave chip. Distinct from leave-type chips.
- **Icons:** `@phosphor-icons/react` for standard actions (Plus, X, Lock, Trash, etc.), plus a handful of hand-inlined SVGs in `App.jsx` for icons the installed package doesn't cover in the needed variant: the header logo (`BeachCalendarLogo`), Calendar nav (`CalendarDuotoneIcon`), Manager nav (`TelegramLogoIcon`), and the Leave Balance Summary warning (`CloudWarningIcon`). Inlined icons match the package's `size`/`className` prop API so they drop into existing call sites unchanged.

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
| 2026-07-1x | Typography iterated again: Lemon Milk -> Familjen Grotesk+Public Sans -> Typo Grotesk Bold+Tenor Sans -> Typo Grotesk Bold+Bricolage Grotesque, plus Google Sans Code added as a dedicated monospace for numeric data (balances, day-capacity counts). Nav/action buttons uppercased and shrunk to 40px height (below the 44px touch-target guideline set 07-08 — a deliberate density trade-off, not an oversight). | Iterative taste pass landing on the current pairing; monospace numerals read more precise for balance/capacity data than the body face. |
| 2026-07-18 | Icon set overhaul: favicon and header logo replaced twice (calendar glyph -> rocket -> hand-built beach-calendar icon matching a reference image), Calendar/Manager nav icons and Leave Balance Summary warning icon swapped to a user-supplied Phosphor variant set. Four icons not in the installed package are inlined as local components (`BeachCalendarLogo`, `CalendarDuotoneIcon`, `TelegramLogoIcon`, `CloudWarningIcon`). Removed orphaned `public/icons.svg` (an unused Bluesky icon sprite, unrelated to this app). | User-directed brand refresh toward a beach/leave visual motif. |
| 2026-08-08 | Reverted the 07-1x touch-target trade-off: all `min-h-[40px]` nav/action buttons (Calendar/Manager nav, Prev/Next/Today, Request Leave, Add Member, Add Label, Lock Date Range) bumped to `min-h-[44px]`, matching the Manager tab pills and Log Out that were already there. | These are the buttons staff tap all day standing at a counter (per PRODUCT.md's use case) — the density trade-off was landing on exactly the wrong controls. Header/panel padding had room to absorb the extra 4px without layout changes. |
| 2026-12-10 | Added GPL (Govt-Paid Parental Leave) leave type, colour #3A7A86 (muted teal, white ink 4.9:1). Shown only to members given a GPL entitlement; pill in the balance summary turns red when the member needs >6 GPL days/month to clear before the window closes. | Rao has 28 GPL days to clear Jan-May 2027; keeping it separate from CCL stops it polluting the CCL count and calendar-year reset. Teal sits apart from the existing blue/indigo/plum chips. |
| 2026-12-23 | Added a Rules button to the header nav opening the Leave Rule Book (`src/RuleBook.jsx`): grouped name/explanation rows, live numbers from settings. Also linked from the request form. | Staff needed one place to look rules up; reading numbers from settings stops the book drifting from what the app enforces. |
| 2026-12-23 | Design refresh: distinct soft leave colours with the type code on the chip, 11px minimum text, one button family, Jost replaces Typo Grotesk, phone calendar first and edge to edge, Team as expandable rows, balance warnings only when behind an even pace. Balances are shown only to their owner and the manager. | Review found AL/PH indistinguishable, 10px faint text, a balance list that broke on phones and warned about everyone, and an unlicensed font. |
| 2026-12-23 | Manager tools: amber override box with a required reason, Needs attention list between approvals and the report, Leaving form and "who have left" list in Team. | One pattern for exceptions: say what rule breaks, ask why, keep the answer. Leavers keep their records instead of being deleted. |
| 2026-12-24 | GPL split into PL (teal) and SPL (lime #DDE5AE). Weekday OFF picker in the request form for leave of 7 days or more. | Rao has 20 days PL and 10 weeks SPL to use by 6 May 2027; setting 14 weeks day by day was unworkable. |
| 2026-12-25 | Final roster upload in Manager > Approvals: names, changes, things to check, AL totals and balances after, then one confirm button. Leave recorded only from a roster (NPL, TR) shares one neutral sand chip. | Requests and the final roster differ, so the manager needs to see each difference before balances move. One colour keeps rare types from competing with the ones staff book. |
| 2026-12-26 | Month end tab (report and final roster) split out of Approvals; Log out joins the phone tab grid. Needs attention grouped by person. PL and SPL drawn as a ribbon along the bottom of calendar days, named at the start of each week. Report reminder clears once exported or marked as done. | Critique: Approvals had four jobs on one page, the overdue notice never cleared, and one person on 14 weeks of leave took a line on every day and made full days look over the limit. |
| 2026-12-26 | Request form: every day of the leave listed in full (first 14, then "Show all"), no scrolling box inside the form. Submit, the OFF count and any error stay in a bar at the bottom. | A 10-day request showed four days at a time and hid Submit and its errors below the fold. |
| 2026-12-26 | Softer, planner-like look: month names large and in sentence case on white, places taken as dots instead of "2/3", a coloured edge instead of a box round each name, a top band instead of a full outline for PH and event days, green-tinted neutrals, 5px corners, gold underline for the current page. Back-to-back leave shows as one entry in the personal card. Colour key folds away on phones. "Approve all" is secondary and Delete has no box. | User asked for a more beautiful app. The boxes, outlines, capitals and near-black bars were competing with the names, which are what people come to read. |
| 2026-12-26 | Second pass on the screens behind the calendar. Lists use hairlines, not a box per row: Requests is grouped by date, the day view and approvals are single rows. Text actions (`btn-quiet`, `btn-danger`) inside rows. One `.field` style for every input, 44px, 16px text on phones. Settings as label, explanation, control. Login is a small card. | Boxes inside boxes made every row compete. Under 16px, iPhones zoom the page when a field is tapped. |
