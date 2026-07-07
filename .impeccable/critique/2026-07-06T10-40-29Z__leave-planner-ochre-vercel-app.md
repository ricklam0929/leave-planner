---
target: "https://leave-planner-ochre.vercel.app"
total_score: 33
p0_count: 1
p1_count: 1
timestamp: 2026-07-06T10-40-29Z
slug: leave-planner-ochre-vercel-app
---
# Critique — Team Leave Planner (live: https://leave-planner-ochre.vercel.app)

Review basis: Assessment A (design-director review, live browser + full source, read-only per shared-production caution) + Assessment B (deterministic detector on `src`, exit 0, zero findings — fifth clean run in a row). Post section-tinting + auto-rotating strip + keyholder-overlap-rule + save-layer-rewrite pass.

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 4 | Slot counters, lock icons, pending clocks, toasts all present and immediate |
| 2 | Match System / Real World | 4 | "Keyholder," "slot," AL/PH/CCL codes match retail-floor vocabulary |
| 3 | User Control and Freedom | 3 | Esc/backdrop-click everywhere, but no way to withdraw your own pending request — only the manager can act |
| 4 | Consistency and Standards | 4 | SectionLabel unifies four headers well; button/modal patterns uniform |
| 5 | Error Prevention | 3 | Passcode + confirm-to-delete are good, but the approval-queue banner text is now stale (see P0) |
| 6 | Recognition Rather Than Recall | 3 | Legend always visible; but "Who are you?" needs a memorized passcode on a new device |
| 7 | Flexibility and Efficiency | 3 | Bulk approve/reject exists; no keyboard-only path to jump months |
| 8 | Aesthetic and Minimalist Design | 4 | Genuinely disciplined; density serves the retail-floor brief |
| 9 | Error Recovery | 3 | Reject reasons + Undo toast are solid; wrong passcode gives one generic message, no recovery path |
| 10 | Help and Documentation | 2 | No onboarding beyond the swipe hint; first-timer has zero inline help on AL/PH/CCL/BL/RO |
| **Total** | | **33/40** | **Trend: 24 → 25 → 26 → 33 → 33 → 33 — unchanged; the changes were mostly lateral** |

## Anti-Patterns Verdict

**Not slop — restraint holds up under a second pass.** Detector: clean, fifth straight run (exit 0, zero findings). LLM: no gradient text, glassmorphism, hero-metrics, ghost-cards, or eyebrow kickers; 2px radius discipline held everywhere except pills.

The four-color section tinting — the one place slop-risk was real this round — mostly survives: hunter-50/stone/slate-100/amber-50 are all close-value, low-saturation neutrals, not a rainbow, and it reads as "quiet zoning" because the calendar grid stays pure white as the anchor. The one place it stops feeling deliberate: **amber-50 on Leave Balance Summary has no semantic tie to its content** — the actual warning pills inside render in hunter-green, not amber, so amber reads as "the fourth crayon in the box" rather than a chosen signal. Minor, not disqualifying, but worth a look.

## Why the Score Held Flat

The recent changes were mostly lateral (motion, tinting, one new business rule) rather than heuristic-moving. The strip's pause control nudged User Control up a touch, offset by a new copy inconsistency on Error Prevention (see P0). Net: no regression, no lift — but one real bug and one real design-philosophy tension surfaced.

## Priority Issues

- **[P0] Approval-queue banner copy is now wrong.** The fixed lead-in ("These requests exceed the daily slot limit. Approve to add to calendar or reject to remove.") is shown above the *entire* pending list, but keyholder-conflict pends — which don't exceed any slot limit and can be the only request that day — now share this list. A manager reading the banner before scanning rows will misjudge what she's approving. **Fix**: make the lead-in generic ("These requests need manager approval — see the reason next to each.") and let the already-correct per-row badge carry the specific reason. **Command**: $impeccable clarify

- **[P1] Manager's 6-tab flat nav has no hierarchy.** Reports & Alerts / Team Members / Calendar Labels / Locked Dates / Settings / All Requests sit as equal-weight buttons. The thing a manager needs 90% of the time (pending approvals) is buried inside a label that undersells its urgency. **Fix**: move the pending-count badge onto the tab itself, or promote approvals to their own first tab. **Command**: $impeccable layout

- **[P2] Passcode dead-end has no recovery path for staff.** A staff member who forgets their passcode is stuck — "Change my passcode" only works if you already know the current one, and there's no "ask your manager to reset it" copy. **Fix**: one line of copy pointing to the manager-side reset that already exists. **Command**: $impeccable clarify

- **[P3] Auto-rotating strip risks losing the user's place.** 2.6s rotation with a barely-visible pause icon (13px, slate-400, no label) means a first-timer can lose track of "did my request show" mid-read. **Fix**: slow/skip rotation when there are only 2 pages (rotation is least necessary exactly when most likely to interrupt a short read); or add label text to the pause control on first render. **Command**: $impeccable polish

- **[P3] Mobile name-chip wrapping regression.** Confirmed in a mobile screenshot: "Derrick" and "Kierstine" wrap to two lines inside the 9px chip at 375px width — the opposite of the intended fix (the size reduction was meant to fit more of the name via truncation, not force a wrap). **Fix**: cap wrap to one line with ellipsis fallback at narrow widths, or raise the truncation threshold specifically for narrow viewports. **Command**: $impeccable adapt

## Cognitive Load

Calendar cells pass (6 discrete signals max, acceptable for a shift board). Two real load points: the manager's 6 flat equal-weight tabs (no grouping), and the 8-code leave-type legend shown permanently (including a sticky mobile bar) with no hover/title expansion on the legend chips themselves — full names exist as a `title` attribute on calendar chips already, just missing on the legend.

## Emotional Journey

Peak: the RequestModal step-2 "Confirm & Submit" screen, which cleanly separates keyholder-conflict, slot-limit, and auto-approved dates into three labeled boxes with plain-English explanations — the strongest moment in the app. Valley: the passcode gate's dead end (see P2). New valley this round: the auto-rotating strip can advance mid-read before a user finishes parsing a page, with a pause control that's easy to miss until you've already lost your place once.

## Strengths

1. **The save-layer rewrite is exactly right for a shared-tablet context** — idempotent upsert + per-table serialized diff writes, done with the smallest possible diff (a Map-diff and a promise chain, no new dependency).
2. **The keyholder-overlap approval flow is policy-as-UI done well** — the rule tightened (any 1-day overlap now needs approval) without becoming punitive: it explains itself, offers an approve-on-the-spot path, and is visually distinct via the amber badge.
3. **SectionLabel unification is a legitimately good refactor** — four ad hoc headers became one shared component, and the app now reads as one system.

## Persona Red Flags

**Alex (manager)**: correct default tab, but a "0 pending" week shows no "all caught up" acknowledgment distinct from "haven't checked yet."
**Jordan (first-timer)**: the 8-code legend and AL/PH/CCL/BL distinction land with zero contextual help exactly when picking a type — first submission is guess-and-check for balance-sensitive types, since the PH/CCL cap logic is invisible until a rejection.
**Casey (mobile)**: the P3 chip-wrapping bug above; otherwise FAB placement and one-handed scroll are correctly done.

## Minor Observations

The "Couldn't save" toast never distinguishes transient vs. permanent failure — a manager bulk-approving during a network blip gets the same generic message per attempt · the `warnCount` badge inside the amber-tinted Balance Summary header renders in hunter-green, a small semantic mismatch · the inline `ConfirmButton`/`RejectButton` pattern (no modal) is a good restraint choice worth keeping.

## Questions to Consider

1. If amber-50 carries no semantic warning meaning (actual warnings render hunter-green), what is amber communicating — would leaving that section white score higher on restraint than four tints for symmetry's sake?
2. The keyholder rule change will likely multiply the pending queue for any team with 2+ keyholders scheduling normally. Has anyone modeled pends-per-month at steady state, and whether the "under 2 minutes" approval-cycle promise still holds once every single-day overlap needs a click?
3. Auto-rotation is motion in an app whose own DESIGN.md principle is "quiet until needed, hover/focus are the only motion the UI needs day-to-day" — is a self-initiating 2.6s carousel consistent with that, or the one component now working against its own design system?
