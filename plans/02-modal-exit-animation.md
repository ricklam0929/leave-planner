# 02 — Add exit animation to DayModal, RequestModal, WhoAmIModal, PasscodeModal, EditRequestModal

- **Status**: TODO
- **Commit**: 8e2503b
- **Severity**: MEDIUM
- **Category**: Missed opportunities (entrance/exit asymmetry) / Interruptibility
- **Estimated scope**: 2 files (`src/App.jsx`, `src/index.css`), 1 new shared hook + 5 modal components (6 overlay/modal shell instances — `RequestModal` renders two, one per step)

## Problem

All five modals animate in on mount via `.animate-overlay` (`overlayIn`, 150ms, `cubic-bezier(0.23, 1, 0.32, 1)`) and `.animate-modal` (`slideUp`, 200ms, `cubic-bezier(0.16, 1, 0.3, 1)`), defined in `src/index.css:81-87`. But every close path — backdrop click, the `X` button, and `Escape` via the shared `useEscape` hook (`src/App.jsx:206-212`) — calls `onClose` directly, which the parent uses to null/false the owning state. Because the modal is rendered behind a `{condition && <Modal .../>}` guard, React unmounts the DOM node the instant that state flips — the entrance is animated, the exit is not.

This is the same app that already solved this exact problem for its toast (`src/App.jsx:236-248` state machine, rendered at `src/App.jsx:413`): a `toastExiting` boolean flips CSS classes from `opacity-100 translate-y-0` to `opacity-0 translate-y-1` via a Tailwind `transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]`, and only after that 200ms does a second timer actually unmount by setting the owning state to `null`. The five modals never got the same treatment.

Six render sites, all currently missing this:

```jsx
// src/App.jsx:855-856 — WhoAmIModal
<div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60] animate-overlay" onClick={onClose}>
  <div className="bg-white rounded-sm shadow-xl w-full max-w-xs animate-modal" onClick={e => e.stopPropagation()}>
```
```jsx
// src/App.jsx:900-901 — PasscodeModal
<div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60] animate-overlay" onClick={onClose}>
  <div className="bg-white rounded-sm shadow-xl w-full max-w-xs animate-modal" onClick={e => e.stopPropagation()}>
```
```jsx
// src/App.jsx:947-948 — EditRequestModal
<div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60] animate-overlay" onClick={onClose}>
  <div className="bg-white rounded-sm shadow-xl w-full max-w-xs animate-modal" onClick={e => e.stopPropagation()}>
```
```jsx
// src/App.jsx:983-984 — DayModal
<div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50 animate-overlay" onClick={onClose}>
  <div className="bg-white rounded-sm shadow-xl w-full max-w-md max-h-[85vh] overflow-y-auto custom-scrollbar animate-modal" onClick={e => e.stopPropagation()}>
```
```jsx
// src/App.jsx:1197-1198 — RequestModal, step-2 (pending-approval) branch
<div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50 animate-overlay" onClick={onClose}>
  <div className="bg-white rounded-sm shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar animate-modal" onClick={e => e.stopPropagation()}>
```
```jsx
// src/App.jsx:1225-1226 — RequestModal, step-1 (form) branch
<div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-50 animate-overlay" onClick={onClose}>
  <div className="bg-white rounded-sm shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden custom-scrollbar animate-modal" onClick={e => e.stopPropagation()}>
```

## Target

A shared `useModalClose` hook (same file, sitting next to the existing `useEscape` hook it composes with) that holds the unmount for the fade-out, using the exact duration/curve the toast already ships:

```js
// src/App.jsx — new hook, placed directly after useEscape (after line 212)
function useModalClose(onClose, duration = 200) {
  const [closing, setClosing] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  function close() {
    if (closing) return;
    setClosing(true);
    timer.current = setTimeout(onClose, duration);
  }
  return { closing, close };
}
```

Each modal wires it in place of the raw `onClose`, and toggles the shell classes between the existing mount-time keyframes and a transition-based fade-out — the same technique (transitions, not keyframes, so they can't restart from zero) the toast already uses:

```jsx
// target shape, shown for WhoAmIModal (src/App.jsx:849-856) — same edit pattern for all 5 modals
function WhoAmIModal({ members, updateMembers, onPick, onClose, current }) {
  const [verifying, setVerifying] = useState(null);
  const [q, setQ] = useState("");
  const { closing, close } = useModalClose(onClose);
  useEscape(close);
  const shown = q.trim() ? members.filter(m => m.name.toLowerCase().includes(q.trim().toLowerCase())) : members;
  return (
    <div className={`fixed inset-0 bg-black/40 flex items-center justify-center p-3 z-[60] transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${closing ? "opacity-0" : "animate-overlay"}`} onClick={close}>
      <div className={`bg-white rounded-sm shadow-xl w-full max-w-xs transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${closing ? "opacity-0 translate-y-1" : "animate-modal"}`} onClick={e => e.stopPropagation()}>
```

Duration and easing (`200ms`, `cubic-bezier(0.23, 1, 0.32, 1)`) are not new tokens — they're copied verbatim from the toast's own exit transition (`src/App.jsx:413`) and from `.animate-overlay` (`src/index.css:81-83`), which already uses that curve. `translate-y-1` (Tailwind's `0.25rem`/4px) is the same offset the toast exits with. This sits inside the AUDIT.md modal/drawer duration budget (200–500ms), at the fast end since dismissal should read as snappier than entrance.

No changes are needed in `src/index.css` — the reduced-motion block at `src/index.css:123-144` already targets `.animate-overlay, .animate-modal` (dropped entirely under `prefers-reduced-motion: reduce`, since the animation classes are conditionally absent while `closing`) and the new Tailwind `transition-opacity`/`transition-[opacity,transform]` utilities are already covered by the global `*, *::before, *::after { transition-duration: 0s !important; }` rule at `src/index.css:124-127` — so the exit becomes an instant, opacity-safe unmount under reduced motion for free, with no new CSS.

## Repo conventions to follow

- Small cross-modal behavior already lives as a standalone hook placed just above `// ===================== Main App =====================` — `useEscape` at `src/App.jsx:206-212` is the exemplar. `useModalClose` goes directly after it, same style (plain function, no memoization, no new file).
- The toggle-classes-via-boolean-state technique, not keyframes, for anything that must exit gracefully is already established by the toast at `src/App.jsx:413` — imitate its exact duration (`200ms`) and curve (`cubic-bezier(0.23,1,0.32,1)`) and its `translate-y-1` exit offset.
- Every modal already calls `useEscape(onClose)` once, near its own top-level `useState` calls (`src/App.jsx:852, 891, 945, 979, 1093`) — replace each with `const { closing, close } = useModalClose(onClose);` immediately followed by `useEscape(close);`, keeping the same call position.

## Steps

1. **Add the hook.** In `src/App.jsx`, insert `useModalClose` (exact code in Target) immediately after the `useEscape` function (after line 212, before the `// ===================== Main App =====================` comment on line 214).

2. **WhoAmIModal** (`src/App.jsx:849-886`):
   - Line 852: replace `useEscape(onClose);` with `const { closing, close } = useModalClose(onClose);\n  useEscape(close);`
   - Line 855: replace the overlay `<div>` opening tag with the `closing`-aware className shown in Target, and change `onClick={onClose}` to `onClick={close}`.
   - Line 856: replace the modal `<div>` opening tag with the `closing`-aware className shown in Target (className only — its `onClick={e => e.stopPropagation()}` is unchanged).
   - Line 859 (`X` button): change `onClick={onClose}` to `onClick={close}`.
   - Line 880 (`Skip for now` button): change `onClick={onClose}` to `onClick={close}`.
   - Leave line 883 (`verifying && <PasscodeModal ... onClose={() => setVerifying(null)} />`) untouched — that nested `PasscodeModal` instance gets its own exit animation from its own step below.

3. **PasscodeModal** (`src/App.jsx:889-939`):
   - Line 891: same hook swap as step 2.
   - Lines 900-901: same className treatment as step 2 (z-index stays `z-[60]`, sizing stays `max-w-xs`).
   - Line 904 (`X` button): `onClick={onClose}` → `onClick={close}`.
   - Do not touch `onVerified` (line varies by call site) — that's a success path handled by the parent, out of scope (see Boundaries).

4. **EditRequestModal** (`src/App.jsx:942-963`):
   - Line 945: same hook swap.
   - Lines 947-948: same className treatment (`z-[60]`, `max-w-xs`).
   - Line 951 (`X` button): `onClick={onClose}` → `onClick={close}`.

5. **DayModal** (`src/App.jsx:966-1088`):
   - Line 979: same hook swap.
   - Lines 983-984: same className treatment, but this shell uses `z-50` (not `z-[60]`) and `max-w-md max-h-[85vh] overflow-y-auto custom-scrollbar` — keep those classes, only add/replace the animation-related classes as shown in Target.
   - Line 991 (`X` button): `onClick={onClose}` → `onClick={close}`.
   - Do not touch the three nested modal render sites at lines 1081-1083 (`PasscodeModal` ×2, `EditRequestModal` ×1) — each is a separate component instance that gets its own exit animation from steps 3-4 above; their `onClose={() => setXxx(null)}` props stay as-is.

6. **RequestModal** (`src/App.jsx:1089-1330`, two return branches):
   - Line 1093: same hook swap (`useEscape(onClose)` → `useModalClose` + `useEscape(close)`). This is shared by both branches since they're two `return` statements in the same component/render.
   - **Step-2 branch** (lines 1197-1198): same className treatment, keep `z-50`, `max-w-md max-h-[90vh] overflow-y-auto custom-scrollbar`. Line 1201 (`X` button): `onClick={onClose}` → `onClick={close}`.
   - **Step-1 branch** (lines 1225-1226): same className treatment, keep `z-50`, `max-w-lg max-h-[90vh] overflow-y-auto overflow-x-hidden custom-scrollbar`. Line 1229 (`X` button): `onClick={onClose}` → `onClick={close}`.
   - Both branches' backdrop `onClick={onClose}` → `onClick={close}`.
   - Do not touch line 1249's nested `<PasscodeModal onClose={() => setShowPasscode(false)} .../>` — separate instance, already covered by step 3.

## Boundaries

- Do NOT touch `src/index.css` — verified no changes are needed there (see Target).
- Do NOT change markup structure, sizing, z-index, or any non-animation class on these six shells — copy each shell's existing non-animation classes forward unchanged.
- Do NOT add a new dependency or new CSS keyframe — this reuses `useState`/`useEffect`/`useRef` (already imported/used throughout `App.jsx`) and existing Tailwind transition utilities only.
- Do NOT wire `onSubmit`/`onPick`/`onVerified` success paths through the new `close()` — those are called directly by parent handlers that unmount via their own state setters (e.g. `src/App.jsx:402`'s `onSubmit={newEntries => { ...; setShowRequestModal(false); ... }}`, and `WhoAmIModal`'s `onPick` at line 871/883). This plan only animates the three dismiss paths (backdrop click, `X` button, `Escape`) that already existed uniformly across all five modals before this change. Routing success paths through the same animation would require changing each parent's handler signature — a different, larger change; out of scope here.
- If any of the six shells' current code doesn't match the excerpts in Problem (drift since commit `8e2503b`), STOP and report instead of improvising — the className replacements are copy-paste precise and assume the exact strings shown.

## Verification

- **Mechanical**: `npm run lint` (must pass with no new errors) and `npm run build` (must succeed). No test suite exists in this repo to run.
- **Feel check** — for each of the five modals (open via its normal trigger: a calendar day cell for `DayModal`, the `+` FAB/button for `RequestModal`, first-load or the "who am I" nav item for `WhoAmIModal`, a locked member's row for `PasscodeModal`, an existing request's edit action for `EditRequestModal`):
  - Click the backdrop: confirm the modal and its dimmed background fade out together (not an instant cut), then the DOM node disappears (not a lingering ghost frame).
  - Click the `X` button: same fade-out behavior.
  - Press `Escape`: same fade-out behavior.
  - Open the modal, then immediately close it again (rapid open/close): confirm no console error and no stuck half-transparent overlay left behind (the `timer.current` cleanup on unmount should prevent this).
  - For `RequestModal` specifically: trigger the step-2 (pending-approval) branch (request a date that needs manager approval or exceeds the slot limit) and confirm its backdrop/X also fade out — not just the step-1 form.
  - In DevTools, set Animations panel playback to 10% while closing a modal and confirm: the overlay's `background-color`/opacity dims to 0 smoothly (no snap), the modal panel fades and drifts down ~4px, and both finish within the same ~200ms window (no long tail, no early cutoff).
  - Toggle `prefers-reduced-motion` in the Rendering panel, close a modal again, and confirm it now disappears instantly (0s transition) with no crash or visual glitch — this is the existing global reduced-motion rule applying to the new transition utilities, not new code, so it should already be correct.
- **Done when**: all five modals fade out symmetrically to how they fade in, `npm run lint` and `npm run build` both pass, and the feel checks above show no stuck overlays, no reduced-motion regressions, and no change to any non-animation visual detail (sizing, z-index, scroll behavior).
