# Huawei Cloud Egypt: production readiness package (PREPARE ONLY)

19 Dec 2026. Founder order: prepare everything so that, once the platform is fully built and the marketplace is separated from the provider services (hard launch gate, Feb 2027), production can move to Huawei Cloud (Egypt data residency) and the trial can start. Nothing here creates a resource, logs in to Huawei, deploys, or touches kx-test or the live Clinic.

| Doc | Content |
|---|---|
| `01_GAP_ANALYSIS.md` | existing OpenTofu vs what the separated platform needs, service-by-service Huawei map, gaps G1 to G9 |
| `02_SIZING_AND_COST.md` | sizing options and monthly cost ESTIMATE, RPO/RTO proposal |
| `03_CUTOVER_RUNBOOK.md` | carry-over decision record, ordered steps with owners, freeze windows, go/no-go, DNS and TTL, smoke tests, secrets, comms, rollback |
| `04_RESIDENCY_COMPLIANCE_AND_TRIAL.md` | residency checklist (for counsel), trial plan, monitoring, on-call, incidents, kill switches, exit criteria |
| `05_CICD_HUAWEI.md` | OIDC, SWR, one deploy at a time, deploy hold |
| `06_READINESS_CHECKLIST.md` | status per item, founder-only list, exact questions, dated backward plan, risks |

Code: `infra/tofu/modules/huawei_split/*`, `infra/tofu/envs/prod-huawei-split` (variables only, placeholders, mock-provider plan test). Run `infra/tofu/scripts/validate-all.sh`.

Rules honoured: no secrets, account ids or findings in this public repo (sensitive notes live in the private folder); no new PR in the marketplace repo; evidence labels only.
