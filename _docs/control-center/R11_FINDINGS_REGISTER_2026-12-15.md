# Review-11 Findings Register — Control Center (refreshed 18 Dec 2026)

**Authority:** Independent Review 11 Master Directive (R11-01..R11-28).  
**Tip baseline (revalidated 18 Dec 2026 ~12:40 Asia/Dubai):**
- Marketplace **`5a01c2c5` tip-`DEPLOYED_TEST`** (CI [`50243330400`](https://github.com/mshall/kiorly-marketplace/actions/runs/50243330400) SUCCESS; Deploy [`50248259557`](https://github.com/mshall/kiorly-marketplace/actions/runs/50248259557) SUCCESS). Lineage includes R11 Wave 1 merges #280/#287/#288/#289/#290.
- Passport **code tip `aa62cab`** — CI [`50191203589`](https://github.com/mshall/kiorly-account/actions/runs/50191203589) **FAILURE** (Home axe arabic-dark `.lm-btn .code` contrast). Newest tip-`DEPLOYED_TEST` **`2ac0b301`** (Deploy [`49991783016`](https://github.com/mshall/kiorly-account/actions/runs/49991783016) SUCCESS). R11-04 Activity API contained in that deploy lineage (#87 `dd43b404`).
- Dental **`05f826af` tip-`DEPLOYED_TEST`** (Deploy [`50191685265`](https://github.com/mshall/kiorly-dental/actions/runs/50191685265) SUCCESS).
- Workspace tip **`f0bcfe65`**.

**Runtime probes (unsigned, 18 Dec):** `https://api.test.kiorly.com/api/v1/health/ready` → `{"status":"ready"}`; public sites `test.kiorly.com`, `business.test.kiorly.com`, `app.test.kiorly.com`, `admin.test.kiorly.com`, `clinics.test.kiorly.com` HTTP 200; Passport OIDC discovery OK. Passport `GET /api/v1/internal/activity/health` → **503** `ACTIVITY_SERVICE_KEYS_NOT_CONFIGURED` (fail-closed; keys not on runtime). CMS publish / commercial / follow-up flags remain **OFF** in `kx-test.env.template`.

**Rules:** evidence labels only; Cognito default; Keycloak cutover OFF; no invented PASS; **not** 9.9; no AI scope.  
**Canonical acceptance:** [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) (150 cases) — execution still **NOT_STARTED**.

| ID | Finding (short) | Priority | Status | Tip evidence / residual |
|---|---|---|---|---|
| R11-01 | Merge + qualify Marketplace #280 (CMS/COM resource ABAC) | P0 | MERGED_DEPLOYED_TEST | [#280](https://github.com/mshall/kiorly-marketplace/pull/280) in tip `5a01c2c5` tip-`DEPLOYED_TEST`. Signed-in ABAC smoke **UNVERIFIED**. |
| R11-02 | Universal ABAC across expanded modules | P0 | PARTIAL | [#290](https://github.com/mshall/kiorly-marketplace/pull/290) MERGED (`23c386e2`): DAM / activity-policy / follow-up / CRM assignment-preserving scope helpers + fitness. Residual: reporting, secure exports, calendar, background workers, remaining flat-role call sites. |
| R11-03 | Actual malware scanning + quarantine for DAM | P0 | PARTIAL | [#289](https://github.com/mshall/kiorly-marketplace/pull/289) MERGED: ClamAV adapter default fail-closed; durable scan states; CLEAN-only public gate. Runtime residual: clamd sidecar / `CMS_DAM_MALWARE_MODE` not proven on kx-test; GuardDuty S3 **NEEDS_HUMAN**. Mock only when explicitly set. |
| R11-04 | Actual signed Passport Activity API | P0 | PARTIAL | Account [#87](https://github.com/mshall/kiorly-account/pull/87) + Marketplace [#287](https://github.com/mshall/kiorly-marketplace/pull/287) MERGED. Hosted health **503 keys not configured**. `PASSPORT_ACTIVITY_SIGNAL_ENABLED` default off; non-synthetic orgs still FA-18 gated. FA-18 production **not** closed. |
| R11-05 | Authoritative automation facts | P0 | MERGED_FIXTURE | [#288](https://github.com/mshall/kiorly-marketplace/pull/288) MERGED: simulation vs execution; execution ignores client facts. Scheduler residual = R11-09. Signed-in **UNVERIFIED**. |
| R11-06 | Subscription history + multi-product accuracy | P0 | OPEN | `billingForFacts` still sets `orgAbsentFromSnapshot: true` whenever the door answers with no matching row → `NEVER_SUBSCRIBED` without snapshot completeness / history. |
| R11-07 | Privileged MFA + legacy role retirement | P0 | OPEN | FA-03/FA-19; LEGACY_BROAD not flipped in shared env. Isolated qualification residual. |
| R11-08 | Database-level Provider Registry | P1 | PARTIAL | `ORG_INDEX_PAGE` exists; `ENRICHED_PORTFOLIO` still loads full scoped facts then filters/paginates in memory. |
| R11-09 | Actual automatic follow-up scheduling | P1 | OPEN | Evaluate/approve endpoints exist; no durable follow-up job on tip (`provider-followup-facts` documents scheduler residual). |
| R11-10 | Effective activity policy → Registry/360 | P1 | OPEN | Provider 360 still classifies with `CS_THRESHOLDS`, not approved Activity Policy revisions. |
| R11-11 | CRM → Provider 360 integration | P1 | PARTIAL | Acquisition tab exists; conversion / duplicate investigation / timeline depth residual. |
| R11-12 | CMS asset delivery + CDN | P1 | OPEN | DAM controller: authenticated download; no public CDN URL minting beyond CLEAN gate. |
| R11-13 | Actual CMS publication + rollback | P1 | OPEN | Flag OFF; hosted CDN HTML AT06–AT08 **UNVERIFIED**. |
| R11-14 | Package lifecycle × six verticals | P1 | OPEN | Catalogue panels ≠ full lifecycle. |
| R11-15 | Pricing / offers / discount lifecycle | P1 | OPEN | Synthetic prices only; no invented Egypt amounts. |
| R11-16 | Price-to-checkout consistency | P1 | OPEN | Synthetic sandbox residual. |
| R11-17 | Trial / renewal / subscription lifecycle | P1 | OPEN | Domain commands residual. |
| R11-18 | Dedicated provider export authorization | P1 | PARTIAL | #282 Secure Export; dedicated `provider_registry` domain residual. |
| R11-19 | Complete assignee scope validation | P1 | PARTIAL | #282 `packageAssignOwner`; Passport assignee authority depth residual. |
| R11-20 | Migration Hub integration | P1 | OPEN | Coordinate; do not duplicate hub. |
| R11-21 | Unified Business Calendar | P1 | OPEN | Not tip-qualified. |
| R11-22 | Cognito + isolated Keycloak qualification | P0 | OPEN | Cognito default; Keycloak cutover OFF; K-suite hosted UNVERIFIED. |
| R11-23 | Execute all 150 canonical cases | P0 | OPEN | Manifest restored; execution NOT_STARTED. |
| R11-24 | Business value / productivity qualification | P1 | OPEN | Not measured. |
| R11-25 | Authenticated UI/UX + scale | P1 | OPEN | Admin host HTTP 200; signed-in workflows **UNVERIFIED**. |
| R11-26 | Performance + reliability | P1 | OPEN | Not measured. |
| R11-27 | Infra + database qualification | P1 | OPEN | Additive migrations only; no prod apply. |
| R11-28 | Runtime activation + evidence reconciliation | P0 | IN_PROGRESS | This refresh. Flags OFF; Activity keys missing; Account tip CI red. |

## Explicit non-claims

- No module score **9.9**.
- No hosted A–Z / IDP / K / CMS-AT / COM / PROV **PASS**.
- No live Keycloak cutover, Gate D, live Pay/messaging, or invented Egypt PlanPrice amounts.
- BUILT / MERGED / DEPLOYED_TEST ≠ SIGNED_IN_VERIFIED ≠ ENABLED.
