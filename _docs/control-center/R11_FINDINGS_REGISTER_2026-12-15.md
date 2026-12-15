# Review-11 Findings Register — Control Center (15 Dec 2026)

**Authority:** Independent Review 11 Master Directive (R11-01..R11-28).  
**Tip baseline (revalidated Asia/Dubai):** Marketplace **`aec055cc`** (R11-01 #280 squash-merged; tip CI in progress → Deploy pending); Account **`f6794a3d` tip-`DEPLOYED_TEST`**; Dental **`f90f263a` tip-`DEPLOYED_TEST`**; Workspace **`e1f75b56`**.  
**Rules:** evidence labels only; Cognito default; Keycloak cutover OFF; no invented PASS; **not** 9.9; no AI scope.  
**Canonical acceptance:** [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) (150 cases) — execution still NOT_STARTED.

| ID | Finding (short) | Priority | Status | Tip evidence / residual |
|---|---|---|---|---|
| R11-01 | Merge + qualify Marketplace #280 (CMS/COM resource ABAC) | P0 | MERGED_AWAITING_DEPLOY | [#280](https://github.com/mshall/kiorly-marketplace/pull/280) squash-merged → `aec055cc`; tip CI [`49459826810`](https://github.com/mshall/kiorly-marketplace/actions/runs/49459826810) in progress; tip-`DEPLOYED_TEST` **UNVERIFIED** until Deploy SUCCESS. |
| R11-02 | Universal ABAC across expanded modules | P0 | OPEN | #280 covers CMS/COM resource ABAC; residual flat-role / incomplete call sites (CRM, activity policies, follow-up, DAM, calendar, reporting, exports). Wave 1 worker. |
| R11-03 | Actual malware scanning + quarantine for DAM | P0 | OPEN | Tip DAM still `new MockMalwareScanner()`; need ClamAV/test adapter + durable scan states; fail closed when scanner unavailable; mock only in isolated tests. Wave 1 worker. |
| R11-04 | Actual signed Passport Activity API | P0 | OPEN | `ActivitySignalPort` exists (#281); live Passport Activity API + org-context attribution residual (FA-18 production activation separately governed). |
| R11-05 | Authoritative automation facts (not client `body.facts`) | P0 | OPEN | `provider-followup` evaluate accepts client facts; simulation vs execution trust boundary. Wave 1 worker. |
| R11-06 | Subscription history + multi-product accuracy | P0 | OPEN | #279 split readiness vs subscription; incomplete snapshot ≠ NEVER_SUBSCRIBED residual. |
| R11-07 | Privileged MFA + legacy role retirement | P0 | OPEN | FA-03/FA-19; LEGACY_BROAD not flipped in shared env. |
| R11-08 | Database-level Provider Registry | P1 | PARTIAL | #279 `ORG_INDEX_PAGE`; enriched-filter / health-sort still in-memory. |
| R11-09 | Actual automatic follow-up scheduling | P1 | OPEN | Evaluate endpoint ≠ durable scheduler execution. |
| R11-10 | Effective activity policy → Registry/360 | P1 | OPEN | Policy API (#286) not fully wired into classification consumers. |
| R11-11 | CRM → Provider 360 integration | P1 | OPEN | #286 CRM; conversion / duplicate investigation residual. |
| R11-12 | CMS asset delivery + CDN | P1 | OPEN | DAM upload ≠ public CDN delivery. |
| R11-13 | Actual CMS publication + rollback | P1 | OPEN | FA-16 isolated Test cell residual. |
| R11-14 | Package lifecycle × six verticals | P1 | OPEN | Catalogue panels ≠ full lifecycle. |
| R11-15 | Pricing / offers / discount lifecycle | P1 | OPEN | Synthetic prices only; no invented Egypt amounts. |
| R11-16 | Price-to-checkout consistency | P1 | OPEN | Synthetic sandbox residual. |
| R11-17 | Trial / renewal / subscription lifecycle | P1 | OPEN | Domain commands residual. |
| R11-18 | Dedicated provider export authorization | P1 | PARTIAL | #282 Secure Export; dedicated `provider_registry` domain residual. |
| R11-19 | Complete assignee scope validation | P1 | PARTIAL | #282 `packageAssignOwner`; Passport assignee authority depth residual. |
| R11-20 | Migration Hub integration | P1 | OPEN | Coordinate; do not duplicate hub. |
| R11-21 | Unified Business Calendar | P1 | OPEN | Not tip-qualified. |
| R11-22 | Cognito + isolated Keycloak qualification | P0 | OPEN | Cognito default; Keycloak cutover OFF; K-suite hosted UNVERIFIED. |
| R11-23 | Execute all 150 canonical cases | P0 | OPEN | Manifest restored (#189); execution NOT_STARTED. |
| R11-24 | Business value / productivity qualification | P1 | OPEN | Not measured. |
| R11-25 | Authenticated UI/UX + scale | P1 | OPEN | Not signed-in qualified. |
| R11-26 | Performance + reliability | P1 | OPEN | Not measured. |
| R11-27 | Infra + database qualification | P1 | OPEN | Additive migrations only; no prod apply. |
| R11-28 | Runtime activation + evidence reconciliation | P0 | IN_PROGRESS | This register + tip Deploy watch. |

## Explicit non-claims

- No module score **9.9**.
- No hosted A–Z / IDP / K / CMS-AT / COM / PROV **PASS**.
- No live Keycloak cutover, Gate D, live Pay/messaging, or invented Egypt PlanPrice amounts.
- OPEN work is **not** tip-`DEPLOYED_TEST` until merge + Deploy SUCCESS + signed-in smoke where required.
