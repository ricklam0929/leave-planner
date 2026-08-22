# Animation & Design Plans

| # | Title | Severity | Status |
| --- | --- | --- | --- |
| 01 | Refine Team Leave Planner (Dieter Rams audit) | — | Pre-existing design-audit plan, not tracked by `improve-animations` |
| 02 | [Add exit animation to DayModal, RequestModal, WhoAmIModal, PasscodeModal, EditRequestModal](02-modal-exit-animation.md) | MEDIUM | TODO |

## Execution order

Plan 02 is standalone — no dependency on plan 01. Run it with `improve-animations execute plans/02-modal-exit-animation.md` (or hand `plans/02-modal-exit-animation.md` to any agent) once ready.

## Notes

- Plan 02 came out of a `find-animation-opportunities` sweep of `src/App.jsx` — the highest-leverage finding was that all five modals animate in on mount but vanish instantly on close, unlike the toast (`src/App.jsx:236-248`) which already has a working animated-exit pattern the plan reuses verbatim.
- Four other opportunities were surfaced in that sweep but not yet turned into plans: animating `TeamPanel`'s member-removal row collapse (reuse `ReportsPanel`'s existing `removeWithAnim`), fading in three error banners that currently snap in (`PasscodeModal`, Manager login, `LockedDatesPanel`), animating `RequestModal`'s step 1→2 transition, and matching the desktop month-grid's instant Prev/Next swap to the mobile view's existing fade. Ask for plans on any of these if they become worth doing.
