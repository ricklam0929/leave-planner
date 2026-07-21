# Scope

- **Audited:** Team Leave Planner — live at https://leave-planner-ochre.vercel.app, source at /Users/derricklam/leave-planner (single-file React app, src/App.jsx, ~1700 lines)
- **Primary user:** Two personas per PRODUCT.md — (1) store manager (admin, passcode-gated), plans the roster and approves leave; (2) staff (5–15 people), check the calendar and submit leave requests. Used on desktop and tablet, in-store.
- **Primary task:** Manager: keep the 2-month calendar balanced and approve/reject pending requests in under 2 minutes. Staff: see when they can take leave and submit a request without friction.
- **Constraints:** React 19 + Vite + Tailwind v3.4, Supabase persistence, no design system library (hand-rolled tokens in tailwind.config.js + DESIGN.md), must render correctly on tablets (touch, no mouse hover reliability), self-hosted commercial display font (Typo Grotesk) with a fallback chain.
- **Reference materials:** DESIGN.md and PRODUCT.md already exist and document explicit design intent (color system, spacing, motion, component conventions) — this audit checks what shipped against that stated intent and against Rams' principles, not against a blank slate.
- **Input for this audit:** live site (browser inspection) + full source read of src/App.jsx, src/index.css, tailwind.config.js, DESIGN.md.
