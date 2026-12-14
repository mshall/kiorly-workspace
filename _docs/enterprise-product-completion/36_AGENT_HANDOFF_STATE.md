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

## Orchestrator snapshot (2026-12-14T09:40Z)

| Repo | Main tip | Notes |
|---|---|---|
| kiorly-clinic | `35779825` (#198 R01–R04 + #190 CRM + #192 nursing) | AWS Deploy **in progress** run 49256008967 |
| Open PRs | #194 MPI, #195 migration | #190 **MERGED** `49d91b56`; #192 **MERGED** `725bbc6a` |
| Closed ≠ merged | #193 interop | Verified: same commit as #194; shipped via #194 (no orphan) |
| Conflicting | #178 reschedule guard | Separate; not Wave 1 critical |

### Confirmed P0 defects (reproduced in code on main)

| ID | Location | Defect |
|---|---|---|
| R01–R04 | recovery + financial-integrity cores | **FIXED** on main `#198` `35779825` (FIXTURE_TESTED) |
| R05–R07 | `csv-import.core.ts` | ~~Extra columns / empty name / malformed quote accepted~~ FIXED on #195 (FIXTURE_TESTED; awaiting merge) |

## Concurrent agent roster (this session)

| Agent | Focus | Status |
|---|---|---|
| FIN | R01–R04 financial integrity PR | **MERGED** #198 |
| CRM | #190 patient CRM | **MERGED** `49d91b56` ([CRM](6b0d55e0-f726-45f7-8a38-794e38e3918c) rebase/fix; manual squash — no `allow_auto_merge`) |
| NURSE | #192 nursing | **MERGED** `725bbc6a` |
| MPI | Rebase/fix/automerge #194 + recover #193 | PUSHED 96ff5578 (rebased on aa64ccd4; FF01 pending keys + FEATURE_FLAGS.md, module-contexts, BoundedObjectPipe; FIXTURE_TESTED 38 targeted unit tests, api tsc clean); CI pending on GitHub Actions; #193 verified identical to #194 (nothing orphaned); gh auto-merge refused (allow_auto_merge=false) - merge manually when green |
| MIG | Rebase/fix/automerge #195 + CSV R05–R07 | PUSHED 8f18bc9e rebased on b37f6278: strict CSV validation, DB-authoritative idempotency, effect-reversing rollback (soft-delete untouched, retain active), Dockerfile.seed COPY; module-contexts/PL-04 already on main; 40 targeted unit tests pass, api tsc clean; CI on Actions; `allow_auto_merge=false` so squash manually when green; gaps in `11_MIGRATION_CENTER_REPORT.md` |
| J01 | Expand j01-aws-test-plan beyond smoke | RUNNING |
| UX | Marketplace + Business public UX R11–R15 | RUNNING |
| VERT | Pharmacy/Radiology/Lab/Dental CI+deploy | RUNNING |
| ORCH | Merge order, deploy verify, evidence | ACTIVE |

## Immediate priority order

1. ~~Land financial integrity PR~~ → watch Deploy on `35779825`
2. Finish #194 / #195; squash-merge when CI green (`allow_auto_merge=false` on clinic repo)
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
