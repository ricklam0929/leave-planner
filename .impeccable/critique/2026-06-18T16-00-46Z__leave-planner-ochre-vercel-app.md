---
target: leave-planner-ochre.vercel.app
total_score: 24
p0_count: 0
p1_count: 1
timestamp: 2026-06-18T16-00-46Z
slug: leave-planner-ochre-vercel-app
---
## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|-----------|-------|-----------|
| 1 | Visibility of System Status | 2 | No confirmation when leave is submitted; Supabase save is silent |
| 2 | Match System / Real World | 3 | AL/PH/OFF/CCL are understood by retail staff; KH/PC not explained for new managers |
| 3 | User Control and Freedom | 3 | ConfirmButton prevents accidents; no undo after submission |
| 4 | Consistency and Standards | 2 | Header gradient vs. flat everywhere else; tab accent diverges from chip system; legend side-borders |
| 5 | Error Prevention | 3 | Passcodes, ConfirmButton, locked dates, PH cap enforcement — all solid |
| 6 | Recognition Rather Than Recall | 3 | Legend present; but below fold on mobile; abbreviations require team knowledge |
| 7 | Flexibility and Efficiency | 2 | No keyboard shortcuts; no list view; no filter by member |
| 8 | Aesthetic and Minimalist Design | 3 | Calendar is clean; header competes; warm background contradicts stated personality |
| 9 | Error Recovery | 2 | loadError exists but no toast system; silent Supabase failures; form errors minimal |
| 10 | Help and Documentation | 1 | No tooltips; no onboarding; abbreviations unexplained |
| **Total** | | **24/40** | **Acceptable — significant improvements needed** |

## Anti-Patterns Verdict

Not egregiously AI-generated. Two tells: warm #F6F5F1 body bg (cream/beige band, AI default 2026); from-emerald-800 to-green-900 header gradient (SaaS landing page move on a working tool).

Detector: 10 findings in src/App.jsx. 1 real side-tab (border-l-2 at line 228, legend swatches). 2 real contrast failures: text-slate-500 on bg-green-600 at line 651 (1.1:1), text-slate-500 on bg-amber-500 at line 657 (2.5:1). Remaining 7 are false positives from conditional Tailwind ternaries.

## Priority Issues

**[P1] Silent feedback after all write operations** — no toast on submit/approve/save. Fix: lightweight toast system. Command: /impeccable harden

**[P2] Warm background vs. "minimal & precise" personality** — #F6F5F1 is cream/beige, wrong register. Fix: true neutral #F8F8F8. Command: /impeccable polish

**[P2] Header gradient competes with calendar** — from-emerald-800 gradient adds weight above the hero. Fix: flat bg-emerald-900. Command: /impeccable polish

**[P2] Side-border legend swatches + contrast failures** — border-l-2 anti-pattern on legend; AL/PH labels invisible in request modal. Fix: solid circle legend, white text on AL/PH. Command: /impeccable audit

**[P3] No help layer for abbreviations** — KH, PC, CCL, RO, UPL unexplained. Fix: tooltips in Team Members panel. Command: /impeccable clarify

## Persona Red Flags

**Mia (Store Manager)**: No keyboard approve; no pending-first sort; no running confirmation on batch approvals.

**Jordan (New Staff)**: Leave type modal shows 10 options with no descriptions; silent submit with no confirmation.

**Riley (Stress Tester)**: Offline Supabase submit silently disappears on reload; locked-date error appears too late (after date selection, not during).

## Minor Observations

- Legend panel styled as a content card, not a legend
- Request Leave FAB uses gradient too (bg-gradient-to-r from-emerald-700 to-green-800)
- text-[9px] capacity counter below legible size at 1x DPI
- Inactive manager tab buttons: border + shadow-sm (ghost-card pairing)
- DM Serif Display month headers are text-base — too small to read as typographic contrast
