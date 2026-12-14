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

## Orchestrator snapshot (2026-12-14T09:46Z)

| Repo | Main tip | Notes |
|---|---|---|
| kiorly-clinic | `fdcce91f` (FF01 conflict markers after `#201`; extends MPI hotfix `24889182`) | AWS Deploy: watch latest `main` push (post-`fdcce91f`); do not deploy broken `c40163b2` tsc |
| Open PRs (programme) | #178 reschedule guard | #201 **MERGED** `c40163b2`; #194 `70282272`; #195 `983398a0`; #200 `b37f6278` |
| Closed ≠ merged | #193 interop | Verified: same commit as #194; shipped via #194 (no orphan) |
| Conflicting | #178 reschedule guard | Separate; not Wave 1 critical |

### Confirmed P0 defects (reproduced in code on main)

| ID | Location | Defect |
|---|---|---|
| R01–R04 | recovery + financial-integrity cores | **FIXED** on main `#198` `35779825` (FIXTURE_TESTED) |
| R05–R07 | `csv-import.core.ts` | **FIXED** on main `#195` `983398a0` (FIXTURE_TESTED) |

## Concurrent agent roster (this session)

| Agent | Focus | Status |
|---|---|---|
| FIN | R01–R04 financial integrity PR | **MERGED** #198 |
| CRM | #190 patient CRM | **MERGED** `49d91b56` ([CRM](6b0d55e0-f726-45f7-8a38-794e38e3918c) rebase/fix; manual squash — no `allow_auto_merge`) |
| NURSE | #192 nursing (+ #196 POSTED hotfix) | **MERGED** `725bbc6a` — [NURSE](945a771a-b8b1-464f-b512-3a287a2c4399) session **error** (model limit); no reopen |
| MPI | #194 MPI + interop | **MERGED** `70282272` (#193 recovered in same stack) |
| MIG | #195 migration + R05–R07 | **MERGED** `983398a0` — [MIG](14657543-2404-444b-8390-2cb9672f3282) session **error** (model limit); no reopen |
| J01 | #200 `scripts/j01-aws-test-plan.sh` | **MERGED** `b37f6278` — **BUILT** orchestrator; **UNVERIFIED** AWS TEST journey ([J01](060be21e-2fb4-4918-b17f-07267c9a930c): needs `/kx/test/e2e` creds + `J01_ALLOW_SYNTHETIC_WRITES=1`; radiology/dental/nurse readiness gaps on TEST) |
| UX | Marketplace + Business public UX R11–R15 | **error** [UX](61bd510c-da8c-4057-8a5c-fda074735842) (model limit); wave largely **CLOSED** per `18_PATIENT_EXPERIENCE_REPORT.md` / `19_PROVIDER_EXPERIENCE_REPORT.md` + marketplace **#235**; optional: TEST HTML spot-check + T24 Playwright |
| VERT | Pharmacy/Radiology/Lab/Dental CI+deploy | **error** [VERT](5dcde73d-ae21-474b-b898-636c9db4a98f) (model limit); orchestrator merged **kiorly-dental#29** (e2e GA flags, CI green); pharmacy OpenAPI fix on main; radiology e2e — verify `main` |
| ORGUI | #201 enterprise org UI + refund policy hook (`clinic.enterprise_org` OFF) | **MERGED** `c40163b2` + hotfix `fdcce91f`; [ORGUI](32a573cc-1f05-4a62-9a53-546b2a369fcd) retry session **error** (model limit) — no reopen |
| ORCH | Merge order, deploy verify, evidence | ACTIVE |

## Mandate 14 Dec 2026 — batch 1 (Europe/Madrid)

| Item | Status |
|---|---|
| Discovery of matrices / PRs / hosts | **DONE** — see `37_MANDATE_14DEC_EVIDENCE_INDEX.md` + `38_*.json` |
| P0.03 equal-version conflict (no lex ID money) | **FIXTURE_TESTED** on clinic branch `cursor/enterprise-completion-14dec-c31f` |
| P0.04 currency reject / EGP+AED separation | **FIXTURE_TESTED** (same branch) |
| J01 AWS TEST | **NOT_RUN** this batch |
| Control Center / AI | **OUT OF SCOPE** — untouched |

## Immediate priority order

1. Merge clinic equal-version + currency guards PR → update evidence JSON with SHA/PR
2. Run J01 `journey` / `j01-full` on AWS TEST with kx-e2e secrets (no fabricated PASS)
3. Wave 1b: persist `obligationMinor` on `OpsRecoveryOpportunity`
4. Public UX / Business enrollment (R11–R15)
5. Vertical CI unblock → TEST deploys
6. Waves 4–10 (org UI, vertical depth, E2E matrix, assurance) after P0 merge train
7. ~~Land financial integrity PR~~ → `#198` `35779825` already on main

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
