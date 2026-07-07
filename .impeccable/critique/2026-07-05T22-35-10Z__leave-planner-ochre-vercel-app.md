---
target: "https://leave-planner-ochre.vercel.app"
total_score: 33
p0_count: 1
p1_count: 2
timestamp: 2026-07-05T22-35-10Z
slug: leave-planner-ochre-vercel-app
---
# Critique — Team Leave Planner (live: https://leave-planner-ochre.vercel.app)

Review basis: Assessment A (design-director review, source + live browser; approve/reject/undo verified from source as instructed not to mutate the shared backend) + Assessment B (deterministic detector on `src`, exit 0, zero findings). Post perf/undo/identity-search + saveTable race-fix pass (commit 27cbbf7).

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 4 | Pending/approved/rejected, slot counters, lock icons, due-date banner all live and legible |
| 2 | Match System / Real World | 3 | Strong ("2/2 full", "Already off"), but per-day rows show ISO 2026-11-08 while header says "Sun, 8 November" |
| 3 | User Control and Freedom | 4 | 5s Undo on all bulk/destructive commits; Esc + backdrop close; reversible reject |
| 4 | Consistency and Standards | 3 | Two date formats; Manager vs passcode-gated staff paths diverge in the same modal |
| 5 | Error Prevention | 4 | Balance caps, PH monthly cap, keyholder conflict, dupe-date, 5-in-a-week-needs-2-OFF, confirm on Approve All |
| 6 | Recognition Rather Than Recall | 3 | Legend always visible, but truncated name chips ("Lo…"/"Lin…") force recall of who's who |
| 7 | Flexibility and Efficiency | 3 | Apply-to-all bulk type, identity-picker search; no keyboard select-all in approvals queue |
| 8 | Aesthetic and Minimalist Design | 4 | Dense-but-clean; genuinely restrained |
| 9 | Error Recovery | 3 | Errors specific and human; but the reject-reason input is a tiny 36px-wide inline field |
| 10 | Help and Documentation | 2 | No first-run explainer for staff on locks/slots/pending; legend footnote is the only guidance |
| **Total** | | **33/40** | **Good — anti-slop and resilient; ceiling is identity legibility + staff onboarding** |

## Anti-Patterns Verdict

**Clean — "one of the least slop-shaped tools I've reviewed."** Detector: clean (exit 0) for the fourth run straight. LLM: no gradient text, glassmorphism, side-stripes, eyebrows, hero-metrics, ghost-cards, or over-rounding; the 2px-radius law is enforced and it reads as an instrument panel. Color is data, never decoration. Bespoke, not templated. The Manager Login gradient is now flattened.

## What Changed Since Last Run (still 33, but healthier)

The P1 perf jank is gone — the reviewer flagged no freezes this run (memoization + race-safe saveTable landed). User Control rose to 4 (Undo everywhere). The score held flat because deeper issues surfaced that the earlier jank masked: name truncation (now P0) and the staff locked-date dead end.

## Priority Issues

- **[P0] Name truncation destroys at-a-glance identity.** The core job ("who's off?") fails when "Louis" and "Linus" both render as "Lo…" in calendar chips (and worse on mobile). **Fix**: show first name + last initial ("Louis P"), add a `title` tooltip with the full name, prefer 2-line wrap over "…" for the primary name on mobile. **Command**: $impeccable polish

- **[P1] Locked-date dead end for staff.** The highest-intent moment (booking leave) ends in "These dates are locked / contact manager" — no reason, no path. **Fix**: surface the lock reason inline (already in `lockedRanges[].label`) and add a "Request manager override" that files a pending request instead of blocking. **Command**: $impeccable craft

- **[P1] Date format inconsistency.** Per-day request rows show ISO `2026-11-08`; the header shows "Sun, 8 November". Machine grammar in a staff-facing tool. **Fix**: route per-day rows through the same `fmtDate` the header uses. **Command**: $impeccable polish

- **[P2] Manager Request modal has a silent prerequisite.** Balance + validation stay dormant until "Team member" is chosen, with no cue. **Fix**: empty-state hint ("Pick a team member to see balances") or default to last-selected. **Command**: $impeccable clarify

- **[P3] Reject-reason input is a 36px-wide inline field** — invites one-word reasons on a permanent, staff-visible record. **Fix**: widen to a full row/popover with quick-pick reasons ("Coverage", "Blackout period"). **Command**: $impeccable polish

## Cognitive Load

Failures: truncated identity (worst offender — who's off is the whole point); two date grammars in one flow; every leave-type select exposes 8 ungrouped options; manager Request modal's hidden "select member first" prerequisite. Manager tab bar = 6 tabs, at threshold.

## Emotional Journey

Peak: submit → immediately see "Your requests — [You]" with Approved/Pending status (the closure loop is the win). Reassurance: the "Already off (1/2): Karen (AL)" line before approving + Undo on every bulk action — exactly where a manager needs a safety net. Valley: a staffer hitting a locked date gets a dead end with no reason and no "request anyway." End: neutral-positive, suits the utilitarian brand.

## Persona Red Flags

**Alex (manager)**: queue is good (Approve All → confirm → Undo) but no keyboard/select-all; reject-reason field fiddly; "Reports & Alerts" is one of six equal tabs despite being the weekly job.
**Jordan (first-timer)**: no first-run orientation; 8-item leave-type dropdown; cryptic "2/2 full"; possible locked-date wall; the identity picker's "no code yet" state reads ambiguously.
**Casey (mobile)**: FAB overlaps the day-22 cell content; truncated "Lo…" chips defeat the glance; persistent swipe hint eats vertical space.

## Minor Observations

- Manager auth is sessionStorage + plaintext client-side password compare — a padlock over a trivially bypassable gate. Fine for a trust-based shop, but it isn't real security; don't present it as such.
- "Skip for now" on the identity picker leaves a staffer in limbo (no `me`, gated at submit) with no explanation.
- Emoji glyphs (✓ ✎ ⚠) sit slightly off-brand against the restrained Bebas/Montserrat system.
- `+N more` overflow indicator is easy to miss at cell density.

## Questions to Consider

1. If the calendar is the hero, why does *who is off* — the single most important datum — get the least horizontal space (a truncated chip) while slot counters and legends get full text?
2. The manager "login" is a plaintext client-side string check. Is the padlock chrome honest, or theater that makes someone trust it more than they should?
3. You built deep validation (keyholder conflicts, OFF-per-week) but a locked date just says "contact manager." Should the system smart enough to enforce the rules also route the exception, instead of dumping the staffer back to the group chat this app set out to replace?
