# Verdict: REFINE

Total score 26/30 with no principle scoring 0 — the bones are good and every gap found is a targeted fix, not a foundational rethink; this is a refine pass, not a rebuild.

## Top 3–5 highest-leverage moves

1. **#4 Understandable** — Give first-time staff a lightweight way to decode the 8-code leave-type vocabulary (AL/PH/CCL/BL/RO/OFF/A/C) beyond the always-visible legend — e.g. a hover/tap title on each chip showing the full name (some of this already exists via `title` attributes on calendar chips per prior session work; extend it to the legend itself and confirm it reaches first-time staff, not just power users). Evidence: 01-evidence.md §3.

2. **#8 Thorough** — Extend the "gentler, not zero" reduced-motion fallback (already applied to `.animate-overlay`/`.animate-modal`/`.animate-dropdown` this session) to the toast exit, the pending-count badge pulse, and the approval-row collapse — currently those three still hard-zero under `prefers-reduced-motion: reduce` instead of getting a short opacity-only fade. Evidence: 01-evidence.md §5.

3. **#9 Environmentally friendly** — Decide deliberately on dark mode: either implement the flip-to-bright-green-on-near-black strategy DESIGN.md already sketches, or explicitly document why it's out of scope for an in-store tablet that's always at full brightness (a considered "no" is different from an unaddressed gap). Evidence: 01-evidence.md §5.

4. **Code hygiene (supports #10 staying at 3)** — Clean up the 6 eslint-flagged dead vars (`isFull`/`isNearFull` unused, `LabelsPanel`'s unused `members`/`updateMembers` params, one unused `label` var) — small, mechanical, zero design risk, keeps the "as little design as possible" score honest as the codebase grows. Evidence: 01-evidence.md §1.

5. **#1 Innovative (protect, don't just fix)** — The Plan/Actual/Planned-Ahead three-number balance model (built this session) is the app's genuine point of differentiation from peer tools (Deputy/Planday typically expose one balance number). Treat it as a signature feature worth polishing further (e.g. surfacing the over-plotted flag more prominently, or adding a manager-facing summary of who's over-plotted at a glance) rather than a shipped-and-done feature. Evidence: 01-evidence.md §1-2.
