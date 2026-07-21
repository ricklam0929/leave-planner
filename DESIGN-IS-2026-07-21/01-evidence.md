# Evidence

Gathered directly (single-session audit, no subagent fan-out — auditor already holds full session context on this codebase from extensive prior work). Every finding below is sourced to a command, file:line, or a live-measured value.

## 1. Structural Evidence

- **Interactive elements:** 79 `onClick=` handlers, 27 `<input`, 5 `<select` across `src/App.jsx` (`grep -c`).
- **Nesting / component count:** 43 `^function ` definitions in a single 1823-line file (`src/App.jsx`). Monolith architecture, but internally decomposed into named components (MonthGrid, DayModal, RequestModal, WhoAmIModal, PasscodeModal, TeamPanel, ManagerView, ReportsPanel, LabelsPanel, etc.) rather than one giant render.
- **Repeated-pattern count:** The leave-type badge/pill (tinted background + colored border + dark ink) appears consistently at 8 call sites (calendar chips, legend x2, Your Requests, Manager approvals, request history, day-detail modal) — same affordance, same purpose, verified consistent this session (`grep -c 'borderColor: LEAVE_TYPES'` family).
- **Dead-code count:** 6 eslint `no-unused-vars` findings — `isFull`/`isNearFull` (App.jsx:762-763, assigned never used), `members`/`updateMembers` unused params in `LabelsPanel` (App.jsx:1634), unused `label` var (App.jsx:1646). Plus 3 pre-existing `react-hooks/set-state-in-effect` warnings (App.jsx:327,331,480) unrelated to this app's UI design.
- **Color tokens:** 31 distinct hex values across `src/App.jsx` + `src/index.css` + `tailwind.config.js` (`grep -o '#[0-9A-Fa-f]{6}' | sort -u | wc -l`).

## 2. Visual Evidence (live site: https://leave-planner-ochre.vercel.app)

- **Spacing scale:** 4px base unit, documented and consistently applied per DESIGN.md (`2xs(2) xs(4) sm(8) md(16) lg(24) xl(32) 2xl(48) 3xl(64)`).
- **Type scale:** tight, documented (`10-11px small/timestamp, 12px label, 14px body, 16-20px display`) — not ad hoc.
- **Distinct color count:** 31 (see Structural, above) — includes the 11-stop hunter green ramp, brand gold, and 8 leave-type colors (each load-bearing: color is the primary encoding for leave type across the whole calendar surface).
- **Lowest contrast ratio:** verified this session via computed sRGB luminance — all live text pairs now ≥4.5:1. Two real failures were found and fixed earlier this session: header subtitle (3.64:1 → 5.32:1) and day-capacity text (2.77:1 → 5.91:1).
- **States checklist** (all confirmed present in source):
  - Empty: 11 distinct empty-state messages (`grep -c` across "No team members yet" / "No leave planned" / "No upcoming leave" / etc.)
  - Loading: `CalendarSkeleton` + `SkeletonBlock` components, used before first data load
  - Error: 9 distinct error-surfacing points (`loadError`, `pwError`, "Incorrect password.", "Couldn't save — check your connection and try again.")
  - Success: toast confirmations + "Approved"/"done" badges throughout
  - Focus: global `*:focus-visible` rule + a second input/button-specific rule in `src/index.css`
  - Disabled: 8 `disabled=` bindings on buttons (bulk-approve at zero selection, FAB during modal, etc.)

## 3. Copy & Honesty Evidence

- **Marketing/inflation scan:** zero matches for seamless / powerful / amazing / best-in-class / revolutionary / effortless / magic across all user-facing strings in `src/App.jsx`.
- **Dark-pattern scan:** none found. No forced continuity, no fake scarcity, no confirmshaming — this is an internal tool with no monetization surface at all.
- **Jargon:** "Keyholder" appears in UI copy (App.jsx:867,1013,1052) — genuine retail-domain terminology for the target audience (a staff member who holds store keys, used for schedule-conflict priority), not obscuring tech jargon. Always paired with a `<Key>` icon badge for recognition.
- **Label→behavior mismatch scan:** none found in review — button labels ("Approve", "Reject", "Request Leave", "Log Out") map 1:1 to their actual effect.
- **Tone sample:** "No leave planned for this day.", "Incorrect password.", "Couldn't save — check your connection and try again." — direct, no "Oops!", no exclamation marks in error/status copy.

## 4. Weight & Friction Evidence (live-measured, https://leave-planner-ochre.vercel.app)

- **Initial network transfer:** 275KB across 9 requests (`performance.getEntriesByType('resource')`, live measurement).
- **DOMContentLoaded:** 394ms (live measurement, `performance.getEntriesByType('navigation')`).
- **JS bundle:** 854.85KB uncompressed / 246.79KB gzip (`npx vite build` output). Weight is largely the `xlsx` library (genuine feature: Excel export of monthly reports) plus `@phosphor-icons/react`.
- **Idle-screen animation count:** 0. All 11 animation triggers found in source are interaction-driven (modal open/close, toast enter/exit, button press feedback, hover brightness, badge pulse on value change, approval-row collapse) — none autoplay on a resting screen.
- **Modals/notifications on initial load:** 0 on repeat visits. The "Who are you?" identity picker appears once per device (gated on `localStorage.getItem("lp_me")`), not on every load.

## 5. Accessibility Evidence (meaningful interactive UI — included per skill's optional-deploy rule)

- **Focus-visible:** present globally (`src/index.css`, `*:focus-visible` + a second rule for form controls specifically).
- **Skip-link:** present (`<a href="#main-content">Skip to content</a>`, added this session, verified with correct `sr-only`/`focus:not-sr-only` classes and a matching CSS rule in the compiled stylesheet).
- **ARIA landmarks:** 3 — `<header>`, `<nav aria-label="Main">`, `<main id="main-content">` (added this session; previously all-`<div>`).
- **Keyboard reachability:** every primary action reviewed is a native `<button>` or `<input>` (no custom click-only `<div>` affordances found) — native tab order applies throughout.
- **Dark mode:** NOT implemented. Zero `dark:` Tailwind classes, zero `prefers-color-scheme` queries anywhere in the codebase. DESIGN.md itself states: "Dark mode: Not currently implemented."
- **prefers-reduced-motion:** one global rule present (`src/index.css`), but crude — it forces `animation-duration: 0s !important` / `transition-duration: 0s !important` universally. A more recent, narrower fix (this session) gave modals/overlays/dropdowns a gentler 120ms opacity-only fallback instead of a hard zero, but toast exit, the pending-count badge pulse, and the approval-row collapse were not included in that gentler treatment and still hard-zero under reduced motion.

## Known gaps

- No live user testing / first-time-user observation was run — the "does a first-time user name every control correctly" judgment (principle #4) is inferred from copy clarity and legend visibility, not observed.
- No screen-reader pass (VoiceOver/NVDA) was performed; ARIA landmark presence was verified structurally, not by assistive-tech walkthrough.
- No Lighthouse/PageSpeed run; weight and TTI figures come from `performance.*` APIs on a live warm load, not a cold-cache audit.
