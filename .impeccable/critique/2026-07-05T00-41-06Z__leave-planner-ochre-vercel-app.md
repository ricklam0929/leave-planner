---
target: "https://leave-planner-ochre.vercel.app"
total_score: 26
p0_count: 1
p1_count: 2
timestamp: 2026-07-05T00-41-06Z
slug: leave-planner-ochre-vercel-app
---
# Critique — Team Leave Planner (live: https://leave-planner-ochre.vercel.app)

Review basis: Assessment A (design-director review, source + live browser at 1280px/375px incl. FAB flow, passcode gate, manager queue) + Assessment B (deterministic detector on `src`, exit 0, zero findings). Post P0–P3 fix pass (commit 4822ecb).

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Requester never learns a request's outcome unless they re-find the day cell; approval/rejection is silent |
| 2 | Match System / Real World | 3 | Shift codes A/C/OFF inside a "Leave Request" dropdown conflate rostering with leave; "9 days still needed" jargon unexplained |
| 3 | User Control and Freedom | 2 | No Esc-to-close or focus trap on modals; no undo; Approve All fires with zero confirmation while single Reject takes two clicks |
| 4 | Consistency and Standards | 3 | Bebas on some CTAs but not "Submit Request"/"Log Out"; rounded-t-2xl survives on 3 modal headers vs the 2px law |
| 5 | Error Prevention | 3 | Validation suite excellent but Submit-only; nothing prevents submitting as the wrong person |
| 6 | Recognition Rather Than Recall | 2 | Chips still name-only/color-only (deliberate choice; sticky mobile legend mitigates); desktop legend below the fold |
| 7 | Flexibility and Efficiency | 3 | Bulk approve, per-day override, export, swipe; no session persistence, no shortcut from pending-clock to approval queue |
| 8 | Aesthetic and Minimalist Design | 3 | Calendar-as-hero delivered; home stacks 3 legends + 17-row balance dashboard |
| 9 | Error Recovery | 2 | Error copy excellent, but saveTable().catch(console.error) swallows persistence failures after the success toast |
| 10 | Help and Documentation | 2 | LOCK_DAY=18 rule that silently moves the default date is documented only in Settings fine print staff never see |
| **Total** | | **26/40** | **Acceptable, trending up — strong bones, weak feedback loops** |

## Anti-Patterns Verdict

**Not AI-slop.** Detector: clean (exit 0, zero findings). LLM: no gradient text, side-stripes, glass, hero-metrics, card grids; 2px law mostly held. Mild tells remaining: identical lucide-icon+bold-label formula on every panel header; Tailwind default slates instead of the spec'd green-tinted neutrals; Bebas at 13–14px on tab labels where a condensed display face loses its point; rounded-t-2xl leftovers. Verdict: "competent, template-adjacent in places" — the shift-board identity is real.

## What Improved Since Last Run (25 → 26)

- P0 locked-default-date fixed: FAB now opens on the first unlocked month with min set (confirmed live)
- Reject now keeps an audit trail (status: rejected + timestamp, visible in history)
- Passcode moved to submit time; mobile FAB icon-only; sticky labeled mobile legend ("best mobile decision in the app" per review); indigo purged; A/C shifts distinct

## Priority Issues

- **[P0] Anyone can be anyone — first submitter invents the victim's passcode.** The gate fires at Submit, and for a member with no code it silently switches to setup mode. Verified live: selected another member, hit Submit, was offered "Set a 4–8 digit passcode" for their account. A mis-tap or prankster permanently claims a colleague's identity and locks them out. Compounded by silent save failures (success toast can fire for data that never saved). **Fix**: manager-provisioned codes in the Team panel or a per-device "who are you?" picker; surface save failures with retry toast. **Command**: $impeccable harden

- **[P1] No closure loop for the requester.** No post-submit summary, no "my requests" view, no status change notification, no rejection reason field. **Fix**: post-submit confirmation card; reason on Reject; pending-requests strip when a member is selected. **Command**: $impeccable craft

- **[P1] Approve All is the least-guarded, highest-stakes button.** Fires instantly beside Reject Selected; queue rows say "3/2 approved on this day" without naming who. **Fix**: ConfirmButton on Approve All; inline "already off: Karen, Derrick" per queue row. **Command**: $impeccable polish

- **[P2] Monthly Report due-banner is hardcoded to opts[1]** — always says "Report for August 2026: Due in 10 days" even when the dropdown shows another month. Reads as a bug. **Fix**: bind the banner to the selected month. **Command**: $impeccable polish

- **[P2] No session persistence + client-side plaintext password.** Refresh logs the manager out; managerPassword ships to every client in settings. **Fix**: sessionStorage now, server-side gate eventually. **Command**: $impeccable harden

- **[P3] FAB overlaps the desktop grid** (covers Aug 22/23 chips at 1280px); rounded-t-2xl headers; Bebas missing on Submit Request/Log Out; Darrick vs Derrick truncate identically at 375px. **Command**: $impeccable polish

## Cognitive Load

5 of 8 fail: single focus (calendar home = grid + 3 legends + dashboard), chunking (8 types flat, 17-name select, 7 manager targets), one-thing-at-a-time (RequestModal holds 7 concerns), ≤4 options (8-option type dropdowns ×N days), working-memory bridges (color→type mapping; "legend for a legend" footnotes). Passes: grouping, hierarchy (except FAB collision), progressive disclosure (genuinely well staged now).

## Emotional Journey

Staff peak-end still ends flat: passcode challenge → maybe approval warning → 3-second toast, no confirmation summary, no status loop. Rejection is recorded now but still silent and reasonless. Member-delete remains the best high-stakes moment. Friction gradient still inverted: rejecting one request = two clicks; Approve All = one click, no confirm, no undo.

## Persona Red Flags

**Alex (manager)**: retypes password every visit; queue rows force calendar round-trips; report due-banner bug; Approve All adjacency to Reject Selected.
**Jordan (first-timer)**: dropdown implies anyone submits for anyone, then a passcode ambush with no explanation of what the code is for; "A — Shift A" as a leave type makes no sense untrained; 1 Aug default with no copy explaining why July is un-pickable.
**Casey (mobile)**: Darrick/Derrick chips indistinguishable truncated; Prev/Next jumps 2 months while in-month chevrons move 1; "2/2 full" wraps in narrow cells. Sticky legend praised.

## Minor Observations

- DESIGN.md drift: still specs 8/12/16px radii, Shift B, C=#4f6466, Geist Mono (never loaded); code moved on — needs a $impeccable document refresh
- Focus ring #4E9A58 not in the documented palette
- fmtTs still year-less; two truncation regimes (JS slice vs CSS truncate)
- "Reset all PH to 11" magic-number button; leftover fade-gradient box near Log Out

## Questions to Consider

1. Why is there no "who are you?" moment? A per-device member picker would fix the identity hole, personalize balances, kill the passcode ambush, and shrink the 17-option dropdown — one change, four wins.
2. If the calendar is the hero, why does approving happen in a table? Should tapping a day's pending-clock be the approval UI?
3. Why pick dates with two date inputs next to a giant interactive calendar? Tap-to-select on the grid would show locks, fullness, and colleagues at the moment of choosing.
