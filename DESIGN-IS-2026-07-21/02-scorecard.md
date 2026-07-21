# Scorecard

1. Good design is innovative — Score: 2/3
   Evidence: 01-evidence.md §1 (component/pattern survey), §2 (Plan/Actual/Planned-Ahead balance model built this session).
   Justification: Refreshes an existing pattern (single-number leave-balance tracking, the norm in Deputy/Planday-class peers) with a genuine improvement — the three-number Plan/Actual/Planned-Ahead split — but the app doesn't introduce a UI pattern unseen in peer products broadly.

2. Good design is useful — Score: 3/3
   Evidence: 01-evidence.md §1 (79 onClick handlers, no orphaned affordances beyond code-level dead vars), §5 (all primary actions keyboard-reachable).
   Justification: Both primary tasks (staff request leave, manager approve/track balance) complete in the fewest reasonable steps with no decoy actions on the audited surface.

3. Good design is aesthetic — Score: 3/3
   Evidence: 01-evidence.md §2 (single documented spacing/type/color system, zero unfixed inconsistencies).
   Justification: Every inconsistency surfaced this session (dead-zone breakpoint, scrollbar shift, PH/OFF color collision, badge style drift) was caught and fixed rather than left in — the system holds under close inspection, not just at a glance.

4. Good design is understandable — Score: 2/3
   Evidence: 01-evidence.md §3 (plain, direct copy throughout, zero jargon-as-obscurity) vs. the 8-code leave-type vocabulary (AL/PH/CCL/BL/RO/OFF/A/C) that requires the always-visible legend to decode on first use.
   Justification: Every button and primary control is directly nameable, but the leave-type code system is the one concept a first-time user cannot parse without the legend — a real, if minor, assist requirement.

5. Good design is unobtrusive — Score: 3/3
   Evidence: 01-evidence.md §2 (restrained neutral+single-accent palette), DESIGN.md's own stated principle "the calendar is the hero."
   Justification: Chrome (toolbar, legend, nav) is visibly quiet and recedes; the calendar grid is unambiguously the figure, not the UI around it.

6. Good design is honest — Score: 3/3
   Evidence: 01-evidence.md §3 (zero inflated language, zero dark patterns, direct error copy).
   Justification: Every label and message maps 1:1 to actual behavior; no manipulation surface exists in an internal scheduling tool with no monetization.

7. Good design is long-lasting — Score: 3/3
   Evidence: 01-evidence.md §2 (industrial/utilitarian direction, self-hosted display font, muted ink-toned palette — no skeuomorphism, no fad gradients).
   Justification: The visual language is deliberately anti-trend (DESIGN.md names BambooHR/Workday enterprise-bloat and Notion-adjacent pastel-playful as explicit anti-references) and would read as current several years out.

8. Good design is thorough down to the last detail — Score: 2/3
   Evidence: 01-evidence.md §2 (all six states present) and §5 (reduced-motion is present but crude — hard-zero rather than "gentler," and inconsistently applied: modals got a gentler fallback this session, toast/badge/row-collapse did not).
   Justification: Empty/loading/error/success/focus/disabled are all genuinely covered — but reduced-motion handling is rough and unevenly applied, which is exactly the kind of edge this principle is scored on.

9. Good design is environmentally friendly — Score: 2/3
   Evidence: 01-evidence.md §4 (275KB live-measured transfer, 0 idle-screen animation, motion gated) and §5 (dark mode confirmed absent).
   Justification: Bytes and idle-motion behavior clear the "<500KB, motion gated" tier, but the "3" tier explicitly requires dark mode honored, and it is confirmed absent (DESIGN.md says so itself).

10. Good design is as little design as possible — Score: 3/3
    Evidence: 01-evidence.md §1 (31 color tokens, each tied to a real information-encoding job — 8 leave types + brand ramp) and this session's own history of removing what didn't earn its place (orphaned favicon sprite, unused lucide-react dependency, redundant scroll margins).
    Justification: Every rendered UI element earns its place; the only "removable" findings are code-level dead variables (6 eslint findings), not design-surface elements — a code-hygiene note, not a design-restraint failure.

**Total: 26/30**
