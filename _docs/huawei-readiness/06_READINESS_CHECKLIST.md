# 06 Readiness checklist, founder-only list, questions, backward plan

Written 19 Dec 2026. Single source of status for the move of PRODUCTION to Huawei Cloud Egypt. Labels: READY (done and labelled), BLOCKED_ON_FOUNDER (BF), BLOCKED_ON_SEPARATION (BS), BLOCKED_ON_HUAWEI (BH: needs the account, so also founder), OPEN_COUNSEL (OC). Evidence: BUILT, FIXTURE_TESTED, UNVERIFIED. Detail documents: 01 gap analysis, 02 sizing and cost, 03 cutover runbook, 04 residency and trial, 05 CI/CD.

## 1. Checklist

### Founder and account (only the founder or the Huawei account holder can do these)

| ID | Item | Status | Needed by |
|---|---|---|---|
| F-01 | Huawei Cloud account for Kiorly (real-name verification, organisation, payment method) | BF | Mon 28 Dec 2026 |
| F-02 | Confirm the Cairo region id, that the services we need exist there (ECS, RDS PostgreSQL 16, OBS, ELB, WAF, SWR, KMS, CSMS, CTS, LTS, CES, SMN, DNS), and which services are global | BH | Wed 30 Dec |
| F-03 | Quota requests (ECS vCPUs, RDS instances, EIPs, ELB, WAF) with lead time | BH | request by Wed 30 Dec |
| F-04 | Budget ceiling (monthly) and billing mode (pay-as-you-go vs yearly) | BF (Q7) | Mon 21 Dec for sizing, final by 4 Jan |
| F-05 | Sizing option A, B or C (02) | BF (Q1) | 4 Jan |
| F-06 | Registrar access for `kiorly.com` records and NS delegation (at the registrars the founder already uses), a named person who can edit within minutes on cutover night | BF | 15 Jan |
| F-07 | Certificates bought or imported for production hosts (private keys never to an agent or a repo), certificate ids supplied | BF | 20 Jan |
| F-08 | Secret values entered in CSMS (list in 03 section 5) | BF | 20 Jan |
| F-09 | IAM users with MFA, no root keys; GitHub Environment `production` with the founder as required reviewer | BF | 8 Jan |
| F-10 | Carry-over decisions D-01 to D-06 (03 section 0), recorded in `_docs/founder-approvals/DECISIONS.json` | BF (Q8) | 8 Jan |
| F-11 | Counsel engaged on section 4 items R-04 to R-18; written answers or an accepted risk list | OC | 22 Jan |
| F-12 | Named human operator and backup, on-call roster, support inbox (who operates) | BF (Q4) | 8 Jan |
| F-13 | Trial cohort list, trial agreement, consent text | BF, OC (Q5) | 22 Jan |
| F-14 | Go decision to apply infrastructure (lifts the deploy hold for stage A only) | BF | 4 Jan |
| F-15 | Production identity provider decision (D-04) and OTP delivery decision (D-05) | BF | 8 Jan |

### Technical (agents can do these, some need the account first)

| ID | Item | Status |
|---|---|---|
| T-01 | Gap analysis and service map (01) | READY, BUILT |
| T-02 | OpenTofu modules `rds_split`, `elb_edge`, `audit_logging`, root `envs/prod-huawei-split`, `terraform.tfvars.example`, mock-provider plan test | READY, FIXTURE_TESTED (`tofu validate`, `tofu test` 1 passed); never planned against the real API |
| T-03 | Real `tofu plan` against the Huawei account with read-only plan credentials | BH (after F-01, F-02) |
| T-04 | Extension and privilege check on RDS (`pg_trgm`, `btree_gist`, `CREATE EXTENSION` by the admin role) | BH, UNVERIFIED (DOC_CLAIM supported) |
| T-05 | WAF: enable in the console for the trial, code later | BH, GAP |
| T-06 | Alarm set (04 section 2.4) as OpenTofu: RDS, ELB, disk, backup age, ledger imbalance, outbox DEAD | GAP, buildable now after real metric names are read (BH for names) |
| T-07 | Image architecture decision (arm64 vs amd64) after flavor check | BH |
| T-08 | CI: OIDC exchange tested; production deploy workflow with `DEPLOY_HOLD`; no interim keys | BH, BF (05) |
| T-09 | OBS adapter uses static keys; plan rotation (90 days) or a short-lived credential path | GAP (object-store port supports Huawei OBS through the S3 API: FIXTURE_TESTED in the marketplace unit spec, not live) |
| T-10 | Restore drill on Huawei per database | BH |
| T-11 | State backend decision (Egypt OBS vs AWS bucket) | BF (Q9) |
| T-12 | Retire `envs/pilot` and the `kx-pilot` wording (founder rule: only TEST and PRODUCTION); fix `envs/prod` budget 400 | READY to do, not done here (separate small PR) |
| T-13 | Product images and host compose for Pharmacy, Lab, Dental, Radiology, Clinic for the Huawei hosts (the single-host compose covers platform, passport, pharmacy, lab only) | GAP; dental, radiology, clinic compose profiles not checked here: UNVERIFIED |
| T-14 | Production Passport (D-04), including `assertNotProduction` removal path decided by the founder | BS / BF |
| T-15 | Messaging Hub provider switch and `otp-guard` conditions satisfied for production | BF (D-05) |

### Separation (agent D, agent E, agent C and lane owners)

| ID | Item | Status |
|---|---|---|
| S-01 | Marketplace PRs #418 to #429 merged (design, boundaries, runtime, data split) | BS: 18 open PRs, backlog rule |
| S-02 | Cross-database hazards at zero: 205 files touching more than one database, 73 mixed transactions, 11 raw-SQL files (data separation plan 3.2) | BS |
| S-03 | Services ported to `DataClients`, ports wired (booking, pay, notify commands are `501` today) | BS |
| S-04 | Host compose for the two services and gateway route plan activated | BS (PR #427, workspace side missing) |
| S-05 | Schema reference source for bootstrap (G1) or a static supplement artifact | BS (agent D) |
| S-06 | Provider repo move completed | BS |
| S-07 | Shared platform: embedded in both services or its own deployable | BF (Q10) then BS |
| S-08 | Failure drill passes on the Huawei stack | BH after S-04 |
| S-09 | Gate: separation complete by Fri 15 Jan 2027 | BS (assumed) |

### Compliance (04)

C-01 residency list per service (BH, OC); C-02 sub-processor register (OC); C-03 DPA with Huawei (BF, OC); C-04 breach duty and deadline (OC); C-05 retention and deletion at exit (BF); C-06 trial agreement and consent (OC). All OPEN.

## 2. What only the founder or the Huawei account holder can provide

1. The Huawei account itself and its billing, real-name verification, organisation structure.
2. Confirmation of the Egypt region id, service availability and quotas (the console and support tickets).
3. Credentials, only through the Huawei console and CSMS (never in chat or repos): IAM users with MFA, plan-only access keys if a human plan is wanted, the OIDC identity provider and agency, secret values, OBS keys.
4. Domain and DNS edits at the registrars (records, NS delegation), certificates and their private keys.
5. The budget ceiling, sizing option, who operates, the trial cohort.
6. The decisions D-01 to D-06, the shared-platform decision, the state-backend decision.
7. Counsel engagement and the legal answers; signing the Huawei DPA; any regulator registration.
8. Lifting the deploy hold (separately for stage A, rehearsal, and the cutover).

## 3. Exact questions for the founder

| Q | Question | Options and my recommendation |
|---|---|---|
| Q1 | Hosting sizing for the trial | A: three ECS groups plus three HA RDS instances (about 1,160 to 1,755 USD per month, ESTIMATE); B: CCE later; C: minimum (about 650 to 950, separation NOT met operationally). Recommend A, with MARKETPLACE and PROVIDER databases non-HA for the first weeks if money is tight, PLATFORM always HA |
| Q2 | RPO and RTO targets | proposal in 02 section 7 |
| Q3 | May any encrypted backup copy leave Egypt (for example to the AWS test account) or must every copy stay in Egypt even though it means one region only? | recommend: stay in Egypt unless counsel says otherwise |
| Q4 | Who operates production during the trial (named primary and backup humans, hours)? | required before start |
| Q5 | Who is invited, in which order, and what do they sign? | cohort plan in 04 |
| Q6 | Are the success and exit criteria in 04 section 2.9 right? | confirm or change numbers |
| Q7 | Monthly budget ceiling for the Huawei production stack | the old 400 USD figure cannot host the separated design |
| Q8 | Carry data and identities from kx-test, or keep production separate? And Dr Ahmed's Clinic: stays on AWS or moves, and when? | defaults D-01(a), D-02(a), D-03(a) until you decide; the question and options are in 03 section 0 |
| Q9 | Where does the OpenTofu state live: Egypt OBS (single operator, no lock) or the existing AWS bucket (locked, outside Egypt)? | recommend Egypt OBS with one named applier |
| Q10 | Shared platform (Passport, Pay, Messaging Hub, Control Center) stays embedded in both services for launch, or becomes a third deployable now? | recommend embedded for the trial, third deployable before wider launch |
| Q11 | Production identity provider and how one-time codes are delivered in the trial (the guard refuses mock delivery in production) | D-04, D-05 |

## 4. Dated backward plan (assumptions: separation gate Fri 15 Jan 2027, trial start Mon 1 Feb 2027)

Dates are plan, not promise. Egypt weekend is Fri/Sat. The window is tight: four weeks of preparation exist only if F-01 to F-03 are done before the new year.

| Date | Milestone | Owner |
|---|---|---|
| Sat 19 Dec | this package; PR to workspace; mailbox FYI | P |
| Mon 21 Dec | founder answers Q1, Q4, Q7 (sizing, operator, budget); decides whether the hold lifts for stage A | F |
| Mon 28 Dec | Huawei account live (F-01) | F |
| Wed 30 Dec | region and service check, quota requests filed (F-02, F-03) | F, P |
| Mon 4 Jan | real `tofu plan` reviewed; apply foundation if F-14 given; extension check on the first RDS (T-04) | P, F |
| Fri 8 Jan | decisions D-01 to D-06, Q9 to Q11, IAM and GitHub Environment, operator named | F |
| 4 to 15 Jan | infrastructure complete; alarms; CI OIDC test; WAF enabled in console | P |
| Fri 15 Jan | SEPARATION GATE (S-09) | S, D |
| 17 to 21 Jan | stage B rehearsal on the empty production stack with synthetic data; restore drill; failure drill | D, S, P, Q |
| Wed 20 Jan | certificates and secrets in place (F-07, F-08) | F |
| Fri 22 Jan | counsel answers (F-11), cohort list (F-13) | F, L |
| Mon 25 Jan | go/no-go checkpoint 1, code freeze | F |
| Mon 25 to Wed 27 Jan | DNS TTL lowered to 300 s (T-72 h) | P, F |
| Thu 28 Jan 20:00 | data freeze and cutover begins; stage D | all |
| Fri 29 Jan 06:00 | cutover done or aborted (D10) | F |
| Mon 1 Feb | trial start, cohort 1 | F, OPS |
| 15 Feb | cohort 2 | F |
| Mon 1 Mar | trial review against exit criteria | F |

If the separation gate slips, everything after 15 Jan moves by the same number of days; infrastructure work (to 15 Jan) does not depend on the gate and should not wait for it.

## 5. Risks

1. Account and quota lead time is unknown and sits on the critical path (F-01 to F-03).
2. Production IdP and OTP guard (D-04, D-05): no production-capable IdP on Huawei exists in the repo, and the guard correctly refuses mock delivery. Highest product risk for the trial start.
3. Extension and privilege behaviour on Huawei RDS is documented but unobserved (T-04); a surprise here changes the bootstrap path.
4. Separation is not finished: 205 files cross databases, three ports are `501`, no service is ported (data plan 3.2, runtime plan 6). The 15 Jan gate is an assumption, not a measurement.
5. Cost: the separated design is roughly three to four times the old 400 USD ceiling (ESTIMATE).
6. Architecture mismatch (arm64 images, possible x86-only flavors).
7. One operator for OpenTofu state on OBS (no lock).
8. Interim long-lived CI keys until OIDC is verified.
9. Real-time operation by agents: no human on call means no trial.
10. Residency: global services (CDN edge, DNS, IAM) may process outside Egypt; unknown until Huawei answers.
11. Backlog: the marketplace has 18 open PRs; the separation PRs wait in that queue.
