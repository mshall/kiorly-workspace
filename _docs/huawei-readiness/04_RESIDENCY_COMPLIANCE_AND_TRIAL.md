# 04 Residency and compliance checklist, and the trial-operation plan

Written 19 Dec 2026. This is an engineering checklist, NOT legal advice. Every legal statement is an OPEN question for counsel (L) unless a source in this repo says otherwise. Public repo: no findings, no account ids.

## Part 1. Residency and compliance checklist

Status values: READY (engineering done and labelled), OPEN_COUNSEL, OPEN_FOUNDER, OPEN_HUAWEI (needs the account), BLOCKED_ON_SEPARATION.

| # | Item | What engineering provides | Status |
|---|---|---|---|
| R-01 | Huawei Cloud has a Cairo region (public announcement, May 2024: the first public cloud region in Egypt) | The exact region id, the data centre location, the services available in it and which services are global (control plane, IAM, CDN edge nodes, DNS) must be verified on the account | OPEN_HUAWEI. Public source: https://www.huawei.com/en/news/2024/5/huawei-cloud-goes-live-in-egypt |
| R-02 | Which data stays in Egypt: RDS, OBS, ECS disks, backups, logs, audit traces | All data-plane resources in `envs/prod-huawei-split` are created in the one region variable; no cross-region replication resource exists in the modules | READY in design, UNVERIFIED on account |
| R-03 | Global services that may process data outside Egypt (CDN edge caching of public assets, IAM metadata, DNS, WAF cloud scrubbing, SMN, support access) | Make a list per service from Huawei's documentation and DPA; keep patient data off CDN: only public static assets and public marketing pages on the CDN, no authenticated API responses cached | OPEN_HUAWEI plus OPEN_COUNSEL |
| R-04 | Egypt Personal Data Protection Law (Law 151 of 2020) obligations: controller and processor roles, lawful basis and consent, data subject rights, breach notification, a data protection officer where required, registration or licence with the regulator, rules on cross-border transfer, rules on sensitive (health) data | Consent records, access and delete tooling and audit exist in the product (flags), but whether they satisfy the law is not engineering's call | OPEN_COUNSEL (also LAUNCH guide items 7.1, 7.11, 11.40) |
| R-05 | Health-sector rules (Ministry of Health, medical records retention, e-prescription, clinic licensing) | The Kiorly products keep their own retention settings; no new data category is added by moving cloud | OPEN_COUNSEL |
| R-06 | Payments: Central Bank of Egypt rules for payment services; Kiorly Pay stays in mock for the trial | The trial runs Pay in MOCK mode (no real funds); the founder's commission funds-flow direction (26 Nov 2026) stands; no PSP key is provisioned | OPEN_COUNSEL; real PSP keys are a separate gate |
| R-07 | Backups location | RDS automated backups and OBS dumps in the same region; no copy to another country in code | READY in design; decision Q3 (06): is an off-region encrypted copy allowed at all |
| R-08 | Logs and audit | LTS and CTS in the same region, 90 day retention (adjust with counsel); application logs must carry no PHI and no one-time codes (the guard and a log grep are smoke tests) | READY in design, UNVERIFIED on account |
| R-09 | Encryption | KMS key per environment, RDS and disk encryption, SSE-KMS on OBS, TLS 1.2 minimum at the ELB and CDN; application-level AES-256-GCM before object upload (object-store port, FIXTURE_TESTED) | READY in design |
| R-10 | Third-party processors list (sub-processor register) | Huawei Cloud (hosting, DPA with Huawei to be signed), SMS aggregator, WhatsApp Cloud API, e-mail provider, PSP, LLM vendor, error monitoring, analytics. Each is mock or off for the trial except Huawei | OPEN_COUNSEL; real messaging blocked by LAUNCH guide 7.11 |
| R-11 | WhatsApp, SMS, e-mail providers still mock | Platform MessagingHub is the only sender (ADR-101). In production, `otp-guard` refuses to start Passport unless SMS and WhatsApp are real (a safety control: do not weaken). The trial therefore needs real delivery for sign-in OR a founder-recorded alternative factor | OPEN_FOUNDER (D-05) and OPEN_COUNSEL |
| R-12 | Identity provider hosting | Production IdP is undecided (D-04). If Cognito (AWS, outside Egypt) is used, authentication data leaves Egypt | OPEN_COUNSEL, OPEN_FOUNDER |
| R-13 | Staff and privileged access to production | MFA on all Huawei IAM users, no human access keys, CTS on, jump access only through the console or a bastion; privileged MFA gate stays with the founder | OPEN_FOUNDER |
| R-14 | Huawei support and operator access to our data (DPA, support-access controls) | Ask Huawei for the support-access policy and break-glass approval | OPEN_HUAWEI |
| R-15 | Data classification for the trial | Real health data only for consenting trial participants; everything else synthetic; no data from the live Clinic (D-03 (a)) | READY (policy, section 2) |
| R-16 | Breach and incident notification | Incident procedure in section 3 contains a regulator and counsel step with a named owner | OPEN_COUNSEL for the deadline |
| R-17 | Terms, privacy notice, consent text for trial participants (AR and EN) | Drafts exist as DRAFT (LAUNCH guide 7.1); trial agreement text is counsel's | OPEN_COUNSEL |
| R-18 | Retention and deletion at trial exit | Plan: export or delete all trial data within a stated number of days of exit; deletion verified (counts, backup expiry) | OPEN_FOUNDER |

## Part 2. Trial-operation plan

### 2.1 Purpose and shape

A controlled production trial on the Huawei stack, invitation only, to prove: the separation works under real use, the hosting is stable, support and incident handling work. It is not a commercial launch.

### 2.2 Who is invited (founder confirms, question Q5)

Cohort 1 (week 1 to 2): the founder's team and 2 to 3 friendly providers (one clinic, one pharmacy, one lab), with synthetic patients plus staff. Cohort 2 (week 3 to 4): up to 10 to 30 provider organisations the founder names, patients who explicitly consent. Dr Ahmed's live Clinic is not part of the trial under D-03 (a).

### 2.3 Data rule: synthetic vs real

| Data | Rule |
|---|---|
| Staff and provider organisation data | real, with a signed trial agreement |
| Patient data in cohort 1 | synthetic only, tagged `TRIAL` |
| Patient data in cohort 2 | real only with recorded consent in the product and counsel-approved wording; otherwise synthetic |
| Payments | Pay in MOCK mode; no real money moves; no card data |
| Messaging | MOCK or real per D-05; never to people who did not opt in |
| Anything from kx-test or the live Clinic | not copied unless D-01/D-03 say so in writing |
| Rehearsal data (stage B) | purged before the trial (B9) |

### 2.4 Monitoring (what and where)

Golden signals per service: request rate, error rate (5xx), p95 latency, saturation (CPU, memory, disk, connections). Per database: CPU, connections, storage, replication lag, backup age. Business: bookings created and confirmed, Pay ledger balance check (debits equal credits), outbox backlog and DEAD count, inbox duplicate rate, port circuit breaker open count, one-time-code-in-log count (must be 0). Tools: CES metrics with SMN to e-mail and the on-call phone, LTS log streams per service, the status page, the existing `/health/service` endpoints, the control-center payment alarms (AWS-only module today: Huawei equivalent is GAP G4, build before the trial).

Alarm set before day 1: RDS CPU above 80 percent for 10 minutes, connections above 80 percent, storage below 25 percent free, replication lag above 60 s; ELB 5xx rate above 2 percent for 5 minutes; ECS CPU, memory, disk above 85 percent; backup older than 26 hours; outbox DEAD above 0; ledger imbalance above 0 (page immediately); certificate expiry within 21 days.

### 2.5 Support and on-call (question Q4: who operates)

| Role | Hours | Duty |
|---|---|---|
| On-call engineer (named) | 08:00 to 22:00 Cairo, Sunday to Thursday during hypercare; pager outside those hours for severity 1 only | acknowledge in 15 minutes, first response in 30, mitigate before diagnose |
| Backup on-call (named) | same | takes over after 30 minutes without an acknowledgement |
| Founder | escalation for severity 1, any data incident, any rollback or kill switch use | decision owner |
| Support inbox | invitees write to one address; first reply within 4 business hours | triage to engineering |

Agents can prepare, diagnose and draft but a named human holds the pager and decides on customer-impacting actions. If no human operator exists by T-14, the trial does not start (06 item F-12).

### 2.6 Incident procedure

1. Detect (alarm, report). 2. Declare severity: S1 = data exposure, wrong data shown to a wrong person, money ledger imbalance, full outage over 15 minutes; S2 = one service down or degraded, no data risk; S3 = minor. 3. Page; open an incident note (time, who, symptoms; no PHI in the note). 4. Mitigate first: use the kill switches in 2.7. 5. S1 data incident: stop the affected path, preserve logs, call the founder and counsel immediately, decide on notification duty and deadline (R-16). 6. Communicate to invitees by the founder's text. 7. Resolve, verify, close. 8. Post-incident review within 3 working days, blameless, actions with owners. Findings go to the private folder, never to the public repos.

### 2.7 Kill switches (all exist or are flags; none is flipped by an agent without the founder)

| Switch | Effect | How |
|---|---|---|
| Maintenance page at the ELB or CDN | whole platform read-only message | ELB rule change by P on the founder's word |
| Per-port flags `SEPARATION_PORT_<NAME>_REMOTE` and `_SERVE` | fall back to in-process or stop serving a port | host env, restart |
| Control Center feature flags (activation, kill switch from V3 g3) | module visibility off | founder with MFA |
| Stop a service group | marketplace or provider alone | compose profile stop; the other keeps serving (failure drill) |
| Disable invites | no new participants | founder |
| Pay stays mock | no money | configuration, default |
| DNS revert | back to TEST | D11 rollback |

### 2.8 Daily checks (OPS, 15 minutes, written checklist)

1. All alarms green; no open S1/S2. 2. `/health/service` on both services: ready and independent. 3. Backups: last automated backup under 26 hours; one on-demand check per week. 4. Ledger balance query returns zero imbalance. 5. Outbox: DEAD count 0, oldest pending under 5 minutes. 6. Error budget: 5xx under 1 percent. 7. Certificates and DNS fine. 8. Cost to date against the ceiling. 9. Disk and database growth. 10. No one-time code or personal data in the last hour of logs (sample grep). 11. Support inbox answered. 12. Note anything odd in the trial log.

Weekly: restore drill of one database to a throwaway instance; review of access list (who has Huawei and CSMS access); rotation checks; capacity review; trial review meeting with the founder.

### 2.9 Success and exit criteria (founder confirms, question Q6)

Success (all, over 4 consecutive weeks): availability at least 99.5 percent of invited hours; zero S1; zero ledger imbalance; both failure drills repeated and green; at least one successful restore drill per database; booking golden path success at least 99 percent on real use; p95 API latency under 800 ms (ESTIMATE target, confirm); support first response within target in at least 95 percent of cases; cost within the ceiling; counsel has no open blocker.

Exit options: (1) continue to a wider launch (needs a new founder gate), (2) extend the trial, (3) abort: stop invitations, export or delete trial data as agreed (R-18), revert DNS, keep or destroy infrastructure (founder). Any S1 stops invitations until the review closes.
