# S09 flag mismatch decisions — owner decision brief (16 Dec 2026)

**Status: awaiting owner decision.** Evidence date: **16 Dec 2026**. This brief is **read-only**:
**no flag was changed**, no change was requested or applied, and **no owner decision has been recorded yet**.
Every item below is OPEN until the founder/product owner decides it.

Sources: [`S09_FLAG_RECONCILIATION_2026-12-16.md`](S09_FLAG_RECONCILIATION_2026-12-16.md),
[`OPS_EVIDENCE.md` §8](../v5-closure/OPS_EVIDENCE.md), [`FLAG_INVENTORY.json`](../flags/FLAG_INVENTORY.json).

## Canonical normalization note

The live snapshot is the public effective-flags read
`GET https://test.kiorly.com/api/v1/flags/effective?market=EG` (no credentials, HTTP 200,
captured 16 Dec 2026 ~14:15 UTC). Use these canonical numbers, not the un-normalized raw counts:

- **Raw snapshot:** 162 flags, 54 enabled.
- **Alias duplication:** 60 `kiorex.*` → `kiorly.*` alias pairs (additive rename from PR #298);
  all 60 pairs are equal in enabled state.
- **After normalizing `kiorex.*` → `kiorly.*` (dropping the 60 aliases):** **102 distinct flags, 39 enabled**
  — identical to the 15 Dec OPS_EVIDENCE §8 snapshot.
- **Reconciliation after normalization:** **72 match, 7 mismatch, 23 live but not in the inventory.**
  (The 7 mismatches are unchanged from OPS_EVIDENCE §8; the 23 are unchanged from the 15 Dec snapshot.)

Basis: `FLAG_INVENTORY.json` (329 rows; 318 unique flag names) was generated from the kiorex-contracts
catalogue plus an env-var scan, and its `testEnv` column is the expected value for the test environment.
The 7 mismatches below are the only flags where live differs from that expectation.

## The 7 mismatches — decision table

Every row is **OPEN — no decision recorded**. "Inventory says" is the `testEnv` value in
`FLAG_INVENTORY.json`; "Live" is the normalized effective value read on 16 Dec 2026.

| Flag | Inventory says | Live | Why it matters / risk | Recommended options (owner chooses) | Owner |
|---|---|---|---|---|---|
| `kiorly.pay_deposits` | KEEP_OFF | **ON** | **Money path** (inventory risk: high). Inventory reason: needs a real PSP or provider credentials; providers stay mock in test. ON in test can make the deposit/payment flow look usable when no real provider is wired — risk of false confidence, testers relying on a mock money flow, or an unintended enable. | (A) If mock-only behaviour in the test environment is intended and safe, record an explicit approved exception and update the inventory row to match live. (B) Otherwise disable it to match KEEP_OFF. (C) Hold the decision until the admin-authenticated list (below) confirms scope and value. Do not change production/pilot values from this brief; the inventory reason points to keeping a money path OFF in test until a real PSP is configured. | Founder / product owner |
| `kiorly.whatsapp_booking` | KEEP_OFF | **ON** | **Messaging path** (inventory risk: medium). Inventory reason: needs a real SMS/email/WhatsApp/push provider account and approved templates; providers stay mock. ON can enable booking flows that cannot actually deliver messages — misleading demo/acceptance results or spurious attempts. | (A) Disable to match KEEP_OFF unless an approved test provider account and templates exist. (B) If ON is intended for a mock-mode test, record the exception and update the inventory row to match live. (C) Confirm first whether the path is gated at runtime by provider configuration. | Founder / product owner |
| `growth.integrations.whatsappcloud` | KEEP_OFF | **ON** | **Messaging path** (inventory risk: medium; toggled in the Marketing area of the Ops console). Same reason as above: WhatsApp Cloud integration needs a real provider account and approved templates; providers stay mock. ON implies a messaging integration is available when it is not proven to be deliverable. | (A) Disable to match KEEP_OFF unless an approved test provider account and templates exist. (B) If ON is intended for a mock-mode test, record the exception and update the inventory row to match live. (C) Confirm first whether runtime provider gating makes ON harmless. | Founder / product owner |
| `kiorly.category.nursing` | ON | **OFF** | **Advertised capability off** (inventory risk: low). Inventory expects this module ON by default and not launch-locked. OFF means the nursing category is not exposed on kx-test even though the registry says it should be — a customer-visible capability can silently disappear and its acceptance coverage is lost. Dependencies: `kiorly.home_visits`, `nurse.edition`. | (A) If the inventory value is the intended state, restore ON after checking its dependencies are live. (B) If OFF is intentional for now, record that as the decision and update the inventory row to OFF. (C) Hold pending the admin-authenticated list to see which scope/pipeline set OFF. | Founder / product owner |
| `kiorly.visit_tracking` | ON | **OFF** | Capability expected ON (inventory risk: low) but disabled live. Visit-tracking flows cannot be exercised or accepted on kx-test, contradicting the registry. Dependency: `kiorly.home_visits`. | (A) If the inventory value is intended, restore ON after checking the dependency is live. (B) If OFF is intentional, record it and update the inventory row to OFF. (C) Hold pending the admin-authenticated list. | Founder / product owner |
| `growth.experiments` | ON | **OFF** | Growth experimentation expected ON (inventory risk: low) but disabled live. Experiment-driven behaviour cannot run or be verified on kx-test; the registry and live disagree. Dependency: `growth.analytics_visitor`. | (A) If the inventory value is intended, restore ON after checking the dependency is live. (B) If OFF is intentional (for example, experiments paused), record it and update the inventory row to OFF. (C) Hold pending the admin-authenticated list. | Founder / product owner |
| `growth.referral_fraud_enforce` | ON | **OFF** | Referral fraud enforcement expected ON (inventory risk: low) but disabled live. With enforcement OFF, referral flows in test run without the abuse controls the registry expects; confirm this is deliberate rather than drift. Dependency: `growth.patient_referral`. | (A) If the inventory value is intended, restore ON before exercising referral flows. (B) If OFF is intentional, record it and update the inventory row to OFF. (C) Hold pending the admin-authenticated list. | Founder / product owner |

Pattern to decide (not a decision): 3 flags are **live ON while the inventory says KEEP_OFF**
(`kiorly.pay_deposits`, `kiorly.whatsapp_booking`, `growth.integrations.whatsappcloud` — money and
messaging), and 4 are **live OFF while the inventory says ON** (`kiorly.category.nursing`,
`kiorly.visit_tracking`, `growth.experiments`, `growth.referral_fraud_enforce`).
Neither the cause of the drift nor the intended state is established by the evidence; the cause is
an owner decision, not a finding of this brief. Toggle path recorded in the inventory for all 7 is the
Kiorex/Kiorly marketplace Ops console (Super Admin / Ops Flags; marketing area for the two growth
flags and `growth.experiments`).

## 23 live flags not in the inventory

Count: **23** live flags have **no inventory row** (0 of the 23 appear anywhere in the 329-row
inventory). They are not ON/OFF mismatches — there is no recorded expectation to compare against —
but each is undocumented live state in the test environment and needs an inventory row or a decision
to remove it. The inventory was generated 12 Dec and is stale (OPS_EVIDENCE §8); the list is unchanged
from the 15 Dec snapshot.

By name shape: **22** bare names + **1** dotted `growth.*` name = **23**.

- Bare names (22): `workflow_automation`, `diagnostic_wallet`, `lab_compare`, `lab_orders`,
  `lab_order_intake`, `radiology_bookings`, `wallet_ocr`, `onboarding_kpis`, `provider_success`,
  `provider_success_nudges`, `provider_ops_center`, `provider_provisioning`, `enterprise_onboarding`,
  `resolution_center`, `patient_care_hub`, `continuity`, `identity_relationships`, `revenue_assurance`,
  `revenue_advisor_ai`, `professional_workspace`, `professional_profiles`, `professional_calendar`.
- Prefixed (1): `growth.cross_product`.

No owner decision has been recorded for any of these 23 either.

## What evidence is still missing

- **Admin-authenticated flag list.** The 16 Dec read is the public effective subset only. The
  authenticated admin list used by `scripts/flags/test-env-flags.mjs` needs a super-admin token with
  fresh MFA and was not run. Missing: a dated admin-level list showing each flag's configured value
  and scope (global/market/org). Also not read: per-product snapshots (HMAC) and org-scope values.
- **Pilot flags (401).** The live pilot Clinic route `GET /api/v1/feature-flags/effective` answered
  **HTTP 401** without a token; no credentials were used. Pilot flag values are BLOCKED/unverified.
  Needed: a read-only pilot token, or the founder reads the Clinic admin flag panel. Clinic flags are
  shared with the live pilot (Dr Ahmed); pilot values must not be changed as part of S09.
- **Before/after disable → restore → redeploy proof.** No flag was changed, disabled, restored, or
  redeployed this pass, so there is no evidence that a change propagates to the effective endpoint
  and that restore returns to the previous state. This must be captured only after the owner decides
  the 7 mismatches, and on the test environment only.
- **Cause of the 7 mismatches.** Which change, seed, or pipeline set the live values differently from
  the inventory is not established by the read-only evidence; the admin-authenticated list and change
  history are needed before assigning a root cause.

## Boundary of this brief

This document is decision support only. It records **no** decisions, changes **no** flags, and
edits no other file. Next step: the founder/product owner records a decision for each of the 7 flags
in the table above, then the disable → restore → redeploy evidence is captured.
