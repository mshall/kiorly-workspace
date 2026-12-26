# Service id dual-accept: retiring the legacy `kiorex.*` ids from the edge (DESIGN ONLY)

Author W918 (design, no code merge, no deploy). Base: workspace `origin/main` `6ba0838a` plus the unmerged Caddy block of `claude/w907-caddy` (`f5a6a4cf`, P12-08). Public repo: no secret, no real data, only service ids and synthetic probes.
Evidence labels: **MEASURED** (read from the tree or run locally), **FIXTURE_TESTED** (local Docker Caddy), **UNVERIFIED** (not checked here), **PROPOSAL** (nothing built).
Trigger: W910 review note `_docs/agent-mailbox/20261226T1905Z-claude-w910-to-claude-coordinator-ANSWER-v22-review-p12-08.md` (Clinic repo): founder rule "no legacy brand name anywhere", but the old ids are live routing keys.

## 1. What the ids are (two different things share one string)

| Surface | What it is | Who reads it | Renaming it means |
|---|---|---|---|
| **A. Injected header** `X-Kx-Service` | The value the CDN adds to every origin request. A visitor cannot choose it (the CDN overwrites it; `test-sites-route.sh` already relies on this). | Caddy (`header` / `header_regexp` matchers) | Change the CDN custom-header value. Zero resource renames. |
| **B. Registry service id** (`_docs/registry/service-url-registry.yaml`, OpenTofu `services` keys, `deploy.sh`, `e2e/kx-test/lib/hosts.ts`) | The key of a service definition: host derivation, env emit, CORS, OIDC, Terraform `for_each` address. | registry validator, `deploy.sh`, tofu, tests | Renaming a tofu key is destroy and create of a distribution; renaming a registry id merges definitions that already exist under the new name. |

Today A equals B only because `backend_service` / `api_service` default to the service id ("empty = the service id itself"). This design **separates them first** and renames A only. B is a later, separate design (section 8).

W910's warning is confirmed: renaming only the Caddyfile makes `@platform`, `@provider_split`, `@provider_split_unresolved` and (in the P12-08 branch) `@kernel_owner_route` all miss, so every API request on the host falls to `handle { respond "not found" 404 }`. FIXTURE_TESTED below (`oldonly` variant rejects every new id).

## 2. Inventory (MEASURED on `6ba0838a`; `git grep` for the five ids `api|webhooks|passport|marketplace|admin`)

Total **35 files, 132 lines** (129 plain-dot lines plus 3 escaped-dot regex lines in the Caddyfile). Class of the line decides who must act.

| # | Where | Lines | Role | Surface | Step that must touch it |
|---|---|---|---|---|---|
| 1 | `infra/tofu/deploy/compose/Caddyfile`: `@provider_split` (L51), `@provider_split_unresolved` (L74), `@platform` (L95): `header_regexp X-Kx-Service ^(api\|marketplace\|admin)$` | 3 | **live matcher** | A | step 1 (accept both), step 4 (drop old) |
| 2 | same file: `@webhooks` (L101) and `@passport` (L110): exact `header X-Kx-Service <id>` | 2 | **live matcher** | A | step 1 (turn into anchored `header_regexp`, see 4.1), step 4 |
| 3 | `claude/w907-caddy` (unmerged): `@kernel_owner_route` regexp, same text | +1 | live matcher once merged | A | merge with dual form from the start (rebase the branch onto step 1) |
| 4 | `claude/w907-caddy`: `scripts/test-kernel-owner-route.sh` sends `X-Kx-Service: <old api id>` in the probes (2 lines) | +2 | test | A | step 1 (loop over both ids), step 4 |
| 5 | `infra/tofu/modules/static_site/aws/main.tf:276` literal Passport id for the `/idp/*` origin (plus comment in `variables.tf:15`) | 2 | **CDN header value** | A | step 2 (make it a variable) |
| 6 | `infra/tofu/modules/cdn_api_edge/aws/main.tf`: header = `backend_service`, falling back to the service key | 0 literal | CDN header value | A | step 2 (no literal; value comes from tfvars) |
| 6b | `infra/tofu/modules/cdn_api_edge/huawei/main.tf:36`: header hard-coded to `each.key`; the module takes no `backend_service` and the stack passes no aliases | 0 literal, but no override path | CDN header value (Huawei only) | A | before step 4 (see 5.1a); never applied from this series |
| 7 | `infra/tofu/modules/stack/{main,variables}.tf`: `api_host_aliases` (alias host => backend id; **validation requires the value to be a deployed service key**) and `api_service` on static sites | 1 comment + validation | CDN header value | A | step 2 needs one additive variable (4.2) |
| 8 | `infra/tofu/envs/test/terraform.tfvars`: service keys (5), `api_service = "<old>"` on `kiorly.marketing` and `kiorly.admin`, `retired_services`, `api_host_aliases` values | 10 | CDN header values + keys | A and B | step 2 edits only the **header-id map**; keys stay |
| 9 | `infra/tofu/envs/{pilot,prod}/terraform.tfvars`: service keys (active distributions on LIVE) | 5 + 5 | keys; header defaults to the key | A and B | step 2 on LIVE only after TEST evidence and the coordinator window |
| 10 | `infra/tofu/envs/*/variables.tf`, `modules/stack/variables.tf`, `modules/static_site/aws/variables.tf` (comments/examples) | 5 | comment | n/a | step 4 text cleanup |
| 11 | `infra/tofu/deploy/scripts/deploy.sh:121` `case "$svc"` on **registry ids** emitted by `validate-registry.mjs --emit env` | 1 | script | **B** | **not touched in steps 1 to 4** (see 4.3) |
| 12 | `_docs/registry/service-url-registry.yaml`: ids, `{url:..}` templates, `cors`, `oidc_clients.backchannel_service`, `patient_app_host_service`, `superseded_hosts` | 37 | registry | B | section 8 |
| 13 | `_docs/registry/emit-mobile-env.mjs` (`h("<id>")`), `e2e/kx-test/lib/hosts.ts` (4 `url('<id>')`) | 2 + 4 | registry consumers | B | section 8 |
| 14 | `e2e/kx-test/tests/01-edge-security.spec.ts:98` sends `x-kx-service: <old api id>` | 1 | test | A | step 1 (add a second case with the new id), step 4 |
| 15 | Docs and history (`_docs/**`, `infra/tofu/docs/DEPLOY_LOG.md`, `TEST_GUIDE.md`, registry guide, ADRs; 20 files) | 56 | prose | n/a | report-only class of the naming gate; leave history as written, fix living docs in step 4 |
| 16 | CDN configuration outside this tree: the **deployed** custom-header values on every distribution (managed) and the **unmanaged shell distributions** of the retired TEST hosts ("deleted later" in `terraform.tfvars`) | UNVERIFIED count | live CDN | A | steps 2 and 3 (must be enumerated with the CloudFront API, see 5.3) |
| 17 | Sibling repos: Marketplace `origin/main` and Radiology/Dental: 0 hits for `x-kx-service` (MEASURED); Clinic: only docs and mailbox notes; Pharmacy, Lab, Passport, provider services, account: **UNVERIFIED** (no checkout at the expected path) | | app code that might read the header | A | step 0 gate (4.0) |

Other legacy-prefixed registry ids with **no** edge role (registry only, section 8): `kiorex.ai`, `kiorex.cdn`, `kiorex.developers`, `kiorex.docs`, `kiorex.status`, `kiorex.support`. Total legacy-prefixed registry ids: 11.

Caddy has **no access log** (no `log` directive in the Caddyfile), so "no request still uses the old id" cannot be read from the origin today. Evidence for step 3 therefore comes from the CDN configuration (the only writer of the header) plus a measured negative probe, with an optional logged counter (5.3).

## 3. New ids (PROPOSAL, follows the existing rule `<domain label>.<service label>`)

The registry already names these hosts; the rule "header value = id of the host the visitor used (empty `api_service` = the service id itself)" already exists in the tofu modules, so the new header ids are the ids those hosts already have. Nothing is invented.

| Legacy id (header today) | New header id | Why this name |
|---|---|---|
| api (platform API, `api.<env>.kiorly.com`) | `kiorly.api` | Existing registry id and live alias host (`api_host_aliases` key). `kiorly.widget` also resolves to the same backend: its header becomes `kiorly.api` too (one backend, one id). |
| webhooks | `kiorly.webhooks` | Existing registry id and live alias host on TEST. |
| passport | `kiorly.passport` | Host `passport.<env>.kiorly.com` already lives on `kiorly.com`; no registry id of that name exists yet (new id is registry-only until section 8). |
| marketplace (patient web `/api/*`) | `kiorly.marketing` | The registry id that serves the patient site on TEST today (`api_service` of that site). |
| admin (legacy ops console `/api/*`) | `kiorly.admin` | Existing registry id, canonical admin origin. |

Decisions (made by the coordinator, 26 Dec 2026, routine and reversible; reviewer recommendation matched):
- **D1 DECIDED: accept `kiorly.api`** as the platform API header id (it is already the live alias host; the stale registry note is fixed in step 4). If a product gateway is later planned under that id, a rename costs one more dual-accept cycle. Step 1 accepts exactly the ids listed in 4.1; a later change means re-running step 1 and the offline script (`NEW_API` override).
- **D2 DECIDED: accept `kiorly.marketing`** for the patient web `/api/*` (the registry id serving it today). A later split of the patient site costs one more dual-accept cycle (`NEW_MARKETPLACE` override).
- Never reuse a product id (`kiorly.pharmacies`, `kiorly.labs`, `kiorly.radiology`, `kiorly.dental`, `kiorly.sites`) as an API-handler id; the test asserts they stay rejected.

## 4. Step 0 and step 1: make every consumer accept both (no behaviour change)

### 4.0 Step 0, read-only gate (any agent, no window)
Run `git grep -i -n 'x-kx-service'` over every product repo (Pharmacy, Lab, Passport/account, provider services, Marketplace, Clinic, Radiology, Dental). Any application code that **reads** the header must accept both ids before step 2. Today MEASURED: Marketplace, Radiology, Dental none; Clinic docs only; the rest UNVERIFIED. Rollback: none needed (read-only).

### 4.1 Step 1, the Caddyfile (additive PR, flags unchanged)
Replace each of the four regexp occurrences (and the kernel block when W907 merges) with the superset:

```
header_regexp X-Kx-Service ^(kiorex\.api|kiorly\.api|kiorex\.marketplace|kiorly\.marketing|kiorex\.admin|kiorly\.admin)$
@webhooks header_regexp X-Kx-Service ^(kiorex\.webhooks|kiorly\.webhooks)$
@passport header_regexp X-Kx-Service ^(kiorex\.passport|kiorly\.passport)$
```

Notes MEASURED/FIXTURE_TESTED: the plain `header` matcher takes exactly one value (`header X-Kx-Service a b` fails `caddy validate`: "malformed header matcher"), so the exact-match webhooks and passport matchers become anchored regexps; the dot is escaped (a test case with `_` and any-char in place of the dot is rejected); the match is case-sensitive; anchors reject prefixes and suffixes. A superset of the current set cannot take traffic away from any current id; it can only newly accept the new ids, and those are sent by nobody until step 2. Matcher order, flags (`KX_PROVIDER_SPLIT`, `KX_KERNEL_OWNER_ROUTE`, `KX_SITES_ROUTE`) and upstreams stay as they are. Add a drift test: all `header_regexp X-Kx-Service` API-id lines in the Caddyfile must be byte-identical (they are hand-copied four times today).

### 4.2 Step 1, tests and tofu plumbing
- Extend `test-kernel-owner-route.sh` (after W907 merges) and add the new-id case to `e2e/.../01-edge-security.spec.ts`: loop every probe over both ids.
- Offline proof of the matcher shape: `infra/tofu/deploy/scripts/test-service-id-dual-accept.sh` (step 1 PR: 537 assertions against synthetic files and the shipped Caddyfile, FIXTURE_TESTED, see section 7). It deliberately contains no legacy token: the caller passes the old ids as environment variables.
- Tofu, additive, no resource address changes: a new variable `service_header_ids` (map: registry service id or alias id => header id, default `{}` = today's behaviour). `cdn_api_edge` resolves `lookup(var.service_header_ids, <current value>, <current value>)`; `static_site` gets `idp_service` (default = today's literal) instead of the hard-coded Passport id; the `api_host_aliases` validation stays (it needs the **old** deployed key as value, which is exactly why the new id travels through the separate map). `tofu plan` with empty map must show **no changes** (acceptance criterion).

### 4.3 `deploy.sh` (the brief asked for dual alternatives; measured answer: do not)
`deploy.sh:121` switches on **registry ids** from `validate-registry.mjs --emit env`, not on the header. Step 2 does not change registry ids, so `deploy.sh` needs **no change in steps 1 to 4**. Adding `kiorly.api|kiorly.webhooks` alternatives now would be wrong in principle: those ids already exist as **different** registry services. MEASURED today they emit 0 env lines (`--emit env --env test`: `kiorex.api` 30, `kiorly.admin` 1, `kiorly.api` 0, `kiorly.webhooks` 0), so it would be a silent no-op that turns into a mixed env file the day anyone gives them an `env:` block. `deploy.sh` is changed only in section 8, driven by the registry (a `legacy_ids` field), not by hand-typed alternation.

Step 1 summary: risk **low** (superset matcher, flags unchanged); rollback **revert the PR** and redeploy the Caddyfile (nothing depends on the new ids yet); verification **section 7 script green plus the probes in 6**; who: any agent writes it (V22 risk 3: two distinct reviewers); the Caddy deploy to TEST needs a coordinator deploy window (one deploy at a time); LIVE per the coordinator and the launch guard, not before TEST evidence.

## 5. Steps 2 to 4

### 5.1 Step 2, change the injected header on TEST (founder directive: TEST actions pre-approved; coordinator grants the window)
Set `service_header_ids` in `envs/test/terraform.tfvars` and `idp_service`; `tofu apply` changes only the origin `custom_header` value (in-place update; CloudFront propagation takes minutes per distribution). **Least to most critical, probe after each window** (granularity caveat in 5.1b):
1. `kiorly.admin` (ops console, internal users)
2. `kiorly.marketing` (patient web `/api/*`)
3. `kiorly.webhooks` (inbound partner traffic; provider callbacks are signed and retried)
4. `kiorly.api` and `kiorly.widget` (platform API)
5. `kiorly.passport` and the `/idp/*` behaviour of `kiorly.app` (sign-in is the most sensitive: last)

Risk: a distribution still sending an id that the deployed Caddy does not accept = outage of that host. Mitigation: step 1 deployed and probed on TEST **first**; plan reviewed to contain only `custom_header` updates (no create/destroy: stop if the plan shows any). Rollback: put the old value back in the map and apply (dual-accept makes both states valid); expected 5 to 15 minutes. Verification probe after each apply: 6.2. Who: coordinator window; an agent runs it (operating policy: TEST pre-approved). LIVE (pilot/prod distributions are active and carry the real clinic data; never touch Dr Ahmed's live data): same sequence, only after step 3 evidence on TEST, under the coordinator deploy window and the launch guard; safeguard flags, the guard itself and MFA-gated flags stay founder-only.

### 5.1a Huawei CDN module (finding 1 of the V22 review)
`cdn_api_edge/huawei/main.tf:36` sets the header to `each.key` and has no `backend_service` input, so `service_header_ids` cannot reach it. Huawei is never applied from this series, but pilot and prod may select it. Before step 4 on any environment, one of these must be recorded with evidence:
- the Huawei module gets the same additive lookup as the AWS module (`lookup(var.service_header_ids, each.key, each.key)`, default = key, so a default plan shows 0 changes), or
- the environment's tfvars show the Huawei CDN module is **not deployed** there (state or tfvars evidence attached).
Otherwise step 4 would lock out a Huawei deployment that still sends the registry key. No Huawei apply happens in this series.

### 5.1b Granularity and ordering of step 2
- `service_header_ids` is keyed by the **current** header value, so one entry (for example the legacy API id) flips **every** distribution that shares that backend at once: the API host, the widget host and any direct use. "One distribution per window" therefore cannot hold for the API and widget hosts; the group sharing a backend is the unit of change, and the probe in 6.2 runs on every member of the group after the apply.
- Step 2 must not start until step 1 is **deployed and probed on every origin host of that environment**, not on one host. A mixed fleet (one host still on the old matchers) is the same outage as no step 1.

### 5.2 What must never happen (all steps)
- Never rename the Caddyfile regexp alone, and never change a CDN header before step 1 is **deployed and probed** on that same environment.
- Never rename a `services` key or a `retired_services` entry in this series (destroys or recreates distributions, certificates, DNS records).
- Never remove an old alternative while any distribution (managed **or unmanaged shell**) can still send it.
- Never print or log `X-Origin-Secret` (probes read it from the host environment).
- Never edit the launch guard, MFA-gated flags or LAUNCH_LOCKED flags to make a step pass; no force-push; no `[skip ci]` in code PR commits (it voids reviews).
- Never combine the id change with another Caddy or CDN change in one window (a regression would be unattributable).
- Never widen the dual-accept to a product id or to an `.*` pattern.

### 5.3 Step 3, prove nothing sends the old ids (criteria numeric, no calendar wait; pre-launch gate rule)
Pass only when **all** hold on that environment:
1. CloudFront API listing of every distribution whose origin is this host, **including unmanaged shells**: 0 custom headers `X-Kx-Service` with a legacy value (count must be 0 of N, N printed). This is deterministic: the CDN is the only writer and viewers cannot set the value.
2. Unmanaged shell distributions found in 1: each either disabled or updated; deletion is irreversible and goes to the coordinator (delegation matrix), not done here.
3. One full kx-test e2e run (all hosts) and the probes in 6.2 return 0 non-2xx/3xx caused by the catch-all 404; negative control with a deliberately wrong id still returns the 404 (proves the probe can fail).
4. Optional runtime counter if the coordinator wants origin-side proof: PROPOSAL, a `log_name` on a dedicated legacy-only matcher in step 1 (cost: a log file on a host with a disk guard; leave off unless asked). Not required: criterion 1 is stronger.
Rollback: n/a (read-only). Who: any agent; read-only AWS access needed (the coordinator provides it).

### 5.4 Step 4, remove the old alternatives
Edit the Caddyfile, the tests and the e2e spec to the new ids only (`newonly` variant in the script is the exact end state), set `service_header_ids` as the permanent mapping, fix living docs. Risk **medium** (it is the only step that can lock out a straggler); rollback: re-add the old alternatives (one-line revert, redeploy Caddy). Verify: section 7 `newonly` plus 6.2 on every host. Who: coordinator window on TEST; LIVE as in 5.1. The legacy-name ceilings in `platform/naming/ceilings.json` are lowered by this step (they never rise; this design adds 0 tracked legacy tokens in code).

## 6. Probes (synthetic; secret read from the host environment, never printed)

6.1 Offline (no host): section 7 script.
6.2 On the origin host after a Caddy deploy (step 1) or a CDN apply (step 2), per id `$ID` in the old and the new list:
`curl -s -o /dev/null -w '%{http_code}' -H "X-Origin-Secret: $KX_ORIGIN_SECRET" -H "X-Kx-Service: $ID" http://127.0.0.1/api/v1/health/live`
Expected: the API, patient-web and admin ids answer 200. The webhooks id answers 404 on this path by design (only `/api/v1/webhooks/*` is exposed for it), so probe it on a webhook path and expect the app answer, not the catch-all body. The Passport id is probed on its own health path. Negative control: `X-Kx-Service: kiorly.nothing` must be 404 and a missing secret 403. Before step 1 on a host, the new ids are expected to answer 404 (this is the outage signature, and the reason for the order).
6.3 Through the real CDN after each step 2 apply: `GET https://<host>/api/v1/health/live` 200, plus one authenticated e2e smoke on that host.

## 7. Offline test (FIXTURE_TESTED, extended for the W928 condition A)
`bash` with `OLD_API OLD_MARKETPLACE OLD_ADMIN OLD_WEBHOOKS OLD_PASSPORT` set (the five legacy ids) runs `caddy:2-alpine` on two kinds of target with the same probe set: synthetic `dual` (step 1 state), `oldonly` (before step 1) and `newonly` (step 4 state) Caddyfiles, and the **shipped** `compose/Caddyfile` (override with `CADDYFILE=`) on a private docker network with stub upstreams, once with `KX_PROVIDER_SPLIT=off` and once with `on` (the handler that fired is read from the stub body). For every one of the ten accepted ids (5 legacy, 5 new) it probes suffix, prefix, sub-id, upper-case, underscore and any-char for the dot, whitespace tail, tab tail, comma tail, and two-id values in both orders, plus webhooks-first, passport-first and API-first mixed values, other service ids, no header and a missing origin secret; with the split on it also checks that provider paths route to the provider only for the API-class ids. Result on this machine (load about 20, Docker available): **537 assertions, 0 failures** on the step 1 Caddyfile (the real-file probes also cover the five downstream ids pharmacies, labs, radiology, dental, sites, with stub upstreams and the sites route on only in the split-on container); the same script against the pre-step-1 Caddyfile fails 23 (the new ids), so the real-file probes can fail. `MUTATION=M3|M5|M7|M8|M9|M10|M11` applies one defect to the synthetic and to a copy of the real file; every mutation turns the run red (M12 passport also taking the five downstream ids 35 failures (30 on the real file), M14 platform also taking them 35 (30), M15 platform taking any `kiorly.<word>` 81 (66); M3 webhooks whitespace tail 24 failures, M5 platform whitespace tail 81, M7 webhooks without `$` 42, M8 webhooks without `^` 15, M9 passport without `^` 48, M10 passport without `$` 57, M11 provider-split matchers without `$` 24).

## 8. Out of scope here: registry id rename (surface B), PROPOSAL
Rename the 11 legacy-prefixed registry ids and tofu keys only after step 4, in its own design: keep the old id as `legacy_ids` on the new service (validator and `--emit` resolve both, `deploy.sh` reads the emit instead of a hard-coded case), tofu `moved {}` blocks per key (plan must show 0 destroy), `cors`, `oidc_clients.backchannel_service`, `patient_app_host_service`, `emit-mobile-env.mjs` and `hosts.ts` switched in one PR with the registry validator green. Merge, not rename, applies where the new id already exists (`kiorly.api`, `kiorly.webhooks`, `kiorly.admin`): the two definitions must be reconciled field by field first.

## 9. Open items
- Step 0 sweep of Pharmacy, Lab, Passport, provider-services for header readers (UNVERIFIED).
- CloudFront enumeration of unmanaged shells (UNVERIFIED).
- Huawei CDN module: lookup added, or not-deployed evidence recorded, before step 4 (5.1a) (UNVERIFIED).
- D1 and D2 are decided (section 3); no open naming question remains.
- Merge order with W907 (`@kernel_owner_route`): rebase it onto the dual form so the fourth copy is never added in the old form.
