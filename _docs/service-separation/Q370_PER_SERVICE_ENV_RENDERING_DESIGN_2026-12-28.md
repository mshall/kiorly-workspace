# Q-370 — Per-service env rendering design (AH-C2 criterion C2)

> **Status:** DESIGN + RED-FIRST TEST ONLY. No deploy, no SSM call, no secret value read or written, no compose or renderer change in this PR. Criterion C2 is **NOT** claimed MET. Names only below: every variable name is a name, never a value.
>
> Worktree/branch: `deepseek/q370-per-service-env` from workspace `origin/main` `2bfc08f4` (2026-12-28T11:17Z).
> Evidence labels: **CODE-READ** (file and line read at the refs below), **MEASURED** (reported by a named measurement), **FIXTURE_TESTED** (offline run of the test shipped here), **UNVERIFIED** (runtime/host state not observed here).

## 1. Problem (why 6 foreign env files and 84 foreign secrets exist)

`infra/tofu/deploy/compose/docker-compose.yml` at `2bfc08f4`:

| Service | Compose profile | Owner | `env_file` today | Lines |
| --- | --- | --- | --- | --- |
| `platform-api` | always | `platform` | `/opt/kx/env/platform.env` | 45, 52 |
| `platform-jobs` | `jobs` | `platform` | `/opt/kx/env/platform.env` | 90, 98 |
| `platform-marketplace` | `marketplace-split` (OFF by default) | `marketplace` | `/opt/kx/env/platform.env`, `/opt/kx/env/marketplace-split.env` | 66, 73, 76-78 |
| `platform-provider` | `services` | `provider` | `/opt/kx/env/platform.env`, optional `/opt/kx/env/provider-database.env` | 118-119, 126-130 |

`host/kx-render-env.sh` builds `/opt/kx/env/<product>.env` for every name in `KX_PRODUCTS` from three sources: the release `urls/<product>.env` (registry URLs, emitted by `deploy.sh:119-124` into `urls/platform.env` for `kiorex.api`/`kiorex.webhooks`), the string entries of the product secret bag (lines 9-10), and `DATABASE_URL` from the `postgres` bag (lines 12-18). There is one rendered `platform.env` and it is loaded by four processes of **three different owners**. The two non-`platform` services therefore load a file the audit maps to owner `platform` (`kiorly-clinic:scripts/separation/foreign-secret-audit.config.json:125-131`), and the audit's `judgeService` (`foreign-secret-audit.mjs:469-477`) records `foreign_env_file` and enumerates every secret-like name of that file as foreign.

**Baseline (MEASURED, `kiorly-clinic:_docs/separation/C2_FOREIGN_SECRET_CLASSIFICATION_2026-12-28.md` §1 and §6):** `foreign_secrets=88 foreign_env_files=6 unclassified=14`, coverage UNKNOWN, exit 1. Composition:

| Group | Count | Cause | Removed by this design? |
| --- | --- | --- | --- |
| A — foreign secret names | 84 | 14 names × 2 services (`platform-marketplace`, `platform-provider`) × 3 compose sets (`kx-test`, `kx-pilot`, `kx-prod`), all through `env_file platform.env` | **Yes** — once each service loads its own rendered file (and the names inside that file are owned/allowlisted for it) |
| Foreign env files | 6 | `platform.env` loaded by those 2 services × 3 sets | **Yes** — same fix |
| B — `BUSINESS_PG_PASSWORD` | 2 | `clinic-api`, `provider-services` in the Clinic business-only compose; one password across three roles/two domains | **No** — separate per-role-password change (Q-372 proposal; Clinic repo) is a prerequisite of the `foreign_secrets 0` target |
| C — `DATABASE_URL` in two `.env.example` | 2 | local-dev placeholders; audit records FALSE, not counted | n/a |
| Unclassified `secretref:` references | 14 | legacy shared secret product in the Marketplace `kx-test.env.template`; `secretrefProducts` is `{}` (`foreign-secret-audit.config.json:103`) | **No** — needs the coordinator ruling on the owner map (Q-372, kimi ANSWER `20261228T1058Z`) plus an audit-config update (section 7) |

The root cause is one shared bag plus an owner map that can only assign **one** owner to the rendered file. The fix is to render one file per owning process with **only the names that process reads**, and to make each compose service load the file of its own owner.

## 2. Target state

| Service | Owner | `env_file` after the build PR | Notes |
| --- | --- | --- | --- |
| `platform-api`, `platform-jobs` | `platform` | `/opt/kx/env/platform.env` (unchanged) | They run the Marketplace image on the kernel database and `platform-api` is the Pay owner; they keep the full bag render. `platform.env` content is byte-for-byte today's (section 3). |
| `platform-marketplace` | `marketplace` | `/opt/kx/env/marketplace.env`, `/opt/kx/env/marketplace-split.env` (still required, later file wins for `DATABASE_URL`) | Dormant profile `marketplace-split` stays OFF until the coordinator window. |
| `platform-provider` | `provider` | `/opt/kx/env/provider.env`, optional `/opt/kx/env/provider-database.env` (unchanged `required: false`, cutover helper unchanged), optional `/opt/kx/env/sites.env` (Q-612, `required: false`) | Profile `services` unchanged. Q-612 routed the provider-site journey API through `platform-provider`, so it reads the optional `sites.env` bag as a documented **shared reader** (`readers: ["sites", "provider"]` on the `sites.env` entry; the bag stays owned by `sites` and `PROVIDER_SITE_INGRESS_SECRETS` is allowed in both). |

All other services keep their existing own-owner `env_file` entries (`edge.env`→`caddy`/`edge`, `postgres.env`→`postgres`/`infra`, `passport.env`→`passport`, `pharmacy.env`→`pharmacy`, `lab.env`→`lab`, `radiology.env`→`radiology`, `orthanc.env`→`orthanc`/`infra`, `dental.env`→`dental`, optional `sites.env`→`sites`).

This removes both the file-level finding and the name-level finding for `platform-marketplace` and `platform-provider`, because the audit stops at `if (e.owner === svc.owner) { refs++; continue; }` (`foreign-secret-audit.mjs:471`): names of an own-owner file are not enumerated as foreign. The shared `sites.env` read by `platform-provider` is an optional, single-name bag (`PROVIDER_SITE_INGRESS_SECRETS`, owner `sites`, `allowedIn` includes `provider`); the guard allows an env file owned by another service only when that file's entry names the service in `readers` — an entry without it is still `FOREIGN_ENV_FILE` (fixture test), and the pre-Q-612 tree had no such read. The guard test in this PR additionally keeps the name level honest (section 6).

## 3. Rendering design (what the build PR changes — not this PR)

**Single source of values, two filtered outputs.** Do not duplicate the secret store and do not invent a new secret bag for Phase 1. Keep `platform.env` exactly as rendered today by `kx-render-env.sh:6-20` (release `urls/platform.env` + `platform` bag string entries + `DATABASE_URL`). Then, after the product loop, derive two additional files from the **same in-memory union** by an explicit per-service allowlist:

- `/opt/kx/env/provider.env` (owner `provider`): only the names in `infra/tofu/deploy/env/provider.env.template` that are present in the union; plus `DATABASE_URL` in the same value as today until the existing optional `provider-database.env` overrides it (the cutover helper `kx-provider-split-env.sh:52-66` keeps writing that file; nothing in it changes).
- `/opt/kx/env/marketplace.env` (owner `marketplace`): only the names in `infra/tofu/deploy/env/marketplace.env.template`; **`DATABASE_URL` and `DB_SECRET_ARN` are not in this allowlist** because the required `/opt/kx/env/marketplace-split.env` supplies the `kiorly_marketplace` URL (its template is `env/marketplace-split.env.example`, already owner `marketplace` in the audit config).
- Keep `umask 077`, write `<file>.new` and `mv` atomically (same pattern as today), never echo or log a value; log at most the file name and the number of names written.
- Names only in the allowlist files (`#` comments allowed). Assign each emitted name to exactly one allowlist (registry URL names included); a build-time parity check should fail closed if an emitted name is assigned to no allowlist or to a name in neither the secret owner map nor the marketplace template.
- The name `provider` and `marketplace` are not in `KX_PRODUCTS`/`KX_DATABASES` (TEST list: `platform passport pharmacy lab radiology dental kiorly_provider`), so the existing loop never renders these file names. **Do not confuse** the new `/opt/kx/env/provider.env` with the existing `/opt/kx/env/kiorly_provider.env` product file that the loop already renders on TEST (it is not loaded by compose).

**Derivation of the two allowlists (build artifact; proposal):**
- `provider.env.template` = the 31 names of the Provider `.env.example` at `kiorly-provider-services` `c1063c6` **plus** the secret-bearing names its code reads through the shared config that are not in that example: `FIELD_ENCRYPTION_KEY`, `KIORLY_CLIENT_KEY`, `KIORLY_CLIENT_SECRET`, `KIORLY_WEBHOOK_SECRET`, `KIORLY_RECORD_SHARE_HMAC_SECRET` (Q-372 findings D1/D2: `lab.service.ts:183`, `survey.service.ts:45`, `verticals-http.adapter.ts:28`, `widget/widget-token.ts:6`) **plus** the registry URL names its code reads: `OIDC_ISSUER`, `WIDGET_HOST`, `LEADS_PUBLIC_ORIGINS`, `KIORLY_BASE_URL` (search of the 35 `kiorex.api`/`kiorex.webhooks` emitted names against `apps/api/src`/`packages`, non-test). Flag snapshot variables (`KIORLY_CONTROL_PLANE_URL`, `KIORLY_FLAGS_*`) stay delivered by `provider-database.env` as today; they are also allowed in `provider.env` if the platform bag carries them.
- `marketplace.env.template` = the name set of `kiorly-marketplace:apps/api/env/kx-test.env.template` (99 names) minus the platform-only names `DB_SECRET_ARN`, `PAY_LINK_SECRET`, `PAYMENT_FINGERPRINT_PEPPER`, `PSP_FAKE_WEBHOOK_SECRET`, plus `SEPARATION_PORT_SECRET` (host mode: from the platform bag; template does not list it). `DATABASE_URL` is not added (see above).
- Both lists are a proposal to be validated by the boot smoke in the TEST window and by the renderer fixture test below; any addition requires updating the owner map in the same PR.

**Existing scripts and tests that the build PR must adjust (not touched here):**
- `infra/tofu/deploy/scripts/test-provider-database-env-dormant.sh:11` asserts `platform.env` is listed first for `platform-provider`; it becomes `provider.env` first, `provider-database.env` still second and `required: false`, and line 16's "renderer only renders `<product>.env` names" check is extended with an assertion that `provider.env`/`marketplace.env` are the only new names (they are not `KX_PRODUCTS` names).
- `infra/tofu/deploy/scripts/test-provider-split-env.sh` stays valid: the helper still reads the pair secret from `KX_PLATFORM_ENV` (default `platform.env`, which keeps `SEPARATION_PORT_SECRET`) and its dormancy grep (`:96`) still holds because the renderer must not call the helper.
- New renderer fixture test (red first, build PR): synthetic release `urls/platform.env` + synthetic bags containing sentinel strings (not real secrets) → `provider.env`/`marketplace.env` contain exactly the allowlisted names, 0600, absent when the bag has no value, no sentinel printed, `platform.env` byte-identical to the old renderer output, unknown bag keys are dropped from both new files.
- Compose switch: exactly the two `env_file` lists in section 2, nothing else (the guard's target-state test performs exactly this textual switch and asserts green).

**Rollout order in the TEST window (why the workspace PR alone must not be released):**
1. Host scripts are installed from cloud-init `write_files` (`infra/tofu/deploy/host/cloud-init.yaml.tftpl:5`, `modules/compute_host/aws/main.tf:181`) and the running AWS host ignores `user_data` changes (`modules/compute_host/aws/main.tf:220`). Merging `host/kx-render-env.sh` to main therefore does **not** update `/usr/local/lib/kx/kx-render-env.sh` on TEST. The build PR needs a reviewed, hash-checked delivery path for the updated renderer (the same T-11 document pattern used for `kx-provider-split-env.sh`, `_docs/separation/AH_C2_TEST_SWITCH_ROLLBACK_RUNBOOK_2026-12-26.md` §1/§12) or a host bootstrap update in a coordinator window.
2. Run the updated renderer on the host (or let the next deploy run it) and verify **names-only** that `/opt/kx/env/provider.env` and `/opt/kx/env/marketplace.env` exist, are 0600, and contain only allowlisted names. `provider.env`/`marketplace.env` are **required** env files for their services; they must exist before the compose that references them is released.
3. Then merge/release the compose switch (normal `Deploy to kx-test` or coordinator release inside the window) and run the boot smoke (`platform-api`, `platform-jobs`, `platform-provider` health; `platform-marketplace` only if the window enables the dormant profile).
4. **Rollback:** revert the compose commit to `platform.env` (files remain but are unused; the renderer writes extra files harmlessly) or revert the whole release; the previous `platform.env` is still rendered. No secret is rotated or deleted by this design. The old renderer on the host simply keeps writing `platform.env`.

**Behaviour parity and limits:** values are unchanged (same bag/registry/DATABASE_URL lines). This change does not split databases, does not rotate keys, and does not make the Provider's pre-cutover `DATABASE_URL` its own credential: until `provider-database.env` exists with the `kiorly_provider_runtime` URL, `provider.env` carries the same shared URL `platform.env` gave it (today's designed default). The shared-value names in section 5 stay shared until their own follow-ups land.

## 4. Owner map of the names touched (16 names from the classification + 2 flag names)

Owner tokens follow the audit config. `allowedIn` = services whose env file may contain the name (derived from code readers); anything else is foreign. Machine-readable copy used by the red test: `infra/tofu/deploy/env/per-service-secret-owners.json`.

| Name | Owner | `allowedIn` (services) | `platform.env` (platform-api/jobs) | `marketplace.env` (platform-marketplace) | `provider.env` (platform-provider) | Basis / dependency / open question |
| --- | --- | --- | --- | --- | --- | --- |
| `DB_SECRET_ARN` | `platform` | platform | keep | **no** | **no** | Kernel DB credential pointer, read by the Marketplace entrypoint only when `DATABASE_URL` is unset (`apps/api/boot-db-secret.mjs:12`, `docker-entrypoint.mjs:64-65`). Q-372: remove from the marketplace bag; marketplace-split.env supplies its URL; provider gets its own URL (cutover). |
| `DATABASE_URL` | `infra` (per-service binding) | platform, marketplace, provider | keep | no (in `marketplace-split.env` only) | keep (same value as today) | `kx-render-env.sh:12-18`; `marketplace-split.env.example:6`. After the Provider cutover `provider-database.env` overrides with the `kiorly_provider_runtime` URL. Provider pre-cutover still shares the `platform` database URL — semantic C2 row open until cutover. |
| `FIELD_ENCRYPTION_KEY` | per-domain (pending split) | platform, marketplace, provider | keep | keep | keep | Read by all three processes today (shared value = C2 TRUE). Per-domain distinct keys need a dual-key/cutover plan (classification §7 item 3, Q-372). Not separable by file filtering alone. |
| `GROWTH_LINK_TOKEN_SECRET` | `marketplace` | platform, marketplace | keep | keep | **no** | Only `marketplace:growth/growth-secrets.ts`; platform-api/jobs run the same Marketplace image. No Provider reader. Removed from provider.env. |
| `LINK_TOUCH_SIGNING_SECRET` | `marketplace` | platform, marketplace | keep | keep | **no** | Pair secret with Clinic (Clinic signs, Marketplace verifies); no Provider reader. Removed from provider.env; add to Clinic audit `sharedSecrets` (clinic+marketplace) per Q-372. |
| `KIORLY_WEBHOOK_SECRET` | `marketplace` | platform, marketplace, provider | keep | keep | **keep** | Clinic pair secret, but Provider reads it: `provider:apps/api/src/verticals/survey.service.ts:45` returns `cfg().kiorlyWebhookSecret` (Q-372 D2 correction to the classification doc). Not removable from Provider. |
| `KIORLY_CLIENT_KEY` | `clinic` (issuer) | platform, marketplace, provider | keep | keep | **keep** | Caller credential read by Marketplace and Provider (`verticals-http.adapter.ts:28`, `survey.service.ts:43-45`, `feedback.service.ts:378`). One value today for both callers; distinct per-caller credentials is Q-372 R6 (`clinic` registry supports distinct client rows). Kept in all three files for parity. |
| `KIORLY_CLIENT_SECRET` | `clinic` (issuer) | platform, marketplace, provider | keep | keep | **keep** | Same as `KIORLY_CLIENT_KEY` (hash-verified per client row in Clinic). Distinct per-caller values pending R6. |
| `KIORLY_RECORD_SHARE_HMAC_SECRET` | `marketplace` | platform, marketplace, provider | keep | keep | **keep** | Cross-domain HMAC with Clinic **and Provider**: `provider:lab/lab.service.ts:183`, `lab-order-relay.service.ts:97` call `consentTokenFor` → `backend:src/common/lab-order-token.ts:5` → `cfg().recordShareSecret` (Q-372 D1 correction). Removing from Provider breaks lab consent tokens; needs shared allowlist or per-issuer keys. |
| `PARTNER_LEAD_SIGNING_SECRET` | `marketplace` | platform, marketplace | keep | keep | **no** | Marketplace partner-leads verification; Clinic uses the same value under `KIORLY_LEAD_SIGNING_SECRET` (Q-372 D3). No Provider reader → removed from provider.env. |
| `PAYMENT_FINGERPRINT_PEPPER` | `platform` | platform | keep | **no** | **no** | Pay owner `platform-api`. Remote pay-owner processes: read path is **UNVERIFIED** (27 UNKNOWN pairs; TEST-window evidence needed, classification §7 item 5a). Excluded from both new files pending evidence; adding it back requires a ruling and owner-map edit. |
| `PAY_LINK_SECRET` | `platform` | platform | keep | **no** | **no** | Same as above (`pay-unified.service.ts:20`). Clinic billing also reads it with its own value — cross-domain finding, not solved here. |
| `PSP_FAKE_WEBHOOK_SECRET` | `platform` | platform | keep | **no** | **no** | Sandbox-fake PSP signing secret of the Pay owner. **Dependency:** `assertProductionSecrets` currently requires it in every production process (`backend:src/common/security.ts`; both bootstraps call it unscoped). Removal from marketplace.env/provider.env requires backend-components PR 247 (`ownedSecrets`, open at `a143caf`) merged + published and the Provider/Marketplace callers declaring their owned list. |
| `RX_VERIFY_HMAC_SECRET` | `marketplace` | platform, marketplace | keep | keep | **no** | Marketplace `records/rx.ts` + unconditional `assertRxSecret()` (`service-bootstrap.ts:171`); Provider has no reader. Removed from provider.env after the ownedSecrets caller change. Cross-service eRx token scope with Clinic/Pharmacy is an open ruling. |
| `SEPARATION_PORT_SECRET` | `platform` | platform, marketplace, provider | keep | keep | **keep** | Shared pair secret of the signed owner ports; already allowlisted in audit `sharedSecrets` for the three owners (`foreign-secret-audit.config.json:107-115`). Same single line from the platform bag in all three files. |
| `WHATSAPP_WEBHOOK_SECRET` | `marketplace` | platform, marketplace | keep | keep | **no** | Marketplace `channels.controller.ts:44`; Provider has no reader (boot guard only). Removed from provider.env after the ownedSecrets caller change. Owner flips to `platform` only if the Messaging Hub ruling moves the webhook. |
| `KIORLY_FLAGS_SECRET` | `platform` | platform, provider | (bag, if present) | no | keep | Flag snapshot signing/consumer secret; `kx-provider-split-env.sh:32-39` reads it from the `kiorly_provider` or `platform` bag; Provider flag-snapshot consumer reads it. Marketplace split process does not need it in marketplace.env. |
| `KIORLY_FLAGS_PRODUCT_KEY` | `platform` | platform, provider | (bag, if present) | no | keep | Travels with `KIORLY_FLAGS_SECRET` for the Provider flag-snapshot consumer. |

Other names in the rendered file are non-secret configuration (registry URLs, feature flags, modes, ports). The same per-service allowlists partition them; they are not part of the foreign-secret metric. `KIORLY_FLAGS_SECRET`/`KIORLY_FLAGS_PRODUCT_KEY` are included above because the guard's secret-name regex classifies them as secret-like.

## 5. Dependencies and open rulings (none of these is changed by this PR)

1. **Backend-components PR 247 `ownedSecrets`** (open, head `a143caf`, 0.88.0) must merge and publish; `provider:apps/api/src/provider-bootstrap.ts:27` and `marketplace:apps/api/src/service-bootstrap.ts:172` must pass their owned list. Until then removing `PSP_FAKE_WEBHOOK_SECRET`, `RX_VERIFY_HMAC_SECRET`, `WHATSAPP_WEBHOOK_SECRET` from provider.env (or `PSP_FAKE_WEBHOOK_SECRET` from marketplace.env) breaks production boot. Ordering: BC 247 → caller PRs → workspace renderer/compose build in a TEST window. (Q-372 R7 asks the coordinator to confirm this ordering and the owned lists.)
2. **Q-372 owner-map ruling** (R1/R4/R6): confirm owners/allowed holders for the 14 names, the representation of per-domain distinct values under one variable name (`FIELD_ENCRYPTION_KEY`, per-caller `KIORLY_CLIENT_KEY`/`SECRET`), and the legacy secret product (`secretrefProducts` currently `{}`).
3. **Per-domain keys / per-role passwords** (classification §7 item 3): `FIELD_ENCRYPTION_KEY` distinct per owner, `KIORLY_CLIENT_KEY`/`SECRET` distinct per caller, `KIORLY_RECORD_SHARE_HMAC_SECRET` shared group or per-issuer keys. These are value/code changes with cutover plans, not env-file filtering.
4. **27 UNKNOWN pairs** (classification §7 item 5): TEST-window evidence for the three Pay names with the remote pay-owner port, the Clinic partner registry per caller, and whether `provider-database.env` is in use. The design excludes the Pay names from the two new files pending that evidence; if a process turns out to read one, add it to the allowlist only with the evidence + ruling.
5. **Group B `BUSINESS_PG_PASSWORD`** (2 findings, Clinic business-only compose): a separate per-role-password change is required before `foreign_secrets` can be 0.
6. **Messaging Hub ruling** may change the owner of `WHATSAPP_WEBHOOK_SECRET`. Provider pre-cutover `DATABASE_URL` remains shared until the provider database cutover (`provider-database.env`).

## 6. Red-first test delivered in this PR

Files added (this PR only; no compose, renderer, deploy or audit-config edit):
- `infra/tofu/deploy/env/per-service-secret-owners.json` — machine-readable owner map of section 4 (service owners, env-file owners, secret name owners + `allowedIn`).
- `infra/tofu/deploy/scripts/per-service-env-guard.mjs` — offline parser of the compose `env_file` subset and the guard (names only; never reads a rendered env file).
- `infra/tofu/deploy/scripts/per-service-env-guard.test.mjs` — fixture tests + the red tests on the shipped tree.

Run: `node --test infra/tofu/deploy/scripts/per-service-env-guard.test.mjs` (from the workspace root). Result at this PR head: **11 tests, 9 pass, 2 fail (RED), exit 1** — `FIXTURE_TESTED` (pre-merge `d4b9e3b0` was 10 tests, 8 pass, 2 fail).

- The failing tests are the two marked `RED (Q-370)`:
  - `FOREIGN_ENV_FILE`: 2 service/env_file pairs × 3 compose sets = **6 foreign env files** (matches the audit baseline): `platform-marketplace` and `platform-provider` each load `/opt/kx/env/platform.env` owned by `platform`. (Unchanged after the Q-612 merge: `platform-provider`'s optional `sites.env` read is a documented shared reader, not a violation.)
  - `FOREIGN_SECRET_NAME`: **13 service/secret-name pairs** (each × 3 sets = 39 name findings): `platform-marketplace` loads 4 platform-only names (`DB_SECRET_ARN`, `PAYMENT_FINGERPRINT_PEPPER`, `PAY_LINK_SECRET`, `PSP_FAKE_WEBHOOK_SECRET`); `platform-provider` loads 9 names not allowed for it (`DB_SECRET_ARN`, `GROWTH_LINK_TOKEN_SECRET`, `LINK_TOUCH_SIGNING_SECRET`, `PARTNER_LEAD_SIGNING_SECRET`, `PAYMENT_FINGERPRINT_PEPPER`, `PAY_LINK_SECRET`, `PSP_FAKE_WEBHOOK_SECRET`, `RX_VERIFY_HMAC_SECRET`, `WHATSAPP_WEBHOOK_SECRET`). Shared/allowed names (`FIELD_ENCRYPTION_KEY`, `KIORLY_CLIENT_KEY`/`SECRET`, `KIORLY_WEBHOOK_SECRET`, `KIORLY_RECORD_SHARE_HMAC_SECRET`, `SEPARATION_PORT_SECRET`, `DATABASE_URL`) are not reported.
- Green tests prove the guard detects a leak rather than being trivially red: a synthetic own-owner file containing another owner's secret name yields `FOREIGN_SECRET_NAME`; a foreign file yields `FOREIGN_ENV_FILE`; an unknown secret-like name yields `UNCLASSIFIED_SECRET_NAME`; missing file/service entries fail closed; the parser reads inline, block and `- path:`/`required:` forms.
- **Target-state test (green already):** applying exactly the two documented `env_file` switches to a copy of the base compose makes the guard pass with the same owner map (0 violations); `platform-provider`'s optional `sites.env` line is left in place and allowed by its `readers` entry. So the build PR turns the red tests green without editing this test or the owner map; it must only make the renderer produce the two files and switch the compose lists.
- Not wired into a required CI workflow in this PR: the red state is the deliverable; the build PR wires this test (and its renderer fixture test) into the deploy-script selftest path once they are green.

## 7. Audit rerun plan (target `foreign_secrets 0` with complete coverage)

Tool: `kiorly-clinic:scripts/separation/foreign-secret-audit.mjs` v1.0.0 + `foreign-secret-audit.config.json`. Baseline MEASURED above. Rerun is a read-only local command (no cloud, no deploy) from the clinic worktree:

```bash
node scripts/separation/foreign-secret-audit.mjs \
  --root clinic=<fresh clinic worktree> --root marketplace=<fresh marketplace worktree> \
  --root provider=<fresh provider worktree> --root workspace=<fresh workspace worktree> \
  --root backend=<fresh backend worktree> --out <names-only report.json>
```

Prerequisites before the rerun can reach the target (all outside this design PR):
1. **Build PR merged and applied inside a coordinator TEST window:** renderer delivered to the host and run, `/opt/kx/env/provider.env` and `/opt/kx/env/marketplace.env` exist (0600, names-only check), compose switched, `platform-api`/`platform-jobs`/`platform-provider` healthy (and `platform-marketplace` healthy if the window enables the dormant profile). The guard test and the renderer fixture test are green.
2. **Audit config update** (Clinic PR after rulings; config only, tool unchanged):
   - `envFiles`: add `/opt/kx/env/provider.env` `{ "owner": "provider", "names": { "root": "workspace", "path": "infra/tofu/deploy/env/provider.env.template" } }` and `/opt/kx/env/marketplace.env` `{ "owner": "marketplace", "names": { "root": "workspace", "path": "infra/tofu/deploy/env/marketplace.env.template" } }`. The `names.path` must be a template-suffixed file (`*.template|example|sample|tmpl|dist`, see `isTemplateName` at `foreign-secret-audit.mjs:99,316`); the build PR ships those two names-only template files in the workspace repo (from the allowlists) so the audit can enumerate them and the manifest is not `UNLISTED_MANIFEST`.
   - Keep `/opt/kx/env/platform.env` owner `platform` (its `names` source can remain the Marketplace template or move to a workspace names template; either way the file is loaded only by platform-owned services, so its names are not enumerated as foreign).
   - `secretOwners` / `sharedSecrets` / `secretrefProducts` per the coordinator ruling on the 14 names (Q-372 proposal): map the single-owner names to their owners; add `sharedSecrets` for the legitimate multi-owner names (`KIORLY_WEBHOOK_SECRET`, `KIORLY_RECORD_SHARE_HMAC_SECRET`, `FIELD_ENCRYPTION_KEY` if the ruling keeps one value, `KIORLY_CLIENT_KEY`/`SECRET` until per-caller split, plus existing `SEPARATION_PORT_SECRET`); map or migrate the legacy shared secret product so the 14 `secretref:` references resolve. Do not hide a true cross-domain share without a ruling.
3. **Group B:** `BUSINESS_PG_PASSWORD` per-role passwords change in Clinic business-only compose lands (separate row).
4. **Runtime evidence for the 27 UNKNOWN pairs** (classification §7 item 5) recorded via the normal evidence path; any Pay name found read by a remote process is added to that service's allowlist with a ruling (and owner map updated).

Acceptance criteria for the rerun:
- Exit code 0 and report `summary`: `foreign_secrets: 0`, `foreign_env_files: 0`, `unclassified_references: 0`, `coverage_complete: true` (equivalently `coverageStatus` not UNKNOWN; `metric.foreign_secrets: 0` only ever reported with complete coverage). The current baseline exits 1 with 88 / 6 / 14.
- `perService` rows for `platform-provider` and `platform-marketplace` show `foreign_secrets: 0`, `foreign_env_files: 0`, `unclassified: 0`; `platform-api`/`platform-jobs` unchanged as own.
- Negative control still fails as expected (`--negative-control` injects a foreign `DATABASE_URL` and must not report 0).
- Record via the normal evidence path and update C2 evidence register; **this design row does not register evidence and C2 stays NOT MET** until the rerun passes on fresh worktrees at the merged heads and complete coverage is accepted by the coordinator.
- Declared `notParsed` categories of the tool (Terraform runtime secret blocks, GitHub workflow secrets, Kubernetes manifests, image-baked environment, rendered host env values) are outside `coverage_complete` by declaration; "complete coverage" here means the tool reports complete coverage over its declared parsed sources. Extending or ruling on those categories remains open (classification §7 item 6).

## 8. What this PR does NOT do

No compose change, no `kx-render-env.sh` change, no `deploy.sh` change, no secret bag/key/value change, no SSM/SSH/cloud call, no audit-config change, no threshold/gate/manifest change, no evidence registration, no C2 claim. No secret value was read, printed or stored: all evidence above is variable names, file paths, counts and line anchors.

`worktrees removed: 0, kept: 1` (workspace worktree `_worktrees/kiorly-workspace/deepseek-q370-per-service-env`, branch `deepseek/q370-per-service-env`; the clinic mailbox/claim worktree is removed after the push).
