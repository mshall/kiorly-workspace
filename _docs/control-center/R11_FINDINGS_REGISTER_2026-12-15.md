# Review-11 Findings Register — Control Center (refreshed 18 Dec 2026)

**Authority:** Independent Review 11 Master Directive (R11-01..R11-28).  
**Tip baseline (revalidated 18 Dec 2026 ~14:08 Asia/Dubai):**
- Marketplace code tip **`223e7b68`** (CRM [#356](https://github.com/mshall/kiorly-marketplace/pull/356) merged by the repository owner). Main CI [`50266947518`](https://github.com/mshall/kiorly-marketplace/actions/runs/50266947518) was still **in progress** (`api-integration (1)` running). Newest tip-`DEPLOYED_TEST` remains **`5a01c2c5`** (Deploy [`50248259557`](https://github.com/mshall/kiorly-marketplace/actions/runs/50248259557) SUCCESS). Later Deploy runs for `223e7b68` were **skipped** because CI had not succeeded.
- Passport code tip **`487ae666`** (#107). Main CI [`50262415869`](https://github.com/mshall/kiorly-account/actions/runs/50262415869) **SUCCESS**. Deploy [`50265522322`](https://github.com/mshall/kiorly-account/actions/runs/50265522322) **SUCCESS**, so this tip is `DEPLOYED_TEST`. Activity health on that deploy is still **503**.
- Dental **`05f826af`** Deploy [`50191685265`](https://github.com/mshall/kiorly-dental/actions/runs/50191685265) SUCCESS. Pharmacy **`9dbad573`**. Lab **`9f04b71c`**. Radiology **`5be89e08`**. Clinic main **`9a48d8b6`**. Clinic PR [#332](https://github.com/mshall/kiorly-clinic/pull/332) CI checks passed and the PR stays OPEN; it must not merge to Clinic `main`.
- Workspace tip **`112183e1`**.
- Migration Hub main **`3b7e474`**. Not deployed to kx-test.

**Runtime probes (unsigned, 18 Dec ~14:08 Asia/Dubai):** `https://api.test.kiorly.com/api/v1/health/ready` → `{"status":"ready"}`. `GET /api/v1/public/cms/marketplace/page/EG/home/html` → **401** `UNAUTHENTICATED`. Passport `GET /api/v1/internal/activity/health` → **503** `ACTIVITY_SERVICE_KEYS_NOT_CONFIGURED`. CMS publish / commercial / follow-up flags remain **OFF**.

**Rules:** evidence labels only; Cognito default; Keycloak cutover OFF; no invented PASS; **not** 9.9; no AI scope.  
**Canonical acceptance:** [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) (150 cases) — execution still **NOT_STARTED**.

| ID | Finding (short) | Priority | Status | Tip evidence / residual |
|---|---|---|---|---|
| R11-01 | Merge + qualify Marketplace #280 (CMS/COM resource ABAC) | P0 | MERGED_DEPLOYED_TEST | [#280](https://github.com/mshall/kiorly-marketplace/pull/280) in deployed tip `5a01c2c5`. Signed-in ABAC smoke **UNVERIFIED**. |
| R11-02 | Universal ABAC across expanded modules | P0 | PARTIAL | [#290](https://github.com/mshall/kiorly-marketplace/pull/290) MERGED: DAM / activity-policy / follow-up / CRM assignment-preserving scope helpers + fitness. Residual: reporting, secure exports, calendar, background workers, remaining flat-role call sites. |
| R11-03 | Actual malware scanning + quarantine for DAM | P0 | PARTIAL | [#289](https://github.com/mshall/kiorly-marketplace/pull/289) MERGED: ClamAV adapter default fail-closed. OPEN [#366](https://github.com/mshall/kiorly-marketplace/pull/366) `01dd7a97` installs ClamAV in the API image. Not merged, not deployed. GuardDuty S3 **NEEDS_HUMAN**. |
| R11-04 | Actual signed Passport Activity API | P0 | PARTIAL | Account [#87](https://github.com/mshall/kiorly-account/pull/87) + Marketplace [#287](https://github.com/mshall/kiorly-marketplace/pull/287) MERGED. Passport tip `487ae666` is deployed. Hosted health **503 keys not configured**. Account [#108](https://github.com/mshall/kiorly-account/pull/108) documents key injection and does not set the keys. FA-18 production **not** closed. |
| R11-05 | Authoritative automation facts | P0 | MERGED_FIXTURE | [#288](https://github.com/mshall/kiorly-marketplace/pull/288) MERGED: execution ignores client facts. Scheduler residual = R11-09. Signed-in **UNVERIFIED**. |
| R11-06 | Subscription history + multi-product accuracy | P0 | OPEN | Deployed and current code tips still return `NEVER_SUBSCRIBED` when the billing door answers and the org row is absent. Fail-closed fix is OPEN on [#361](https://github.com/mshall/kiorly-marketplace/pull/361) `1e792780`: absence yields `NEVER_SUBSCRIBED` only when snapshot completeness and history coverage are proven. CI queued. Not merged. |
| R11-07 | Privileged MFA + legacy role retirement | P0 | OPEN | Isolated tests already refuse `ops_admin` on Business reads when `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE=false`. Privileged session enforce and legacy-broad retirement stay off in shared env. Named administrator MFA enrollment remains a separate human action. |
| R11-08 | Database-level Provider Registry | P1 | PARTIAL | OPEN [#361](https://github.com/mshall/kiorly-marketplace/pull/361) `1e792780`: ordinary pages use `ControlCenterProviderRegistryIndex`. Status-filter SQL paging is stacked on OPEN [#367](https://github.com/mshall/kiorly-marketplace/pull/367) `04996b6f`, base `cursor/r11-provider-intel-1a69`. #367 must not merge before #361. Neither is merged. |
| R11-09 | Actual automatic follow-up scheduling | P1 | OPEN | Durable scheduler is OPEN on [#360](https://github.com/mshall/kiorly-marketplace/pull/360) `f4d08161`. Not on the code tip. |
| R11-10 | Effective activity policy → Registry/360 | P1 | OPEN | Policy wiring is OPEN on [#361](https://github.com/mshall/kiorly-marketplace/pull/361). Code tip still classifies Provider 360 with `CS_THRESHOLDS`. |
| R11-11 | CRM → Provider 360 integration | P1 | MERGED_CODE | [#356](https://github.com/mshall/kiorly-marketplace/pull/356) MERGED into `223e7b68`. Not deployed. Hosted acquisition journey **UNVERIFIED**. Duplicate-investigation depth remains residual. |
| R11-12 | CMS asset delivery + CDN | P1 | OPEN | Public CLEAN delivery is OPEN on [#357](https://github.com/mshall/kiorly-marketplace/pull/357) `c4efd1bc`. CI [`50260171271`](https://github.com/mshall/kiorly-marketplace/actions/runs/50260171271) failed only `api-integration (1)` on the home-visit leak scan. Not merged. |
| R11-13 | Actual CMS publication + rollback | P1 | OPEN | Hosted public CMS HTML returned **401**. `@Public()` fix is OPEN on [#363](https://github.com/mshall/kiorly-marketplace/pull/363) `4e3d5a02`. CI [`50260929226`](https://github.com/mshall/kiorly-marketplace/actions/runs/50260929226): 12 checks passed; `api-integration (1)` failed because message `bodyHash` `9ae671ff6867788eaac1ce47` contains `7788`. The CMS diff does not touch home visits. Flag OFF; AT06–AT08 **UNVERIFIED**. |
| R11-14 | Package lifecycle × six verticals | P1 | OPEN | Marketplace consumer doors are OPEN on [#364](https://github.com/mshall/kiorly-marketplace/pull/364) `414bba2a`. Clinic producer doors are OPEN on Clinic [#332](https://github.com/mshall/kiorly-clinic/pull/332) `80548e59` (CI passed) and must not deploy the live pilot. Six-vertical lifecycle is not closed. |
| R11-15 | Pricing / offers / discount lifecycle | P1 | OPEN | Synthetic prices only; no invented Egypt amounts. Residual sits with [#364](https://github.com/mshall/kiorly-marketplace/pull/364). |
| R11-16 | Price-to-checkout consistency | P1 | OPEN | Synthetic sandbox residual. |
| R11-17 | Trial / renewal / subscription lifecycle | P1 | OPEN | Domain commands residual. |
| R11-18 | Dedicated provider export authorization | P1 | PARTIAL | Dedicated `provider_registry` export policy is OPEN on [#358](https://github.com/mshall/kiorly-marketplace/pull/358) `a01b50b1`. Not merged. |
| R11-19 | Complete assignee scope validation | P1 | PARTIAL | Assignee scope checks are OPEN on [#358](https://github.com/mshall/kiorly-marketplace/pull/358). Not merged. |
| R11-20 | Migration Hub integration | P1 | OPEN | Control Center read/request adapter is OPEN on [#370](https://github.com/mshall/kiorly-marketplace/pull/370) `2e690392`. Local unit and loopback integration tests passed before push. CI queued. Hub remains independent and is not on kx-test. Unconfigured hub must stay `UNKNOWN`. Not merged. |
| R11-21 | Unified Business Calendar | P1 | OPEN | OPEN [#362](https://github.com/mshall/kiorly-marketplace/pull/362) `3538531e`. Not merged. Flag remains OFF. |
| R11-22 | Cognito + isolated Keycloak qualification | P0 | OPEN | Cognito default; Keycloak cutover OFF; K-suite hosted UNVERIFIED. |
| R11-23 | Execute all 150 canonical cases | P0 | OPEN | Manifest restored; execution NOT_STARTED. |
| R11-24 | Business value / productivity qualification | P1 | OPEN | Not measured. |
| R11-25 | Authenticated UI/UX + scale | P1 | OPEN | Admin host previously HTTP 200; signed-in workflows **UNVERIFIED**. |
| R11-26 | Performance + reliability | P1 | OPEN | Not measured. |
| R11-27 | Infra + database qualification | P1 | OPEN | Additive migrations only; no prod apply. |
| R11-28 | Runtime activation + evidence reconciliation | P0 | IN_PROGRESS | Flags OFF. Activity keys missing. Public CMS 401. Marketplace code tip `223e7b68` not deployed. Passport `487ae666` deployed; Activity still 503. Home-visit leak fix is OPEN on [#369](https://github.com/mshall/kiorly-marketplace/pull/369) `20f8cd40`; CI not finished. **0 hosted PASS**; **not** 9.9. |

## CI note

[#369](https://github.com/mshall/kiorly-marketplace/pull/369) blanks message body hashes and Prisma ids before the home-visit leak scan. Until it merges, Marketplace branches that still run the old scan fail whenever that deterministic hash appears. Do not treat that failure as a CMS, DAM, or calendar regression.

## Explicit non-claims

- No module score **9.9**.
- No hosted A–Z / IDP / K / CMS-AT / COM / PROV **PASS**.
- No live Keycloak cutover, Gate D, live Pay/messaging, or invented Egypt PlanPrice amounts.
- BUILT / MERGED / DEPLOYED_TEST ≠ SIGNED_IN_VERIFIED ≠ ENABLED.
