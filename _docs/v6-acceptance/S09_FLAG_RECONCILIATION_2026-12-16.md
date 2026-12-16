# S09 flag reconciliation — dated runtime export (16 Dec 2026)

Read-only evidence; no flag was changed.

Method: `GET https://test.kiorly.com/api/v1/flags/effective?market=EG` (public, no credentials),
HTTP 200, captured 16 Dec 2026 ~14:15 UTC. Compared against `_docs/flags/FLAG_INVENTORY.json`
(329 rows; 318 unique flag names; testEnv values ON 163, KEEP_OFF 112, KEEP_AS_IS 54).

Raw snapshot: 162 flags, 54 enabled — up from the 15 Dec snapshot (102 / 39) because PR #298
renamed 60 `kiorex.*` flags to `kiorly.*` additively. The 60 alias pairs are all equal in enabled
state (checked all 60). After normalising `kiorex.*` → `kiorly.*` (dropping 60 aliases):
**102 distinct flags, 39 enabled** — identical to the 15 Dec OPS_EVIDENCE §8 snapshot.

Reconciliation after alias normalisation: **72 match, 7 mismatch, 23 live but not in the inventory**.
The 7 mismatches are unchanged from OPS_EVIDENCE §8:

| flag | inventory | live | risk note |
|---|---|---|---|
| kiorly.pay_deposits | KEEP_OFF | ON | money path; providers are mock in TEST — confirm intended |
| kiorly.whatsapp_booking | KEEP_OFF | ON | messaging path |
| growth.integrations.whatsappcloud | KEEP_OFF | ON | messaging path |
| kiorly.category.nursing | ON | OFF | advertised capability off |
| kiorly.visit_tracking | ON | OFF | |
| growth.experiments | ON | OFF | |
| growth.referral_fraud_enforce | ON | OFF | |

Live but not in inventory (23, unchanged): workflow_automation, diagnostic_wallet, lab_compare,
lab_orders, lab_order_intake, radiology_bookings, wallet_ocr, growth.cross_product, onboarding_kpis,
provider_success, provider_success_nudges, provider_ops_center, provider_provisioning,
enterprise_onboarding, resolution_center, patient_care_hub, continuity, identity_relationships,
revenue_assurance, revenue_advisor_ai, professional_workspace, professional_profiles,
professional_calendar.

Not done this pass: no admin-authenticated list (needs MFA super-admin), no pilot flags (401 without
credentials — blocked), no flag change/disable/restore/redeploy proof. Cause of the 7 is not decided
here; they are a product-owner decision (3 ON money/messaging + 4 OFF advertised).
Next: decide those 7, then capture before/after evidence on disable → restore → redeploy.
