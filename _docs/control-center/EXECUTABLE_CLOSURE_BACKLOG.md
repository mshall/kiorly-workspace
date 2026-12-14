# Control Center — Final Executable Closure Backlog

**Status of this file:** executable residual backlog for the Control Center programme after the residual PR wave closed.  
**Where this file and [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) disagree on tip/CI/Deploy facts, the matrix wins after re-verify; where either disagrees with code, code wins.**  
**Canonical ID → title meanings (FINAL-001):** [`CANONICAL_REQUIREMENTS.md`](./CANONICAL_REQUIREMENTS.md) (+ [`CANONICAL_REQUIREMENTS.yaml`](./CANONICAL_REQUIREMENTS.yaml)). Tip/CI evidence tables in this file remain owned by matrix refresh / PR [#167](https://github.com/mshall/kiorly-workspace/pull/167) — do **not** wipe them when remapping titles; historical alternate meanings live under `HIST-*` (see §HIST below).  
**Verified:** 14 Dec 2026 ~19:35 Africa/Algiers (UTC+1) — matrix **refresh 130 (FINAL-GAP-21 after FINAL-GAP-03)**: Marketplace tip **`e4c48add` tip-`DEPLOYED_TEST`** (#271 FINAL-GAP-03; ci [`49352796233`](https://github.com/mshall/kiorly-marketplace/actions/runs/49352796233) / Deploy [`49359392496`](https://github.com/mshall/kiorly-marketplace/actions/runs/49359392496); **FINAL-GAP-03 CLOSED** eng; prior `22ad3729` **FINAL-GAP-01 CLOSED**). Account tip **`8efec53` tip-`DEPLOYED_TEST`** (FINAL-SEC-01..04; ci [`49338556678`](https://github.com/mshall/kiorly-account/actions/runs/49338556678) / Deploy [`49340482287`](https://github.com/mshall/kiorly-account/actions/runs/49340482287); Cognito default; cutover OFF). Dental tip **`29c0cbea` tip-`DEPLOYED_TEST`** (FINAL-GAP-12; ci [`49337252894`](https://github.com/mshall/kiorly-dental/actions/runs/49337252894) / Deploy [`49338381710`](https://github.com/mshall/kiorly-dental/actions/runs/49338381710)). Clinic **`df24cc24` tip-`DEPLOYED_TEST`**. FINAL-016 held. **A–Z / IDP / K PASS not invented.** Wave 4 residual: [`FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md`](./FINAL_RESIDUAL_REPORT_WAVE4_2026-12-14.md). **WS6** [`WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md`](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md). **Not** `PRODUCTION_QUALIFIED` / 9.9.
**Companion:** [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) (authoritative tip ledger + R/MP/SUP rows).
**CLOSE-037 (14 Dec 2026 ~14:00 UTC+4):** A–Z and IDP-A..L now carry the exact founder Final Runtime Integration definitions from [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md) (§8, §2). The former "P–Z unspecified / reconstructed" placeholders are withdrawn. CLOSE-001..047 status: [`CLOSE_TRACKER_2026-12-14.yaml`](./CLOSE_TRACKER_2026-12-14.yaml). Integrity: `platform/test/acceptance-az-idp-integrity.test.ts`.

## Non-negotiable programme statement

**Residual Control Center marketplace PR wave CLOSED ≠ programme complete.**  
Master Prompt / Final Directive / A–Z / Multi-IdP work remains open. Do **not** claim `PRODUCTION_QUALIFIED`, 9.9, or PASS without evidence.

**Founder architecture (13 Dec 2026 — supersedes Keycloak-only cutover):** support **both** AWS Cognito and self-hosted Keycloak; **no forced cutover**; **Kiorly Passport** remains the branded governance layer; canonical identities stay independent of provider `sub`. Account [#64](https://github.com/mshall/kiorly-account/pull/64) packaging **MERGED** tip `2ad7f5ca` tip-`DEPLOYED_TEST` — cutover **OFF**; do **not** treat as live Keycloak cutover.

## Evidence vocabulary

Same as the Closure Matrix: `PLANNED`, `IN_PROGRESS`, `BUILT`, `FIXTURE_TESTED`, `LOCAL_E2E_TESTED`, `CI_VERIFIED`, `DEPLOYED_TEST`, `SIGNED_IN_VERIFIED`, `ENABLED`, `PARTIAL`, `REUSE`, `UNVERIFIED`, `BLOCKED`, `BLOCKED_FOUNDER`, `NOT_APPLICABLE`, `CLOSED`.

## Programme gates (column enum)

| Gate | Meaning |
|---|---|
| `ENGINEERING_COMPLETE` | Required code + automated tests merged; tip at least `CI_VERIFIED` for the owning change |
| `ACTIVATION_READY` | Engineering complete **and** tip `DEPLOYED_TEST` on the target env with documented enablement path (flag/env still may be OFF) |
| `EXTERNAL_APPROVAL_REQUIRED` | Cannot close without founder/AWS/counsel/PSP/human sign-off (genuine external) |
| `LIVE_ACTIVATED` | Enabled on the live/pilot path with `SIGNED_IN_VERIFIED` (or equivalent holder proof) |

A row may list its **current** gate and the **target** gate to close.

## Title provenance

| Tag | Meaning |
|---|---|
| `CANONICAL` | FINAL-001 founder-approved title from [`CANONICAL_REQUIREMENTS.md`](./CANONICAL_REQUIREMENTS.md) — authoritative |
| `VERBATIM` | Legacy tag (pre–FINAL-001) from Wave-1 IdP / concurrent SEC prompts; superseded by `CANONICAL` when titles differ |
| `MATRIX_CROSSWALK` | Title reconstructed from Closure Matrix R-/MP-/CC-SUP-/CC-ENT rows; remapped meanings preserved under `HIST-*` |
| `RECONSTRUCTED` | Best-effort pre–FINAL-001 placeholder; remapped under `HIST-*` when conflicting with canonical |

## Tip evidence snapshot (refresh 39)

| Repo | Tip | CI | Deploy | Notes |
|---|---|---|---|---|
| `kiorly-marketplace` | **`d806f694`** (#204) | [`49158239329`](https://github.com/mshall/kiorly-marketplace/actions/runs/49158239329) **SUCCESS** → tip-**`CI_VERIFIED`** | [`49161508606`](https://github.com/mshall/kiorly-marketplace/actions/runs/49161508606) **SUCCESS** → tip-**`DEPLOYED_TEST`** | Residual CC code wave **CLOSED** on tip. Wave 1–2 Final Directive PRs **OPEN** (unmerged). Ready JSON HTTP 200 |
| `kiorly-account` | **`0738b8e4`** (#66) | [`49150800171`](https://github.com/mshall/kiorly-account/actions/runs/49150800171) **SUCCESS** → tip-**`CI_VERIFIED`** | [`49151934327`](https://github.com/mshall/kiorly-account/actions/runs/49151934327) **SUCCESS** → tip-**`DEPLOYED_TEST`** | Keycloak [#64](https://github.com/mshall/kiorly-account/pull/64) **OPEN/CONFLICTING** — do **not** merge as cutover. K01–K20 live TEST **UNVERIFIED** |
| Concurrent marketplace Wave 1–2 | see §Concurrent PR status below | PR-level CI per row (≠ tip) | n/a (unmerged) | Residual wave CLOSED ≠ programme complete |
| Concurrent account | [#67](https://github.com/mshall/kiorly-account/pull/67) IDP Wave 1 tip **`b90a9c9`** | [`49176477417`](https://github.com/mshall/kiorly-account/actions/runs/49176477417) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) | n/a | **OPEN** / MERGEABLE. Not #64 cutover |
| This backlog (workspace) | [#165](https://github.com/mshall/kiorly-workspace/pull/165) **MERGED**; FINAL-001 [#168](https://github.com/mshall/kiorly-workspace/pull/168) tip **`6dceb866`** **MERGED** (`74782ac`); tip/CI follow-up [#167](https://github.com/mshall/kiorly-workspace/pull/167) | docs `[skip ci]` | n/a | Refresh **60** tip/CI evidence; FINAL-001 canonical titles on `main` |

### Concurrent Final Directive PR status (refresh 126 — tip ca526a30 tip-DEPLOYED_TEST)

**Title remapping (refresh 40):** Final Directive IDs win over older MATRIX_CROSSWALK titles — **SEC-04** = role migration (not fail-closed claims); **SEC-05** = privileged MFA / JIT / Break Glass scaffolding (not emergency mutation gates); **FIN-01** = billing read contracts (not finance scope isolation); **OPS-01** = CS authenticated UI (not queues board); **OPS-02** = Product Adoption Analytics (not approvals inbox); **OPS-03** = renewals/retention (not ticket ABAC); **ENT-03** = Unified Reporting Center (not exec dashboard aggregates); **ENT-04** = Secure Export depth (not commercial simulate). Prior MATRIX_CROSSWALK closed work remains under residual PRs on prior tip lineage.

| Final Directive ID | PR | Head | Mergeable | CI (re-verified) | Status |
|---|---|---|---|---|---|
| SEC-03 CS markets | marketplace [#211](https://github.com/mshall/kiorly-marketplace/pull/211) | `20c78c92` | **MERGED** | prior PR-`CI_VERIFIED`; on tip `92424682` | **MERGED** (tip Deploy **SKIPPED**/UNVERIFIED) |
| SEC-01 ABAC dimensions | marketplace [#212](https://github.com/mshall/kiorly-marketplace/pull/212) | `97ba6edb` | **MERGED** | prior PR-`CI_VERIFIED`; on tip `92424682` | **MERGED** (tip Deploy **SKIPPED**/UNVERIFIED) |
| IDP-05 provider ops (+ IDP-07 lifecycle scaffold) | marketplace [#213](https://github.com/mshall/kiorly-marketplace/pull/213) | `2be9bfd2` | **MERGED** | prior PR-`CI_VERIFIED`; on tip `92424682` | **MERGED** (tip Deploy **SKIPPED**/UNVERIFIED) |
| SEC-04 role migration | marketplace [#214](https://github.com/mshall/kiorly-marketplace/pull/214) | `0074136e` | **MERGED** | prior PR-`CI_VERIFIED`; tip merge SHA `92424682` | **MERGED** (tip Deploy **SKIPPED**/UNVERIFIED) |
| FIN-01 billing contracts | marketplace [#215](https://github.com/mshall/kiorly-marketplace/pull/215) | **`3bcce86d`** → merge **`0a8de5e9`** | **MERGED** | prior PR-`CI_VERIFIED` 13/13; founder-merged after #234; superseded as tip by #216→#217→#218; **not Deployed** (intermediate) | **MERGED** |
| OPS-01 CS UI | marketplace [#216](https://github.com/mshall/kiorly-marketplace/pull/216) | head → merge **`7f580e11`** | **MERGED** | founder-merged; tip advanced through #217/#218; **not Deployed** (intermediate) | **MERGED** |
| IDP-01..04/06 Wave 1 | account [#67](https://github.com/mshall/kiorly-account/pull/67) | `b90a9c9` → tip `08409277` | **MERGED** | prior PR-`CI_VERIFIED`; account main `ci` queued | **MERGED** (tip Deploy **SKIPPED**/UNVERIFIED) |
| Keycloak selfhost packaging | account [#64](https://github.com/mshall/kiorly-account/pull/64) | `b331ef3f` | **OPEN/CONFLICTING** | n/a for cutover | Keep open — **do not merge** (Keycloak cutover) |
| Account calc-mount hotfix (main CI unblock) | account [#69](https://github.com/mshall/kiorly-account/pull/69) | **`0bc112f`** → merge **`24e4bb57`** | **MERGED** | prior PR-`CI_VERIFIED`; prior tip `24e4bb57` CI green; superseded by tip `6b3df396` (#70); **not** [#64](https://github.com/mshall/kiorly-account/pull/64); **no** Deployed until green + deploy | **MERGED** |
| WS2 Operational Identity (durable IdP) | account [#70](https://github.com/mshall/kiorly-account/pull/70) | **`33ff384d`** → merge **`6b3df396`** (prefer-over-[#68](https://github.com/mshall/kiorly-account/pull/68)) | **MERGED** | PR-**`CI_VERIFIED`**; tip **`6b3df396`** tip-**`CI_VERIFIED`** + tip-**`DEPLOYED_TEST`** ([`49198598851`](https://github.com/mshall/kiorly-account/actions/runs/49198598851) / [`49199927880`](https://github.com/mshall/kiorly-account/actions/runs/49199927880)); [#64](https://github.com/mshall/kiorly-account/pull/64) remains **OPEN** (no cutover); WS2 #70 on kx-test | **MERGED** |
| Account main tip (post #70) | account `main` | **`6b3df396`** | tip on `main` | tip `ci` [`49198598851`](https://github.com/mshall/kiorly-account/actions/runs/49198598851) **SUCCESS** → tip-**`CI_VERIFIED`** 7/7; Deploy [`49199927880`](https://github.com/mshall/kiorly-account/actions/runs/49199927880) **SUCCESS** → tip-**`DEPLOYED_TEST`**; [#64](https://github.com/mshall/kiorly-account/pull/64) **OPEN** (no cutover); WS2 #70 on kx-test | tip-**`DEPLOYED_TEST`** |
| Docs backlog / matrix | workspace [#165](https://github.com/mshall/kiorly-workspace/pull/165) + [#167](https://github.com/mshall/kiorly-workspace/pull/167) **MERGED** (`ae36936`); follow-up [#171](https://github.com/mshall/kiorly-workspace/pull/171) | OPEN | docs `[skip ci]` | refresh **60** |
| IDP-05 handoff pointers | workspace [#166](https://github.com/mshall/kiorly-workspace/pull/166) | `cursor/cc-idp05-handoff-1a69` | OPEN | docs | pointer-only |
| IDP-08 migration engine (Wave 3) | account [#68](https://github.com/mshall/kiorly-account/pull/68) | **`c5b68b6`** | **CLOSED** (superseded by [#70](https://github.com/mshall/kiorly-account/pull/70)) | n/a — prefer #70; do **not** reopen as cutover | **CLOSED** (superseded) |
| SEC-02 admin inventory (Wave 3) | marketplace [#217](https://github.com/mshall/kiorly-marketplace/pull/217) | **`d1726ad6`** → merge **`272eb4ee`** | **MERGED** | prior PR-`CI_VERIFIED`; founder-merged; tip advanced by #218; **not Deployed** (intermediate) | **MERGED** |
| FIN-02 Executive Intelligence (Wave 3) | marketplace [#218](https://github.com/mshall/kiorly-marketplace/pull/218) | **`095a63e`**/`fa3b8542` → merge **`04090e2f`** | **MERGED** | prior PR-`CI_VERIFIED` 13/13; flag OFF; superseded as tip by #221→#220; **not Deployed** (intermediate) | **MERGED** |
| ENT-02 CMS publish depth (Wave 3) | marketplace [#219](https://github.com/mshall/kiorly-marketplace/pull/219) | head → merge **`68077c02`** | **MERGED** | ENT-02 MERGED; superseded as tip by #222; **not Deployed** (intermediate) | **MERGED** |
| OPS-03 renewals/retention (Wave 3) | marketplace [#220](https://github.com/mshall/kiorly-marketplace/pull/220) | head → merge **`f4a10da8`** | **MERGED** | superseded as tip by WS5/#233/#219; **not Deployed** (intermediate) | **MERGED** |
| FINAL-022 renewals billing dates | marketplace [#225](https://github.com/mshall/kiorly-marketplace/pull/225) | **`4230d763`** → merge **`6bd68fc2`** | **MERGED** | PR-`CI_VERIFIED` then MERGED; tip later advanced through #224/#229; current tip-`DEPLOYED_TEST` **`ca526a30`** | **MERGED** |
| SEC-05 privileged MFA scaffolding (Wave 3) | marketplace [#221](https://github.com/mshall/kiorly-marketplace/pull/221) | **`25f07784`** → merge **`ab66d767`** | **MERGED** | Cognito MFA UAT **BLOCKED_FOUNDER**; `LEGACY_BROAD` **not** flipped; **not Deployed** (intermediate); never [#64](https://github.com/mshall/kiorly-account/pull/64) | **MERGED** |
| ENT-03/04 reporting+exports (Wave 3) | marketplace [#222](https://github.com/mshall/kiorly-marketplace/pull/222) | head → merge **`346d337e`** | **MERGED** | MERGED → `346d337e`; superseded as tip by #236; OpenAPI `control-center/reporting/*` gap flagged — verify before Deployed; flags OFF; **not Deployed** (intermediate) | **MERGED** |
| OPS-02 Product Adoption Analytics (Wave 3) | marketplace [#223](https://github.com/mshall/kiorly-marketplace/pull/223) | head → merge **`d39dc629`** | **MERGED** | Wave3 #218–#223 **complete**; current tip **`d39dc629`** — track tip CI→Deploy; flags OFF; **not Deployed** until proven Deploy SUCCESS + OpenAPI verify | **MERGED** |
| FINAL-020 standalone adoption | marketplace [#224](https://github.com/mshall/kiorly-marketplace/pull/224) | **`134c7111`** → merge **`ec4d2766`** | **MERGED** | PR-`CI_VERIFIED` + CLEAN then MERGED; tip **`ec4d2766` tip-`DEPLOYED_TEST`** (superseded as tip by #229 → **`ca526a30` tip-`DEPLOYED_TEST`**) | **MERGED** |
| FINAL-017 Clinic billing projection | clinic [#187](https://github.com/mshall/kiorly-clinic/pull/187) | head → merge **`06b51a2f`** | **MERGED** | FINAL-017 Clinic closed for PR; tip **`06b51a2f`** Deploy [`49199461749`](https://github.com/mshall/kiorly-clinic/actions/runs/49199461749) **FAILURE** (CI test job) — **not** tip-`DEPLOYED_TEST`; superseded by tip `ce63827c` (#196) | **MERGED** |
| Clinic RevenueStatus nursing scenario fix | clinic [#196](https://github.com/mshall/kiorly-clinic/pull/196) | head → merge **`ce63827c`** | **MERGED** | RECEIVED→POSTED §30.1 (**not** FINAL-017); tip Deploy FAILURE superseded by [#197](https://github.com/mshall/kiorly-clinic/pull/197) → tip **`aa64ccd4`**; **not** tip-`DEPLOYED_TEST` until tip Deploy SUCCESS | **MERGED** |
| Clinic main tip (post #197) | clinic `main` | **`aa64ccd4`** (#197 MERGED; ← `#196` `ce63827c` Deploy FAILURE) | tip on `main` | Deploy [`49204282852`](https://github.com/mshall/kiorly-clinic/actions/runs/49204282852) **SUCCESS** → tip-**`DEPLOYED_TEST`** (clears prior `ce63827c` FAILURE) | tip-**`DEPLOYED_TEST`** |
| Clinic enterprise-org registry hotfix | clinic [#197](https://github.com/mshall/kiorly-clinic/pull/197) | **`a4478933`** → merge **`aa64ccd4`** | **MERGED** | OPEN→**MERGED** + tip Deploy [`49204282852`](https://github.com/mshall/kiorly-clinic/actions/runs/49204282852) **SUCCESS** → tip-**`DEPLOYED_TEST`** | **MERGED** |
| FINAL-017 Pharmacy billing-projection partner read | pharmacy [#27](https://github.com/mshall/kiorly-pharmacy/pull/27) | **`fe419b4`** → merge **`c151b040`** | **MERGED** | PR-**`CI_VERIFIED`**; FINAL-017 Pharmacy closed for PR; tip advanced by [#29](https://github.com/mshall/kiorly-pharmacy/pull/29) to **`8a6c0270`** (prior `5ef047f8` tip-CI FAILURE superseded); track tip CI→Deploy; **not Deployed** | **MERGED** |
| Pharmacy main tip (post FINAL-017 #27 / #29) | pharmacy `main` | **`8a6c0270`** (#29 MERGED; ← `5ef047f8` tip-CI FAILURE superseded) | tip on `main` | tip CI [`49201748360`](https://github.com/mshall/kiorly-pharmacy/actions/runs/49201748360) **SUCCESS** + Deploy [`49203523133`](https://github.com/mshall/kiorly-pharmacy/actions/runs/49203523133) **SUCCESS** → tip-**`DEPLOYED_TEST`** | **tip-DEPLOYED_TEST** |
| Pharmacy OpenAPI match-discrepancies hotfix | pharmacy [#29](https://github.com/mshall/kiorly-pharmacy/pull/29) | **`16a36636`** → merge **`8a6c0270`** | **MERGED** | OpenAPI match-discrepancies sync; tip **`8a6c0270`** tip-**`DEPLOYED_TEST`** (CI+Deploy SUCCESS) | **MERGED** |
| FINAL-017 Lab billing-projection partner read | lab [#21](https://github.com/mshall/kiorly-lab/pull/21) | **`478765d`** → merge **`1a820773`** | **MERGED** | PR-**`CI_VERIFIED`**; FINAL-017 Lab closed for PR; lab tip **`1a820773`** tip-**`CI_VERIFIED`** + tip-**`DEPLOYED_TEST`** ([`49198533409`](https://github.com/mshall/kiorly-lab/actions/runs/49198533409) / [`49199847250`](https://github.com/mshall/kiorly-lab/actions/runs/49199847250)) | **MERGED** |
| Lab main tip (post FINAL-017 #21) | lab `main` | **`1a820773`** | tip on `main` | tip `CI` [`49198533409`](https://github.com/mshall/kiorly-lab/actions/runs/49198533409) **SUCCESS** → tip-**`CI_VERIFIED`**; Deploy [`49199847250`](https://github.com/mshall/kiorly-lab/actions/runs/49199847250) **SUCCESS** → tip-**`DEPLOYED_TEST`** | tip-**`DEPLOYED_TEST`** |
| WS5 durable export storage | marketplace [#228](https://github.com/mshall/kiorly-marketplace/pull/228) | head → merge **`0ace1087`** | **MERGED** | founder-merged; **not Deployed** (intermediate) | **MERGED** |
| WS5 CMS public consumer | marketplace [#229](https://github.com/mshall/kiorly-marketplace/pull/229) | **`ee78761e`** → merge **`ca526a30`** | **MERGED** | PR-`CI_VERIFIED` then MERGED; **flag OFF**; tip **`ca526a30` tip-`DEPLOYED_TEST`** (CI [`49241204670`](https://github.com/mshall/kiorly-marketplace/actions/runs/49241204670) + Deploy [`49245085024`](https://github.com/mshall/kiorly-marketplace/actions/runs/49245085024) SUCCESS) | **MERGED** |
| WS5 support queue SLA depth | marketplace [#231](https://github.com/mshall/kiorly-marketplace/pull/231) | head → merge **`44fc6bcf`** | **MERGED** | founder-merged; **not Deployed** (intermediate) | **MERGED** |
| WS5 facility registry depth | marketplace [#232](https://github.com/mshall/kiorly-marketplace/pull/232) | head → merge **`a8848da1`** | **MERGED** | founder-merged; **not Deployed** (intermediate) | **MERGED** |
| ENT-03 OpenAPI reporting sync | marketplace [#237](https://github.com/mshall/kiorly-marketplace/pull/237) | **`a868fed7`** → merge **`b0e173d6`** | **MERGED** | OpenAPI reporting + LifecycleNote brace; tip **`b0e173d6`** tip-CI **FAILURE** (`49201319405`); Deploy SKIPPED; **not Deployed** | **MERGED** |
| Marketplace main tip (Wave merge chain) | marketplace `main` | **`ca526a30`** (#229 MERGED; ← `ec4d2766` tip-`DEPLOYED_TEST`) | tip on `main` | tip `ci` [`49241204670`](https://github.com/mshall/kiorly-marketplace/actions/runs/49241204670) **SUCCESS** → tip-**`CI_VERIFIED`**; Deploy [`49245085024`](https://github.com/mshall/kiorly-marketplace/actions/runs/49245085024) **SUCCESS** → tip-**`DEPLOYED_TEST`**; prior tip-`DEPLOYED_TEST` **`ec4d2766`** / **`c33b6632`** / **`d806f694`**; flag OFF on #229; no live flags | tip-**`DEPLOYED_TEST`** |
| Marketplace tip OpenAPI drift hotfix (sole) | marketplace [#242](https://github.com/mshall/kiorly-marketplace/pull/242) | **`9bd14004`** → merge **`c33b6632`** | **MERGED** | OpenAPI sync; tip **`c33b6632` tip-`DEPLOYED_TEST`** confirmed (tip-CI SUCCESS + Deploy [`49227861509`](https://github.com/mshall/kiorly-marketplace/actions/runs/49227861509) SUCCESS); tip later advanced by #225/#224 | **MERGED** / tip-DEPLOYED_TEST |
| Marketplace tip OpenAPI drift hotfix (competing) | marketplace [#243](https://github.com/mshall/kiorly-marketplace/pull/243) | **`eefe1988`** | **CLOSED** | Competing tip-fix **CLOSED**; [#242](https://github.com/mshall/kiorly-marketplace/pull/242)/`9bd14004` is sole owner | **CLOSED** |
| Marketplace tip nav/workspaces dedupe | marketplace [#240](https://github.com/mshall/kiorly-marketplace/pull/240) | **`abb92faf`** → merge **`ca1ac3af`** | **MERGED** | NAV_GROUP TS1117 + SPA workspaces drift only; advances tip to **`ca1ac3af`**; does **not** clear INTERNAL_ROLES conflict markers — follow-up `cursor/main-ci-hotfix-1a69`; **not Deployable** until follow-up hotfix + tip CI+Deploy SUCCESS | **MERGED** |
| Marketplace main tip CI hotfix (Main CI hotfix agent) | marketplace [#241](https://github.com/mshall/kiorly-marketplace/pull/241) | **`ebffac89`** → merge **`022eef54`** | **MERGED** | PR-`CI_VERIFIED` [`49212403342`](https://github.com/mshall/kiorly-marketplace/actions/runs/49212403342) SUCCESS then MERGED; clears INTERNAL_ROLES markers / migration prefixes / kiorly-roles / CMS checker → `platform_owner`; tip later advanced to **`ca526a30` tip-`DEPLOYED_TEST`** | **MERGED** |
| Marketplace tip CI competing fix (CLOSED) | marketplace [#239](https://github.com/mshall/kiorly-marketplace/pull/239) | **`8db48d6e`** | **CLOSED** | WS4 closed competing NAV_GROUP/workspaces tip-CI fix; superseded by Main CI hotfix `cursor/main-ci-hotfix-1a69`; **not Deployed** | **CLOSED** |
| Marketplace main tip hotfix (growth rate-limit) | marketplace [#234](https://github.com/mshall/kiorly-marketplace/pull/234) | **`60a1e297`** → merge **`a684ef66`** | **MERGED** | growth rate-limit minute-edge hotfix; tip `a684ef66` main `ci` cancelled (superseded by #215); clears prior tip `92424682` FAILURE path; **not Deployed** (superseded tip) | **MERGED** |
| FINAL-012 CS assignment-tuple isolation | marketplace [#233](https://github.com/mshall/kiorly-marketplace/pull/233) | head → merge **`b562fd73`** | **MERGED** | FINAL-015 unblocked; tip advanced by #219; **not Deployed** (intermediate) | **MERGED** |
| FINAL-013 MAPR seat apply | marketplace [#236](https://github.com/mshall/kiorly-marketplace/pull/236) | head → merge **`f7c669c4`** | **MERGED** | FINAL-013 MERGED; tip advanced by #223; FINAL-015 now [#238](https://github.com/mshall/kiorly-marketplace/pull/238)/`55c8e0ad` **IN_PROGRESS**; **not Deployed** (intermediate) | **MERGED** |
| FINAL-015 inventory → enforcement fitness | marketplace [#238](https://github.com/mshall/kiorly-marketplace/pull/238) | **`7b170a69`** → merge **`d9d6f979`** | **MERGED** | FINAL-015 on tip; **FINAL-016 still held**; **no** `LEGACY_BROAD`; PR CI may have been incomplete at merge — tip Deployable only after tip CI+Deploy SUCCESS on **`d9d6f979`** (or later); prior tip-`DEPLOYED_TEST` **`d806f694`** | **MERGED** |
| WS4 FINAL-017/020/022 handoff | workspace [#170](https://github.com/mshall/kiorly-workspace/pull/170) | **`9925949`** → merge **`ffe031d3`** | **MERGED** | Rebased + architecture fitness fix; Architecture CI [`49239337417`](https://github.com/mshall/kiorly-workspace/actions/runs/49239337417) SUCCESS then MERGED; WS4 tip-DEPLOYED handoff + fitness ratchet on workspace tip **`ffe031d3`** | **MERGED** |

**Founder merge wave (historical; superseded by refresh 126 tip-`DEPLOYED_TEST` `ca526a30`):** marketplace [#211](https://github.com/mshall/kiorly-marketplace/pull/211)–[#214](https://github.com/mshall/kiorly-marketplace/pull/214) + account [#67](https://github.com/mshall/kiorly-account/pull/67) + [#69](https://github.com/mshall/kiorly-account/pull/69) + workspace [#165](https://github.com/mshall/kiorly-workspace/pull/165) **MERGED**. Tip marketplace **`92424682`** → tip-CI **FAILURE** (`api-integration (4)` growth-ingest 429≠202); Deploy **SKIPPED**; hotfix pending; **not Deployed** (prior tip-`DEPLOYED_TEST` **`d806f694`**). Account tip **`6b3df396`**: **no** Deployed. FIN-02 #218 tip **`095a63e`** PR-**`CI_VERIFIED`** 13/13 (unmerged). Account #70 tip **`33ff384d`** (rebase after #69) CI **IN_PROGRESS** — not CI_VERIFIED until green. FINAL-017 Pharmacy #27/`fe419b4` + Lab #21/`474978e` opened (CI queued). Still rebasing: #216–#217 + account #68 + Wave3 #219+#221; CI **IN_PROGRESS**: #215/`3bcce86d`, #220/`2647600d`, #222/`ab21fd4f`, #223/`bd952d55`, #70/`33ff384d`, #224/`752c9bc8` (stack #223), #225/`5e1bbeb7` (stack #220), #187/`e56327bc` FINAL-017, Pharmacy #27/`fe419b4`, Lab #21/`474978e`, #170/`28db8396` WS4. Tip advances **IN_PROGRESS** (not CI_VERIFIED): #215 **`3bcce86d`**, #219 **`a63670a8`**, #220 **`2647600d`**, #221 **`25f07784`**, #222 **`ab21fd4f`**, #223 **`bd952d55`**, marketplace #224 **`752c9bc8`**, #225 **`5e1bbeb7`**, clinic #187 **`e56327bc`**, Pharmacy #27 **`fe419b4`**, Lab #21 **`474978e`**, workspace #170 **`28db8396`**, account #70 **`33ff384d`**. Account [#64](https://github.com/mshall/kiorly-account/pull/64) **OPEN/CONFLICTING** — **do not merge**. **WS5 (#228/`b84a20c1`, #229/`1dc8ed72` on #219, #231/`f3475ae9`, #232/`ac1bca61` facility registry):** **IN_PROGRESS**/CI queued; local helpers green; rely on Actions for Nest; **hold merge** until Wave3 #218–#223 clear; no Gate D / live flags. **FINAL-012 [#233](https://github.com/mshall/kiorly-marketplace/pull/233) tip `d3879dd`:** **IN_PROGRESS**/CI queued; local unit 26 + int 4+9 green; flag OFF; **hold merge** until Wave1/Wave3 clear; FINAL-013 waits Account #70; FINAL-015 waits #217. **FINAL-017 Lab [#21](https://github.com/mshall/kiorly-lab/pull/21) tip `478765d`:** PR-`CI_VERIFIED` + **MERGED** (`1a820773`); FINAL-017 Lab closed for PR; main tip CI [`49198533409`](https://github.com/mshall/kiorly-lab/actions/runs/49198533409) queued; Deploy **SKIPPED** — track tip CI/Deploy separately; **no** Deployed until green deploy. **Marketplace tip `92424682` tip-CI FAILURE** ([`49193279481`](https://github.com/mshall/kiorly-marketplace/actions/runs/49193279481); `api-integration (4)` / `growth-ingest.int.spec.ts` expected 429 got 202); Deploy **SKIPPED**; hotfix branch pending; **not Deployed**. **Hotfix [#234](https://github.com/mshall/kiorly-marketplace/pull/234) tip `ef622db`:** growth rate-limit minute-edge; FIXTURE_TESTED local 28/28; CI **IN_PROGRESS**; **priority over Wave merges**; merge when PR-CI green → main; **not Deployed**. **FINAL-017 Pharmacy [#27](https://github.com/mshall/kiorly-pharmacy/pull/27) tip `fe419b4`:** PR-`CI_VERIFIED` 3/3 + **MERGED** (`c151b040`); FINAL-017 Pharmacy closed for PR; main tip CI [`49197859956`](https://github.com/mshall/kiorly-pharmacy/actions/runs/49197859956) queued — track tip CI/Deploy separately; **no** Deployed. **Account [#70](https://github.com/mshall/kiorly-account/pull/70) MERGED** tip `6b3df396` (prefer-over-#68; #68 **CLOSED** superseded); #64 remains **OPEN** (no cutover); main `ci` queued — **no** Deployed until green; **FINAL-013** unblocked for WS3. **Pharmacy main tip `5ef047f8`:** #27 merge CI `c151b040` cancelled (superseded); tip CI queued / Deploy SKIPPED — **no** Deployed until tip succeeds. **#215 tip `3bcce86d` + #221 tip `25f07784`:** PR-`CI_VERIFIED` 13/13 each; **hold merge** until hotfix #234 + marketplace main tip green; **not Deployed**. **MERGED:** #222/`346d337e` → #236/`f7c669c4` → #223/`d39dc629` (current tip; Wave3 #218–#223 complete; CI→Deploy; **not Deployed**). ENT-03 OpenAPI tip-fix pending. Remain OPEN: #224/#225/#229/#238 (+ Clinic tip Deploy). **FINAL-015 [#238](https://github.com/mshall/kiorly-marketplace/pull/238) tip `2dae56da`** (← `7c449ca8` CI_FAILED) CI **IN_PROGRESS** — hold merge until green. **#229 tip `c2b045a0`** (← `9b804bc9` CI_FAILED; WS5 OpenAPI/INTERNAL_ROLES + migration uniqueness) CI **IN_PROGRESS** — **hold merge** until Main CI tip hotfix lands green; flag OFF. **#224 tip `62c51322`** / **#225 tip `30214407`** / #238/`7c449ca8` CI **IN_PROGRESS** — **hold merge until green**. **Pharmacy tip `8a6c0270` tip-`DEPLOYED_TEST`** (#29; CI+Deploy SUCCESS). Clinic tip **`aa64ccd4` tip-`DEPLOYED_TEST`** (#197 MERGED; Deploy `49204282852` SUCCESS). Marketplace tip **`6bd68fc2`** (#225 MERGED). Tip CI `49228733292` IN_PROGRESS; Deploy `49228812024` pending. Prior `c33b6632` tip-CI SUCCESS; Deploy `49227861509` IN_PROGRESS; `49228552571` CANCELLED. tip-`DEPLOYED_TEST` when Deploy SUCCESS on **current tip** (prefer `6bd68fc2`). #224/`134c7111` merge-on-green; #229/`8935383a` merge-on-green. #243 **CLOSED**. FINAL-016 held; no LEGACY_BROAD. [#239](https://github.com/mshall/kiorly-marketplace/pull/239) **CLOSED**. Account/Lab tip-**`DEPLOYED_TEST`**. Workspace #167/`ae36936`. Never #64. No live flags. Follow-up [#171](https://github.com/mshall/kiorly-workspace/pull/171).


**Still `EXTERNAL_APPROVAL_REQUIRED` / `BLOCKED_FOUNDER` (not engineering excuses):** Cognito privileged-pool MFA UAT; Gate D live money; live R-17 apply with MAPR approval; `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE=false` on kx-test; second-market seats; production IdP mode changes. Merging Wave 1–2 PRs ≠ programme complete / LIVE_ACTIVATED.

---

# 0. Index — all required IDs

> Titles below are **FINAL-001 canonical** (exact). Prior alternate meanings → §HIST. Tip/CI columns in concurrent tables above are unchanged.

| ID | Title | Provenance | Pri | Status | Gate now | Owning repo |
|---|---|---|---|---|---|---|
| IDP-01 | Provider abstraction layer | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-02 | Canonical identity independence | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-03 | Identity provider configuration model | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-04 | Supported operating modes | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-05 | Identity Provider Management Center | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace (+ account contracts) |
| IDP-06 | Identity provider permissions and governance | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-07 | Safe identity provider change lifecycle | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| IDP-08 | Bidirectional migration engine | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | kiorly-account |
| IDP-09 | Session and token security during coexistence | CANONICAL | P1 | NOT_STARTED | ENGINEERING incomplete | kiorly-account |
| IDP-10 | Prevention of administrative lockout | CANONICAL | P0 | NOT_STARTED | ENGINEERING incomplete | account |
| IDP-11 | Controlled rollback | CANONICAL | P1 | NOT_STARTED | ENGINEERING incomplete | kiorly-account |
| IDP-12 | Monitoring, reliability and provider comparison | CANONICAL | P2 | NOT_STARTED | ENGINEERING incomplete | account + marketplace |
| IDP-13 | Cloud placement and regional independence | CANONICAL | P0 | NOT_STARTED | EXTERNAL_APPROVAL_REQUIRED | account + infra |
| IDP-14 | Completion of existing Keycloak work | CANONICAL | P1 | NOT_STARTED | EXTERNAL_APPROVAL_REQUIRED | account |
| IDP-15 | Multi-provider acceptance tests | CANONICAL | P0 | NOT_STARTED | ENGINEERING + EXTERNAL | account |
| IDP-A..L | see §2 (canonical acceptance titles) | CANONICAL | P0/P1 | see §2 | see §2 | account |
| SEC-01 | Full-dimensional ABAC | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-02 | Authorization coverage across all domains | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-03 | Customer Success authorization correction | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-04 | Generalized persistent role migration | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| SEC-05 | Privileged MFA, JIT and Break Glass | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete + EXTERNAL for live UAT | marketplace |
| SEC-06 | Cross-service emergency controls | CANONICAL | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace + account |
| SEC-07 | Healthcare data protection and audit | CANONICAL | P0 | NOT_STARTED | ENGINEERING incomplete | account |
| FIN-01 | Authoritative cross-vertical billing contracts | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| FIN-02 | Executive Intelligence Center | CANONICAL | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| FIN-03 | Financial management and commercial governance | CANONICAL | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace Pay |
| OPS-01 | Complete Customer Success Center | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-02 | Product Adoption Analytics | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-03 | Renewal and Retention Management | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-04 | Organization, Facility and Branch Registry | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-05 | Patient Account Administration | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-06 | Enterprise Support and Unified Operations | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| OPS-07 | Marketplace and Business Administration | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-01 | Marketing and Growth Center | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-02 | Enterprise Content Management System | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-03 | Unified Reporting Center | CANONICAL | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-04 | Generalized Secure Export Framework | CANONICAL | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-05 | Compliance Center | CANONICAL | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-06 | Platform Health and Incident Operations | CANONICAL | P0 | IN_PROGRESS | ENGINEERING incomplete | account + marketplace |
| ENT-07 | Custom Roles and Access Reviews | CANONICAL | P1 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| ENT-08 | Configuration, Feature Flags and Approval Governance | CANONICAL | P2 | IN_PROGRESS | ENGINEERING incomplete | marketplace |
| UX-01 | Complete authenticated administrative workflows | CANONICAL | P0 | NOT_STARTED | ENGINEERING incomplete | marketplace |
| UX-02 | Enterprise tables, forms and responsive design | CANONICAL | P1 | NOT_STARTED | ENGINEERING incomplete | account + marketplace |
| AZ-A..AZ-Z | A–Z business acceptance (Final Runtime Integration directive; [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md)) | CANONICAL | P0 | IN_PROGRESS (0/26 complete) | see §8 | marketplace + account + verticals |
| K01–K20 | Identity acceptance suite | CANONICAL | P0 | LOCAL only; hosted UNVERIFIED | not LIVE_ACTIVATED | account |

---

# 1. Multi-IdP workstream (IDP-01..15)


### IDP-01

| Field | Value |
|---|---|
| Requirement ID | IDP-01 |
| Title | Provider abstraction layer |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity |
| Owner | Passport / IdP wave |
| Dependencies | Founder multi-IdP decision (recorded) |
| Existing implementation | Wave 1 on [#67](https://github.com/mshall/kiorly-account/pull/67): `packages/idp-provider` CognitoAdapter+KeycloakAdapter + contracts (`c9b068fa`) + lockfile sync (`80129dd`). Main: Cognito path + soft Keycloak packaging on #64 only. |
| Exact remaining defect | Abstraction not on `main`; no product runtime uses adapters; Wave 1 unmerged. |
| Required change | Merge Wave 1 package (#67 CI green); keep default COGNITO_ONLY; do not force #64 cutover. |
| Acceptance criteria | Capability matrix tests green; both adapters implement IdpProviderAdapter; honest unsupported capabilities throw (no silent fallback). |
| Expected evidence | FIXTURE_TESTED vitest on package; CI_VERIFIED on merge tip |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) **OPEN** (docs also [#165](https://github.com/mshall/kiorly-workspace/pull/165)) |
| Commit SHA | head **`b90a9c9`** (`c9b068fa` + `80129dd`) |
| Test/CI/Deploy | PR `ci` [`49176477417`](https://github.com/mshall/kiorly-account/actions/runs/49176477417) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged; not tip) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | target ENGINEERING_COMPLETE |

### IDP-02

| Field | Value |
|---|---|
| Requirement ID | IDP-02 |
| Title | Canonical identity independence |
| Parent | Multi-IdP / IDP-01 |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity |
| Owner | Passport |
| Dependencies | IDP-01 |
| Existing implementation | Canonical mapping sketch in `identity-mapping.ts` (branch). |
| Exact remaining defect | No durable issuer+subject binding store on main; risk of email/phone auto-link if rushed. |
| Required change | Additive binding model; uniqueness (issuer, subject); never auto-link by email/phone/name alone. |
| Acceptance criteria | Two providers can bind to one canonical sub only via explicit link; orphaned bindings detectable. |
| Expected evidence | FIXTURE_TESTED + migration if schema |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) (with IDP-01) |
| Commit SHA | head **`b90a9c9`** |
| Test/CI/Deploy | PR `ci` **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-03

| Field | Value |
|---|---|
| Requirement ID | IDP-03 |
| Title | Identity provider configuration model |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity config |
| Owner | Passport |
| Dependencies | IDP-01 |
| Existing implementation | `config/idp.json` + Wave 1 `multiProvider` config model on branch. |
| Exact remaining defect | Versioned multi-provider scopes not on main; secrets discipline must stay refs-only. |
| Required change | Ship versioned env/market/population scopes; trusted issuer allow-lists; secret refs only. |
| Acceptance criteria | Invalid issuer rejected; Cognito continuation config remains default. |
| Expected evidence | FIXTURE_TESTED config tests |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) (with IDP-01) |
| Commit SHA | head **`b90a9c9`** |
| Test/CI/Deploy | PR `ci` **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-04

| Field | Value |
|---|---|
| Requirement ID | IDP-04 |
| Title | Supported operating modes |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Identity ops |
| Owner | Passport |
| Dependencies | IDP-01, IDP-03 |
| Existing implementation | Modes enum + transition guards on branch; default `COGNITO_ONLY`. |
| Exact remaining defect | Mode machine not wired to runtime on main; no audit of transitions. |
| Required change | Enforce allowed transitions; reject COGNITO_ONLY→KEYCLOAK_ONLY jumps; no silent failover. |
| Acceptance criteria | Transition tests; unauthorized mode change denied; auth failure never silently switches provider. |
| Expected evidence | FIXTURE_TESTED |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) (with IDP-01) |
| Commit SHA | head **`b90a9c9`** |
| Test/CI/Deploy | PR `ci` **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-05

| Field | Value |
|---|---|
| Requirement ID | IDP-05 |
| Title | Identity Provider Management Center |
| Parent | Multi-IdP |
| Priority | P1 |
| Owning repo | kiorly-marketplace (Account #67 contracts) |
| Domain | Ops UX — Identity Provider Management Center |
| Owner | CC + Passport |
| Dependencies | IDP-01..04, IDP-06 |
| Existing implementation | Concurrent [#213](https://github.com/mshall/kiorly-marketplace/pull/213) `2be9bfd2`: Global › Identity & Access nav + stubs; Nest `identity-providers` routes; thin DTO seam mirroring Account `@kiorly/idp-provider`; `identity.provider.*` permissions; flag `CONTROL_CENTER_IDENTITY_PROVIDERS_ENABLED` default OFF. Workspace handoff [#166](https://github.com/mshall/kiorly-workspace/pull/166). |
| Exact remaining defect | Not on `main`; live OIDC probe / migration engine out of scope; flag OFF; PR-`CI_VERIFIED` 13/13; **not tip Deployed**. |
| Required change | Land #213 after CI green; keep Cognito default; no forced Keycloak cutover (#64). |
| Acceptance criteria | Operators can view provider health/mode without product-super auto-grants; mutations step-up + emergency gate. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED` → tip-`CI_VERIFIED` → `DEPLOYED_TEST` |
| PR | [#213](https://github.com/mshall/kiorly-marketplace/pull/213) **OPEN**; docs [#166](https://github.com/mshall/kiorly-workspace/pull/166) |
| Commit SHA | `2be9bfd2` |
| Test/CI/Deploy | PR `ci` [`49184336885`](https://github.com/mshall/kiorly-marketplace/actions/runs/49184336885) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-06

| Field | Value |
|---|---|
| Requirement ID | IDP-06 |
| Title | Identity provider permissions and governance |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | RBAC |
| Owner | Passport |
| Dependencies | IDP-01 |
| Existing implementation | `identity.provider.*` keys on branch (`view`,`configure`,`mode.transition`,`migrate.plan`,`migrate.apply`,`rollback`,`health.read`,`binding.manage`). |
| Exact remaining defect | Keys not enforced in marketplace/Passport guards on main; product supers must not auto-receive. |
| Required change | Wire permissions into guards; document grants for platform_owner only by default. |
| Acceptance criteria | marketplace_super_admin / business_super_admin denied IdP mutate without explicit seat. |
| Expected evidence | FIXTURE_TESTED deny tests |
| PR | [#67](https://github.com/mshall/kiorly-account/pull/67) (with IDP-01) |
| Commit SHA | head **`b90a9c9`** |
| Test/CI/Deploy | PR `ci` **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-07

| Field | Value |
|---|---|
| Requirement ID | IDP-07 |
| Title | Safe identity provider change lifecycle |
| Parent | Multi-IdP / IDP-05 |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | IdP lifecycle governance |
| Owner | CC + Passport |
| Dependencies | IDP-05, IDP-03/04 |
| Existing implementation | Concurrent [#213](https://github.com/mshall/kiorly-marketplace/pull/213): governed lifecycle state machine with invalid-transition rejection (no boolean toggle activation). |
| Exact remaining defect | Not on `main`; IDP-08 live migration engine / OIDC probe still out of scope. **Note:** an earlier RECONSTRUCTED title ("token trust boundary") is deferred — issuer/audience hardening remains required under coexistence but is not the Final Directive IDP-07 title used by Wave #213. |
| Required change | Land lifecycle with IDP-05; reject illegal mode/activation transitions; audit transitions. |
| Acceptance criteria | Illegal lifecycle transitions denied; Cognito remains default; no silent provider flip. |
| Expected evidence | FIXTURE_TESTED → CI → Deploy |
| PR | [#213](https://github.com/mshall/kiorly-marketplace/pull/213) **OPEN** |
| Commit SHA | `2be9bfd2` |
| Test/CI/Deploy | PR `ci` [`49184336885`](https://github.com/mshall/kiorly-marketplace/actions/runs/49184336885) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-08

| Field | Value |
|---|---|
| Requirement ID | IDP-08 |
| Title | Bidirectional migration engine |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Migration |
| Owner | Passport |
| Dependencies | IDP-01..04, IDP-02 |
| Existing implementation | Concurrent Wave 3 [#68](https://github.com/mshall/kiorly-account/pull/68) **`c5b68b6`** (merged main + HTMLElement calc-mount fix; supersedes `aed9c128`): bidirectional Cognito↔Keycloak migration engine (pointer; not tip Deploy). Wave 1 eligibility stub superseded on branch. |
| Exact remaining defect | Not on `main`; PR-`CI_VERIFIED` 5/5 on `c5b68b6`; live apply still EXTERNAL; **not Deployed**. |
| Required change | Land #68 after review; dry-run/apply/rollback without deleting Cognito pools on incomplete migration; do not treat #64 as cutover. |
| Acceptance criteria | Dry-run report; apply requires IDP-06 migrate.apply + founder ref; rollback tested. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED`; live apply EXTERNAL |
| PR | [#68](https://github.com/mshall/kiorly-account/pull/68) **OPEN** |
| Commit SHA | **`c5b68b6`** |
| Test/CI/Deploy | PR `ci` [`49186571611`](https://github.com/mshall/kiorly-account/actions/runs/49186571611) **SUCCESS** → PR-**`CI_VERIFIED`** (5/5; unmerged; not tip Deployed) |
| Status | IN_PROGRESS |
| Genuine external blocker | live apply needs founder |
| Programme gate | ENGINEERING_COMPLETE then EXTERNAL for LIVE |

### IDP-09

| Field | Value |
|---|---|
| Requirement ID | IDP-09 |
| Title | Session and token security during coexistence |
| Parent | Multi-IdP |
| Priority | P1 |
| Owning repo | kiorly-account |
| Domain | Sessions / tokens |
| Owner | Passport |
| Dependencies | IDP-01, IDP-04 COEXISTENCE |
| Existing implementation | Prior RECONSTRUCTED "session revoke + back-channel" work → `HIST-IDP-09-session-revoke-backchannel` (local back-channel fixtures). |
| Exact remaining defect | Canonical coexistence session/token security (confusion, binding, revoke fan-out) not delivered under this title. |
| Required change | Session + token security controls for COEXISTENCE; preserve revoke/back-channel under HIST as input. |
| Acceptance criteria | No token confusion across issuers; coexistence sessions revoke safely; audited. |
| Expected evidence | LOCAL_E2E then DEPLOYED_TEST |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | NOT_STARTED |
| Genuine external blocker | none for eng; pool apply for Cognito UAT |
| Programme gate | ACTIVATION_READY |

### IDP-10

| Field | Value |
|---|---|
| Requirement ID | IDP-10 |
| Title | Prevention of administrative lockout |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Admin recovery / lockout |
| Owner | Passport + Founder |
| Dependencies | IDP-07 lifecycle; IDP-L administrative recovery |
| Existing implementation | Prior RECONSTRUCTED MFA/step-up parity → `HIST-IDP-10-mfa-stepup-parity` (still BLOCKED_FOUNDER for Cognito pool UAT; runbook COGNITO_MFA_PILOT_RUNBOOK.md). |
| Exact remaining defect | Canonical admin-lockout prevention controls not scoped under this title. |
| Required change | Design + implement lockout prevention / recovery for IdP changes; keep MFA parity evidence under HIST. |
| Acceptance criteria | Operators cannot lock themselves out of IdP administration; recovery path documented + tested. |
| Expected evidence | FIXTURE_TESTED → CI_VERIFIED; live UAT may be BLOCKED_FOUNDER |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | NOT_STARTED |
| Genuine external blocker | live MFA UAT remains under HIST / SEC-05 |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-11

| Field | Value |
|---|---|
| Requirement ID | IDP-11 |
| Title | Controlled rollback |
| Parent | Multi-IdP |
| Priority | P1 |
| Owning repo | kiorly-account |
| Domain | Migration rollback |
| Owner | Passport |
| Dependencies | IDP-08, IDP-G |
| Existing implementation | Prior RECONSTRUCTED client registry portability → `HIST-IDP-11-client-registry-portability` (config clients; K02 LOCAL_FIXTURE_MAPPED). |
| Exact remaining defect | Controlled rollback of provider/migration changes not delivered under this title. |
| Required change | Rollback procedures + tests keeping Cognito primary on incomplete migration. |
| Acceptance criteria | Rollback restores safe Cognito-default operation; audited; no secret leakage. |
| Expected evidence | FIXTURE_TESTED |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | NOT_STARTED |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### IDP-12

| Field | Value |
|---|---|
| Requirement ID | IDP-12 |
| Title | Monitoring, reliability and provider comparison |
| Parent | Multi-IdP / OPS |
| Priority | P2 |
| Owning repo | kiorly-account + marketplace |
| Domain | Observability / comparison |
| Owner | Ops |
| Dependencies | IDP-01 healthCheck |
| Existing implementation | Prior RECONSTRUCTED IdP health → `HIST-IDP-12-idp-health-observability` (adapter healthCheck contract only). |
| Exact remaining defect | Monitoring, reliability SLOs, and provider comparison UI/API not delivered. |
| Required change | Health + reliability signals + comparison views without PHI. |
| Acceptance criteria | Unhealthy provider visible; comparison metrics honest; AR/EN. |
| Expected evidence | BUILT + DEPLOYED_TEST |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | NOT_STARTED |
| Genuine external blocker | alert recipients |
| Programme gate | ACTIVATION_READY |

### IDP-13

| Field | Value |
|---|---|
| Requirement ID | IDP-13 |
| Title | Cloud placement and regional independence |
| Parent | Multi-IdP |
| Priority | P0 |
| Owning repo | kiorly-account / infra |
| Domain | Placement / residency |
| Owner | Founder + Passport |
| Dependencies | OpenTofu; data-residency gates |
| Existing implementation | Prior RECONSTRUCTED secret refs + tofu → `HIST-IDP-13-secret-refs-tofu` (refs-only standing rule). |
| Exact remaining defect | Cloud placement / regional independence for IdP backends not delivered under this title. |
| Required change | Placement model independent of a single cloud/region assumption; secrets remain refs-only (HIST). |
| Acceptance criteria | Documented placement independence; no secret material in repo. |
| Expected evidence | DEPLOYED_TEST after founder apply where infra changes |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | tofu (founder) |
| Status | NOT_STARTED |
| Genuine external blocker | founder tofu/AWS |
| Programme gate | EXTERNAL_APPROVAL_REQUIRED |

### IDP-14

| Field | Value |
|---|---|
| Requirement ID | IDP-14 |
| Title | Completion of existing Keycloak work |
| Parent | Multi-IdP |
| Priority | P1 |
| Owning repo | kiorly-account |
| Domain | Keycloak packaging |
| Owner | Passport |
| Dependencies | IDP-01..04; account #64 harvest only |
| Existing implementation | Prior RECONSTRUCTED kx-test dual-provider rehearsal → `HIST-IDP-14-kxtest-dual-provider-rehearsal`. Soft Keycloak packaging on #64 **MERGED** tip `2ad7f5ca` tip-`DEPLOYED_TEST` (cutover **OFF** — **not** live cutover). |
| Exact remaining defect | Existing Keycloak work incomplete; must not force cutover. |
| Required change | Complete Keycloak packaging/ops readiness under Cognito-default programme; harvest #64 without merging as cutover. |
| Acceptance criteria | Keycloak work complete for independent operation path; Cognito remains default; #64 not mandatory cutover. |
| Expected evidence | CI_VERIFIED on packaging; DEPLOYED_TEST only when founder applies non-prod |
| PR | #64 harvest only |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | NOT_STARTED |
| Genuine external blocker | founder AWS capacity for hosted Keycloak |
| Programme gate | EXTERNAL_APPROVAL_REQUIRED |

### IDP-15

| Field | Value |
|---|---|
| Requirement ID | IDP-15 |
| Title | Multi-provider acceptance tests |
| Parent | Multi-IdP / IDP-A..L |
| Priority | P0 |
| Owning repo | kiorly-account |
| Domain | Acceptance tests |
| Owner | Passport |
| Dependencies | IDP-01..14, IDP-A..L, identity-k-suite.json |
| Existing implementation | Prior RECONSTRUCTED K01–K20 evidence pack → `HIST-IDP-15-evidence-pack-k01-k20` (LOCAL_FIXTURE_MAPPED; awsTestStatus UNVERIFIED @ `0738b8e4`). |
| Exact remaining defect | Multi-provider acceptance tests for canonical IDP-A..L not closed. |
| Required change | Automated + hosted acceptance covering IDP-A..L; never claim PASS from mapping alone. |
| Acceptance criteria | IDP-A..L evidence recorded with evidence labels; Cognito default preserved. |
| Expected evidence | CI artifact + SIGNED_IN where applicable |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | live multi-provider suite UNVERIFIED |
| Status | NOT_STARTED |
| Genuine external blocker | hosted IdP + founder for PASS claims |
| Programme gate | EXTERNAL for LIVE_ACTIVATED |

---

# 2. Multi-IdP acceptance scenarios (IDP-A..L) — CANONICAL (FINAL-001)

> Titles are FINAL-001 exact (`CANONICAL_REQUIREMENTS.md`). Pre–FINAL-001 reconstructed scenario titles → §HIST (`HIST-IDP-A-…` … `HIST-IDP-L-…`). Cognito remains default; no forced Keycloak cutover; #64 not a cutover merge.

> **CLOSE-037:** acceptance text is verbatim in [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md). Use actual provider-issued tokens and synthetic accounts in approved isolated environments; do not substitute helper tests for actual migration. Real-user production migration is **not** required to qualify these engineering scenarios — so none of them is founder-blocked by default. Owner: WS2 (CLOSE-008..016).

| ID | Title | Pri | Status | Must prove (canonical) | Gate |
|---|---|---|---|---|---|
| IDP-A | Cognito continuation | P0 | PARTIAL (prod Cognito path exists; multi-adapter may lag tip) | Existing approved Cognito authentication path continues without migration | ACTIVATION_READY |
| IDP-B | Keycloak independent operation | P0 | NOT_STARTED | Actual Keycloak-issued authentication, MFA, authorization, logout and session revocation (isolated env; #64 not cutover) | ENGINEERING_COMPLETE |
| IDP-C | Controlled coexistence | P0 | NOT_STARTED | Different approved populations use different providers without identity duplication or authorization leakage | ENGINEERING_COMPLETE |
| IDP-D | Cognito-to-Keycloak migration | P0 | NOT_STARTED | Actual isolated provider migration preserving canonical identity and domain ownership | ENGINEERING_COMPLETE |
| IDP-E | Keycloak-to-Cognito migration | P0 | NOT_STARTED | Supported reverse migration including required credential re-enrollment | ENGINEERING_COMPLETE |
| IDP-F | Privileged workforce migration | P0 | NOT_STARTED | MFA, scoped assignments, trusted approval, administrative login, session revocation and recovery | ENGINEERING_COMPLETE |
| IDP-G | Migration rollback | P0 | NOT_STARTED | Restoration of approved routing, identity reconciliation and session invalidation | ENGINEERING_COMPLETE |
| IDP-H | Provider failure | P0 | NOT_STARTED | Outage handling without authentication bypass, unsafe fallback or assurance downgrade | ENGINEERING_COMPLETE |
| IDP-I | Token confusion prevention | P0 | NOT_STARTED | Cross-issuer, cross-audience, cross-realm, cross-environment and unauthorized provider tokens denied | ENGINEERING_COMPLETE |
| IDP-J | Unauthorized provider change denial | P0 | NOT_STARTED | Unauthorized Marketplace, Business and Global staff cannot change authentication-provider configuration | ENGINEERING_COMPLETE |
| IDP-K | Concurrent activation protection | P0 | NOT_STARTED | Only one authorized configuration transition executes for a given scope and version | ENGINEERING_COMPLETE |
| IDP-L | Administrative recovery | P0 | NOT_STARTED | Independently recoverable administrative access after an isolated failed provider transition | ENGINEERING_COMPLETE |

---

# 3. Security workstream (SEC-01..07)


### SEC-01

| Field | Value |
|---|---|
| Requirement ID | SEC-01 |
| Title | Full-dimensional ABAC |
| Parent | Final Directive SEC |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | ABAC |
| Owner | CC auth |
| Dependencies | CC-SUP-002/004; scoped-role-assignments |
| Existing implementation | Tuple ABAC for product/country/org/tenant BUILT on tip `d806f694`. Concurrent [#212](https://github.com/mshall/kiorly-marketplace/pull/212) `97ba6edb`: full-dimension scope catalog extension (vertical, legalEntity, facility, branch, resourceType/Id, dataClassification, sessionAssurance, approvalRequired, effectivity). |
| Exact remaining defect | Extra dimensions not in kernel on main; Cartesian mix risk if partially added; unmerged. |
| Required change | Merge #212 (PR CI green); extend assignment/query kernel atomically; forbid Cartesian combination across seats; tests for forbidden combos. |
| Acceptance criteria | One assignment authorizes whole operation; mixed dimensions never synthesize a third seat. |
| Expected evidence | FIXTURE_TESTED + LOCAL_E2E |
| PR | [#212](https://github.com/mshall/kiorly-marketplace/pull/212) **OPEN** (docs [#165](https://github.com/mshall/kiorly-workspace/pull/165)) |
| Commit SHA | `97ba6edb` |
| Test/CI/Deploy | PR `ci` [`49175287819`](https://github.com/mshall/kiorly-marketplace/actions/runs/49175287819) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged; not tip) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### SEC-02

| Field | Value |
|---|---|
| Requirement ID | SEC-02 |
| Title | Authorization coverage across all domains |
| Parent | SEC-01 / Final Directive |
| Priority | P1 |
| Owning repo | kiorly-marketplace |
| Domain | Authorization coverage |
| Owner | CC auth |
| Dependencies | SEC-01 |
| Existing implementation | Concurrent Wave 3 [#217](https://github.com/mshall/kiorly-marketplace/pull/217) **`d1726ad6`** advances coverage via admin inventory + fitness gates (historical title → `HIST-SEC-02-admin-operation-inventory`). Tip inventory lint remains. |
| Exact remaining defect | Not on `main`; PR-`CI_VERIFIED` 13/13 on `d1726ad6`; **not Deployed**; full cross-domain coverage still open. |
| Required change | Land #217 after review; extend coverage across all CC domains under SEC-01 dimensions. |
| Acceptance criteria | Every admin domain operation authorized/declared; undeclared use fails fitness. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED` → tip |
| PR | [#217](https://github.com/mshall/kiorly-marketplace/pull/217) **OPEN** |
| Commit SHA | **`d1726ad6`** |
| Test/CI/Deploy | PR `ci` [`49186697330`](https://github.com/mshall/kiorly-marketplace/actions/runs/49186697330) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### SEC-03

| Field | Value |
|---|---|
| Requirement ID | SEC-03 |
| Title | Customer Success authorization correction |
| Parent | Final Directive SEC / OPS-01 |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | Customer Success authorization |
| Owner | CC Business |
| Dependencies | assignment-scoped-query; CS Center |
| Existing implementation | [#211](https://github.com/mshall/kiorly-marketplace/pull/211) `20c78c92` assignment-preserving markets for CS (historical phrasing → `HIST-SEC-03-cs-assignment-scoped-markets`). CS API #197 flag OFF. |
| Exact remaining defect | Main tip may still derive CS markets from flat-role helpers when structured seats exist until #211 merges. |
| Required change | Merge #211 (PR CI green): CS authorization correction; parity with tickets. |
| Acceptance criteria | Structured seat EG-only cannot see SA CS orgs; unit SEC-03 green on tip. |
| Expected evidence | FIXTURE_TESTED → CI_VERIFIED → DEPLOYED_TEST |
| PR | [#211](https://github.com/mshall/kiorly-marketplace/pull/211) **OPEN** (docs [#165](https://github.com/mshall/kiorly-workspace/pull/165)) |
| Commit SHA | `20c78c92` |
| Test/CI/Deploy | PR `ci` [`49174880775`](https://github.com/mshall/kiorly-marketplace/actions/runs/49174880775) **SUCCESS** → PR-**`CI_VERIFIED`** (unmerged; not tip) |
| Status | IN_PROGRESS |
| Genuine external blocker | none |
| Programme gate | ENGINEERING_COMPLETE |

### SEC-04

| Field | Value |
|---|---|
| Requirement ID | SEC-04 |
| Title | Generalized persistent role migration |
| Parent | Final Directive SEC / R-17 migration depth |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | Persistent role migration |
| Owner | CC auth |
| Dependencies | Account #59 MAPR path; SEC-01 dimensions |
| Existing implementation | Concurrent [#214](https://github.com/mshall/kiorly-marketplace/pull/214) `0074136e`: generalized persistent seat migration beyond `super_admin → platform_owner` to ops/finance/support/growth (exact structured bindings; dry-run; privilege-expansion detection; last Platform Owner protection; session revoke hooks). Does **not** flip `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE`. **Prior MATRIX_CROSSWALK title** ("Fail-closed claims + tuple isolation") remains **CLOSED on tip** via #196/#205 — not this Final Directive ID. |
| Exact remaining defect | Not on `main`; PR-`CI_VERIFIED` (13/13); live MAPR apply + `LEGACY_BROAD=false` are founder/EXTERNAL; **not tip Deployed**. |
| Required change | Merge #214 (PR CI green 13/13); keep MAPR approval path; no auto-convert every historical Super Admin → unrestricted Platform Owner. |
| Acceptance criteria | Dry-run + bindings for product/country/vertical/org/tenant/resource/permissions/effectivity; privilege expansion detected; last owner protected. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED` → tip then EXTERNAL for live apply |
| PR | [#214](https://github.com/mshall/kiorly-marketplace/pull/214) **OPEN** |
| Commit SHA | `0074136e` |
| Test/CI/Deploy | PR `ci` [`49183880194`](https://github.com/mshall/kiorly-marketplace/actions/runs/49183880194) **SUCCESS** → PR-**`CI_VERIFIED`** (13/13; unmerged; not tip Deployed) |
| Status | IN_PROGRESS |
| Genuine external blocker | live apply / env flip = founder (SEC-06) |
| Programme gate | ENGINEERING_COMPLETE (then EXTERNAL for LIVE) |

### SEC-05

| Field | Value |
|---|---|
| Requirement ID | SEC-05 |
| Title | Privileged MFA, JIT and Break Glass |
| Parent | Final Directive §23 / CC-SUP-008 |
| Priority | P0 |
| Owning repo | kiorly-marketplace |
| Domain | Privileged MFA / JIT / Break Glass |
| Owner | CC auth |
| Dependencies | SEC-07 holder UAT; existing break-glass + JIT PAM |
| Existing implementation | Concurrent Wave 3 [#221](https://github.com/mshall/kiorly-marketplace/pull/221) **`508a6a50`**: `privileged-access.ts` (trusted MFA assurance, provider-switch bypass denial, privileged session idle/max-age opt-in, standing owner ≠ unrestricted emergency, Break Glass lifecycle checklist, record-only security notifications) + FIXTURE_TESTED unit specs. **Prior MATRIX_CROSSWALK** "Emergency mutation gates" (#186/#208) remains **CLOSED on tip**. |
| Exact remaining defect | Not on `main`; Cognito MFA UAT / live step-up flags remain **BLOCKED_FOUNDER**; no live MFA-verified Break Glass on kx-test. |
| Required change | Land #221 after CI green; keep `CONTROL_CENTER_LEGACY_BROAD_WORKSPACE` unflipped; Cognito pool MFA + holder enrol = founder (SEC-07). |
| Acceptance criteria | Scaffolding refuses provider-switch bypass; privileged session policy opt-in; Break Glass checklist recorded; live step-up remains external. |
| Expected evidence | FIXTURE_TESTED → PR-`CI_VERIFIED` → tip; live MFA = SIGNED_IN_VERIFIED (founder) |
| PR | [#221](https://github.com/mshall/kiorly-marketplace/pull/221) **OPEN** |
| Commit SHA | **`508a6a50`** |
| Test/CI/Deploy | PR `ci` [`49187234302`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187234302) **IN_PROGRESS**; **FIXTURE_TESTED**; **not Deployed** |
| Status | IN_PROGRESS |
| Genuine external blocker | Cognito MFA UAT / live step-up = **BLOCKED_FOUNDER** (SEC-07) |
| Programme gate | ENGINEERING_COMPLETE (eng) + EXTERNAL_APPROVAL_REQUIRED (live UAT) |

### SEC-06

| Field | Value |
|---|---|
| Requirement ID | SEC-06 |
| Title | Cross-service emergency controls |
| Parent | Final Directive SEC |
| Priority | P0 |
| Owning repo | kiorly-marketplace + account |
| Domain | Emergency controls |
| Owner | Founder + CC |
| Dependencies | Kill-switch HIST work; SEC-05 |
| Existing implementation | Prior MATRIX_CROSSWALK legacy-broad retirement → `HIST-SEC-06-legacy-broad-retirement` (still EXTERNAL / `LEGACY_BROAD` unflipped). Tip kill switches remain under HIST-OPS-05. |
| Exact remaining defect | Canonical cross-service emergency controls not delivered under this title. |
| Required change | Cross-service emergency control plane; keep LEGACY_BROAD flip under HIST (founder). |
| Acceptance criteria | Emergency controls span services safely; audited; no silent broad workspace grants. |
| Expected evidence | FIXTURE_TESTED → CI_VERIFIED; env flips may be BLOCKED_FOUNDER |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | NOT_STARTED |
| Genuine external blocker | founder env flip remains under HIST-SEC-06 |
| Programme gate | ENGINEERING_COMPLETE |

### SEC-07

| Field | Value |
|---|---|
| Requirement ID | SEC-07 |
| Title | Healthcare data protection and audit |
| Parent | Final Directive SEC |
| Priority | P0 |
| Owning repo | marketplace + account |
| Domain | Healthcare data protection / audit |
| Owner | CC + Founder |
| Dependencies | Audit Center HIST; consent/PHI rules |
| Existing implementation | Prior MATRIX_CROSSWALK Cognito MFA / Break Glass holder proof → `HIST-SEC-07-cognito-mfa-break-glass-holder` (still BLOCKED_FOUNDER for holder MFA UAT). |
| Exact remaining defect | Canonical healthcare data protection + audit under this ID not scoped/delivered. |
| Required change | Protection + audit controls for healthcare data in CC paths; keep MFA holder proof under HIST. |
| Acceptance criteria | PHI boundaries enforced; audit evidence without logging PHI; AR/EN where UI. |
| Expected evidence | FIXTURE_TESTED → CI_VERIFIED |
| PR | — |
| Commit SHA | — |
| Test/CI/Deploy | — |
| Status | NOT_STARTED |
| Genuine external blocker | Cognito MFA holder UAT remains under HIST-SEC-07 |
| Programme gate | ENGINEERING_COMPLETE |

---

# 4. Finance (FIN-01..03)

| ID | Title | Pri | Repo | Existing | Remaining defect | Required change | Status | Gate | External blocker |
|---|---|---|---|---|---|---|---|---|---|
| FIN-01 | Authoritative cross-vertical billing contracts | P0 | marketplace | Concurrent [#215](https://github.com/mshall/kiorly-marketplace/pull/215) **MERGED** **`0a8de5e9`**: authoritative billing read contracts (estimated/recognized/unavailable/cash); org×catalogue price never labelled contracted MRR; Clinic SoT **UNAVAILABLE** out-of-process. **Prior MATRIX_CROSSWALK** "Finance scope isolation" (#142) remains **CLOSED on tip** | On tip chain through `04090e2f`; vertical SoR gaps honest | Tip CI→Deploy for `04090e2f`; no fabricated zeros; Gate D untouched; no live flags | **MERGED** (await tip Deploy) | ENGINEERING_COMPLETE | none for eng |
| FIN-02 | Executive Intelligence Center | P2 | marketplace | Concurrent [#218](https://github.com/mshall/kiorly-marketplace/pull/218) **`095a63e`** (Docs/API.md openapi export; supersedes `5ee1115e`); flag `CONTROL_CENTER_EXEC_INTELLIGENCE_ENABLED` default **OFF**. Prior #206 SaaS billing projections remain on tip flag OFF | Not on `main`; PR-**`CI_VERIFIED`** 13/13; **not Deployed** | Land after merge; keep flag OFF | **IN_PROGRESS** | ENGINEERING_COMPLETE | flag enable = founder |
| FIN-03 | Financial management and commercial governance | P0 | marketplace Pay | Canonical meaning (FINAL-001). Prior Gate D / live money track → `HIST-FIN-03-live-money-gate-d` (still EXTERNAL) | Commercial governance depth vs Gate D residual | Deliver FIN-03 canonical scope; Gate D remains EXTERNAL under HIST | **NOT_STARTED** | ENGINEERING incomplete | Gate D / PSP under HIST |

---

# 5. Operations (OPS-01..07)

| ID | Title | Pri | Evidence | Status | Gate |
|---|---|---|---|---|---|
| OPS-01 | Complete Customer Success Center | P1 | Concurrent [#216](https://github.com/mshall/kiorly-marketplace/pull/216) `70d7f5e3`: authenticated Customer Success Center UI (portfolio/health/org/renewals/tasks/reports); flag OFF; includes SEC-03 markets helper. **Prior MATRIX_CROSSWALK** "Operations queues board" (#143) remains **CLOSED on tip** | **IN_PROGRESS** | ENGINEERING_COMPLETE |
| OPS-02 | Product Adoption Analytics | P1 | Concurrent [#223](https://github.com/mshall/kiorly-marketplace/pull/223) **`c3d3594c`**: adoption analytics (operational metadata/event envelopes; no clinical copies / invented dates); flag `CONTROL_CENTER_PRODUCT_ADOPTION_ENABLED` default **OFF** (CS flag also **OFF**). **Prior MATRIX_CROSSWALK** approvals inbox (#156/#204) remains **CLOSED on tip** | **IN_PROGRESS** (CI pending; not Deployed) | ENGINEERING_COMPLETE |
| OPS-03 | Renewal and Retention Management | P1 | Concurrent [#220](https://github.com/mshall/kiorly-marketplace/pull/220) **`393a5957`**: renewal/retention contracts + CS renewals API/UI; flag `CONTROL_CENTER_RENEWAL_RETENTION_ENABLED` default **OFF**. PR `ci` [`49187206569`](https://github.com/mshall/kiorly-marketplace/actions/runs/49187206569) **FAILURE** (ops EmptyState props). **Prior MATRIX_CROSSWALK** ticket ABAC/hard-block (#182/#192/#209) remains **CLOSED on tip** | **IN_PROGRESS** (CI **FAILURE**; not Deployed) | ENGINEERING_COMPLETE |
| OPS-04 | Organization, Facility and Branch Registry | P0 | Canonical meaning (FINAL-001). Prior JIT PAM lifecycle → `HIST-OPS-04-jit-pam-lifecycle` (**CLOSED** on tip #139/#166/#201/#203/#207). WS4 #246 + #270 OpenAPI on tip **`e4c48add` tip-`DEPLOYED_TEST`** flag OFF | **IN_PROGRESS** | tip-`DEPLOYED_TEST`; acceptance incomplete (not A–Z PASS) |
| OPS-05 | Patient Account Administration | P0 | Canonical meaning (FINAL-001). Prior kill switches → `HIST-OPS-05-kill-switches` (**CLOSED** on tip #186/#208). WS4 #246 on tip **`e4c48add` tip-`DEPLOYED_TEST`** flag OFF | **IN_PROGRESS** | tip-`DEPLOYED_TEST`; acceptance incomplete |
| OPS-06 | Enterprise Support and Unified Operations | P1 | Canonical meaning (FINAL-001). Prior admin search + audit → `HIST-OPS-06-admin-search-audit` (**CLOSED** on tip #151/#154). WS4 #246 on tip **`e4c48add` tip-`DEPLOYED_TEST`** | **IN_PROGRESS** | tip-`DEPLOYED_TEST`; acceptance incomplete |
| OPS-07 | Marketplace and Business Administration | P1 | Canonical meaning (FINAL-001). Prior health + compliance hubs → `HIST-OPS-07-platform-health-compliance` (**CLOSED** on tip #180). WS4 #246 on tip **`e4c48add` tip-`DEPLOYED_TEST`** flag OFF | **IN_PROGRESS** | tip-`DEPLOYED_TEST`; acceptance incomplete |

Residual MATRIX_CROSSWALK OPS hubs remain CLOSED on tip under **HIST-OPS-04..07**. Canonical OPS-04..07 are **IN_PROGRESS** (WS4 #246 + #270 on tip-`DEPLOYED_TEST` `e4c48add`; acceptance incomplete).

---

# 6. Enterprise (ENT-01..08)

| ID | Title | Pri | Existing | Remaining | Status | Gate | External |
|---|---|---|---|---|---|---|---|
| ENT-01 | Marketing and Growth Center | P1 | Canonical meaning (FINAL-001). Prior CS Center API → `HIST-ENT-01-customer-success-center-api` (#197 BUILT flag OFF) | WS4 #246 Marketing/Growth domain **BUILT** flag OFF; campaign acceptance unproven | **IN_PROGRESS** | ENGINEERING incomplete | — |
| ENT-02 | Enterprise Content Management System | P1 | CMS [#219](https://github.com/mshall/kiorly-marketplace/pull/219) **`11f1f1c4`** (flag `CONTROL_CENTER_CMS_PUBLISH_ENABLED` OFF; supersedes `1bfb7f61`). Prior CS UI alias → OPS-01 / HIST | CMS not on `main`; CI **IN_PROGRESS**; **not Deployed** | **IN_PROGRESS** | ENGINEERING_COMPLETE | none |
| ENT-03 | Unified Reporting Center | P2 | Concurrent [#222](https://github.com/mshall/kiorly-marketplace/pull/222) **`0e760feb`**: reporting catalogue + saved/scheduled views over existing SoRs (no warehouse); flag `CONTROL_CENTER_REPORTING_ENABLED` OFF. **Prior MATRIX_CROSSWALK** exec dashboard (#147+#206) remains **CLOSED on tip** | Not on `main`; CI **IN_PROGRESS**; **not Deployed** | **IN_PROGRESS** | ENGINEERING_COMPLETE | flag enable = founder |
| ENT-04 | Generalized Secure Export Framework | P2 | Same [#222](https://github.com/mshall/kiorly-marketplace/pull/222) **`0e760feb`**: secure export framework depth with auth revalidation. **Prior MATRIX_CROSSWALK** commercial simulate (#144) remains **CLOSED on tip** (SIMULATED by design) | Not on `main`; CI **IN_PROGRESS**; **not Deployed** | **IN_PROGRESS** | ENGINEERING_COMPLETE | flag enable = founder |
| ENT-05 | Compliance Center | P2 | Canonical meaning (FINAL-001). Prior CMS hub links → `HIST-ENT-05-cms-content-hub-links` (**CLOSED**) | WS4 #246 Compliance Center **BUILT** flag OFF | **IN_PROGRESS** | ENGINEERING incomplete | none |
| ENT-06 | Platform Health and Incident Operations | P0 | Canonical meaning (FINAL-001). Prior trusted migration apply → `HIST-ENT-06-trusted-migration-approval` (live apply still EXTERNAL) | WS4 #246 incidents domain **BUILT** flag OFF | **IN_PROGRESS** | ENGINEERING incomplete | founder for HIST live apply |
| ENT-07 | Custom Roles and Access Reviews | P1 | Canonical meaning (FINAL-001). Prior per-seat EG countries → `HIST-ENT-07-per-seat-eg-countries` (EG DEPLOYED_TEST; SA/AE EXTERNAL) | WS4 #246 access-governance **BUILT** flag OFF | **IN_PROGRESS** | ENGINEERING incomplete | founder second market under HIST |
| ENT-08 | Configuration, Feature Flags and Approval Governance | P2 | Canonical meaning (FINAL-001). Prior enterprise shells → `HIST-ENT-08-enterprise-depth-shells` | WS4 #246 governed-action / config hand-offs **BUILT** flag OFF | **IN_PROGRESS** | ENGINEERING incomplete | counsel for insurance under HIST |

---

# 7. UX (UX-01..02)

| ID | Title | Pri | Status | Notes | Gate |
|---|---|---|---|---|---|
| UX-01 | Complete authenticated administrative workflows | P0 | **NOT_STARTED** | Canonical meaning (FINAL-001). Prior CC shell / workspaces / AR+EN → `HIST-UX-01-cc-shell-workspaces` (**CLOSED** / tip DEPLOYED_TEST) | ENGINEERING incomplete |
| UX-02 | Enterprise tables, forms and responsive design | P1 | **NOT_STARTED** | Canonical meaning (FINAL-001). Prior IdP / migration operator UX → `HIST-UX-02-idp-migration-operator-ux` (tracks IDP-05) | ENGINEERING incomplete |

---

# 8. Acceptance scenarios A–Z (CANONICAL — CLOSE-037)

**Authority:** Founder Control Center Final Runtime Integration directive (14 Dec 2026), verbatim in [`ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md`](./ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md). All 26 letters are specified. Never reinterpret a scenario to match easier existing functionality — evidence gathered against a pre-directive A–O meaning (`HIST-AZ-*`, e.g. "Pricing Configuration", "Provider License Expiry") is listed as existing evidence only and does **not** close the canonical scenario.
**Qualification snapshot:** [`WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md`](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md). Tip Deploy ≠ `SIGNED_IN_VERIFIED` / `PRODUCTION_QUALIFIED`. **0 / 26 complete.**
**Harness drift (open):** marketplace `apps/api/src/ops/control-center-ao.ts` still carries pre-directive A–O names and has no P–Z scenarios — tracked under CLOSE-037; harness rename + P–Z executable suites are engineering, not founder-blocked.

| Letter | Name | Status | Existing evidence (honest) | Remaining to meet the canonical meaning | CLOSE / owner | Gate |
|---|---|---|---|---|---|---|
| A | Standalone Clinic | PARTIAL | Marketplace predicate FIXTURE_TESTED + #140 HTTP LOCAL_E2E_TESTED (workspace isolation); Clinic tip-`DEPLOYED_TEST` | Walk actual organization registration → Clinic activation → subscription/entitlement → representative real Clinic workflow with no Marketplace participation. An "optional" predicate is insufficient | CLOSE-020 (WS3) | ENGINEERING_COMPLETE |
| B | Marketplace-Connected Pharmacy | PARTIAL | Pharmacy, Pay and commission engines exist (reusable engines ≠ complete); no single integrated journey test | One journey on the same canonical org: Pharmacy activation → Marketplace connection → order → acceptance → fulfilment → approved sandbox payment → commission → settlement → authorized reporting; independent Pharmacy operation; unrelated orgs denied order + settlement | CLOSE-017 (WS3) | ENGINEERING_COMPLETE |
| C | Marketplace Suspension | PARTIAL | #140 HTTP suspension gate LOCAL_E2E_TESTED | Prove Business subscription validity, independent product workflows, financial obligations and historical records stay intact after suspension | CLOSE-031 (WS4) | ENGINEERING_COMPLETE |
| D | Scoped Operations Employee | IN_PROGRESS | #140 Scenario D with legacy exception OFF LOCAL_E2E_TESTED; SEC-01 ABAC lineage | Full structured ABAC with synthetic isolated accounts and legacy broad access disabled in the test env, across product, country, vertical, organization, tenant, facility, branch, resource, action, list, search, aggregate, mutation and export. (Live `LEGACY_BROAD=false` env flip is a separate founder item, not this scenario's blocker) | CLOSE-003 (WS1) | ENGINEERING_COMPLETE |
| E | Future Pricing | PARTIAL | CC commercial SIMULATED only (R-12) | Draft → simulation → independent approval → future effective date → actual activation → new contractual terms → historical preservation → audit | CLOSE-019 (WS3) | ENGINEERING_COMPLETE |
| F | Financial Refund | IN_PROGRESS | #168 F1/F2 StepUp refund LOCAL_E2E_TESTED (sandbox; Gate D untouched) | Actual approved isolated sandbox refund: initiation, maker-checker, fresh MFA, execution, idempotency, ledger entries, reconciliation, audit. Gate D / live PSP is **not** a blocker here; only a named missing sandbox credential may be recorded | CLOSE-019 (WS3) | ENGINEERING_COMPLETE |
| G | Executive Intelligence | IN_PROGRESS | Executive dashboard BUILT (#147); SaaS billing projections BUILT flag OFF (#206); subscription MRR `unavailable` | Authoritative Marketplace + cross-vertical SaaS billing data, GMV, MRR, ARR, currency treatment, scope restrictions, no double counting | CLOSE-018 (WS3) | ENGINEERING_COMPLETE |
| H | Healthcare Data Protection | IN_PROGRESS | Masked lookup LOCAL_E2E_TESTED; ticket free text unfiltered (R-11) | Unauthorized disclosure prevented through direct APIs, support, search, reports, exports, audit, logs, caches and notifications | CLOSE-007 (WS1) | ENGINEERING_COMPLETE |
| I | Regional Isolation | IN_PROGRESS | EG `FORBIDDEN_COUNTRY` LOCAL_E2E_TESTED; no header ⇒ no check (R-06) | Real structured multi-country resource authorization using synthetic regional records (no real future-country activation required) | CLOSE-003 (WS1) | ENGINEERING_COMPLETE |
| J | Control Center Outage | PARTIAL | Kill switch covers CC endpoints only (R-13) — Boolean switch evidence only | Isolated administrative failure while representative patient-facing and independent Business workflows stay operational | CLOSE-006 (WS1) | ENGINEERING_COMPLETE |
| K | Credential Expiry | PARTIAL | Vertical licence-expiry logic exists; #160 K LOCAL_E2E_TESTED (JIT cannot mint clinical roles) | Expiry → eligibility restrictions → compliance case → historical preservation → reverification → restoration across relevant vertical models | CLOSE-033 (WS4) | ENGINEERING_COMPLETE |
| L | Multiple Assignments | IN_PROGRESS | `FORBIDDEN_MIXED_ROLES` FIXTURE_TESTED; Passport per-seat countries BUILT (#56) | No unauthorized Cartesian combination of roles, permissions, products, countries, verticals, organizations, tenants, resources and actions | CLOSE-002 (WS1/WS2) | ENGINEERING_COMPLETE |
| M | Administrative Migration | IN_PROGRESS | Dry-run + apply path BUILT; MAPR (#59); trusted approval provenance in flight | Passport-persisted structured assignment migration: inventory → proposal → trusted approval → execution → session revocation → authorization verification → governed recovery. (Live R-17 on real holders is a separate founder item) | CLOSE-001 (WS1) | ENGINEERING_COMPLETE |
| N | Configuration Rollback | PARTIAL | Simulate is pure; #160 N LOCAL_E2E_TESTED | Versioned publication → subsequent transactions → preserved historical terms → approved rollback → audit | CLOSE-036 (WS4) | ENGINEERING_COMPLETE |
| O | Secure Export | PARTIAL | Export modules + TTL export exist; no shared durable artifact storage | Authorized scoped rows and fields, shared durable storage, download authorization, expiration, revocation, offboarding denial, audit | CLOSE-027 (WS5) | ENGINEERING_COMPLETE |
| P | Customer Success Lifecycle | IN_PROGRESS | CS Center API/UI BUILT flag OFF (#197, #216) | Onboarding, activation, actual standalone product adoption, customer health, account ownership, tasks, escalation, renewal, reporting | CLOSE-020/021/022 (WS3) | ENGINEERING_COMPLETE |
| Q | CMS Publishing Lifecycle | IN_PROGRESS | CMS publish (#219) + public consumer JSON (#229) BUILT flag OFF | Draft, preview, approval, automatic scheduled publication, actual public website rendering, cache invalidation, version history, rollback | CLOSE-023/024 (WS5) | ENGINEERING_COMPLETE |
| R | Marketing Campaign Lifecycle | IN_PROGRESS | WS4 #246 Growth/Marketing domain BUILT flag OFF; synthetic campaign acceptance unproven | Campaign configuration, approval, scheduling, synthetic conversion attribution, budget visibility where supported, performance reporting, completion; no unapproved real campaigns | CLOSE-032 (WS4) | ENGINEERING_COMPLETE |
| S | Compliance Case Lifecycle | IN_PROGRESS | WS4 #246 Compliance Center BUILT flag OFF; full case lifecycle unproven | Credential issue → compliance case → assignment → evidence → decision → restriction → reverification → restoration → audit | CLOSE-033 (WS4) | ENGINEERING_COMPLETE |
| T | Support SLA Lifecycle | PARTIAL | Marketplace #231 queue SLA from priority age MERGED | Ticket creation, assignment, priority, SLA calculation, escalation, resolution, reopening, reporting | CLOSE-030 (WS4) | ENGINEERING_COMPLETE |
| U | Scheduled Reporting | IN_PROGRESS | Reporting center BUILT; no automatic scheduler | Saved report → automatic authorized schedule → scoped generation → durable storage → download → revocation → audit | CLOSE-025/026 (WS5) | ENGINEERING_COMPLETE |
| V | Platform Incident Recovery | IN_PROGRESS | WS4 #246 incidents domain BUILT flag OFF; isolated recovery drill unproven | Actual isolated operational failure → incident visibility → ownership → approved recovery → recovery result → audit + timeline | CLOSE-034 (WS4) | ENGINEERING_COMPLETE |
| W | Custom Role Lifecycle | IN_PROGRESS | WS4 #246 access-governance BUILT flag OFF; end-to-end role lifecycle unproven | Role creation, permissions, scoped assignment, approval, actual authorized action, actual unauthorized denial, revocation, access review | CLOSE-035 (WS4) | ENGINEERING_COMPLETE |
| X | Subscription and Entitlement Lifecycle | PARTIAL | Clinic subscriptions PARTIAL; vertical entitlement gating BUILT | Activation, entitlement provisioning, plan changes, renewal, approved cancellation, authoritative billing projection, historical preservation | CLOSE-017 (WS3) | ENGINEERING_COMPLETE |
| Y | Identity Provider Compatibility | NOT_STARTED | IDP-A PARTIAL only; IDP-B..L NOT_STARTED | Provider-independent authentication contract proven with actual provider acceptance evidence from IDP-A through IDP-L | CLOSE-008..016 (WS2) | ENGINEERING_COMPLETE |
| Z | Cross-Vertical Operational Independence | PARTIAL | Clinic / Pharmacy / Lab standalone tip-`DEPLOYED_TEST`; Dental / Radiology UNVERIFIED this refresh; no failure-isolation drill | Representative standalone + connected workflows across applicable verticals; failure or suspension in one product does not disable unrelated products | CLOSE-037 (WS6) + CLOSE-020 | ENGINEERING_COMPLETE |

---

# 9. Identity K01–K20

**WS6:** hosted rows remain **UNVERIFIED** — see [`WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md`](./WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md). Account [#66](https://github.com/mshall/kiorly-account/pull/66) (MERGED) evidence gate: missing / skipped / stale / blocked / malformed results never count as PASS; evidence binds to git commit, environment, market, run id, manifest version and evidence digest. Canonical K titles: [`CANONICAL_REQUIREMENTS.md`](./CANONICAL_REQUIREMENTS.md) §K01–K20.

Source: `kiorly-account` `config/identity-k-suite.json` @ tip `0738b8e4` (**CI_VERIFIED** + tip-**DEPLOYED_TEST**).  
**All `awsTestStatus=UNVERIFIED`. Mapping ≠ PASS.**

| ID | Scope | Local | AWS TEST | Blocker |
|---|---|---|---|---|
| K01 | local bootstrap twice | NOT_APPLICABLE_LOCAL | UNVERIFIED | Hosted Keycloak |
| K02 | client registry | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K03 | OIDC | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K04 | OTP | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Real OTP forbidden |
| K05 | passkeys | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K06 | privileged MFA | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Cognito pool EXTERNAL |
| K07 | linking boundaries | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K08 | seat/JIT invalidation | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K09 | sessions/logout | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K10 | refresh/key rotation | NOT_APPLICABLE_LOCAL | UNVERIFIED | Hosted JWKS |
| K11 | synthetic migration | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K12 | replica/restore | NOT_APPLICABLE_LOCAL | UNVERIFIED | Hosted ops |
| K13 | artifact hygiene | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K14 | portable path | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K15 | placement matrix | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted proof |
| K16 | product smoke | NOT_APPLICABLE_LOCAL | UNVERIFIED | Cross-product |
| K17 | i18n/a11y | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Hosted a11y |
| K18 | prod isolation | LOCAL_FIXTURE_MAPPED | UNVERIFIED | Production locked |
| K19 | TEST rollback / Huawei | NOT_APPLICABLE_LOCAL | UNVERIFIED | Huawei forbidden |
| K20 | ops evidence | NOT_APPLICABLE_LOCAL | UNVERIFIED | Dashboards UNPRICED |

---

# 10. Top OPEN P0 (engineering first)

1. **IDP-01..04 / IDP-06** — [#67](https://github.com/mshall/kiorly-account/pull/67) Multi-IdP Wave 1 (`b90a9c9`) — `IN_PROGRESS` (PR-`CI_VERIFIED`, unmerged)
2. **SEC-03** — [#211](https://github.com/mshall/kiorly-marketplace/pull/211) `20c78c92` — `IN_PROGRESS` (PR-`CI_VERIFIED`)
3. **SEC-01** — [#212](https://github.com/mshall/kiorly-marketplace/pull/212) `97ba6edb` — `IN_PROGRESS` (PR-`CI_VERIFIED`)
4. **IDP-05 / IDP-07** — [#213](https://github.com/mshall/kiorly-marketplace/pull/213) `2be9bfd2` provider ops + lifecycle — `IN_PROGRESS` (PR-`CI_VERIFIED` 13/13; unmerged)
5. **SEC-04** — [#214](https://github.com/mshall/kiorly-marketplace/pull/214) `0074136e` role migration — `IN_PROGRESS` (PR-`CI_VERIFIED` 13/13; unmerged)
6. **Marketplace tip-`DEPLOYED_TEST`** — tip **`ca526a30`** (#229 MERGED; CI `49241204670` + Deploy `49245085024` SUCCESS; **flag OFF**). Prior tip-`DEPLOYED_TEST` **`ec4d2766`**. Workspace evidence [#171](https://github.com/mshall/kiorly-workspace/pull/171) rebased onto `ffe031d3` (refresh 126)
7. **FINAL-016 held** — **no** `LEGACY_BROAD`; Cognito MFA UAT **BLOCKED_FOUNDER**
8. **Pharmacy tip-`DEPLOYED_TEST`** — tip **`8a6c0270`** (#29; CI `49201748360` + Deploy `49203523133` SUCCESS)
9. **Clinic tip-`DEPLOYED_TEST`** — tip **`aa64ccd4`** (#197 MERGED; Deploy `49204282852` SUCCESS). Account/Lab tip-`DEPLOYED_TEST`
10. **IDP-15 / K01–K20 live** — hosted evidence — `OPEN` (partially EXTERNAL)
11. **SEC-06 / SEC-07 / IDP-10 / FIN-03 / ENT-06 live apply** — genuine **EXTERNAL_APPROVAL_REQUIRED** (not eng excuses); Account tip **`8efec53` tip-`DEPLOYED_TEST`** (FINAL-SEC-01..04; cutover **OFF**); Marketplace tip **`e4c48add` tip-`DEPLOYED_TEST`** (**FINAL-GAP-03 CLOSED** eng; FINAL-GAP-01 still CLOSED on prior tip); `LEGACY_BROAD` **not** flipped; physical MFA / recovery seating / live Pay+messaging / live Keycloak / real-user migration remain founder

---

# 11. Residual PR wave CLOSED ledger (evidence pointers)

Marketplace residual merges on tip **`d806f694`** (`CI_VERIFIED` `49158239329`, `DEPLOYED_TEST` `49161508606`): #184–#190, #192, #196–#197, #200–#201, #203–#209 (+ #210 demand copy). Account CC: #59 MAPR, #56 seats, #53 MFA gate; tip **`0738b8e4`** Deploy `49151934327` SUCCESS. See [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) §1a for SHA table.

---

# HIST. Pre–FINAL-001 alternate meanings (namespaced)

Canonical ID titles live in [`CANONICAL_REQUIREMENTS.md`](./CANONICAL_REQUIREMENTS.md). The rows below preserve earlier backlog / MATRIX_CROSSWALK / RECONSTRUCTED meanings so tip evidence is not lost when IDs were remapped.

| HIST ID | Former ID | Historical title | Notes (evidence unchanged) |
|---|---|---|---|
| HIST-IDP-02-canonical-identity-mapping | IDP-02 | Canonical identity mapping | Wave 1 binding sketch (#67) |
| HIST-IDP-03-configuration-model | IDP-03 | Configuration model | Wave 1 config (#67) |
| HIST-IDP-04-operating-modes | IDP-04 | Operating modes | Wave 1 modes (#67) |
| HIST-IDP-06-permissions-constants | IDP-06 | Permissions constants (`identity.provider.*`) | Wave 1 keys (#67) |
| HIST-IDP-07-governed-idp-lifecycle | IDP-07 | Governed IdP lifecycle (state machine; not boolean toggle) | #213 lifecycle scaffold |
| HIST-IDP-09-session-revoke-backchannel | IDP-09 | Session revoke + back-channel across providers | Local back-channel fixtures |
| HIST-IDP-10-mfa-stepup-parity | IDP-10 | MFA / step-up parity (Cognito + Keycloak) | Cognito pool UAT **BLOCKED_FOUNDER** |
| HIST-IDP-11-client-registry-portability | IDP-11 | Client registry portability | K02 LOCAL_FIXTURE_MAPPED |
| HIST-IDP-12-idp-health-observability | IDP-12 | IdP health / observability | healthCheck contract only |
| HIST-IDP-13-secret-refs-tofu | IDP-13 | Secret refs + tofu wiring (no secrets in git) | Standing refs-only rule |
| HIST-IDP-14-kxtest-dual-provider-rehearsal | IDP-14 | kx-test dual-provider rehearsal (non-prod) | #64 not cutover |
| HIST-IDP-15-evidence-pack-k01-k20 | IDP-15 | Evidence pack: K01–K20 under chosen modes | Mapping ≠ PASS |
| HIST-IDP-A-cognito-only-happy-path | IDP-A | Cognito-only happy path (default) | Reconstructed pre–FINAL-001 |
| HIST-IDP-B-keycloak-only-happy-path | IDP-B | Keycloak-only happy path (non-prod) | Reconstructed pre–FINAL-001 |
| HIST-IDP-C-coexistence-both-issuers | IDP-C | Coexistence: both issuers trusted | Reconstructed pre–FINAL-001 |
| HIST-IDP-D-reject-invalid-mode-transition | IDP-D | Reject invalid mode transition | Reconstructed pre–FINAL-001 |
| HIST-IDP-E-no-silent-failover | IDP-E | No silent failover on auth failure | Reconstructed pre–FINAL-001 |
| HIST-IDP-F-canonical-bind-no-autolink | IDP-F | Canonical bind without email/phone auto-link | Reconstructed pre–FINAL-001 |
| HIST-IDP-G-permission-deny-product-supers | IDP-G | Permission deny for product supers on IdP mutate | Reconstructed pre–FINAL-001 |
| HIST-IDP-H-migration-dry-run-default | IDP-H | Migration dry-run only by default | Reconstructed pre–FINAL-001 |
| HIST-IDP-I-migration-apply-founder | IDP-I | Migration apply requires founder + permission | Reconstructed pre–FINAL-001 |
| HIST-IDP-J-rollback-cognito-primary | IDP-J | Rollback keeps Cognito primary | Reconstructed pre–FINAL-001 |
| HIST-IDP-K-mfa-stepup-privileged-pool | IDP-K | MFA step-up works on privileged pool | Reconstructed pre–FINAL-001 |
| HIST-IDP-L-evidence-k-suite | IDP-L | Evidence: K-suite under mode under test | Reconstructed pre–FINAL-001 |
| HIST-SEC-02-admin-operation-inventory | SEC-02 | Admin operation inventory and fitness gates | #217 inventory/fitness |
| HIST-SEC-03-cs-assignment-scoped-markets | SEC-03 | Customer Success assignment-scoped markets | #211 markets helper |
| HIST-SEC-06-legacy-broad-retirement | SEC-06 | Legacy broad retirement (`NX-CC-LEGACY-BROAD`) | Still EXTERNAL / unflipped |
| HIST-SEC-07-cognito-mfa-break-glass-holder | SEC-07 | Cognito MFA / Break Glass holder proof | **BLOCKED_FOUNDER** |
| HIST-FIN-01-billing-read-contracts | FIN-01 | Cross-vertical billing read contracts | Shorter pre–FINAL-001 phrasing |
| HIST-FIN-03-live-money-gate-d | FIN-03 | Live money / Gate D | Still EXTERNAL (PSP) |
| HIST-OPS-01-cs-authenticated-ui | OPS-01 | Customer Success Center authenticated UI | #216 CS UI |
| HIST-OPS-04-jit-pam-lifecycle | OPS-04 | JIT PAM lifecycle (API+UI) | **CLOSED** on tip |
| HIST-OPS-05-kill-switches | OPS-05 | Kill switches (shell + finer) | **CLOSED** on tip |
| HIST-OPS-06-admin-search-audit | OPS-06 | Admin search + audit center | **CLOSED** on tip |
| HIST-OPS-07-platform-health-compliance | OPS-07 | Platform health + compliance hubs | **CLOSED** on tip |
| HIST-ENT-01-customer-success-center-api | ENT-01 | Customer Success Center API | #197 BUILT flag OFF |
| HIST-ENT-02-cms-publish-depth | ENT-02 | CMS publish depth (+ CS UI alias OPS-01) | #219 CMS |
| HIST-ENT-05-cms-content-hub-links | ENT-05 | CMS / content hub links | **CLOSED** |
| HIST-ENT-06-trusted-migration-approval | ENT-06 | Trusted migration approval apply path | Live apply EXTERNAL |
| HIST-ENT-07-per-seat-eg-countries | ENT-07 | Per-seat EG countries (+ second market) | EG DEPLOYED_TEST |
| HIST-ENT-08-enterprise-depth-shells | ENT-08 | Enterprise depth shells (insurance CC, etc.) | OPEN / PARTIAL |
| HIST-UX-01-cc-shell-workspaces | UX-01 | Control Center shell / workspaces / AR+EN | **CLOSED** / tip Deployed lineage |
| HIST-UX-02-idp-migration-operator-ux | UX-02 | IdP / migration operator UX | Tracks IDP-05 |
| HIST-IDP-H-final001-title | IDP-H | Provider failure and secure recovery | FINAL-001 wording; canonical is "Provider failure" (CLOSE-037) |
| HIST-AZ-E-pricing-configuration | AZ-E | Pricing Configuration | SIMULATED commercial evidence; does not close Future Pricing |
| HIST-AZ-G-global-executive-view | AZ-G | Global Executive View | `/executive` LOCAL_E2E; does not close Executive Intelligence |
| HIST-AZ-H-unauthorized-data-access | AZ-H | Unauthorized Data Access | Masked lookup LOCAL_E2E; does not close Healthcare Data Protection |
| HIST-AZ-J-kill-switch-outage | AZ-J | Control Center Outage / kill switch | Boolean switch only; does not close Control Center Outage |
| HIST-AZ-K-provider-license-expiry | AZ-K | Provider License Expiry | `REUSE` label; does not close Credential Expiry |
| HIST-AZ-L-multi-role-administrator | AZ-L | Multi-Role Administrator | `FORBIDDEN_MIXED_ROLES` fixture; does not close Multiple Assignments |
| HIST-AZ-M-legacy-migration | AZ-M | Legacy Migration | Dry-run + apply path; does not close Administrative Migration |
| HIST-AZ-O-provider-data-export | AZ-O | Provider Data Export | TTL export; does not close Secure Export |

---

*End of executable backlog. Update rows when PRs merge; never invent green CI. FINAL-001 titles: do not redefine canonical IDs with conflicting titles.*
