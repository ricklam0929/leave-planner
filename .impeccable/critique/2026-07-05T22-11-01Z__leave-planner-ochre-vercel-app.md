---
target: "https://leave-planner-ochre.vercel.app"
total_score: 33
p0_count: 0
p1_count: 1
timestamp: 2026-07-05T22-11-01Z
slug: leave-planner-ochre-vercel-app
---
# Critique — Team Leave Planner (live: https://leave-planner-ochre.vercel.app)

Review basis: Assessment A (design-director review, source + live browser incl. identity picker, event labels, manager queue; 375px judged from responsive class structure — automation window wouldn't shrink) + Assessment B (deterministic detector on `src`, exit 0, zero findings). Post identity-picker + event-display pass (commit d1579a1).

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 4 | Pending clocks, slot counters, "Your requests" strip, toasts — genuinely excellent |
| 2 | Match System / Real World | 4 | "Already off (3/2): Linus (AL)…", full PH names, plain-language locks — speaks retail |
| 3 | User Control and Freedom | 3 | Esc + backdrop close everywhere; but no undo after Approve All / delete (only pre-confirm) |
| 4 | Consistency and Standards | 3 | Strong system, but DESIGN.md drifted from code (specs 12px cards/8px inputs/Geist Mono/Shift B — none shipped) |
| 5 | Error Prevention | 4 | Two-step confirms + balance/lock/dupe/keyholder/PH-cap/weekly-OFF checks before commit — best-in-class |
| 6 | Recognition Rather Than Recall | 3 | Legends everywhere; but leave-type codes (RO, CCL) still demand memory in dense cells |
| 7 | Flexibility and Efficiency | 3 | Approve-selected/all, Excel export, bulk apply; no keyboard shortcuts for the weekly grind |
| 8 | Aesthetic and Minimalist Design | 3 | Disciplined, but a calendar cell packs 6+ signals (date, chips, labels, clock, counter, overflow) |
| 9 | Error Recovery | 3 | Inline reject-reason, clear red banners, rejected items self-expire at 30 days; no recovery from accidental approve |
| 10 | Help and Documentation | 3 | Good inline microcopy; no onboarding for what OFF-rules / keyholder-conflict mean |
| **Total** | | **33/40** | **Good — strong bones; ceiling is undo + code-literacy + perf** |

## Anti-Patterns Verdict

**Mostly clean — does not read as AI slop.** Detector: clean (exit 0, zero findings) for the third run straight. LLM: calendar is genuinely the hero, color is information not decoration, 2px radius disciplined, no hero-metrics/eyebrows/ghost-cards/card-grids. Two blemishes: the Manager Login header gradient (the one decorative gradient in the app, contradicts DESIGN.md's "typography and color do all the work"); dashed pending tints and growX bars flirt with dashboard-decoration but stay information-bearing.

## What Improved Since Last Run (26 → 33)

The identity + closure + guard pass moved 5 heuristics up: status 3→4 ("Your requests" strip), match 3→4 ("already off" context + full event names), error prevention 3→4, recovery 2→3 (reject reasons), help 2→3. The P0 identity hole, both P1 closure/Approve-All gaps, and both P2s from the 26/40 report are closed.

## Priority Issues

- **[P1] UI-blocking jank on interaction.** Live INP warnings of 8.6–13.2s on button handlers during the session. The value prop is "manager approves a cycle in <2 min"; multi-second freezes read as a crash. Likely cause: synchronous full-array `saveTable` + full re-render on every mutation (`updateRequests(requests.map(...))` over the entire dataset), plus per-cell `requests.filter(r => r.date === dateStr)` running 42 cells × 2 months on every render. **Fix**: memoize the day-indexed request lookup (group once into a Map by date); confirm saves are async/non-blocking. **Command**: $impeccable optimize

- **[P2] No undo after destructive/bulk commits.** Approve All and delete are irreversible once confirmed; a mis-tapped Approve All silently over-fills a day past slot limits. **Fix**: a 5-second "Undo" in the existing toast (prior state is already in hand). **Command**: $impeccable harden

- **[P2] Identity picker has no search.** First-run "Who are you?" and "Not you?" show the roster in a max-h-72 scroll with no filter — daily friction on a shared 15-person tablet and the very first impression. **Fix**: add an auto-focused name filter input. **Command**: $impeccable polish

- **[P3] DESIGN.md is stale vs shipped code.** Doc specs 12px card / 8px input radius, Geist Mono, and a Shift B that don't exist (all 2px, no mono, A/C only). **Fix**: reconcile DESIGN.md to the 2px reality. **Command**: $impeccable document

- **[P3] Flatten the Manager Login gradient** to solid bg-hunter-900 — the only decorative gradient, contradicts the stated aesthetic. **Command**: $impeccable polish

## Cognitive Load

Main failures: the leave-type select exposes 8 ungrouped options (in the form default, every per-day row, and edit modal) — the single biggest recall tax; the calendar cell carries up to 6 simultaneous signals (over the ~4 comfortable limit). Manager tab bar = 6 tabs, at threshold, acceptable. Otherwise passes: consistent chip vocabulary, progressive disclosure via modals, one primary action per modal.

## Emotional Journey

Peak: the approval queue's "Already off (3/2): Linus (AL), Derrick (AL)…" — a one-glance confidence moment, ending on a toast + cleared badge. Strongest beats: passcode verifies only at commitment (after all validation), Approve All → "Yes, approve all 1", delete naming the blast radius, inline reject reason. Valleys: (1) first-run "Who are you?" is a scroll-and-hunt with no search; (2) picking a locked name hits a passcode wall the user may not have set up; (3) live INP jank of 8.6–13.2s — a real "did it freeze?" valley.

## Persona Red Flags

**Alex (manager)**: the INP freeze on Approve/Approve-All is his nightmare — he'll double-tap thinking it hung; no keyboard flow to tab-approve down the queue.
**Jordan (first-timer)**: the 8-option leave-type select with no idea what RO/CCL mean, then a passcode-setup wall at submit; the searchless "Who are you?" list makes step one a hunt.
**Casey (mobile)**: FAB + swipe + sticky legend all good, but the dense cell with 10px name chips + 10px slot counter is hard to parse one-handed (tap targets not pixel-verified at 375px this session).

## Minor Observations

- Default request date lands on Sat 1 Aug (a weekend) because July is locked — harmless but odd
- Slot counter shows "2/2 full" (red) plus a separate orange "+N" — two overflow signals for one condition
- Rejected requests fade to 70% but still occupy the day modal — correct, but clutters a busy day
- Keyholder key icon (amber) and pending clock compete in the same top-right cell corner

## Questions to Consider

1. If the manager's job is "approve a cycle in under 2 min," why no single "approve all that are within slot limits" action that only surfaces genuine conflicts? Right now even trivially safe items need a decision.
2. Staff are gated behind per-device identity + per-person passcode, but the manager password is one shared string checked in client JS. Is the security model coherent, or ceremony on a tool anyone with the tablet can read?
3. Rich rule enforcement lives in one 1,450-line component with full-array re-renders — it already janks 8+ seconds at 15 staff × 2 months. Is the real product risk design, or an architecture that can't afford the rules you've correctly designed?
