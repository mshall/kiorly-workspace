# C08 Payment orchestration capability register (16 December 2026)

Scope: Kiorly for Business B2B subscriptions (Clinic, Dental, Pharmacy, Lab, Radiology, Nursing).
This register records what the current code and contract manifests actually claim. It is a
code-inspection baseline, **not** provider certification.

Evidence labels: `VERIFIED_IMPLEMENTED`, `PARTIALLY_IMPLEMENTED`, `FIXTURE_TESTED`, `SIMULATED`,
`SANDBOX_VERIFIED`, `PRODUCTION_VERIFIED`, `BLOCKED_EXTERNAL`, `NOT_IMPLEMENTED`, `UNSUPPORTED`.

## Method and sources (read 16 Dec 2026)

- `kiorly-pay-contract/src/capabilities.ts`: capability ids (including `saved_method`,
  `token_charge`, `recurring`, `settlement_report`, `reconciliation_report`, `dispute`) and the
  eligibility-layer model (`IMPLEMENTED`, `DOCUMENTED`, `COUNTRY_AVAILABLE`, `MERCHANT_ENABLED`,
  `CONTRACT_APPROVED`, `SANDBOX_VERIFIED`, `PRODUCTION_APPROVED`, `OPERATIONAL`).
- `kiorly-pay-contract/src/recurring.ts`: token/mandate model and `canChargeToken` refusals
  (`TOKEN_NOT_ACTIVE`, `TOKEN_EXPIRED`, `NOT_PORTABLE_PROVIDER`, `NOT_PORTABLE_ACCOUNT`,
  `WRONG_MERCHANT`, `CONSENT_REVOKED`, `NO_MIT_CONSENT`, `MANDATE_REQUIRED`, `MANDATE_LIMIT`,
  `MANDATE_EXPIRED`).
- `kiorly-pay-contract/src/psp-vendors/manifests.ts`: Paymob, Fawry and Stripe manifests. The file
  states no vendor has been called from any environment and nothing here is `SANDBOX_VERIFIED`.
- `kiorly-marketplace/apps/api/src/pay/orchestration/adapters/`: the Kashier adapter.
- `kiorly-marketplace/apps/api/src/pay/orchestration/pay-orchestrator.service.ts`: MIT consent
  guard (`MIT_CONSENT_MISSING`), saved-method status check and capability eligibility
  (`CAPABILITY_NOT_AVAILABLE`).

## Capability matrix (as declared in code; no sandbox run)

| Integration | Market / currency | Methods declared | Hosted checkout | Token charge / saved method | Recurring (automatic off-session) | Evidence | Sandbox verified | Status |
|---|---|---|---|---|---|---|---|---|
| Paymob | EG / EGP | card (visa, mastercard, meeza), wallets (Vodafone Cash, Orange Cash, Etisalat Cash, WE Pay) | Declared (Intention API + hosted page) | **Not wired** — manifest explicitly says saved-card charging needs the official token API review and a sandbox run (G4) | Not declared; blocked by token charge | FIXTURE_TESTED (manifest) | NO | NOT_IMPLEMENTED for recurring |
| Fawry | EG / EGP | card (visa, mastercard, meeza), cash reference (Fawry), wallet (Vodafone Cash) | Declared (FawryPay hosted) | Declared as **CIT only** (hosted-fields card token charge); signature order NEEDS_VERIFY on first sandbox run | Not proven; CIT token only, no MIT recurring evidence | FIXTURE_TESTED (manifest) | NO | BLOCKED_EXTERNAL (sandbox + MIT verification) |
| Stripe | AE/GB/US + EUR (Egypt is not a Stripe merchant country per manifest) | card (visa, mastercard, amex), Apple Pay, Google Pay | Declared | Not declared in the manifest | Not declared | FIXTURE_TESTED (manifest) | NO | NOT_IMPLEMENTED for recurring; not an Egypt option |
| Kashier | adapter in marketplace | hosted card checkout (adapter capability flags) | Declared in adapter | Saved-card flows appear in the order-hash comment; no manifest proof | Not declared | Code inspection only | NO | UNVERIFIED / BLOCKED_EXTERNAL |
| InstaPay | EG | `bank_transfer.instapay` method exists in the contract method list | No provider manifest found | No token/auto-debit proof | Not declared | Method definition only | NO | UNVERIFIED; treat as customer-initiated / manual until proven |
| Vodafone Cash / other wallets | EG | wallet methods (via Paymob hosted checkout integration ids) | Via Paymob hosted checkout | Not proven as auto-debit | Not declared | FIXTURE_TESTED (manifest) | NO | UNVERIFIED; do not assume auto-debit |
| Synthetic reference provider | test | scripted hosted-checkout PSP | SIMULATED | SIMULATED only; refuses real mode | No real money | SIMULATED tests | N/A | Test only |

## Findings that constrain C01, C02 and C17

1. **No provider has direct evidence for unattended off-session recurring collection today.**
   Paymob token charging is not wired; Fawry's token charge is declared CIT-only and needs sandbox
   signature verification; Stripe is not an Egypt merchant option; InstaPay and wallets have no
   auto-debit proof. Any claim that a consenting provider can complete a genuine unattended
   sandbox renewal is **BLOCKED** until a provider sandbox run exists.
2. The **contract model is ahead of the adapters**: the token/mandate contract (`recurring.ts`)
   already encodes consent scope, mandate limits, expiry, provider/account non-portability and
   explicit refusals. C01 should consume this model rather than invent a second one.
3. The pay orchestrator already refuses MIT without recorded consent and checks transaction
   capability layers. C01/C02 should extend these guards, not add parallel ones.
4. The capability eligibility model requires the listed layers per mode; a real subscription
   worker must fail closed when a layer or a provider capability is absent. Never infer recurring
   support from a saved card.
5. Switching provider or merchant account requires customer re-enrolment; never transfer a token
   or charge a backup instrument without explicit authority.

## Next executable steps

1. Obtain founder-provided sandbox credentials and written permission for the intended Egyptian
   provider(s); record dated official documentation evidence before changing any manifest claim.
2. For the chosen provider, wire the token/saved-method API only from official docs and run a real
   sandbox MIT test; update this register with the provider transaction reference (redacted) and
   the test evidence. Until then, recurring collection stays BLOCKED.
3. Implement C01/C02 on the existing `recurring.ts` + `SubscriptionEngine` + pay orchestrator:
   mandate record, pre-debit notice, idempotent obligation/attempt, event reconciliation, and a
   customer-action path. Keep all flags OFF and outbound dispatch disabled in shadow mode first.
4. Record C17 reconciliation evidence per provider statement/chargeback format only after
   sandbox statement fixtures exist; do not assume settlement report availability.
