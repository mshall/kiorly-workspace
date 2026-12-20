# 03 Cutover runbook: TEST (AWS kx-test) to PRODUCTION (Huawei Cloud Egypt)

Status: PREPARED, NOT EXECUTED. Written 19 Dec 2026. Every step is gated by the founder. Nothing below may be run before the founder says go (deploy hold). Evidence: steps marked FIXTURE_TESTED were rehearsed only on local scratch databases by agent D (marketplace PR #429); everything on Huawei is UNVERIFIED.

Scope guard (founder rules): two environments only, TEST and PRODUCTION. The live Clinic with Dr Ahmed's real data on AWS is not touched by any step here until the founder decides (D-03). No real credentials or PHI in repos. Providers (SMS, WhatsApp, e-mail, payments) stay mock until counsel clears them.

Owners: F = founder (and the Huawei account holder), P = platform agent (infra, deploy), D = agent D (data-split tooling), S = separation owner (marketplace and provider services), C = Clinic agent, Q = QA agent, L = counsel, OPS = the named operator (decision Q4 in 06).

## 0. The founder's promotion question (recorded, NOT decided)

Rule: before promoting test to production, ALWAYS ask whether to carry data and identities over or keep them separate. The question to put to the founder, with options and consequences:

| # | Decision | Options | Consequence if chosen |
|---|---|---|---|
| D-01 | Data from kx-test (synthetic plus tagged dummy) | (a) none: production starts empty, (b) carry organisations and configuration only, (c) carry everything | (a) cleanest, no synthetic data in production, no PHI risk; (b) saves re-entering catalogues; needs a filter list; (c) brings tagged dummy rows into production, needs a purge pass, not recommended |
| D-02 | Identities (Passport accounts, credentials) | (a) separate production identity store, everyone registers again, (b) carry identities over | Production IdP is a different issuer (`passport.kiorly.com` vs `passport.test.kiorly.com`) and ADR-059 already says test identities do not carry over if the IdP product differs. Carrying credentials needs the same IdP product and a hash-compatible export: UNVERIFIED and security sensitive |
| D-03 | Dr Ahmed's live Clinic (AWS) | (a) stays on AWS as is (default until the founder decides), (b) migrate to production on Huawei later with its own window, (c) migrate at this cutover | (a) no risk, two clouds for a while, the Clinic keeps using the kx-test issuer; (b) separate plan, backup first, written consent from the clinic; (c) not recommended: couples the first production day to a real clinic |
| D-04 | Production identity provider | (a) self-hosted Passport hardened for production (today the dev IdP refuses `KX_ENV=prod`), (b) Cognito (the earlier default, outside Egypt), (c) a Huawei-native or other IdP in Egypt | the "dev IdP issue": nothing in the repo is a production IdP on Huawei yet. (b) puts authentication data outside Egypt: counsel question. This blocks the trial more than any infrastructure item |
| D-05 | OTP delivery in the trial | (a) real SMS and WhatsApp providers (after counsel), (b) a documented trial exception | The `otp-guard` refuses to start Passport in production unless SMS and WhatsApp are `real`. Do not weaken the guard. The trial needs (a), or a founder-recorded alternative sign-in factor |
| D-06 | Database carry-over method if D-01 is (b)/(c) | filtered logical copy with the data-split backfill vs `pg_dump` restore | backfill tool is verbatim and digest-verified (FIXTURE_TESTED); the Pay ledger group needs `--ledger-approved-test-only`, which is REFUSED in production by design, so a ledger carry-over to production cannot use that flag: another founder gate |

Record the answers in `_docs/founder-approvals/DECISIONS.json` (founder only). Until then the default is D-01(a), D-02(a), D-03(a).

## 1. Timeline and freeze windows (assumed dates, 06 has the full backward plan)

Egypt work week is Sunday to Thursday; the weekend is Friday and Saturday. Cutover is planned in the Thursday night to Friday window to avoid clinic hours.

| Window | Date (assumed) | Meaning |
|---|---|---|
| Separation gate | Fri 15 Jan 2027 | marketplace and provider split, two databases plus platform, provider repo moved; R2/R4 at zero |
| Code freeze (release) | Mon 25 Jan 2027 | no merges to the deployables except fixes approved by the go/no-go owner |
| Data freeze | Thu 28 Jan 2027, 20:00 Cairo | no new migrations on the single database; counts taken |
| Cutover | Thu 28 Jan 20:00 to Fri 29 Jan 06:00 | steps 5 to 12 |
| Trial start | Sun 31 Jan or Mon 1 Feb 2027 | step 14 |
| Hypercare | first 14 days | daily checks (04) |

## 2. Steps in order (each with owner, check, rollback)

### Stage A: foundation (T-4 weeks, BEFORE any data; only after founder go)

| # | Step | Owner | Done when | Rollback |
|---|---|---|---|---|
| A1 | Huawei account, real-name verification, region confirmed, quotas requested (ECS, RDS, EIP, ELB, WAF, SWR) | F | quotas granted in writing | nothing created |
| A2 | Account structure: separate project for production; admin users with MFA; no root keys; CTS on | F with P | MFA on every human; no access keys for humans | disable users |
| A3 | `tofu plan` of `envs/prod-huawei-split` with the founder's tfvars, reviewed line by line | P, F reads | plan shows creates only, no destroys | do not apply |
| A4 | Apply foundation: network, KMS, registry, secret containers, buckets | F applies (one person at a time), P assists | outputs match plan | `tofu destroy` of foundation (empty) |
| A5 | Extension check on the first RDS instance (`pg_available_extensions`, a throwaway `CREATE EXTENSION pg_trgm; btree_gist` as the admin role) | P | both extensions create OK, or STOP: escalate to Huawei support | delete the instance (empty) |
| A6 | Apply databases, ELB, logging, alarms | F | instances healthy, SSL on, no public address | `tofu destroy` (empty databases; `prevent_destroy` needs a deliberate edit) |
| A7 | Founder fills the secret bags in CSMS (values never typed in chat or the repo) | F | CSMS versions exist; names match list | delete versions |
| A8 | Certificates: founder buys or imports certificates for the production hosts, uploads in the console, gives only the certificate ids | F | ELB listener presents the right certificate on the default host name | detach |
| A9 | DNS zone created, NS values read; no registrar change yet | P | `tofu output name_servers` | delete zone |

### Stage B: rehearsal on the empty production stack with SYNTHETIC data (T-3 to T-1 weeks)

Production is empty before the trial, so it is the rehearsal ground (there is no pilot environment). Rules: synthetic data only, tagged `TRIAL-REHEARSAL`, purge before the trial, no real identities.

| # | Step | Owner | Done when | Rollback |
|---|---|---|---|---|
| B1 | Build a schema reference database from the monolith migrations on a scratch Postgres on a host inside the VPC (gap G1) | D | reference DB has the raw-SQL objects | drop scratch |
| B2 | `data-split.mjs bootstrap <db>` for marketplace, provider, platform (supplement copies triggers, CHECKs, indexes; EMPI tables to PLATFORM) | D | `data-split-supplement.mjs <db> --verify` reports nothing missing for all three | drop and recreate the empty database |
| B3 | Rehearsal seed (`data-split-rehearsal-seed.mjs`, refuses non-local hosts unless explicitly allowed: use the explicit flag ONLY on the empty production databases and purge after) then backfill dry-run, apply, verify, rollback of one group | D | 0 mismatches; a second run copies nothing new | `rollback --group <g> --apply` (target only) |
| B4 | Pay ledger guards check: attempt an UPDATE and a DELETE on a ledger row; both must be rejected | D with Q | both rejected | n/a |
| B5 | Deploy the two services plus the platform host group (compose profile `services`), `DATA_SPLIT_ENABLED=true`, three URLs, `SEPARATION_PORT_SECRET`, peers | S, P | `/api/v1/health/service` reports `independentReadiness: true` on both | stop the profile |
| B6 | Failure drill (stop marketplace, assert provider answers; stop provider, assert marketplace answers) with `scripts/service-failure-drill.mjs` remote mode | S, Q | 22 checks like the local run | restart |
| B7 | Restore drill: restore the PLATFORM database from backup to a new instance, run `data-split.mjs verify` counts | P, D | restored counts equal | delete restored instance |
| B8 | Load smoke: 10 to 20 rps for 30 minutes | Q | p95 and error budget in 02 met | n/a |
| B9 | Purge the rehearsal data: truncate target tables of every group (`rollback --group all --apply`), confirm counts are zero | D | all zero | n/a |

### Stage C: go/no-go checkpoint 1 (Mon 25 Jan 2027)

Go only if ALL are true: separation gate passed; B1 to B9 passed; D-01 to D-06 answered in writing; quotas and budget approved; certificates issued; secrets present; counsel residency checklist (04) has no OPEN blocker; on-call roster named; communication drafted. Owner of the call: F. A "no-go" moves the whole schedule, it is not an incident.

### Stage D: cutover night (Thu 28 Jan 20:00 to Fri 29 Jan 06:00)

| # | Step | Owner | Check | Rollback |
|---|---|---|---|---|
| D1 | DNS TTL was lowered to 300 s on the records that will move, 72 hours before (see section 3) | P | `dig` shows 300 | n/a |
| D2 | Announce maintenance (comms plan, section 6); put TEST banner pages up | F, OPS | status page text live | remove |
| D3 | Data freeze on kx-test: no new migrations; take counts (only if D-01 is (b) or (c)) | D | counts recorded | lift freeze |
| D4 | If D-01 (a): skip data copy; run the production seed of REFERENCE data only (catalogues, flags at their registered defaults, Egypt market pack) through the product seed scripts | S | reference counts match the manifest | `rollback --group` |
| D5 | If D-01 (b)/(c): backfill in the order marketplace, provider, platform, kernel, Pay ledger LAST; each group verified; the ledger group needs the founder gate noted in D-06 | D | 0 mismatches per group | `rollback --group <g> --apply` |
| D6 | Production flag state: every flag at its registered default; launch-locked and MFA-gated flags OFF; no flag is flipped by an agent | P | flag export equals the catalogue | n/a |
| D7 | Start services in order: platform (Passport, Pay, Messaging Hub), provider, marketplace, products | P | readiness green on each; peers reachable | stop in reverse order |
| D8 | Smoke tests (section 4) | Q | all green | go to D10 |
| D9 | Go/no-go checkpoint 2 (F): continue to DNS | F | explicit yes in chat | go to D10 |
| D10 | ROLLBACK DECISION POINT: if any smoke test fails and is not fixed within 60 minutes, stop here: leave DNS where it is, production stays unannounced, TEST keeps serving. Nothing on AWS was changed | F | n/a | this is the rollback |
| D11 | DNS cut for production hosts (section 3) | F at the registrar, P verifies | resolvers return new addresses | revert records (TTL 300 s: about 5 minutes) |
| D12 | Post-cut verification: TLS chain, HSTS, `curl` health through ELB and WAF, one booking journey on synthetic data, one Pay test intent in mock mode | Q | all green | revert DNS |

### Stage E: trial start (Sun 31 Jan or Mon 1 Feb)

| # | Step | Owner |
|---|---|---|
| E1 | Daily check 1 (04) before invitations | OPS |
| E2 | Invite cohort 1 (section 3 of 04) | F |
| E3 | Raise DNS TTL back to 3600 s after 7 quiet days | P |

## 3. DNS cut and TTL plan

Hosts come only from `_docs/registry/service-url-registry.yaml` (the production environment entry), never typed. The apex domains (`kiorly.com` and its sub-hosts) are at registrars (founder edits). Sequence:

1. T-7 days: list the exact records that change (production hosts only). TEST hosts (`*.test.kiorly.com`) are not touched.
2. T-3 days: set TTL 300 s on those records (founder, registrar or current DNS host). Wait the old TTL to expire.
3. A9: delegate the production zone NS only after stage D8 is green (NS delegation of the apex is slow to roll back: prefer delegating sub-zones or changing records, not NS).
4. D11: change A/CNAME records to the ELB or CDN names. The CDN requires a custom domain and an SCM certificate (documented difference); the apex cannot be a CNAME (use an A/ALIAS-style record or a sub-host).
5. Rollback: restore the previous record values (kept in the change ticket). Expected propagation: TTL (300 s).
6. T+7 days quiet: TTL back to 3600 s.

## 4. Smoke tests (production, synthetic only)

1. TLS: certificate chain, TLS 1.2 minimum, HSTS on sites, no mixed content.
2. Health: `/api/v1/health/live`, `/ready`, `/service` on both services; `independentReadiness: true`.
3. Failure drill (B6) repeated in remote mode with a controlled stop in the maintenance window only.
4. Identity: sign in a trial account through the production issuer; token verifies on both services; JWKS cached.
5. Booking golden path on synthetic data (workspace e2e `03-booking-golden`, remote mode): search, hold, confirm, appointment visible to reception.
6. Pay in MOCK mode: deposit intent, capture, release, refund; ledger balanced; UPDATE/DELETE on a ledger row rejected.
7. Messaging Hub in MOCK mode: queued, deduped, suppression honoured; no real message leaves the platform.
8. Flags: launch-locked flags still OFF; flag snapshot present on each product (last-known-good).
9. Backups: one on-demand backup and a restore into a throwaway instance (B7).
10. Observability: a deliberate 5xx on a test path reaches the alarm and the on-call phone.
11. Security headers and rate limit on the public API; WAF in block mode for the trial rules.
12. No one-time code appears in any log (the `otp-guard` and a grep of the last hour of LTS streams).

## 5. Secrets provisioning

Names only in the repo. Values by the founder in the CSMS console (or `hcloud CSMS CreateSecretVersion` from a trusted laptop; value from a file outside the repo, deleted after). Bags (see `terraform.tfvars.example`): `platform`, `marketplace`, `provider`, `passport`, `pay`, `messaging`, `pharmacy`, `lab`, `dental`, `radiology`, `clinic`, `edge`, `separation-ports`. Rules: generate new values for production (never reuse kx-test values); `SEPARATION_PORT_SECRET` at least 32 random characters, with `SEPARATION_PORT_SECRET_PREVIOUS` kept empty until the first rotation; database passwords are CSMS secrets read by RDS (never in state); OBS access keys for the object-store adapter (the Huawei adapter uses static keys `OBJECT_STORE_*`, there is no instance-role path like AWS: rotate every 90 days, item T-09 in 06); signing keys (eRx, Passport) are generated in KMS where the module exists, never exported.

## 6. Communication plan

| Audience | When | Channel | Content | Owner |
|---|---|---|---|---|
| Founder | T-7, T-1, each stage gate, T+1 | chat | go/no-go packs | P |
| Trial invitees | T-5 days | the channel the founder uses with them (not an agent decision) | what changes, maintenance window, who to call | F |
| Dr Ahmed Shall | only if D-03 (b) or (c) | founder personally | no action needed under (a); say so in one line | F |
| Counsel | T-14 | email | residency checklist status (04) | F |
| Other agents | each milestone | mailbox FYI plus claims row | what they must not touch | P |
| Public | none during the trial | n/a | trial is invitation only | F |

Status page text templates (EN and AR) are drafted by the content agent on request; an agent never posts publicly without the founder.

## 7. Rollback summary per stage

A: destroy empty infrastructure. B: truncate targets, delete scratch. C: reschedule. D1-D9: nothing visible to users, stop services. D10 is the formal abort. D11 onward: revert DNS records within TTL, TEST keeps serving. After the first real user write on production (E2): rollback means a data decision, not a switch; see the table in the data-separation plan section 6.5 (`DATA_SEPARATION_PLAN.md`, marketplace PR #429). Writes since E2 are NOT in kx-test: agree before E2 whether the trial may be abandoned without carrying those writes back (default: yes, trial data is disposable under D-01 (a)).
