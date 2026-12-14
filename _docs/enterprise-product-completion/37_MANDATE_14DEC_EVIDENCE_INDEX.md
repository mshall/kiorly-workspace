# 37 — Mandate 14 Dec 2026 evidence index

**Programme:** KIORLY | ENTERPRISE PRODUCT COMPLETION AND VERIFICATION  
**Assessment baseline:** 14 December 2026  
**Owner run:** Cloud agent batch 1 (discovery + P0.03/P0.04 financial regressions)  
**SoT companions:** `03_ENTERPRISE_CAPABILITY_REGISTER.json`, `24_ENTERPRISE_E2E_MATRIX.json`, `38_MANDATE_14DEC_EVIDENCE_INDEX.json`

## Rules

- Extend existing enterprise matrices; do not invent a parallel programme folder.
- Status vocabulary: `PASS | FAIL | SKIPPED | BLOCKED | NOT_RUN | N/A` plus maturity labels `BUILT | FIXTURE_TESTED | DEPLOYED_TEST | UNVERIFIED | …`.
- Highest proven L-level recorded per row (L1–L7). Disabled ≠ GA. Sandbox ≠ live.
- Exclusions (leave untouched): AI features, Control Center, production / Huawei cutovers, seventh vertical.

## Discovery snapshot (batch 1)

| Area | Finding |
|---|---|
| Historical PRs (clinic 188–207 wave, pharmacy 28, lab 22, radiology 25, dental 27, account 64) | All **MERGED** on GitHub; account #64 Keycloak packaging merged with cutover **OFF** |
| Cores / J01 | Live only in `kiorly-clinic` (`financial-integrity.core.ts`, `recovery-queue.core.ts`, `csv-import.core.ts`, `scripts/j01-*`) |
| AWS TEST hosts | `service-url-registry.yaml` — clinics/pharmacies/labs/radiology/dental/nurse + `test.kiorly.com` / `business.test.kiorly.com` |
| Prior E2E matrix | `24_ENTERPRISE_E2E_MATRIX.json` — J01 mostly NOT_RUN/BLOCKED; J01.01 PASS on older tip |

## Batch 1 outcomes

| ID | Outcome | Highest L | Evidence |
|---|---|---|---|
| P0.03 equal-version money conflict | **PASS** (FIXTURE_TESTED) | L2 | Clinic [#208](https://github.com/mshall/kiorly-clinic/pull/208) `d4d0e0e2`; `EQUAL_VERSION_DIVERGENT_PAYLOAD` |
| P0.04 currency reject / separation | **PASS** (FIXTURE_TESTED) | L2 | Clinic #208 `d4d0e0e2`; `assertPostableCurrency`; R02b-* |
| P0.01 J01.01–21 AWS TEST | **NOT_RUN** this batch | — | Needs kx-e2e secrets + `J01_ALLOW_SYNTHETIC_WRITES=1` |
| P0.02 J02–J04 | **NOT_RUN** | — | Drivers mostly stubs |
| Wave 1b obligationMinor persist | **NOT_RUN** | L2→L3 gap | See `09_FINANCIAL_INTEGRITY_REPORT.md` |

## Exact commands (financial)

```bash
cd apps/api && node --import tsx --test \
  src/enterprise/financial-integrity-r01-r04.node.test.ts \
  src/enterprise/financial-integrity.node.test.ts \
  src/ops-depth/recovery-queue.node.test.ts \
  src/ops-depth/ops-depth-recovery-fold.node.test.ts
```

Result (batch 1): **30/30 pass**.

## Next command for resume

1. Open/merge Clinic PR for equal-version + currency guards (branch `cursor/enterprise-completion-14dec-c31f`).
2. Run `bash scripts/j01-aws-test-plan.sh journey` against AWS TEST with authorised e2e secrets (no fabricated PASS).
3. Additive Prisma `obligationMinor` / `obligationVoided` on `OpsRecoveryOpportunity` (Wave 1b).
4. Replace SKIPPED J01 product drivers with executable assertions; enable `J01_STRICT=1` in release CI lane when green.

## Rollback

Clinic core change is pure fold semantics (quarantine conflicts instead of lexicographic money pick). Revert the PR commit to restore prior fold. No migrations in batch 1.


## Batch 1b outcomes (Europe/Madrid)

| ID | Outcome | Highest L | Evidence |
|---|---|---|---|
| P0.03 / P0.04 | **PASS** FIXTURE_TESTED → merged | L2 | Clinic [#208](https://github.com/mshall/kiorly-clinic/pull/208) `d4d0e0e2` |
| P0.11 readiness probes | **PASS** DEPLOYED_TEST (readiness-only) | L6-readiness | Clinic [#209](https://github.com/mshall/kiorly-clinic/pull/209); rad/dental `/healthz` |
| P0.05 CSV R05–R07 | **PASS** FIXTURE_TESTED | L2 | 26/26 import node tests |
| P0.01 J01 journey | **BLOCKED** | — | No e2e login secrets in agent env |
| Clinic/Pharmacy/Lab ready | **PASS** | L6-readiness | `/api/v1/health/ready` HTTP 200 database:ok |

## Batch 1c — AWS TEST deploys (Europe/Madrid ~18:00)

| ID | Outcome | Highest L | Evidence |
|---|---|---|---|
| Clinic AWS Deploy (full) | **PASS** DEPLOYED_TEST | L6-deploy | [Deploy run 49314594874](https://github.com/mshall/kiorly-clinic/actions/runs/49314594874) tip `76f75e9d` (#211); scope=full App Runner + web |
| Marketplace tip CI | **PASS** | L2–CI | [CI 49331201731](https://github.com/mshall/kiorly-marketplace/actions/runs/49331201731) tip `22ad3729` (#270) |
| Marketplace Deploy to kx-test | **PASS** DEPLOYED_TEST | L6-deploy | [Deploy 49339878736](https://github.com/mshall/kiorly-marketplace/actions/runs/49339878736) build-push + release success |
| Financial #208 on live TEST tip | **PASS** (via #211 full deploy) | L6-deploy | Tip includes #208/#209/#210/#211/#212 |
| Open PRs remaining | Clinic [#216](https://github.com/mshall/kiorly-clinic/pull/216), [#218](https://github.com/mshall/kiorly-clinic/pull/218) CONFLICTING (migration-hub follow-ons) | — | Marketplace open: none |

### Verdict

**AWS TEST GO** for Clinic (full) + Marketplace (kx-test) on the merged tip set above. Full J01 journey remains **BLOCKED** without e2e secrets.
