# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server
- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build
- `npm run lint` — ESLint (flat config in `eslint.config.js`: `js.configs.recommended` + `react-hooks` + `react-refresh`, browser globals, JSX enabled, `dist/` ignored)

Deployed on Vercel (see `.vercel/project.json`, project `leave-planner`). `.vercel-deploy-trigger` is a dummy file whose content edits force a redeploy. Supabase credentials are read from `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` in `.env`.

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore

## Architecture

Vite + React 19, no router, no state library. Almost the entire app — every view, modal, and panel — lives in one file, `src/App.jsx` (~1800 lines); `src/main.jsx` just mounts `<App />`. Component functions for each screen (`CalendarView`, `DayModal`, `RequestModal`, `ManagerView`, `ReportsPanel`, `TeamPanel`, `LabelsPanel`, `LockedDatesPanel`, `SettingsPanel`, etc.) are all defined top-to-bottom in that file rather than split into modules — when working here, `grep -n "^function "` in `App.jsx` is the fastest way to jump to a section.

**Persistence (`src/supabaseClient.js`):** Four flat tables (`leave_members`, `leave_requests`, `leave_labels`, `leave_locked_ranges`, each row shaped `{ id, data }`) plus a single-row `leave_settings` table. `loadTable` reads page by page (Supabase caps a response at 1,000 rows). `saveChanges(table, before, after)` writes only the rows this device changed or removed; unconfirmed changes are kept per table, laid over anything fetched, and retried on the next refresh. In `App.jsx`, `refresh()` runs every minute, when the tab is shown again, and before every booking or edit is checked. **`updateMembers`/`updateRequests`/`updateLabels`/`updateLockedRanges` take a function (`list => newList`), never an array**: passing a list a component rendered earlier would undo other people's changes. If the first load fails the app shows an error screen rather than an empty calendar.

**Leave rules:** Rule checks are plain functions near the top of `App.jsx` (`dayFullError`, `offCapError`, `sevenDayRuleError`, `leaveBalanceError`, …). `rosterProblems` groups the ones a manager may override with a reason (stored as `override: { rules, reason, at }` on the request); balance, public-holiday and double-booking checks are firm for everyone. OFF minimum and maximum are counted over the whole unbroken stretch (`minOffFor`/`maxOffFor`), not per 7-day window; the edit form shows and checks the whole stretch together (`checkEdits`). `rosterIssues` runs the same rules over existing bookings for the Needs attention list. New rules belong in all three. The staff-facing wording lives in `src/RuleBook.jsx`; update it whenever a rule changes.

**Leavers:** a member with `leftOn` (last day, inclusive) in the past is inactive: `isActive()` keeps them out of pickers and Team, while their requests stay for history and reports. Pass all members to anything that looks up names.

**Parental leave:** `PL` and `SPL` replaced `GPL`; old `GPL` rows are read as `PL` (`withParentalTypes`). Per-member totals live in `gplBalance` (PL) and `splBalance`, in working days, with one shared window `gplStart`/`gplEnd`. They, and OFF/PH days joined to them (`parentalRestDays`), don't take a place in the daily limit (`takesPlace(row, allRows)`) but do count as away (`countsAsLeave`).

The OFF minimum and maximum skip those days too (`withoutParental`).

**Public holidays:** what a PH label does is decided by `phKinds(labels)`: `earn`, `none` or `closed` (store shut: no PH day earned or used, no daily limit, keyholder or gap checks). A label's own `ph` field wins; otherwise the first Chinese New Year label of a year is `closed` and a Monday after a Sunday holiday is `none`.

**Final roster upload:** Manager > Month end > Final roster (`RosterPanel`). `src/roster.js` (loaded on demand, `fflate`) reads the store's own roster workbook by finding the row of dates, never by fixed cells. `rosterPlan` compares it with the bookings: leave codes replace what was booked, OFF/shift codes (`ROSTER_WORKING`) only cancel leave that wasn't taken, blanks and unknown codes change nothing, and neither do `ROSTER_IGNORED` codes (SL, HL, CPL, ML, MRL, BT, RO), so AL booked on such a day stays used. `LEAVE_TYPES` marked `rosterOnly` (NPL, TR) can only come from a roster, use no balance and take no daily place. Each upload is kept in `settings.rosters["YYYY-MM"]` with what's needed to undo it, and `rosterIssues` skips rule warnings for those months. A member's name on the roster is saved as `rosterName`.

**Month end:** `MonthEndPanel` holds the monthly report and the roster upload. A month's report counts as done (`reportDone`) once exported or marked (`settings.reports["YYYY-MM"]`) or its final roster is in; until then it is overdue after `REPORT_DAY`.

**Excel report:** `src/report.js`, loaded on demand, using `write-excel-file`.

**Domain model:** A "leave request" is one row per person per date (not a date range) with a `type` from `LEAVE_TYPES` (`A`/`C` = working shifts, `OFF`, `AL`, `PH`, `BL`, `CCL`, `RO`, `PL`, `SPL`) and a `status` (`pending`/approved/`rejected`). Shift codes (`SHIFT_CODES`) represent presence, not absence, and are excused from keyholder-overlap checks. The calendar shows `NUM_MONTHS` (2) months at once starting from `baseMonth`; `LOCK_DAY` (18th) and `REPORT_DAY` (15th) drive the monthly lock/report cycle via `isMonthLocked`/`buildLockedSet`. Balances (AL/PH/CCL used) are derived on the fly from `requests`, not stored.

**Identity/auth:** No real backend auth. Staff pick "who am I" once (`WhoAmIModal`), stored in `localStorage` (`lp_me`) with an numeric passcode per member (`PasscodeModal`); the manager issues a one-time starter code in Team Members and the member then sets their own. The manager view is gated by a single shared password stored in `settings.managerPassword`, unlocked into `sessionStorage` (`lp_mgr`) — there is no per-user server-side session.

Design direction (typography, color, spacing, component rules) is documented in `DESIGN.md`; product/user/persona context is in `PRODUCT.md`. Both are living docs with dated decision logs — check them before making visual or UX changes, and add an entry when a direction changes.
