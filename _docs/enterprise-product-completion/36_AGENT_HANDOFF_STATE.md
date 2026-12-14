# Enterprise Product Completion — Agent Handoff State

**Programme:** Kiorly Enterprise Final Completion Mandate (V6–V10 reassessment 14 Dec 2026)  
**Wave:** 0 reconciled → Waves 1–3 concurrent (financial, migration, open PRs)  
**Market:** Egypt primary; AWS TEST eu-central-1 only for deploy  
**Exclusions:** AI, Control Center, IdP switching, production deploy, Huawei EG prod changes

## Founder decisions locked (2026-12-14 reassessment)

| Decision | Authorization |
|---|---|
| Deploy push without `[skip ci]` for eligible TEST ships | YES |
| Enable `clinic.ops_depth_v4` on synthetic TEST tenants | YES |
| Patient CSV row materialisation | YES |
| Full J01 01–21 on AWS TEST | YES |
| Remaining V6/enterprise items in master prompt | YES |
| Auto-merge eligible PRs after required checks | YES |
| Auto-deploy eligible releases to AWS TEST | YES |
| Concurrent isolated agents / worktrees | YES |

## Orchestrator snapshot (2026-12-14T09:35Z / local 13:35 GST)

| Repo | Main tip | Notes |
|---|---|---|
| kiorly-clinic | `aa64ccd4` (#197) | AWS Deploy **SUCCESS** run 49204282852 |
| Open PRs | #190 CRM, #192 nursing, #194 MPI, #195 migration | All CI-red vs pre-#197 base; rebasing |
| Closed ≠ merged | #193 interop | Recover into MPI / follow-up |
| Conflicting | #178 reschedule guard | Separate; not Wave 1 critical |

### Confirmed P0 defects (reproduced in code on main)

| ID | Location | Defect |
|---|---|---|
| R01 | `financial-integrity.core.ts` `recoveryNetAndDue` | Outstanding uses arrival-order `Map`; collected uses fold |
| R02 | `recovery-queue.core.ts` `monthlyImpactMinor` | Cross-currency numeric sum |
| R03 | `balanceDueMinor` | `max(potential, booked)` creates false receivable |
| R04 | fold vs consumers | Conflicts detected but totals can finalize silently |
| R05–R07 | `csv-import.core.ts` | Extra columns / empty name / malformed quote accepted |

## Concurrent agent roster (this session)

| Agent | Focus | Status |
|---|---|---|
| FIN | R01–R04 financial integrity PR | RUNNING |
| CRM | Rebase/fix/automerge #190 | PUSHED 05326547 (rebased on origin/main ce63827c; PL-04 policy + module-contexts + clinic.patient_crm_v1 flag + AppModule wiring; FIXTURE_TESTED 499 targeted unit tests, tsc clean); CI pending on GitHub Actions; gh auto-merge refused (repo allow_auto_merge=false, main unprotected) - squash-merge manually when green |
| NURSE | Rebase/fix/automerge #192 | RUNNING |
| MPI | Rebase/fix/automerge #194 + recover #193 | RUNNING |
| MIG | Rebase/fix/automerge #195 + CSV R05–R07 | RUNNING |
| J01 | Expand j01-aws-test-plan beyond smoke | RUNNING |
| UX | Marketplace + Business public UX R11–R15 | RUNNING |
| VERT | Pharmacy/Radiology/Lab/Dental CI+deploy | RUNNING |
| ORCH | Merge order, deploy verify, evidence | ACTIVE |

## Immediate priority order

1. Land financial integrity PR (R01–R04) → merge → deploy
2. Rebase open Clinic PRs onto `aa64ccd4` → CI green → automerge (dependency: shared registry already on main)
3. Migration CSV strict validation + materialisation (#195)
4. J01 real journey orchestration (R20)
5. Public UX / Business enrollment (R11–R15)
6. Vertical CI unblock → TEST deploys
7. Waves 4–10 (org UI, vertical depth, E2E matrix, assurance) after P0 merge train

## Hard rules (all agents)

- CI only on GitHub Actions (no local `ci:test` unless founder one-time ask)
- Additive Prisma migrations only; no production patient/S3 wipe
- Never merge patients on phone alone; no placeholder-phone auto-merge
- No AI features; no Control Center edits; no IdP switch
- AWS TEST only; no production / Huawei deploy
- Evidence labels only (BUILT / FIXTURE_TESTED / DEPLOYED_TEST / UNVERIFIED…)
- Update this file + capability register after each meaningful delivery
- Do not declare L6 without deployed evidence

## Continuation

When resuming: refresh `gh pr list` + `origin/main`; do not recreate PRs that agents already opened; prefer rebase/fix existing #190/#192/#194/#195; continue next unmet P0 then Wave 4+.
