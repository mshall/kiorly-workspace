# Review-11 Findings Register — Control Center (refreshed 18 Dec 2026)

**Authority:** Independent Review 11 Master Directive (R11-01..R11-28).  
**Tip baseline (revalidated 18 Dec 2026 ~18:02 Asia/Dubai):**
- Marketplace code tip **`42dbdee3c`** ([#373](https://github.com/mshall/kiorly-marketplace/pull/373) CMS/COM same-assignment ABAC merged by the repository owner at 18:01 Asia/Dubai). Main CI [`50310662377`](https://github.com/mshall/kiorly-marketplace/actions/runs/50310662377) was **queued**. Newest tip-`DEPLOYED_TEST` remains **`5a01c2c5`** (Deploy [`50248259557`](https://github.com/mshall/kiorly-marketplace/actions/runs/50248259557) SUCCESS). Deploy [`50310819614`](https://github.com/mshall/kiorly-marketplace/actions/runs/50310819614) for `42dbdee3c` was **skipped** because CI had not succeeded. Earlier code tip `1fe7f0f04` (#366 ClamAV, #371 synthetic qualification, #370 Migration Hub) was also not deployed.
- Passport code tip **`487ae666`** (#107). Deploy [`50265522322`](https://github.com/mshall/kiorly-account/actions/runs/50265522322) **SUCCESS**, so this tip is `DEPLOYED_TEST`. Activity health on that deploy is still **503**.
- Dental **`05f826af`** Deploy [`50191685265`](https://github.com/mshall/kiorly-dental/actions/runs/50191685265) SUCCESS. Pharmacy **`9dbad573`**. Lab **`9f04b71c`**. Radiology tip was not re-fetched in this refresh.
- Clinic main **`6d9fe5e05`**. Clinic [#332](https://github.com/mshall/kiorly-clinic/pull/332) is **MERGED** as `1e213651` (`[skip ci]` in the squash title). Deploy to AWS [`50277113018`](https://github.com/mshall/kiorly-clinic/actions/runs/50277113018) **SUCCESS** on that commit. Signed-in Clinic catalogue doors remain **UNVERIFIED**.
- Workspace tip **`3da3d929`** before this register refresh.

**Runtime probes (unsigned, 18 Dec ~18:02 Asia/Dubai):** `https://api.test.kiorly.com/api/v1/health/ready` → `{"status":"ready"}`. `GET /api/v1/public/cms/marketing/page/EG/home` → **401** `UNAUTHENTICATED`. `GET /api/v1/public/cms-dam/missing/v/1` → **404**. Passport `GET /api/v1/internal/activity/health` → **503** `ACTIVITY_SERVICE_KEYS_NOT_CONFIGURED`. CMS publish / commercial / follow-up flags remain **OFF**.

**Rules:** evidence labels only; Cognito default; Keycloak cutover OFF; no invented PASS; **not** 9.9; no AI scope.  
**Canonical acceptance:** [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) (150 cases) — execution still **NOT_STARTED**.

| ID | Finding (short) | Priority | Status | Tip evidence / residual |
|---|---|---|---|---|
| R11-01 | Merge + qualify Marketplace #280 (CMS/COM resource ABAC) | P0 | MERGED_DEPLOYED_TEST | [#280](https://github.com/mshall/kiorly-marketplace/pull/280) in deployed tip `5a01c2c5`. Signed-in ABAC smoke **UNVERIFIED**. |
| R11-02 | Universal ABAC across expanded modules | P0 | PARTIAL | [#290](https://github.com/mshall/kiorly-marketplace/pull/290) MERGED. [#373](https://github.com/mshall/kiorly-marketplace/pull/373) MERGED into code tip `42dbdee3c`: CMS and commercial roles must sit on the same assignment. Not deployed. Residual OPEN: reporting [#372](https://github.com/mshall/kiorly-marketplace/pull/372) `8f47bc0d`, exports/assignee [#358](https://github.com/mshall/kiorly-marketplace/pull/358) `206d5e1f`. #358 and #372 both edit reporting files; the second merge must keep the provider export route guard and the assignment-preserving market filter. |
| R11-03 | Actual malware scanning + quarantine for DAM | P0 | MERGED_CODE | [#366](https://github.com/mshall/kiorly-marketplace/pull/366) MERGED: API image installs ClamAV and starts loopback `clamd` unless `CMS_DAM_MALWARE_MODE=mock`. Not deployed. Hosted scan **UNVERIFIED**. GuardDuty S3 **NEEDS_HUMAN**. |
| R11-04 | Actual signed Passport Activity API | P0 | PARTIAL | Account [#87](https://github.com/mshall/kiorly-account/pull/87) + Marketplace [#287](https://github.com/mshall/kiorly-marketplace/pull/287) MERGED. Passport tip `487ae666` is deployed. Hosted health **503 keys not configured**. Account [#108](https://github.com/mshall/kiorly-account/pull/108) `6c124c6a` is CI-green and documents key injection; it does not set the keys. FA-18 production **not** closed. |
| R11-05 | Authoritative automation facts | P0 | MERGED_FIXTURE | [#288](https://github.com/mshall/kiorly-marketplace/pull/288) MERGED: execution ignores client facts. Scheduler residual = R11-09. Signed-in **UNVERIFIED**. |
| R11-06 | Subscription history + multi-product accuracy | P0 | OPEN | Deployed tip still returns `NEVER_SUBSCRIBED` when the billing door answers and the org row is absent. Fail-closed fix is OPEN on [#361](https://github.com/mshall/kiorly-marketplace/pull/361) `e8ad6e26`. Not merged. Clinic catalogue doors from [#332](https://github.com/mshall/kiorly-clinic/pull/332) are on Clinic main and the live pilot deploy succeeded; signed-in use is **UNVERIFIED**. |
| R11-07 | Privileged MFA + legacy role retirement | P0 | OPEN | Isolated tests already refuse `ops_admin` on Business reads when `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE=false`. Privileged session enforce and legacy-broad retirement stay off in shared env. Named administrator MFA enrollment remains a separate human action. |
| R11-08 | Database-level Provider Registry | P1 | PARTIAL | OPEN [#361](https://github.com/mshall/kiorly-marketplace/pull/361) `e8ad6e26`: ordinary pages use `ControlCenterProviderRegistryIndex`. Status-filter SQL paging is stacked on OPEN [#367](https://github.com/mshall/kiorly-marketplace/pull/367) `b5e27d0b`, base `cursor/r11-provider-intel-1a69`. #367 must not merge before #361. Neither is merged. |
| R11-09 | Actual automatic follow-up scheduling | P1 | OPEN | Durable scheduler is OPEN on [#360](https://github.com/mshall/kiorly-marketplace/pull/360) `f6862685`. Prior head `e97e96f0` failed only `api-integration (4)`: `growth-performance` `public.campaign.resolve` p95 111.1 ms against 80 ms. That branch does not change the growth path. Current head merges `1fe7f0f04` and inventories `run-due`. Not merged. Flag OFF. |
| R11-10 | Effective activity policy → Registry/360 | P1 | OPEN | Policy wiring is OPEN on [#361](https://github.com/mshall/kiorly-marketplace/pull/361). Code tip still classifies Provider 360 with `CS_THRESHOLDS`. |
| R11-11 | CRM → Provider 360 integration | P1 | MERGED_CODE | [#356](https://github.com/mshall/kiorly-marketplace/pull/356) MERGED. Not deployed. Hosted acquisition journey **UNVERIFIED**. Duplicate-investigation depth remains residual. |
| R11-12 | CMS asset delivery + CDN | P1 | OPEN | Public CLEAN delivery is OPEN on [#357](https://github.com/mshall/kiorly-marketplace/pull/357) `5f43a4ad`, mergeable after the #373 docs conflict. Prior head `78a17ac3` CI passed 13/13. Current head CI is the gate. Hosted DAM route still **404**. GuardDuty S3 **NEEDS_HUMAN**. |
| R11-13 | Actual CMS publication + rollback | P1 | OPEN | Hosted public CMS returned **401**. `@Public()` fix is OPEN on [#363](https://github.com/mshall/kiorly-marketplace/pull/363) `90743656`. [#369](https://github.com/mshall/kiorly-marketplace/pull/369) home-visit leak scan fix is MERGED. Flag OFF; AT06–AT08 **UNVERIFIED**. |
| R11-14 | Package lifecycle × six verticals | P1 | OPEN | Marketplace consumer doors are OPEN on [#364](https://github.com/mshall/kiorly-marketplace/pull/364) `964a85c7` after the #373 docs conflict. Clinic producer doors are MERGED and deployed to the live pilot; signed-in use **UNVERIFIED**. Six-vertical lifecycle is not closed. |
| R11-15 | Pricing / offers / discount lifecycle | P1 | OPEN | Synthetic prices only; no invented Egypt amounts. Residual sits with [#364](https://github.com/mshall/kiorly-marketplace/pull/364). |
| R11-16 | Price-to-checkout consistency | P1 | OPEN | Synthetic sandbox residual. |
| R11-17 | Trial / renewal / subscription lifecycle | P1 | OPEN | Domain commands residual. |
| R11-18 | Dedicated provider export authorization | P1 | PARTIAL | Dedicated `provider_registry` export policy is OPEN on [#358](https://github.com/mshall/kiorly-marketplace/pull/358) `206d5e1f`. Not merged. |
| R11-19 | Complete assignee scope validation | P1 | PARTIAL | Assignee scope checks are OPEN on [#358](https://github.com/mshall/kiorly-marketplace/pull/358). Not merged. |
| R11-20 | Migration Hub integration | P1 | MERGED_CODE | [#370](https://github.com/mshall/kiorly-marketplace/pull/370) MERGED into `1fe7f0f04`. Not deployed. Hub is not on kx-test. Unconfigured hub must stay `UNKNOWN`. Hosted Migration Hub **UNVERIFIED**. |
| R11-21 | Unified Business Calendar | P1 | OPEN | OPEN [#362](https://github.com/mshall/kiorly-marketplace/pull/362) `e265195a`. Not merged. Flag remains OFF. |
| R11-22 | Cognito + isolated Keycloak qualification | P0 | OPEN | Cognito default; Keycloak cutover OFF; K-suite hosted UNVERIFIED. Passport V3 [#354](https://github.com/mshall/kiorly-marketplace/pull/354) / [#355](https://github.com/mshall/kiorly-marketplace/pull/355) / [#365](https://github.com/mshall/kiorly-marketplace/pull/365) stay unmerged. |
| R11-23 | Execute all 150 canonical cases | P0 | OPEN | Manifest restored; execution NOT_STARTED. |
| R11-24 | Business value / productivity qualification | P1 | OPEN | Not measured. |
| R11-25 | Authenticated UI/UX + scale | P1 | OPEN | Signed-in workflows **UNVERIFIED**. |
| R11-26 | Performance + reliability | P1 | OPEN | Not measured. |
| R11-27 | Infra + database qualification | P1 | OPEN | Additive migrations only; no prod apply. [#371](https://github.com/mshall/kiorly-marketplace/pull/371) synthetic qualification guard is MERGED and refuses shared kx-test or production databases. |
| R11-28 | Runtime activation + evidence reconciliation | P0 | IN_PROGRESS | Flags OFF. Activity keys missing. Public CMS 401. Public DAM 404. Marketplace code tip `42dbdee3c` not deployed. Passport `487ae666` deployed; Activity still 503. **0 hosted PASS**; **not** 9.9. |

## CI note

[#374](https://github.com/mshall/kiorly-marketplace/pull/374) `cb1666ad` hardens the link-token forgery check by flipping a decoded signature byte. On that head, SEO/Lighthouse failed one page: mobile `en city-hub` reported performance 0 with LCP 0 ms, while the adjacent pages scored 100. Integration shards were still running. Do not treat that single zero as a product regression until a rerun.

## Explicit non-claims

- No module score **9.9**.
- No hosted A–Z / IDP / K / CMS-AT / COM / PROV **PASS**.
- No live Keycloak cutover, Gate D, live Pay/messaging, or invented Egypt PlanPrice amounts.
- BUILT / MERGED / DEPLOYED_TEST ≠ SIGNED_IN_VERIFIED ≠ ENABLED.
