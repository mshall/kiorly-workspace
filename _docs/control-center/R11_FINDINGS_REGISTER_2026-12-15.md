# Review-11 Findings Register — Control Center (refreshed 18 Dec 2026)

**Authority:** Independent Review 11 Master Directive (R11-01..R11-28).  
**Tip baseline (revalidated 18 Dec 2026 ~13:25 Asia/Dubai):**
- Marketplace code tip **`bfb37c7c`** (Passport V3 #353). Main CI [`50263258840`](https://github.com/mshall/kiorly-marketplace/actions/runs/50263258840) was still **queued**. Newest tip-`DEPLOYED_TEST` remains **`5a01c2c5`** (Deploy [`50248259557`](https://github.com/mshall/kiorly-marketplace/actions/runs/50248259557) SUCCESS). Later Deploy runs for `bfb37c7c` were **skipped**.
- Passport code tip **`487ae666`** (#107). Main CI [`50262415869`](https://github.com/mshall/kiorly-account/actions/runs/50262415869) **SUCCESS**. Deploy [`50265522322`](https://github.com/mshall/kiorly-account/actions/runs/50265522322) was **queued**, so this tip is not yet `DEPLOYED_TEST`. Newest successful Passport deploy remains **`2ac0b301`**.
- Dental **`05f826af`**. Clinic main **`9a48d8b6`**. Clinic PR [#332](https://github.com/mshall/kiorly-clinic/pull/332) stays OPEN and must not merge to Clinic `main`.
- Workspace tip **`07a9ab25`**.

**Runtime probes (unsigned, 18 Dec ~13:25 Asia/Dubai):** `https://api.test.kiorly.com/api/v1/health/ready` → ready. `GET /api/v1/public/cms/marketplace/page/EG/home/html` → **401** `UNAUTHENTICATED` (deployed controller still requires a bearer token). Passport `GET /api/v1/internal/activity/health` → **503** `ACTIVITY_SERVICE_KEYS_NOT_CONFIGURED`. CMS publish / commercial / follow-up flags remain **OFF**.

**Rules:** evidence labels only; Cognito default; Keycloak cutover OFF; no invented PASS; **not** 9.9; no AI scope.  
**Canonical acceptance:** [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) (150 cases) — execution still **NOT_STARTED**.

| ID | Finding (short) | Priority | Status | Tip evidence / residual |
|---|---|---|---|---|
| R11-01 | Merge + qualify Marketplace #280 (CMS/COM resource ABAC) | P0 | MERGED_DEPLOYED_TEST | [#280](https://github.com/mshall/kiorly-marketplace/pull/280) in tip `5a01c2c5` tip-`DEPLOYED_TEST`. Signed-in ABAC smoke **UNVERIFIED**. |
| R11-02 | Universal ABAC across expanded modules | P0 | PARTIAL | [#290](https://github.com/mshall/kiorly-marketplace/pull/290) MERGED (`23c386e2`): DAM / activity-policy / follow-up / CRM assignment-preserving scope helpers + fitness. Residual: reporting, secure exports, calendar, background workers, remaining flat-role call sites. |
| R11-03 | Actual malware scanning + quarantine for DAM | P0 | PARTIAL | [#289](https://github.com/mshall/kiorly-marketplace/pull/289) MERGED: ClamAV adapter default fail-closed; durable scan states; CLEAN-only public gate. OPEN [#366](https://github.com/mshall/kiorly-marketplace/pull/366) `01dd7a97` installs ClamAV in the API image and starts loopback `clamd`. Local loopback scan: benign buffer OK, EICAR FOUND. Not merged, not deployed. GuardDuty S3 **NEEDS_HUMAN**. |
| R11-04 | Actual signed Passport Activity API | P0 | PARTIAL | Account [#87](https://github.com/mshall/kiorly-account/pull/87) + Marketplace [#287](https://github.com/mshall/kiorly-marketplace/pull/287) MERGED. Hosted health **503 keys not configured**. `PASSPORT_ACTIVITY_SIGNAL_ENABLED` default off; non-synthetic orgs still FA-18 gated. FA-18 production **not** closed. |
| R11-05 | Authoritative automation facts | P0 | MERGED_FIXTURE | [#288](https://github.com/mshall/kiorly-marketplace/pull/288) MERGED: simulation vs execution; execution ignores client facts. Scheduler residual = R11-09. Signed-in **UNVERIFIED**. |
| R11-06 | Subscription history + multi-product accuracy | P0 | OPEN | Deployed tip still maps a missing billing row without completeness to a false never-subscribed risk. Fail-closed fix is OPEN on [#361](https://github.com/mshall/kiorly-marketplace/pull/361). Product doors still omit history/completeness, so live absence must stay `UNKNOWN`. |
| R11-07 | Privileged MFA + legacy role retirement | P0 | OPEN | FA-03/FA-19; LEGACY_BROAD not flipped in shared env. Isolated qualification residual. |
| R11-08 | Database-level Provider Registry | P1 | PARTIAL | OPEN [#361](https://github.com/mshall/kiorly-marketplace/pull/361) `3754d2a1`: ordinary pages filter, count, and paginate `ControlCenterProviderRegistryIndex` in the database. Status/health/subscription filters still classify on the in-scope index. Not merged. |
| R11-09 | Actual automatic follow-up scheduling | P1 | OPEN | Durable scheduler is OPEN on [#360](https://github.com/mshall/kiorly-marketplace/pull/360). Not on deployed tip. |
| R11-10 | Effective activity policy → Registry/360 | P1 | OPEN | Policy wiring is OPEN on [#361](https://github.com/mshall/kiorly-marketplace/pull/361). Not on deployed tip. Simulation-before-activation remains residual. |
| R11-11 | CRM → Provider 360 integration | P1 | PARTIAL | CRM lifecycle join is OPEN on [#356](https://github.com/mshall/kiorly-marketplace/pull/356). Not merged. |
| R11-12 | CMS asset delivery + CDN | P1 | OPEN | Public CLEAN delivery is OPEN on [#357](https://github.com/mshall/kiorly-marketplace/pull/357). Not on deployed tip. |
| R11-13 | Actual CMS publication + rollback | P1 | OPEN | Hosted public CMS HTML returned **401**. `@Public()` fix is OPEN on [#363](https://github.com/mshall/kiorly-marketplace/pull/363). Flag OFF; AT06–AT08 **UNVERIFIED**. |
| R11-14 | Package lifecycle × six verticals | P1 | OPEN | Marketplace consumer doors are OPEN on [#364](https://github.com/mshall/kiorly-marketplace/pull/364). Clinic producer doors are OPEN on Clinic [#332](https://github.com/mshall/kiorly-clinic/pull/332) and must not deploy the live pilot. Six-vertical lifecycle is not closed. |
| R11-15 | Pricing / offers / discount lifecycle | P1 | OPEN | Synthetic prices only; no invented Egypt amounts. |
| R11-16 | Price-to-checkout consistency | P1 | OPEN | Synthetic sandbox residual. |
| R11-17 | Trial / renewal / subscription lifecycle | P1 | OPEN | Domain commands residual. |
| R11-18 | Dedicated provider export authorization | P1 | PARTIAL | Dedicated `provider_registry` export policy is OPEN on [#358](https://github.com/mshall/kiorly-marketplace/pull/358). Not merged. |
| R11-19 | Complete assignee scope validation | P1 | PARTIAL | Assignee scope checks are OPEN on [#358](https://github.com/mshall/kiorly-marketplace/pull/358). Not merged. |
| R11-20 | Migration Hub integration | P1 | OPEN | Coordinate; do not duplicate hub. |
| R11-21 | Unified Business Calendar | P1 | OPEN | OPEN [#362](https://github.com/mshall/kiorly-marketplace/pull/362) `3538531e`, including assignment-preserving product scope. Not merged. Flag remains OFF. |
| R11-22 | Cognito + isolated Keycloak qualification | P0 | OPEN | Cognito default; Keycloak cutover OFF; K-suite hosted UNVERIFIED. |
| R11-23 | Execute all 150 canonical cases | P0 | OPEN | Manifest restored; execution NOT_STARTED. |
| R11-24 | Business value / productivity qualification | P1 | OPEN | Not measured. |
| R11-25 | Authenticated UI/UX + scale | P1 | OPEN | Admin host HTTP 200; signed-in workflows **UNVERIFIED**. |
| R11-26 | Performance + reliability | P1 | OPEN | Not measured. |
| R11-27 | Infra + database qualification | P1 | OPEN | Additive migrations only; no prod apply. |
| R11-28 | Runtime activation + evidence reconciliation | P0 | IN_PROGRESS | Flags OFF. Activity keys missing. Public CMS 401. Marketplace `bfb37c7c` not deployed. Passport `487ae666` CI green, deploy queued. **0 hosted PASS**; **not** 9.9. |

## Explicit non-claims

- No module score **9.9**.
- No hosted A–Z / IDP / K / CMS-AT / COM / PROV **PASS**.
- No live Keycloak cutover, Gate D, live Pay/messaging, or invented Egypt PlanPrice amounts.
- BUILT / MERGED / DEPLOYED_TEST ≠ SIGNED_IN_VERIFIED ≠ ENABLED.
