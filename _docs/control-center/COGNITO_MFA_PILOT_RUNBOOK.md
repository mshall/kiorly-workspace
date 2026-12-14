# Cognito + mandatory MFA — AWS Pilot / kx-test qualification runbook

**Audience:** founder + ops (human AWS console / real authenticator device).  
**Purpose:** qualify Control Center seats on **kx-test** (AWS Pilot path) and, when ready, staging/pilot Cognito — without agents applying Cognito or inventing pool ids/secrets.  
**Authoritative status cross-link:** [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) rows **R-04**, **MP-P0-05**, **MP-P0-06**.  
**Passport detail source:** `kiorly-account` `Docs/CONTROL_CENTER_HOLDERS.md` (expanded on account PR [#53](https://github.com/mshall/kiorly-account/pull/53)).  
**Seat catalogue (emails):** [HOLDERS.md](./HOLDERS.md).  
**Verified (docs):** 13 Dec 2026 ~09:25 Asia/Dubai (UTC+4) — synced to matrix refresh 14.

**Evidence vocabulary:** same as the closure matrix (`BUILT`, `DEPLOYED_TEST`, `FIXTURE_TESTED`, `SIGNED_IN_VERIFIED`, `UNVERIFIED`, `BLOCKED_FOUNDER`, …).

---

## 1. Current engineering state

| Layer | State | Evidence |
|---|---|---|
| Passport holders seed + transferable seats + first-login TOTP enrol (no skip / no pre-seeded seat TOTP) | **BUILT** + **DEPLOYED_TEST** | Account [#52](https://github.com/mshall/kiorly-account/pull/52) `14e30e7` Deploy `49039711091` **SUCCESS**. Tip now **`87627625`** ([#54](https://github.com/mshall/kiorly-account/pull/54) ← [#53](https://github.com/mshall/kiorly-account/pull/53)); Deploy [`49061022400`](https://github.com/mshall/kiorly-account/actions/runs/49061022400) **SUCCESS** → tip **`DEPLOYED_TEST`**. |
| Cognito apply helper `npm run passport:apply-cc-holders` | **BUILT** (code on `main` via #52+#53); live pool apply **UNVERIFIED** | Script exists; agents have **no** AWS operator credentials / pool ids in git. Never run from an agent host against live pools. |
| Server-side MFA gate at token mint (`acr` ≠ MFA ⇒ withhold baseline roles from `kx_roles`, set `kx_mfa_required`); seat **offboarding**; safer seat moves; hardened apply planner | **BUILT** + tip **`DEPLOYED_TEST`** | Account [#53](https://github.com/mshall/kiorly-account/pull/53) **MERGED** `8a67e59a` + [#54](https://github.com/mshall/kiorly-account/pull/54) i18n; Deploy `49061022400` **SUCCESS**. Cognito pool MFA still **BLOCKED_FOUNDER**. |
| Marketplace JIT PAM + staff offboard companion | **BUILT** + **`CI_VERIFIED`** + **`DEPLOYED_TEST`** | Marketplace [#139](https://github.com/mshall/kiorly-marketplace/pull/139) PAM + [#166](https://github.com/mshall/kiorly-marketplace/pull/166) offboard on tip **`0fd998f2`**; `ci` `49066651644` **SUCCESS**; Deploy `49069531446` **SUCCESS**. |
| Main Cognito user pool MFA | Config **OPTIONAL**; pre-token Lambda emits **no** `acr` | Step-up against Cognito tokens from the **main** pool **fails closed** until the privileged staff pool is enabled. |
| Privileged staff Cognito pool (`infra/tofu/.../privileged.tf`, module `identity-privileged`) | Module **BUILT**; live create **UNVERIFIED** | `privileged_pool_enabled` defaults **`false`**. Pool sets `mfa_configuration = ON` + software token; pre-token sets `kiorex:acr` / `kiorex:amr`. Needs founder tofu apply — **agents must not apply**. |
| Named holder signed in with TOTP on kx-test / Cognito | **UNVERIFIED** | No `SIGNED_IN_VERIFIED` evidence. |
| Gate D / live Pay / PSP | **Separate** | Not part of this runbook; do not flip money modes while qualifying MFA. |

**Bottom line:** Passport tip **`87627625`** and marketplace tip **`0fd998f2`** are both **`DEPLOYED_TEST`** on kx-test. Cognito pool apply, privileged-pool enablement, and real-device MFA enrolment remain **founder/AWS** — that is what still blocks `SIGNED_IN_VERIFIED` / `PRODUCTION_QUALIFIED`.

---

## 2. What agents already verified vs what needs the founder

### Agents / CI already verified (do not re-do as Cognito apply)

| Item | Who | Evidence label |
|---|---|---|
| Holders in `config/seed-users.json` + MFA `requiredForRoles` in `config/idp.json` | Engineering | BUILT (#52) |
| Local `db:seed:demo` inserts seats without TOTP | Agents / local | APPLIED (local) |
| `passport:apply-cc-holders` planner unit behaviour (dry-run / merge rules on #53 branch) | Account #53 | FIXTURE_TESTED / LOCAL_TESTED on PR — **not** live AWS |
| Step-up freshness helper (`freshnessSeconds: 300`, ACR `urn:kiorex:acr:mfa`) | Unit tests | FIXTURE_TESTED |
| Passport OIDC discovery on kx-test responds | Smoke | Host up; tip image for #52 DEPLOYED_TEST |
| Marketplace Control Center SPA/API on kx-test | Agents / Deploy | tip **`0fd998f2`** **`DEPLOYED_TEST`** (Deploy `49069531446`); smoke 13 Dec ~09:25 Asia/Dubai: `GET /api/v1/health/ready` → `{"status":"ready"}`; unauthenticated `GET /api/v1/admin/internal/me` → `401 UNAUTHENTICATED`; `admin.test.kiorly.com` → `200` |

### Requires founder (AWS console, operator profile, or real MFA device)

| Item | Why agents cannot close it |
|---|---|
| Cognito user pool id(s) | Not in git; placeholders only |
| AWS credentials / SSO for account that owns the pools | Agents have none for Cognito apply |
| `tofu apply` with `privileged_pool_enabled=true` | Founder-only infra; this runbook forbids agent apply |
| Real holder E.164 phones for pilot/prod holders file | Synthetic `+2010000091xx` must **not** be used on real pools |
| Authenticator app enrolment + second-factor codes | Needs a human device |
| Reading OTP from kx-test Passport logs / private secret bag | Host access + secrets stay off git and off agent chat |
| Marking R-04 / MP-P0-06 `SIGNED_IN_VERIFIED` | Observed allow/deny after real sign-in |

---

## 3. Safety (non-negotiable)

1. **No secrets in docs or chat** — no pool ids copied into this file once known; no TOTP secrets, OTP codes, AWS keys, or password material.
2. **No live patient / PHI work** during MFA qualification — Control Plane ≠ Data Plane; use admin seats only.
3. **No Cognito / tofu apply from agents** — founder or designated ops runs apply commands on an operator workstation.
4. **Gate D stays separate** — live Pay / PSP / real-money modes are **not** enabled by completing this runbook.
5. **Pilot/prod holders file stays outside git** — e.g. `~/cc-holders.json` on the operator machine only.
6. **Do not use demo phones on real Cognito** — `+2010000091xx` is for local/staging demo seed only; strangers may already own those numbers in a production-looking pool.
7. **Last platform owner** cannot be offboarded (`last_platform_owner`); never offboard yourself (`cannot_offboard_self`).

---

## 4. Exact founder steps

### A. Preconditions (before MFA UAT)

1. Confirm Passport tip: account `main` includes **#52** (`14e30e7` or later). Prefer also **#53 merged + Deploy success** before relying on offboard / mint gate on kx-test.
2. Smoke: `curl -fsS https://passport.test.kiorex.com/.well-known/openid-configuration` → JSON (no secrets).
3. Marketplace Control Center tip **`0fd998f2`** is **`DEPLOYED_TEST`** — full admin SPA UAT on `admin.test.kiorly.com` is available; Cognito privileged MFA / `acr` is still the blocker for step-up against Cognito tokens.
4. Have an authenticator app ready (TOTP). Do not photograph or paste recovery material into tickets.

### B. kx-test Passport (dev-idp container) — primary Pilot path today

kx-test Passport is the **dev-idp** container image (not Cognito). Seat rows insert-if-missing at boot from seed (**no** TOTP). Messaging is mocked.

1. Sign in as a Control Center seat (start with `shall@kiorly.com` / platform_owner).  
   - OTP: fixed code `000000` is **not** accepted for seat numbers. Read the one-time code from the Passport container log on the kx-test host, or from `GET /dev/inbox` **only** if the secret bag `/kx/test/passport` has `KX_DEV_ENDPOINTS=true` (keep **off** by default).  
   - Never paste OTP or TOTP secrets into git, Slack, or this doc.
2. **First login:** complete phone OTP → **must enrol** authenticator (non-skippable for `requiredForRoles`). Confirm enrolment succeeds.
3. Sign out and sign in again → authenticator code required.
4. Inspect access token / account payload after MFA sign-in: seat role present in `kx_roles`; `kx_mfa_required` absent (after #53 Deploy). Before #53 Deploy, still confirm TOTP enrol path and that privileged Passport ops require step-up.
5. **Step-up freshness:** call a privileged seat route (e.g. list seats) or Marketplace `@StepUp` route once marketplace is up. Expect `acr = urn:kiorex:acr:mfa` and `auth_time` within **`stepUp.freshnessSeconds` = 300** (5 minutes, ±60 s skew). Stale session → `step_up_required` / `403` with `acr_values` + `max_age`. Re-assert via `POST /api/step-up` with TOTP.
6. **Recovery (lost authenticator):** as a second `platform_owner` / `super_admin` with fresh MFA, use seat **reassign** or **offboard** (after #53) to clear the person’s TOTP and sessions; the replacement (or same person after re-grant) enrols MFA again on next sign-in. Do not email backup TOTP seeds.
7. **Seat transfer:** `POST /api/ops/control-center-seats/reassign` `{ seatEmail, phone|sub, note }` as platform_owner/super_admin with fresh MFA. Previous holder loses seat roles + TOTP (+ seat email after #53); replacement enrols MFA if needed. Optional marketplace mirror: `POST /api/v1/admin/internal/staff/:id/reassign` (when marketplace Deployed).
8. **Offboarding (no replacement):** after #53 Deploy — `POST /api/ops/control-center-seats/offboard` `{ phone|sub, note }` (note 3–300 chars). Strips every seat role, deletes TOTP, clears seat email, revokes sessions **and** refresh-token grants. Marketplace companion offboard (+ JIT revoke) lands with [#139](https://github.com/mshall/kiorly-marketplace/pull/139).

### C. Cognito — staging (optional; needs AWS operator profile)

**Do not run from an agent.** On an operator machine with AWS access to the staging account (`eu-central-1`):

1. Resolve `<STAGING_POOL_ID>` via console or `aws cognito-idp list-user-pools` (keep the id out of git).
2. Dry-run then apply (full demo seed including seats) **only** against a non-production-looking pool:

```bash
export AWS_PROFILE=<staging-operator>
DEMO_SEED_ALLOWED=true KIORLY_ENV=staging npm run passport:apply-cc-holders -- \
  --user-pool-id <STAGING_POOL_ID> --region eu-central-1 --dry-run
# review plan, then omit --dry-run (or pass explicit apply flags per script help on the tip you run)
```

3. Or update existing users only: same script with `--update-existing-only` (see account docs on #53 for safer merge semantics).

### D. Cognito — privileged staff pool (required for Cognito step-up)

Main pool: MFA **OPTIONAL**, **no** `acr` → step-up **refuses** those tokens (fail closed). Staff MFA path:

1. Founder sets `privileged_pool_enabled = true` in the appropriate `kiorex-account` live tfvars / workspace.  
2. Founder runs **`tofu apply`** (agents must not). Module `identity-privileged` creates a pool with MFA **ON**, software token only, admin-create-only users, pre-token claims `kiorex:acr` / `kiorex:amr`.  
3. Wire Passport / products to the privileged issuer (`OIDC_PRIVILEGED_ISSUER` / platform honour rules — follow account IDENTITY docs; do not invent env values in this file).  
4. Create or migrate staff users into the privileged pool; enrol TOTP on first sign-in.  
5. Confirm a step-up-protected Marketplace route accepts the privileged-pool token and rejects a main-pool token.

### E. Cognito — pilot / prod holders update (after users exist)

1. Each real holder signs in once (Cognito user created with **their** E.164 phone).  
2. Write `~/cc-holders.json` **outside git**: `{ "admin.ops@kiorly.com": "+20…", … }` (seat emails → real phones).  
3. Dry-run (default on hardened #53 script):  

```bash
KIORLY_ENV=pilot npm run passport:apply-cc-holders -- \
  --user-pool-id <POOL_ID> --update-existing-only --holders-file ~/cc-holders.json
```

4. Apply only after review (`--apply` on the #53-hardened script). Exit code 3 ⇒ some seats missing/skipped — fix phones / wait for first sign-in / fix Marketplace+Business role mix.  
5. Production never marks email verified via this helper; existing names/emails are preserved unless an explicit force-email flag is used (prefer not).

---

## 5. Qualification checklist

Status values: **DONE** | **BLOCKED_FOUNDER** | **N/A** | (optional working notes in *Notes*).

| # | Check | Status | Notes |
|---|---|---|---|
| 1 | Account #52 merged + Passport Deployed to kx-test | DONE | `14e30e7`, Deploy `49039711091` |
| 2 | Account #53 merged + Deployed (mint gate + offboard) | BLOCKED_FOUNDER | Open PR; merge + wait Deploy |
| 3 | Marketplace Control Center Deployed to kx-test | BLOCKED_FOUNDER | CI/Deploy path; not MFA-script work |
| 4 | Founder AWS operator profile + Cognito pool id available | BLOCKED_FOUNDER | Not in git |
| 5 | Staging Cognito `passport:apply-cc-holders` dry-run reviewed | BLOCKED_FOUNDER | Optional for kx-test-first path |
| 6 | Staging Cognito holders apply executed | BLOCKED_FOUNDER | Optional |
| 7 | `privileged_pool_enabled=true` + tofu apply | BLOCKED_FOUNDER | Required before Cognito step-up works |
| 8 | Pilot/prod holders file with real phones (outside git) | BLOCKED_FOUNDER | Never commit |
| 9 | Pilot/prod `--update-existing-only` dry-run + apply | BLOCKED_FOUNDER | After users exist |
| 10 | `shall@` (or designated platform_owner) first-login TOTP enrol on kx-test | BLOCKED_FOUNDER | Real device |
| 11 | Second pilot seat enrol (e.g. `admin.ops@` or product super) | BLOCKED_FOUNDER | Real device |
| 12 | Step-up freshness within 300 s observed | BLOCKED_FOUNDER | After MFA session |
| 13 | Stale / non-MFA token denied (`step_up_required`) | BLOCKED_FOUNDER | |
| 14 | Seat reassign: previous TOTP cleared; replacement enrols | BLOCKED_FOUNDER | |
| 15 | Offboard: sessions + refresh grants revoked; last owner refused | BLOCKED_FOUNDER | Needs #53 Deploy |
| 16 | Lost-authenticator recovery via reassign/offboard exercised | BLOCKED_FOUNDER | |
| 17 | No secrets / PHI / Gate D flips recorded during this run | DONE | Standing rule for this doc |
| 18 | Matrix R-04 / MP-P0-06 moved to `SIGNED_IN_VERIFIED` after observation | BLOCKED_FOUNDER | Update CLOSURE_MATRIX when true |
| 19 | Live Pay / Gate D qualification | N/A | Separate programme |
| 20 | Agent laptop Cognito apply | N/A | Forbidden |

When checks 10–16 are observed on kx-test (or privileged Cognito), update [CLOSURE_MATRIX.md](./CLOSURE_MATRIX.md) R-04 / MP-P0-06 to **`SIGNED_IN_VERIFIED`** with date, holder email (not phone), and environment.

---

## 6. Related links

| Doc | Role |
|---|---|
| [HOLDERS.md](./HOLDERS.md) | Seat emails + short MFA/transfer summary |
| [PILOT_P0_CHECKLIST.md](./PILOT_P0_CHECKLIST.md) | Egypt pilot P0 readiness (admin auth PARTIALLY READY until this runbook closes) |
| [ENABLEMENT.md](./ENABLEMENT.md) | Control Center enablement vs kill switch (orthogonal to Cognito) |
| `kiorly-account/Docs/CONTROL_CENTER_HOLDERS.md` | Canonical Passport apply commands + #53 blockers table |
| `_docs/environments/GITHUB_ACTIONS_KX_TEST_DEPLOY.md` | Deploy path (Passport image via account `main`) |
