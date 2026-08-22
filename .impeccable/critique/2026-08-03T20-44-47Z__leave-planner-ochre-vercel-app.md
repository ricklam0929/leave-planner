---
target: "https://leave-planner-ochre.vercel.app"
total_score: 36
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
timestamp: 2026-08-03T20-44-47Z
slug: leave-planner-ochre-vercel-app
---
Method: dual-agent (A: a968d030ad86d06b8 · B: a7528c958f692d577)

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 4 | Slot counters, lock icons, pending clocks, tab badges, toasts all present and immediate. |
| 2 | Match Between System and Real World | 4 | "Keyholder," "slot," "over-plotted" match retail-floor vocabulary. |
| 3 | User Control and Freedom | 3 | Esc/backdrop-click everywhere; still no way for staff to withdraw their own pending request. |
| 4 | Consistency and Standards | 4 | `SectionLabel`/`ConfirmButton`/`RejectButton` patterns reused everywhere; amber is now reserved exclusively for keyholder semantics. |
| 5 | Error Prevention | 4 | Passcode + confirm-to-delete + validation are strong; the stale approval-banner copy from the last audit is fixed. |
| 6 | Recognition Rather Than Recall | 4 | Legend now shows full names inline on both desktop and mobile, not hover-only — fixes the last audit's cognitive-load note. |
| 7 | Flexibility and Efficiency | 3 | Bulk approve/reject exists; still no keyboard-only month navigation. |
| 8 | Aesthetic and Minimalist Design | 4 | Balance Summary now uses hunter-700 instead of the previously-flagged ungrounded amber-50 tint. |
| 9 | Error Recovery | 3 | Reject reasons + Undo toast are solid; save-fail toast still doesn't distinguish transient vs. permanent failure. |
| 10 | Help and Documentation | 3 | Passcode recovery copy now exists; still no inline help on AL/PH/CCL/BL distinctions at the point of choice. |
| **Total** | | **36/40** | **Excellent** — up from 33/40, the first real movement in four runs. |

## Design Specificity Verdict

**LLM assessment**: Authored, not templated. The 2px-radius law, italic-for-numerals convention, amber-reserved-for-keyholder semantics, and copy like "Contact your store manager if you need access" all read as built for one specific retail team. No glassmorphism, gradient text, or hero-metric cards.

**Deterministic scan**: `detect.mjs` exit code 2, one finding — a `gray-on-color` warning on `App.jsx:724`. Verified false positive: the line is a single JSX ternary with three mutually-exclusive class branches (`bg-red-50 text-red-600` / `bg-slate-100 text-slate-500` / bare-border), and the detector's regex engine paired classes from two branches that can never render together. The actual rendered pairs are red-on-red and gray-on-gray — neither is the antipattern this rule targets. This technically breaks the project's "5 consecutive clean detector runs" streak on paper, but not in substance.

**Visual evidence**: Both assessments independently reached the live production app (no login needed for the calendar/staff view) and found it rendering cleanly at desktop and mobile, zero console errors, all Supabase calls succeeding. One assessment went further and measured actual computed contrast ratios — see the new finding below, which the design-only pass didn't catch.

## Overall Impression

Real, substantive progress — 33/40 to 36/40, the first score movement in four consecutive audits. Every specific finding from the last critique was addressed with the exact fix that was prescribed: the approval-banner copy is now generic-lead-in-plus-specific-per-row-badge exactly as suggested, the passcode dead-end has recovery copy, and the amber-50 "fourth crayon" tint on Balance Summary is gone entirely (replaced with hunter-700, with amber now reserved exclusively for keyholder semantics — a real semantic tightening, not just a repaint). The auto-rotating strip flagged as tension with the app's own "quiet until needed" motion principle wasn't just muted — it was rewritten to be fully manual, closing the philosophical gap along with the bug.

Two things temper the score. First, computed contrast measurement (not just eyeballing) found the day-capacity indicator ("1/2", shown in every single calendar cell) at 2.56:1 against white — a real WCAG AA failure on one of the most-seen elements in the app, and one DESIGN.md's own decision log explicitly claims was already fixed on 2026-07-08. Second, the mobile name-chip wrapping bug from the last audit wasn't fixed — it changed shape and got worse: names now break mid-word ("Kierstin"/"e" split across two lines) instead of wrapping cleanly, confirmed independently via both source inspection and live DOM computed styles.

## What's Working

1. **The approval-banner fix is the prescribed fix, implemented precisely** — generic lead-in copy above a list where each row now carries its own specific reason badge (keyholder conflict vs. slot limit), resolving the risk of a manager misjudging what she's approving.
2. **Amber got a semantic promotion, not a coat of paint.** Every remaining amber-tinted element in the app now ties to keyholder concepts specifically — verified live, zero `amber-*` classes remain anywhere in the previously-flagged Balance Summary section.
3. **The autoplay removal closes a philosophical gap, not just a bug.** The rewrite is documented in-line as a deliberate motion-principle decision, and verified live — no `setInterval` anywhere in the file anymore.

## Priority Issues

**[P1] The day-capacity indicator fails WCAG AA contrast, contradicting the project's own decision log.** Measured live: `text-slate-400` (`rgb(148,163,184)`) on white computes to 2.56:1 — well under the 4.5:1 AA floor for 10px text. This is shown in every calendar cell ("1/2", "2/2 full") as one of the app's core at-a-glance signals, directly serving PRODUCT.md's stated "density with clarity" principle. DESIGN.md's 2026-07-08 decision log entry explicitly claims "contrast fixes (header subtitle, day-capacity text)" already shipped — the header-subtitle half of that claim checks out live (5.32:1), the day-capacity half does not.
- **Fix**: Darken the day-capacity text color (e.g. to slate-600/700) until it clears 4.5:1 against its actual background.
- **Suggested command**: `/impeccable audit` (scope: contrast pass across calendar cell text)

**[P2] Mobile name chips break mid-word — not fixed since the last audit, and the failure mode got worse.** Live-verified via DOM inspection: chips use `line-clamp-2 break-words` with a flat 26-character JS truncation threshold, so any name between roughly 7-25 characters that doesn't fit the ~43px cell breaks wherever it runs out of room — no hyphenation, no ellipsis. "Kierstine" renders as "Kierstin"/"e" split across two lines. This is worse than the previously-reported clean word-wrap, and reads as a rendering glitch rather than restraint.
- **Fix**: Switch to single-line `truncate` (the pattern already used correctly elsewhere in the same file) instead of `line-clamp-2 break-words`, or lower the truncation threshold so it engages before the cell's real character capacity.
- **Suggested command**: `/impeccable adapt`

**[P2] Team Members' new Plan/Actual/Remaining balance grid requires horizontal scroll on narrow viewports.** New since the last audit — a 5-column × 2-leave-type grid (`min-w-[380px]` inside `overflow-x-auto`) added as part of the forward-planning feature. Manager-only and desktop-primary per PRODUCT.md, so severity is capped, but it's a new density cost worth naming before it compounds.
- **Fix**: Collapse "Planned ahead" into subordinate text under "Remaining" rather than its own column, or make the horizontal-scroll affordance explicit with a shadow cue.
- **Suggested command**: `/impeccable layout`

**[P2] DESIGN.md's documented PH (Public Holiday) color has drifted from the shipped code.** DESIGN.md states `#5F6B3A` (moss); the live code and rendered pills are actually `#4C4F82` (blue-violet/indigo) — confirmed independently by both source read and live computed style. This project's whole design-doc convention depends on the doc staying current ("living docs... check them before making visual changes"); this specific entry no longer is.
- **Fix**: Update the DESIGN.md swatch to match shipped code, or fix the code if the drift was unintentional.
- **Suggested command**: `/impeccable document`

**[P3] Manager's 6 tabs are still visually flat, though the specific complaint from the last audit is resolved.** "Reports & Alerts" is now "Approvals & Reports" with a live pending-count badge — the urgency-undersold complaint is fixed. What remains is pure visual grouping: no separation between action tabs (Approvals) and configuration tabs (Labels/Locked/Settings).
- **Fix**: Visually separate Approvals from the other 5 tabs (weight or divider).
- **Suggested command**: `/impeccable layout`

**[P3] Save-failure toast still doesn't distinguish transient vs. permanent failure.** Unchanged since the last audit — a manager bulk-approving during a network blip gets the same generic "Couldn't save" message every time.
- **Fix**: Vary copy on repeated failures for the same save.
- **Suggested command**: `/impeccable clarify`

## Persona Red Flags

**Alex (manager)**: The core complaint from the last audit — approval urgency buried in a generic tab — is fixed (badge + rename). New friction: the Team Members balance grid needs horizontal scrolling to read all four numbers per leave type on anything narrower than ~500px, working against "manager confidence" on a tablet in portrait.

**Jordan (first-timer, staff)**: Two real wins — the passcode dead-end now has recovery copy, and the leave-type legend shows full names inline instead of requiring hover discovery. The RequestModal's step-2 confirmation screen remains the strongest single moment in the app.

**Casey (mobile)**: The mid-word chip break is a real, currently-live defect she'll see on any day with a medium-length name in it — the one thing in this audit that reads as broken rather than restrained. Everything else at mobile width (FAB placement, swipe nav, thumb-zone buttons, no horizontal overflow) holds up.

## Minor Observations

- The legend's full-name text measures 4.02:1 against its translucent tint background — just under the 4.5:1 AA floor, worth a look alongside the day-capacity fix above since it's the same category of issue.
- `LogPanel`'s "All Requests" table sorts by leave date descending, but its caption reads "most recent requested date first" — ambiguous, could be misread as sorted by submission time rather than the leave day itself.
- `ReportsPanel`'s pending-approvals list has no explicit sort, inconsistent with the newest-first pattern now established in `LogPanel`.
- The reduced-motion pass is real and consistent across the toast, approval-row-collapse, and swipe transitions, not bolted onto just one component.
- Skip-link and `#main-content` landmark confirmed present and functioning live.

## Questions to Consider

1. The day-capacity contrast failure directly contradicts a decision log entry claiming it was already fixed — worth a quick audit of whether other "already fixed" log entries have quietly drifted the same way?
2. The mobile chip-wrapping bug has now survived two full audit cycles in two different broken forms — is `truncate` (already used correctly elsewhere in the file) simply the right answer here, or is there a reason chips specifically need `line-clamp-2`?
3. The Team Members balance grid is new, manager-only, desktop-primary — is mobile support for it actually a requirement, or is horizontal scroll an acceptable trade-off for a screen nobody's expected to use one-handed?
