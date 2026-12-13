# V5 placement (13 Dec 2026)

Programme table. Not an infra apply. **PDPC / residency launch gate still open** for live Egyptian PHI (`Docs/DATA_RESIDENCY_DECISION.md` in Clinic; workspace handoff §7). Path B Cairo (`me-south-1`) remains engineered-not-activated in Clinic CDK — **not** flipped here.

| Scope | Cloud / region | Status this programme | Notes |
|---|---|---|---|
| **TEST** (`kx-test`) | **AWS `eu-central-1`** | **In use** for synthetic TEST | Account tip SHA `c0f37109` Deploy `49142886643` **SUCCESS** this session. Marketplace **tip** Deploy **pending**. Clinic live App Runner is a **different** path (pilot org). |
| **EG production** | **Huawei (in-country)** | **Disabled** | Not provisioned / not applied. Do not flip `marketProductionBinding.EG` to Path B without documented legal sign-off. |
| **AE** | **AWS `me-central-1`** | **Disabled** | UAE adapter remains scaffold. Second-market seats **BLOCKED_FOUNDER** (Control Center). |
| **SA** | — | **Deny** | No Saudi production cell, no SA seats, no SA identity adapter “complete”. Country pack: scaffold / deny-by-default. |

## What is not in this table

- Clinic Dr Ahmed Shall Group AWS App Runner (live **pilot**, not commercial EG production).
- Control Center Cognito MFA apply (**BLOCKED_FOUNDER**).
- Keycloak on TEST ([account #64](https://github.com/mshall/kiorly-account/pull/64) OPEN) — TEST only if merged and deployed; **never prod** from this wave.

Evidence: [`GROUND_TRUTH.md`](./GROUND_TRUTH.md), [`coverage-ledger.json`](./coverage-ledger.json).
