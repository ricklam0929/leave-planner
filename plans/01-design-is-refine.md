# Plan: Refine Team Leave Planner (Dieter Rams audit, 26/30)

Source: `DESIGN-IS-2026-07-21/04-handoff-prompt.md`. Verdict: REFINE. This plan operates on that audit's fix-priority list, verified against current source (no stale line numbers — checked 2026-07-22).

## Phase 0: Documentation Discovery (consolidated)

This is a refine on existing code, not new library integration — "documentation" here is the current source itself. Every pattern below was read directly, not assumed.

**Allowed APIs / patterns to copy (with exact citations):**

1. **Type-code tooltip pattern.** No file currently attaches `title=` to a bare leave-type-code badge (`{r.type}` alone, e.g. "AL"). Confirmed via `grep -n '>{r.type}<' src/App.jsx` → 6 hits, none with a `title` attribute: App.jsx:515, 1015, 1066, 1451, 1490, 1779. The full-name string to use in each tooltip already exists: `LEAVE_TYPES[r.type]?.full` (e.g. `"Annual Leave"`), same accessor already used in the legend (App.jsx:667, 674) and the `<select>` option lists (App.jsx:949, 1279, 1303).
   - **Correction to the original audit finding:** the legend itself (App.jsx:660-677) already spells out every code's full name inline, always-visible, on both desktop (`sm:flex` branch, line 664-669) and mobile (`sm:hidden` branch, line 672-676) — it is NOT hover-gated and already works on touch. The real gap is narrower than the audit stated: the 6 *bare-code badges scattered elsewhere* (Your Requests, Manager approvals, request history, day-detail modal) have no direct link to their meaning without scrolling to the legend. Fix scope = add `title` to those 6, not rebuild the legend.

2. **Reduced-motion "gentler, not zero" pattern to extend.** Existing implementation, `src/index.css:123-134`:
   ```css
   @media (prefers-reduced-motion: reduce) {
     *, *::before, *::after {
       animation-duration: 0s !important;
       transition-duration: 0s !important;
     }
     .animate-overlay, .animate-modal, .animate-dropdown {
       animation: reducedFade 120ms ease !important;
     }
   }
   ```
   `reducedFade` keyframe (opacity 0→1 only) is defined at `src/index.css` alongside this block.
   - **Toast** (App.jsx:237-246, 413): uses Tailwind `transition-[opacity,transform]` (not a named `.animate-*` class), animating both `opacity` and `translate-y-1`. This DOES need a gentler override — it has an opacity component worth preserving.
   - **Approval-row collapse** (App.jsx:1402, 1444, 1446): uses Tailwind `transition-[grid-template-rows,opacity]`, also animating opacity. Same story — needs a gentler override.
   - **Pending-count badge** (`.animate-badge` / `badgePop`, `src/index.css:73-78`, used at App.jsx:389, 1367): this is a pure `scale(0.8)→scale(1)` transform with **no opacity component**. Per the reduced-motion guidance ("keep opacity/color, drop movement"), there is nothing to preserve here — dropping straight to instant (the current blanket behavior) is already the *correct* reduced-motion treatment, not a gap.
   - **Correction to the original audit finding:** only 2 of the 3 named items (toast, row-collapse) actually need new CSS. The badge is already correct as-is; forcing it into the same "gentler fade" pattern would add motion reduced-motion users didn't ask for.

3. **Dark mode decision context.** `DESIGN.md:51` — *"Dark mode: Not currently implemented. Strategy: flip to bright green on near-black with green-tinted surfaces."* This is a sketched strategy, not a spec — no color values, no component-level plan exists anywhere in the codebase (confirmed: zero `dark:` classes, zero `prefers-color-scheme` queries, `grep` returned nothing in the original audit).

4. **Dead-var removal targets** (exact current lines, re-verified 2026-07-22 via `npx eslint src/App.jsx`):
   - App.jsx:762-763 — `isFull`/`isNearFull`, assigned inside `MonthGrid`'s day-cell map, never read.
   - App.jsx:1634 — `LabelsPanel({ labels, updateLabels, members, updateMembers })` — `members`/`updateMembers` unused in the function body; the call site (App.jsx:1379) also passes them and should drop the props.
   - App.jsx:1646 — `const label = labels.find(...)` inside `removeLabel`, assigned, never used.

5. **Over-plotted summary badge pattern to copy.** Existing "X staff with >3 days unplanned" badge, App.jsx:687-691:
   ```jsx
   {warnCount > 0 && (
     <span className="text-xs font-medium bg-white/10 text-white border border-hunter-500 rounded-full px-2 py-0.5">
       {warnCount} staff with &gt;3 days unplanned
     </span>
   )}
   ```
   `warnCount` is computed at App.jsx:604 as `h2Members.filter(m => m.warn).length`. Each `h2Members` entry already carries an `alOver` boolean (added in the Plan/Actual/Planned-Ahead work). An `overCount` can be computed the same way and rendered as a second badge, copying this exact JSX shape.

**Anti-patterns to avoid (from the audit's own guardrails):**
- Do not add an onboarding-tour library or new dependency for the leave-code fix — `title` attributes only.
- Do not touch `.animate-badge`/`badgePop` — confirmed correct as-is per Phase 0 finding #2.
- Do not implement dark mode without an explicit go-ahead — Phase 3 below produces a documented decision, not code, unless told otherwise.
- Do not restyle anything already scored 3/3 (aesthetic, unobtrusive, honest, long-lasting, as-little-design-as-possible) — no phase below touches those surfaces.

---

## Phase 1: Leave-type tooltip pass (Principle #4 — Understandable)

**What to implement:** Add `title={LEAVE_TYPES[r.type]?.full}` to each of the 6 bare-code badges identified in Phase 0 finding #1.

**Target files/lines (copy this exact attribute onto each):**
- App.jsx:515 (Your Requests card)
- App.jsx:1015 (Manager approvals list)
- App.jsx:1066 (request history)
- App.jsx:1451 (day-detail modal, member's request row)
- App.jsx:1490 (day-detail modal, second occurrence)
- App.jsx:1779 (wherever the 6th instance renders — re-grep before editing in case line numbers shifted from other work in this session)

**Verification checklist:**
- `npx vite build` succeeds.
- Browser check: hover each badge on desktop, confirm the full name tooltip appears (e.g. "Annual Leave" on an "AL" badge).
- Touch check: on a touch/tablet viewport, `title` attributes are less useful (no hover) — note in the PR/commit whether this alone is sufficient, or whether a follow-up (tap-to-reveal) is warranted for tablet users specifically. This plan does NOT include building a tap-to-reveal mechanism (out of scope per the audit — "don't introduce a full onboarding-tour"); flag it as a possible future move if the tooltip alone doesn't feel sufficient on touch.

**Anti-pattern guard:** Do not modify the legend (App.jsx:660-677) — it already works correctly per Phase 0 finding #1's correction.

---

## Phase 2: Reduced-motion gentler fallback for toast and row-collapse (Principle #8 — Thorough)

**What to implement:** Add a `prefers-reduced-motion` override for the toast and approval-row-collapse transitions, mirroring the existing `.animate-overlay`/`.animate-modal`/`.animate-dropdown` pattern but for Tailwind arbitrary-value transition classes instead of named `.animate-*` classes.

Since the toast and row use Tailwind's `transition-[...]` utility (not a custom class), add a dedicated class hook to each so the reduced-motion override can target them:

1. In `src/App.jsx`, add a stable class name to the toast div (App.jsx:413) and the approval-row wrapper (App.jsx:1446) — e.g. `reduced-motion-fade` — alongside their existing Tailwind transition classes.
2. In `src/index.css`, extend the existing block (do not create a second `@media` block):
   ```css
   @media (prefers-reduced-motion: reduce) {
     /* ...existing rules... */
     .reduced-motion-fade {
       transition-duration: 120ms !important;
       transition-property: opacity !important;
     }
   }
   ```
   This keeps the opacity fade at a short, non-zero duration while dropping the transform/grid-template-rows movement component (which the blanket `*` rule already zeroes via `transition-duration: 0s` — but a more specific selector with `!important` on the same property wins by specificity+source order; verify this in the browser rather than assuming cascade order, per the make-plan "Verify > Assume" principle).

**Verification checklist:**
- `npx vite build` succeeds.
- In the browser, enable `prefers-reduced-motion: reduce` (via `resize_window`'s `colorScheme` param doesn't cover this — use DevTools' rendering emulation, or `window.matchMedia` override in a test harness) and confirm: toast still fades in/out (not an instant snap), approval-row still fades (not an instant snap), while movement (translate-y, grid-row-collapse) is instant.
- Confirm `.animate-badge` is untouched and still behaves as a normal (non-reduced) scale pop under standard motion settings, and drops to instant under reduced motion (its current, correct behavior).

**Anti-pattern guard:** Do not wrap `.animate-badge` into this fix — Phase 0 established it needs no change.

---

## Phase 3: Dark mode — explicit decision, not implementation (Principle #9 — Environmentally friendly)

**What to implement:** This phase produces a decision, not code, unless the decision is "build it."

1. Ask the user directly: does dark mode get built now (using DESIGN.md's sketched "flip to bright green on near-black" strategy as a starting point, which would need actual color values worked out — none exist yet), or is it explicitly deferred with a documented reason (e.g. "in-store tablets run at fixed full brightness; no real user need in this context")?
2. Whichever answer: update `DESIGN.md:51` to replace "Not currently implemented" with either (a) a real spec if building, or (b) an explicit deferral reason if not, so the gap reads as a decision rather than an unaddressed item.

**Verification checklist:**
- If deferred: `DESIGN.md:51` reads as a decision with a stated reason, not a bare "not implemented."
- If building: new `dark:` Tailwind variants and/or a `prefers-color-scheme` media query exist, covering at minimum the calendar grid, header, and leave-type chips (the three highest-visibility surfaces); contrast-check every new dark-mode color pair the same way this session checked light-mode pairs (≥4.5:1 for body text).

**Anti-pattern guard (explicit, from the audit):** Do not build dark mode without an explicit go-ahead in this session. Documenting the decision not to build it is a complete, valid outcome for this phase.

---

## Phase 4: Dead-var cleanup (supports Principle #10 — As little design as possible)

**What to implement:** Remove the 6 eslint-flagged dead variables identified in Phase 0 finding #4.

1. App.jsx:762-763 — delete the `isFull`/`isNearFull` lines from `MonthGrid`'s day-cell map body. Re-check the surrounding ~20 lines first to confirm neither is referenced further down in that map callback (the eslint report says "assigned but never used," but confirm no shadowed/renamed usage was missed).
2. App.jsx:1634 and its call site (App.jsx:1379) — remove `members`/`updateMembers` from `LabelsPanel`'s destructured props AND from the `<LabelsPanel ... />` invocation.
3. App.jsx:1646 — delete the unused `const label = ...` line inside `removeLabel`; confirm the rest of the function still works without it (it currently only uses `id` and `labels`).

**Verification checklist:**
- `npx eslint src/App.jsx` — the 6 `no-unused-vars` findings at these specific lines are gone; the pre-existing, out-of-scope findings (`'e' is defined but never used` at line 281, 3× `react-hooks/set-state-in-effect` warnings) are untouched and still present (confirms this phase didn't touch unrelated code).
- `npx vite build` succeeds.
- Browser check: Calendar Labels panel (Manager view) still adds/removes labels correctly; a day cell's full/near-full state (the calendar cell's actual visual behavior, driven by logic elsewhere since `isFull`/`isNearFull` were dead reads, not the source of truth) is visually unchanged.

**Anti-pattern guard:** Do not restructure `MonthGrid`, `LabelsPanel`, or `removeLabel` beyond removing the specific dead lines — no refactor, no renaming of surrounding code.

---

## Phase 5: Surface the over-plotted count (Principle #1 — Innovative, protect and extend)

**What to implement:** Add a second summary badge next to the existing "X staff with >3 days unplanned" badge (App.jsx:687-691), copying its exact shape, showing how many staff are currently over-plotted (per-member `alOver` flag from the Plan/Actual/Planned-Ahead work).

1. Near App.jsx:604 (`const warnCount = h2Members.filter(m => m.warn).length;`), add:
   ```js
   const overCount = h2Members.filter(m => m.alOver).length;
   ```
2. Near App.jsx:687-691, add a second conditional badge, copying the existing one's exact classes/shape (color it red/destructive rather than neutral white/10, to visually distinguish "needs attention now" from "needs attention eventually"):
   ```jsx
   {overCount > 0 && (
     <span className="text-xs font-medium bg-red-500/20 text-white border border-red-400 rounded-full px-2 py-0.5">
       {overCount} staff over-plotted
     </span>
   )}
   ```

**Verification checklist:**
- `npx vite build` succeeds.
- Browser check: force an over-plot case the same way this session verified the original over-plotted flag (temporarily lower a member's Actual balance below their Planned Ahead count in Team Members, confirm the new badge appears in the Leave Balance Summary header, then revert the test value — matching this session's established verification-and-revert pattern).
- Confirm the existing `warnCount` badge is unaffected and both badges can coexist side by side without layout breakage on mobile widths (the header row is `flex items-center justify-between` — check wrapping at narrow viewports).

**Anti-pattern guard:** Do not change the underlying `alOver`/Plan/Actual/Planned-Ahead calculation logic — this phase only surfaces an existing computed value, it does not recompute anything new.

---

## Final Phase: Verification

1. **Regression checklist for every "Keep" item** (from the handoff prompt):
   - Principle #2 (useful): `grep -c "onClick=" src/App.jsx` — count should be unchanged or higher (Phase 5 adds no new onClick; Phases 1-4 add none either), never lower from an accidentally deleted handler.
   - Principle #3 (aesthetic): spot-check the leave-type pill styling still renders identically at all 8 call sites listed in the original audit (calendar chips, legend x2, Your Requests, Manager approvals, request history, day-detail modal) — Phase 1 only adds `title=`, must not touch `className`/`style`.
   - Principle #5 (unobtrusive): confirm the new over-plotted badge (Phase 5) doesn't visually dominate the header — it should read as a peer to the existing warn badge, not louder.
   - Principle #6 (honest): grep any new strings introduced by this plan (`over-plotted`, dark-mode deferral copy if applicable) against seamless/powerful/amazing/best-in-class/revolutionary/effortless/magic.
   - Principle #7 (long-lasting): if Phase 3 results in a dark-mode build, check new colors against DESIGN.md's stated anti-references (no enterprise-bloat, no pastel-playful).
   - Principle #10 (as little design as possible): confirm no new dependency was added anywhere in this plan (all 5 phases are additive-minimal or subtractive).
2. Run `npx vite build` one final time after all phases land.
3. Run `npx eslint src/App.jsx` and confirm only the pre-existing, out-of-scope findings remain (line 281, 327, 331, 480 — none of which this plan touches).
4. Full browser pass: Calendar view (staff), Manager > Approvals & Reports, Manager > Team Members, Manager > Calendar Labels — confirm nothing regressed.
5. Ship via the established pattern for this project: commit with a descriptive message, push, `npx vercel deploy --prod`, confirm `readyState: READY`.
