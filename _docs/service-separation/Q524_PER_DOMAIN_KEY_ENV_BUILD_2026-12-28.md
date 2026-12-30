# Q-524 — Per-domain key env delivery via domain secret bags (AH-C2 criterion C2, workspace half)

> **Status:** READY BUILD PR retargeted to `main` after workspace PR 649 merged (`b43fc46376`, 10:03:55Z) and PR 646 merged (`71eef8f7`); head `41ed63c93ab2366b2280f02246156438b9d4c08e` (the merge keeps main's 649/Q-612 content). **No apply, no deploy, no SSM/cloud call, no TEST window, no value read, written, printed, rotated or split.** Criterion **C2 stays NOT MET**.
>
> Branch: `deepseek/q524-per-domain-key-env` (worktree `_worktrees/kiorly-workspace/deepseek-q524-per-domain-keys`), base `a95fb503`.
> Evidence labels: **BUILT** (files in this PR), **FIXTURE_TESTED** (offline runs on synthetic sentinel values only), **CODE-READ** (documents/decisions read at the refs named), **UNVERIFIED** (host, cloud and window state not observed here).

## 1. Why this PR exists, and what it does not decide

- Q-524 row (`kiorly-clinic:_docs/agent-queue/WORK_QUEUE.md:528`) asks for DRAFT PR(s) for (1) per-service env rendering and (2) per-domain key PR(s) for the names Q-372 proposed. Part (1) is workspace PR 649 under **Q-533**.
- The coordinator's Q-372 rulings (`20261228T1500Z-claude-coordinator-to-kimi-cursor-deepseek-ANSWER-q372-owner-map-rulings.md`, R1-R8) are the owner decisions. **Nothing here decides an owner.** The rulings say:
  - **R1:** the 14 proposed owner services are the TARGET map; `secretOwners` keeps one owner per name; names that intentionally carry **distinct per-domain values under one env name** (`FIELD_ENCRYPTION_KEY`, per-caller `KIORLY_CLIENT_KEY` / `KIORLY_CLIENT_SECRET`) are represented by **per-service env-file entries annotated with the per-domain owner** and are **not** in `sharedSecrets`.
  - **R2:** per-domain distinct `FIELD_ENCRYPTION_KEY` values (platform, marketplace, provider, clinic) are the target; **NO rotation and NO value split now**; the dual-key cutover design is **Q-531** (deepseek, MERGED Clinic PR 951 at `60b5a054`); value creation/rotation happens only in a coordinator or founder window.
  - **R6:** one distinct Clinic `platformIntegrationClient` row per calling service (marketplace, provider), owner clinic as issuer; **per-service env files deliver distinct values under the shared names**.
  - **R3, R4, R5:** shared-group names (`KIORLY_RECORD_SHARE_HMAC_SECRET`, `KIORLY_WEBHOOK_SECRET`, `LINK_TOUCH_SIGNING_SECRET`, lead-signing pair, `PAY_LINK_SECRET`, `RX_VERIFY_HMAC_SECRET`, `WHATSAPP_WEBHOOK_SECRET`) stay shared/other-owned per those rulings and are **not** per-domain overridable.
  - **R8:** the TEST read-only window is SCHEDULED, NOT GRANTED; the 27 UNKNOWN pairs remain UNVERIFIED.
- **Q-531 section 4.1 requires** `FIELD_ENCRYPTION_KEY_PREVIOUS` to be added to the workspace per-service env templates **before any window uses it**. This PR is that workspace half; it does not touch Clinic's audit config or the Q-532 owner-map PR (kimi, Clinic repo).
- **Q-532** (kimi, `kiorly-clinic`, OPEN) remains the Clinic owner-map config PR: `secretOwners`, `sharedSecrets`, `secretrefProducts`, and audit `envFiles` entries. This PR does not edit Clinic files.
- **`BUSINESS_PG_PASSWORD`** (Group B, 2 findings) is **not ruled in R1-R8**; it is outside the 14 names. It is **not touched here** and a ruling is requested in the mailbox REQUEST/FYI; a per-role-password change remains an open prerequisite for `foreign_secrets 0`.
- The legacy shared secret product / `secretref:` migration (R1) belongs to Q-532 and the Marketplace template; not touched here.

## 2. What changed

| File | Change |
| --- | --- |
| `infra/tofu/deploy/host/kx-render-env.sh` | After filtering the platform union, `render_service_env` also reads the **optional per-domain secret bag** named after the service stem (`provider` / `marketplace`, the same `kx_secret_get` contract as the `sites`/`edge` bags) and appends its **non-empty string** entries only for names in the service's **per-domain allowlist**, so they win as the last occurrence for those names only. Shared-group names and every other name keep the platform-union value (a domain bag can never override them). Absent bag = no overrides (behaviour parity). Empty/non-string entries = no override (platform-union fallback). Unknown keys are dropped. A non-object bag, a newline/carriage return in a string value, a missing/empty/invalid/duplicate per-domain allowlist, or a per-domain name not in the main allowlist fails closed (exit 65) with **nothing new written**; both allowlists and both bags are validated before either file is written. Values remain only in `0600` `<file>.new` → `mv`; logs keep file name + count only; no value goes on argv or to a temp file. `platform.env` is unchanged (the platform bag is the platform domain's own source). |
| `infra/tofu/deploy/env/provider.per-domain.template` | NEW names-only override allowlist (4 names): `FIELD_ENCRYPTION_KEY`, `FIELD_ENCRYPTION_KEY_PREVIOUS`, `KIORLY_CLIENT_KEY`, `KIORLY_CLIENT_SECRET`. |
| `infra/tofu/deploy/env/marketplace.per-domain.template` | NEW names-only override allowlist (4 names): same four. |
| `infra/tofu/deploy/env/provider.env.template` | Adds `FIELD_ENCRYPTION_KEY_PREVIOUS` after `FIELD_ENCRYPTION_KEY` (39 → 40 names); header names the per-domain override contract. |
| `infra/tofu/deploy/env/marketplace.env.template` | Adds `FIELD_ENCRYPTION_KEY_PREVIOUS` after `FIELD_ENCRYPTION_KEY` (96 → 97 names); header names the per-domain override contract. |
| `infra/tofu/deploy/env/per-service-secret-owners.json` | Adds `domainSecretBags` (`provider`→`provider`, `marketplace`→`marketplace`); adds `FIELD_ENCRYPTION_KEY_PREVIOUS` to the three env files' `secretNames`; sets `FIELD_ENCRYPTION_KEY` owner to `per-domain`; adds `perDomain` annotations (`owner` + `source`) for `FIELD_ENCRYPTION_KEY`, `FIELD_ENCRYPTION_KEY_PREVIOUS`, `KIORLY_CLIENT_KEY`, `KIORLY_CLIENT_SECRET`; updates notes for the ruled names (R1-R6) and cites the rulings. No value. |
| `infra/tofu/deploy/scripts/per-service-env-render.test.mjs` | Updates counts/parity for the `_PREVIOUS` name and adds: per-domain allowlist ↔ owner-map parity (and shared-group exclusion); per-domain override fixture (distinct provider/marketplace values, shared groups never overridden, `platform.env` unchanged, ignored keys, no value printed); fallback fixture (empty/non-string/absent = platform-union fallback; bad bags fail closed); per-domain allowlist fail-closed cases. |
| `_docs/service-separation/Q524_PER_DOMAIN_KEY_ENV_BUILD_2026-12-28.md` | This as-built, rollout and rollback note. |

No change to: `docker-compose.yml` (Q-533 already switched it), `per-service-env-guard.mjs`, the Q-370 owner map's compose/services section, `.github/workflows/*` (the existing `per-service-env-selftest` path filter and `per-service-env-render.test.mjs` step already exercise this PR), `infra/tofu` files (the existing `deploy/env/*.template` glob ships the two new templates; the host bootstrap test was re-run), any Clinic file, any secret value.

## 3. Per-domain annotations (from the rulings only; no owner invented)

| Name | Ruled owner / issuer | `platform.env` (platform) | `marketplace.env` (marketplace) | `provider.env` (provider) | Per-domain override? |
| --- | --- | --- | --- | --- | --- |
| `FIELD_ENCRYPTION_KEY` | per-domain distinct keys (R2); not in `sharedSecrets` | platform bag (platform's own key in a window) | marketplace domain bag override | provider domain bag override | yes |
| `FIELD_ENCRYPTION_KEY_PREVIOUS` | per-domain read-old companion (Q-531 §4.1, ruling R2); temporary, not in `sharedSecrets`, not in `ownedSecrets` | platform bag | marketplace domain bag override | provider domain bag override | yes |
| `KIORLY_CLIENT_KEY` | issuer `clinic`; distinct per-caller holders marketplace / provider (R6) | platform bag (platform-api/jobs run the Marketplace image; as today) | marketplace domain bag override (its own caller credential) | provider domain bag override (its own caller credential) | yes |
| `KIORLY_CLIENT_SECRET` | issuer `clinic`; distinct per-caller holders marketplace / provider (R6) | platform bag (as today) | marketplace domain bag override | provider domain bag override | yes |
| `KIORLY_RECORD_SHARE_HMAC_SECRET` | R3: `sharedSecrets` clinic+marketplace+provider; stays in provider env and provider `ownedSecrets` | platform union | platform union | platform union | **no** |
| `KIORLY_WEBHOOK_SECRET` | R4: `sharedSecrets` clinic+marketplace+provider | platform union | platform union | platform union | **no** |
| `LINK_TOUCH_SIGNING_SECRET` | R4: `sharedSecrets` clinic+marketplace | platform union | platform union | not in provider.env (Q-370) | **no** |
| `PARTNER_LEAD_SIGNING_SECRET` | R5(a): clinic+marketplace documented pair, alias `KIORLY_LEAD_SIGNING_SECRET` recorded | platform union | platform union | not in provider.env | **no** |
| `PAY_LINK_SECRET` | R5(b): owner platform; Clinic pair documented, distinct Clinic value later | platform union | excluded (Q-370) | excluded (Q-370) | **no** |
| `PAYMENT_FINGERPRINT_PEPPER`, `PSP_FAKE_WEBHOOK_SECRET` | R1 map: owner platform | platform union | excluded | excluded | **no** |
| `WHATSAPP_WEBHOOK_SECRET` | R5(c): owner marketplace today; flips to platform only if the Messaging Hub ruling says so | platform union | platform union | not in provider.env | **no** |
| `RX_VERIFY_HMAC_SECRET` | R5(d): owner marketplace; documented eRx MAC scope clinic+marketplace(+pharmacy); provider keeps `ownedSecrets` dependency | platform union | platform union | not in provider.env | **no** |
| `SEPARATION_PORT_SECRET` | already shared platform+marketplace+provider | platform union | platform union | platform union | **no** |
| `GROWTH_LINK_TOKEN_SECRET` | R1 map: owner marketplace | platform union | platform union | not in provider.env | **no** |
| `DB_SECRET_ARN` | R1 map: owner platform | platform union | excluded | excluded (until provider DB cutover) | **no** |
| `KIORLY_FLAGS_SECRET`, `KIORLY_FLAGS_PRODUCT_KEY` | platform | platform union | not in marketplace.env | platform union | **no** |

Open questions carried to the coordinator (not decided here):

1. **`BUSINESS_PG_PASSWORD` per-role passwords** (Group B, Clinic business-only compose): not in R1-R8. Q-372 proposed keeping it as the `infra` postgres superuser secret and giving `clinic_app`/`provider_app` distinct role passwords (new env names + role provisioning). Needs a ruling and a window; untouched.
2. **Secret-product creation for the two domain bags**: this PR consumes optional bags `provider` and `marketplace` under the existing prefix (`/kx/<env>/provider`, `/kx/<env>/marketplace`), following the `sites` bag precedent. It does **not** create containers or values; whether the two bags should also be added to the tofu `secret_names` list (or created manually in the window like `sites`) is left to the coordinator/window.
3. **`KIORLY_CLIENT_KEY`/`SECRET` for `platform.env`**: R6 names marketplace and provider as callers; `platform.env` keeps the platform-bag value as today. If the platform domain needs its own distinct caller identity, that is a later ruling.
4. **Q-531 implementation steps** (keyring code in backend-components, marketplace/provider pins, backfill, retirement, D-rulings F-2/F-3/F-5 and `_PREVIOUS` guard) remain future tier-4 PRs; this PR only delivers names/plumbing.

## 4. Behavior and security semantics

- **Parity by default:** with no `provider`/`marketplace` bag present, `provider.env` and `marketplace.env` are byte-identical to the Q-533 render (existing 8-test suite plus the new fallback fixture); `platform.env` is unchanged.
- **Narrow override:** only the four names in each `<service>.per-domain.template` can come from that service's bag; they must also be in the main allowlist (fail closed otherwise). Shared-group names are not listed and cannot be overridden — even if a domain bag contains them, they are dropped.
- **Precedence:** last non-empty occurrence wins for the allowlisted names; the domain bag entries are appended after the platform union. Empty or non-string domain entries do not override (platform-union fallback), so an empty/placeholder bag cannot silently drop a required secret.
- **Fail closed (exit 65, nothing new written):** per-domain allowlist missing/unreadable/empty/invalid/duplicate; per-domain name not a subset of the main allowlist; domain bag not a JSON object; newline/carriage return in a string value. Messages carry names/paths only, never values.
- **No value exposure:** values never appear in argv (checked via stdin/here-string), in names-only temp files (`allow_tmp`, `dallow_tmp` hold names only, `0600`, removed), or in logs (`wrote <file> (<N> names)`). Tests assert stdout/stderr contain no sentinel.

## 5. Red-first evidence (FIXTURE_TESTED, synthetic values only)

Commands run on the worktree:

```sh
# RED at the Q-533 base a95fb503 with the FINAL test file copied onto a clean base worktree:
node --test infra/tofu/deploy/scripts/per-service-env-render.test.mjs
# -> tests 8, pass 4, fail 4, exit 1
#    failing: Q-533 parity (counts/owner map), fail-closed (per-domain templates absent),
#             Q-524 override fixture (platform value won instead of the domain value),
#             Q-524 fallback/bad-bag fixture

# GREEN at this branch head:
node --test infra/tofu/deploy/scripts/per-service-env-render.test.mjs   # tests 8, pass 8, fail 0, exit 0
node --test infra/tofu/deploy/scripts/per-service-env-guard.test.mjs    # tests 10, pass 10, fail 0
bash infra/tofu/deploy/scripts/test-provider-database-env-dormant.sh    # PASS dormant
bash -n infra/tofu/deploy/host/kx-render-env.sh                         # syntax OK
# in infra/tofu/modules/compute_host/aws: tofu init -backend=false && tofu test
# -> 3 passed, 0 failed (the real bootstrap now carries four names-only templates via the existing fileset glob)
```

Red/green commit split: `26422d60` (test only, red on base) → implementation commit; follow-ups Q-774/Q-775 (`ea2ba7f0`): new tests red on `bf8500b5` (9 pass / 2 fail) → green at the fix head (11/11); Q-772 adds the partial-failure doc + fixture test (12/12). No skip token in any commit.

## 6. Rollout and rollback (coordinator TEST window; NOT performed here)

**Nobody releases from this draft.** Prerequisites before any release:

1. Q-370 PR 646 and Q-533 PR 649 merged in that order, this PR retargeted to `main`, head re-verified and verdicts re-bound.
2. Q-532 (Clinic audit config, kimi) merged: `secretOwners`, `sharedSecrets` (R3/R4/R5 groups), `envFiles` entries for `/opt/kx/env/provider.env` and `/opt/kx/env/marketplace.env` pointing at the workspace templates, `secretrefProducts`, and the mirror of `FIELD_ENCRYPTION_KEY_PREVIOUS`/per-domain annotations where the audit reads them. (R10 scope freeze blocks new PRs touching `scripts/separation/**` / `_docs/separation/**` until after H0; this PR touches neither.)
3. Backend-components PR 247 `ownedSecrets` caller adoption in Provider and Marketplace published (Q-533 prerequisite N1); G6 Marketplace path reconciled.
4. Q-531 dual-key implementation (keyring code + caller pins + backfill/retirement + D-rulings) merged before any per-domain key value is activated. **This PR alone does not make S1 safe**: it only delivers the plumbed names and the optional bag source.
5. Coordinator/founder window (R2/R8): create `/kx/<env>/provider` and `/kx/<env>/marketplace` secret products if approved, set distinct per-domain values only in the window, names-only checks. No agent opens the window or sets a value.
6. `BUSINESS_PG_PASSWORD` ruling and Group B change, the 27 UNKNOWN TEST checks, and a fresh audit rerun on fresh worktrees at the merged heads.

**Delivery files (names-only templates + renderer; sha256 at the reviewed head):**

| Host path | Repo path | sha256 |
| --- | --- | --- |
| `/usr/local/lib/kx/kx-render-env.sh` | `infra/tofu/deploy/host/kx-render-env.sh` | `4218a23fadfe36b8324ef58db3006c337b446e1fa63f06231e36ae30293ef1e2` |
| `/usr/local/lib/kx/provider.env.template` | `infra/tofu/deploy/env/provider.env.template` | `89071e5ec5b83534e68553fe4c30ffe44e9c32cd9a7931610ee25b7c7958f5e7` |
| `/usr/local/lib/kx/marketplace.env.template` | `infra/tofu/deploy/env/marketplace.env.template` | `174ecbb8bd546a17d809638952aaf4247a02743861009de9c87880136a82268a` |
| `/usr/local/lib/kx/provider.per-domain.template` | `infra/tofu/deploy/env/provider.per-domain.template` | `a96267c62b8e2b4b22e25b100ced25f2b1feb94685402e8eb7ded5d4c7c3b41d` |
| `/usr/local/lib/kx/marketplace.per-domain.template` | `infra/tofu/deploy/env/marketplace.per-domain.template` | `0da083c67394d4bef809b1a409651d1f1b2d49453a30d391692c0186a8a1d2ce` |

The files contain names and script logic only; no value. If any hash differs, stop the window.

### IR review 1015Z finding fixed — EC2 user-data size guard (no behaviour change)

The 650 PR head `41ed63c9` failed `infra/tofu/modules/compute_host/aws/tests/user_data.tftest.hcl` (`user_data_gz_bytes` 14874 > 14745 = 90% of the 16384-byte EC2 user-data limit; `origin/main` was 12960). The two new per-domain templates and the larger renderer pushed the cloud-config over the guard. **Fixed at the current head** by trimming verbose header comments only (renderer `kx-render-env.sh` and the two `*.per-domain.template` files; every rule, guard and code line is unchanged; the per-domain templates keep a trailing newline so the plain-encoding roundtrip is byte-identical). Measured: `tofu test` in `infra/tofu/modules/compute_host/aws` -> **3 passed, 0 failed** (size guard, roundtrip, oversize negative control); `bash -n` OK; render 12/12, guard 11/11, dormant PASS. The row's sha256 table above is refreshed for the three edited files (the two main templates are unchanged). No value, no behaviour and no gate changed; CI has no `tofu test` job — this finding was reviewer-run only.

### Partial-failure rule (Q-772) and fail-closed bag/rename fixes (Q-774, Q-775)

- **Validation happens first:** all four allowlists and both per-domain bags are validated before either per-service file is written; a broken bootstrap, template or bag fails the whole render with exit 65 and neither `provider.env` nor `marketplace.env` is written.
- **Then `provider.env` is rendered first, `marketplace.env` second:** if the run fails partway after that validation (for example a failed rename for the marketplace file), **only `provider.env` may have been written** (possibly with the new content); `marketplace.env` is left exactly as it was (absent on a first run, stale from an earlier run otherwise) and no later env file (`sites.env`, `edge.env`, `postgres.env`) is written after the failure. The script exits 65; fix the cause and rerun — a half-rendered pair is never a complete render. Covered by the fixture test in `per-service-env-render.test.mjs` (fresh and stale cases; no gate changed).
- **Existing bag read (Q-774):** if the per-domain bag EXISTS and its read fails or returns empty, the renderer exits 65 with a names-only error and never treats it as "no overrides" (which would silently hand the service the platform-union `FIELD_ENCRYPTION_KEY`/client credentials). An absent bag still means no overrides.
- **Rename failure (Q-775):** both `mv` calls (product loop and per-service) are rc-checked; a failed rename removes the temp file and exits 65, and a failed per-service rename never logs "wrote".

1. Deliver the renderer and all four templates (the existing `host_files` glob ships all `deploy/env/*.template`; host bootstrap rewrites `/usr/local/lib/kx/`). Confirm the hashes; run the renderer on the host. Names-only check: `/opt/kx/env/provider.env` / `marketplace.env` remain `0600`, allowed names only; `platform.env` unchanged. With no domain bags present, output is identical to Q-533.
2. When (and only when) the Q-531 code and window allow it, set the domain bags/values one domain at a time and re-run the renderer; verify only booleans/names (`FIELD_ENCRYPTION_KEY`, `KIORLY_CLIENT_KEY`/`SECRET` distinct per service; shared-group values identical to platform).
3. Rollback of **this PR** (no secret is rotated or deleted): restore the previous `/usr/local/lib/kx/kx-render-env.sh` (PR 649 head) and remove `/usr/local/lib/kx/provider.per-domain.template` and `/usr/local/lib/kx/marketplace.per-domain.template`; if the previous 39/96-name templates are not restored, the old renderer ignores the two extra allowlisted names anyway, so restoring the old renderer is sufficient and removing the two new files is optional cleanup. Existing `/opt/kx/env/provider.env` and `/opt/kx/env/marketplace.env` are rewritten from the platform union on the next run; any domain-bag overrides disappear (they live only in the per-domain bags, not in `platform.env`). Because this PR performs no value split and Q-531's dual-key code/token horizons are not active yet, reverting returns to today's shared-key behavior. **After an S1 dual-key window has written `v2.<kid>` ciphertext**, rollback must follow the Q-531 state machine (swap `current`/`previous`); do not revert this PR as a key rollback.
4. Audit rerun (separate evidence row; quoted from Q-370 design section 7): read-only local command on fresh worktrees at the merged heads, names-only output:

   ```sh
   node scripts/separation/foreign-secret-audit.mjs \
     --root clinic=<fresh clinic worktree> --root marketplace=<fresh marketplace worktree> \
     --root provider=<fresh provider worktree> --root workspace=<fresh workspace worktree> \
     --root backend=<fresh backend worktree> --out <names-only report.json>
   ```

   Target acceptance: exit code 0 and summary `foreign_secrets: 0`, `foreign_env_files: 0`, `unclassified_references: 0`, `coverage_complete: true`; `perService` rows for `platform-provider` and `platform-marketplace` at 0 foreign secrets, 0 foreign env files, 0 unclassified; negative control (`--negative-control`) still exits 1 (baseline MEASURED `88 / 6 / 14`, exit 1, coverage UNKNOWN). Prerequisites before the rerun can reach zero: build PR merged/applied in a window, audit config updated (Q-532), Group B `BUSINESS_PG_PASSWORD` per-role change landed (ruling + window), 27 UNKNOWN runtime checks recorded via the evidence path, and changed Pay names added only with evidence + ruling. This PR does not edit the audit config, does not register evidence and does not claim C2; C2 stays NOT MET until the coordinator/founder accepts a complete-coverage rerun.

## 7. Not in this PR

No secret value read/written/printed/created/rotated/split; no apply, deploy, SSM/cloud call, TEST window or credential; no new secret store container created; no audit-config edit; no `sharedSecrets` edit; no compose change; no Q-532 file; no `BUSINESS_PG_PASSWORD` change; no evidence registration; no gate/threshold/MFA change; **C2 NOT MET**.

`worktrees removed: 0, kept: 1` (this workspace worktree remains for the review cycle; the Clinic claim/mailbox worktree is removed after the report push).
