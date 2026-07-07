---
target: "https://leave-planner-ochre.vercel.app"
total_score: 25
p0_count: 1
p1_count: 2
timestamp: 2026-07-04T23-46-28Z
slug: leave-planner-ochre-vercel-app
---
# Critique — Team Leave Planner (live: https://leave-planner-ochre.vercel.app)

Review basis: independent Assessment A (design-director review, source + live browser inspection incl. manager login and 375px mobile) + Assessment B (deterministic detector scan of `src`, exit 0, zero findings).

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 3 | Toasts/timestamps good; save failures only hit console.error — silent data loss possible |
| 2 | Match System / Real World | 3 | Shift-board language fits retail; "slots" jargon unexplained, "RO — Time in-lieu Off" mismatch |
| 3 | User Control and Freedom | 2 | Reject = permanent delete, no undo; Esc doesn't close modals |
| 4 | Consistency and Standards | 3 | 2px radius + hunter held; indigo focus rings/PH markers leak a second accent |
| 5 | Error Prevention | 2 | FAB defaults request date to the 1st of the always-locked current month — happy path starts in an error |
| 6 | Recognition Rather Than Recall | 2 | Chips carry leave type by color alone across 9 hues; legend below the fold, bare dots on mobile |
| 7 | Flexibility and Efficiency | 3 | Bulk approve, Excel export, Enter-to-submit; no keyboard shortcuts, can't approve from day modal |
| 8 | Aesthetic and Minimalist Design | 3 | Disciplined; dense grey footnote strings do work real UI should do |
| 9 | Error Recovery | 2 | Error copy is excellent; recovery from destructive acts impossible (no rejected state/history) |
| 10 | Help and Documentation | 2 | Hints scattered as 12px grey footnotes; no first-timer explanation of the system |
| **Total** | | **25/40** | **Acceptable — significant improvements needed** |

## Anti-Patterns Verdict

**Does not read as AI-made.** LLM assessment: no gradient text, no glassmorphism, no side-stripes, no hero-metrics, no identical card grids, no over-rounding — the hard 2px radius + Bebas Neue + hunter green reads like a store shift board, a real opinionated identity. Two tiny tells: the lone gradient on the Manager Login card header, and emoji (🏖 📅) in the labels panel breaking the industrial voice.

**Deterministic scan**: clean — `detect.mjs --json src` exit 0, zero findings. Detector and LLM agree.

**Browser overlays**: skipped — zero detector findings, nothing to overlay.

## Overall Impression

The visual identity is done — coherent, distinctive, disciplined. What's holding the score at 25/40 is no longer surface polish; it's flow-level design debt: the primary CTA fails by default (locked date), reject erases instead of recording, and the calendar communicates leave type by color alone. The single biggest opportunity: make the happy path actually happy for a first-time staff member.

## What's Working

1. **Coherent, non-generic identity** — Bebas Neue signage + hunter green + hard 2px corners, essentially one stray gradient in ~1300 lines. Passes the AI slop test with room to spare.
2. **Error copy quality** — "Insufficient AL balance: 3 days remaining, 5 requested", "Keyholder conflict with Karen: 2026-07-12". Precise, actionable, humane.
3. **Domain rules encoded in the UI** — slot caps with auto-pending, keyholder overlap detection, PH cap, "days still needed" nudge. Product thinking, not a CRUD skin.

## Priority Issues

- **[P0] FAB default date is always locked.** The Request Leave FAB seeds the form with the 1st of the current month; `isMonthLocked` locks every month ≤ current. Staff fill the whole form and get "These dates are locked: 1 Jul." Confirmed live. **Why**: the primary CTA's happy path fails by default; first-run ends in a scolding. **Fix**: default to `firstOfNextMonthStr()` (helper already exists); ideally also set `min` on the date inputs. **Command**: $impeccable polish

- **[P1] Reject destroys the request.** Reject (single and bulk) filters the request out of existence — no rejected status, no reason, no audit trail; the staff member's chip just vanishes. **Why**: creates real workplace disputes ("I requested that day!"); undermines manager trust in the numbers. **Fix**: `status: "rejected"` kept visible in All Requests / member history, optional rejection note. **Command**: $impeccable polish

- **[P1] Color-only leave coding on calendar chips.** Chips show only the member name; type is carried by background color across 9 near-neighbor hues (A #354d51 vs C #4f6466 barely distinguishable; white on PH ≈2.9:1 fails AA). PRODUCT.md promises "color is never the only signal" — the calendar breaks the product's own commitment. On mobile names truncate to "De…" so chips convey neither who nor what (two Derricks!). **Fix**: append the type code (`Karen · AL`) on desktop; code-over-color on mobile; fix PH contrast. **Command**: $impeccable polish

- **[P2] Mobile FAB occludes the last calendar rows.** At 375px the pill FAB sits on top of week-5/6 chips (confirmed live). **Fix**: bottom padding on mobile month grid or icon-only FAB on small screens. **Command**: $impeccable adapt

- **[P2] Passcode wall interrupts the request flow.** Selecting your name instantly spawns passcode setup before the form is visible; Cancel silently resets the select. **Fix**: verify at Submit time, or explain why before demanding a code. **Command**: $impeccable onboard

- **[P3] Second accent leaking.** Indigo focus rings (#818cf8), indigo PH label (#6366F1), indigo warning dots contradict the one-accent system; DESIGN.md's goldenrod accent never implemented. **Fix**: recolor focus rings hunter; reconcile DESIGN.md. **Command**: $impeccable polish

## Cognitive Load

Failures: single focus (calendar view stacks two month grids + 2 legends + full-team balance summary), chunking (9 leave types flat in every select and the legend), ≤4 options (leave-type selects show 9; manager nav 7 targets), working-memory bridges (chip color → legend; "0/2" → Settings definition). 4 failures = high cognitive load on the calendar surface specifically.

## Emotional Journey

Peak: step-2 "Manager Approval Needed" split preview is genuinely reassuring; member-delete confirm naming the blast radius ("Yes, remove (12 records deleted)") is the best high-stakes moment in the app. Valleys: passcode gate mid-flow before any value; reject silently erasing a request (staff receive no signal); first-run ending in "These dates are locked."

## Persona Red Flags

**Alex (manager, weekly approvals)**: approval queue buried under a tab named "Reports & Alerts"; "Approve All" has no confirmation while Reject gets a two-step confirm (asymmetry is backwards); pending rows show "3/2 approved" with no link to see that day; refresh logs him out (plain React state).

**Jordan (first-timer)**: failure chain FAB → surprise passcode modal → form → "dates are locked"; can fail four times before first success. Nothing says whether a normal holiday is AL or PH. Entire onboarding is one 12px grey string.

**Casey (mobile)**: chips truncate to "De…" (two Derricks indistinguishable); mobile legend is nine bare dots with `title` tooltips that don't exist on touch; FAB covers the bottom week; balance progress bars hidden on mobile while the text that references them stays.

## Minor Observations

- Stray empty white box left of "Log Out" (scroll-fade element when tabs don't overflow)
- DayModal header keeps `rounded-t-2xl` inside the 2px system
- `fmtTs` "05/07 14:32" — no year, DD/MM assumed, "✎" cryptic
- "Reset all PH to 11" — hardcoded migration button living permanently in Team panel
- Per-table load errors swallowed; partially loaded calendar looks authoritative
- DESIGN.md self-contradicts on radii (8px/12px vs 2px law); code follows 2px

## Questions to Consider

1. Who is the calendar for? Staff can't tell what kind of leave a chip is; managers can't act from it. If it's the hero, why can neither persona complete their core job on it?
2. Is "reject" supposed to mean "erase"? The system timestamps edits but keeps no record of the most contentious managerial decision.
3. Why three auth systems (manager password, member passcodes, open viewing) on a shared-counter tablet? The friction lands on the least motivated user at the exact moment requests should be effortless.
