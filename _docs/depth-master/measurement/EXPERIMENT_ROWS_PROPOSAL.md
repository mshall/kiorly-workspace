# Homepage hero experiment: rows proposed, none started (12 December 2026, slice F)

Status: PROPOSAL. No experiment row has been created in any environment, so every visitor still sees variant A. Starting needs a second person (maker-checker) in the growth admin; this document is the input for that step. Nothing here touches production or a real patient.

| Field | Value |
|---|---|
| Surface | `landing.home.hero_layout` (allowlisted in `apps/api/src/growth/experiments/surfaces.ts`) |
| Variants | `control` = A (current hero, search above the fold), `b` = B (labelled example journey), `c` = C (real non-sponsored nearby slots only; falls back to A when none) |
| Hypothesis | Showing how a booking works (B) or real open slots (C) next to the search increases booking_started per visitor without raising page errors, slow pages or cancellations |
| Primary metric | `booking_started` (server event BookingInitiated, unit VISITOR) |
| Guardrails | `page_error`, `page_slow`, `cancellation` (harmful; `marginAbs` set by the growth lead) |
| Secondary, not a decision metric | `signup_completed` |
| Allocation | equal thirds, sticky per visitor, visitors who have not given analytics consent are assigned server-side only and are never sent to a marketing tag |
| Stopping rule | stop for sample-ratio mismatch (SRM), any guardrail breach, or at the pre-agreed minimum sample and 14 days; no peeking decisions on the primary metric before then |
| Rollback | stop the experiment in the growth admin; every visitor returns to A at once. Code path for A is unchanged |
| Search above the fold | required in all three variants; asserted by `home-experiments` spec validator and the first-render audit |
| Dependencies (open) | (1) a flag key for the experiment in the contracts flag catalogue (that package is outside this repo; BLOCKED here); (2) `waitlist_optin` as a server metric needs a canonical growth event name in the same contracts package (BLOCKED here); the web already emits `kx_waitlist_optin` to the consented marketing data layer |
| Not claimed | no expected lift, sample size or timeline is given because no baseline exists yet |
