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

**Persistence (`src/supabaseClient.js`):** Four flat tables (`leave_members`, `leave_requests`, `leave_labels`, `leave_locked_ranges`, each row shaped `{ id, data }`) plus a single-row `leave_settings` table. `loadTable`/`saveTable` keep an in-memory snapshot per table and diff on every save — only changed rows are upserted and only removed ids are deleted, replacing an earlier delete-all/insert-all approach that 409'd on concurrent writes and could wipe data non-atomically. Saves for a given table are chained through a queue (`saveQueues`) so an Undo or a second device's write can't interleave. All app state is loaded once on mount into React state (`members`, `requests`, `labels`, `lockedRanges`, `settings`); every mutation goes through `updateMembers`/`updateRequests`/`updateLabels`/`updateLockedRanges`/`updateSettings`, which set local state and fire-and-forget `saveTable`/`saveSettings` (failures surface via a toast, not a blocking error).

**Domain model:** A "leave request" is one row per person per date (not a date range) with a `type` from `LEAVE_TYPES` (`A`/`C` = working shifts, `OFF`, `AL`, `PH`, `BL`, `CCL`, `RO`) and a `status` (`pending`/approved/`rejected`). Shift codes (`SHIFT_CODES`) represent presence, not absence, and are excused from keyholder-overlap checks. The calendar shows `NUM_MONTHS` (2) months at once starting from `baseMonth`; `LOCK_DAY` (18th) and `REPORT_DAY` (15th) drive the monthly lock/report cycle via `isMonthLocked`/`buildLockedSet`. Balances (AL/PH/CCL used) are derived on the fly from `requests`, not stored.

**Identity/auth:** No real backend auth. Staff pick "who am I" once (`WhoAmIModal`), stored in `localStorage` (`lp_me`) with an optional numeric passcode per member (`PasscodeModal`). The manager view is gated by a single shared password stored in `settings.managerPassword`, unlocked into `sessionStorage` (`lp_mgr`) — there is no per-user server-side session.

Design direction (typography, color, spacing, component rules) is documented in `DESIGN.md`; product/user/persona context is in `PRODUCT.md`. Both are living docs with dated decision logs — check them before making visual or UX changes, and add an entry when a direction changes.
