# Flags in the test environment: what is ON, what stays OFF, where each toggle lives

Status 12 Dec 2026. Evidence labels: BUILT, FIXTURE_TESTED. Nothing here is DEPLOYED or VERIFIED on the AWS test environment yet (see "Not done").

## What is ON in test
163 of the 275 registry flags: every flag that is not launch-locked and does not need a real key or provider. These are ON by default in the control plane (class Module, Commercial without money path, Integration without provider, AI that is not launch-locked). No per-environment change was needed to switch them on; the control plane seed never records gate evidence. `scripts/flags/test-env-flags.mjs` reports any of them that an operator switched OFF explicitly, and with `--apply` clears the explicit OFF (test hosts only, Clinic and Nurse flags are skipped because they are shared with the live pilot).

## What stays OFF and why (112 flags)
| Reason | Rule |
|---|---|
| Launch-locked (counsel, founder, clinical, hardware, partner gates) | The gate evidence is a human act. Tooling never records it and no DEV-ONLY gate row is used to flip a flag in test. Gates D/F/G stay closed. |
| Money path (Kiorly Pay, deposits, payouts, InstaPay, Fawry, cards, settlement) | Needs a real PSP or merchant credentials; providers stay mock. |
| Messaging (WhatsApp, SMS, email, web push) | Needs a real provider account and approved templates; providers stay mock. |
| Signing (eRx, digital trust) | Needs a real key; none exists in test. |
| Tax and fiscal | PROHIBITED_BY_FOUNDER_POLICY. No catalogue key exists for e-invoice, e-receipt, tax portal or fiscal signing; the tax-boundary test keeps it that way. |
| Anything touching Dr Ahmed's live pilot org | Clinic and Nurse flag values are not changed. The shared test host also serves the pilot, so a global change would reach it. |

The split is a heuristic on flag names plus the catalogue's own launch-lock and gate fields (`scripts/flags/inventory.mjs`). Review `FLAG_INVENTORY.md` row by row before relying on it.

## Where each toggle lives
| Audience | Surface | Control |
|---|---|---|
| Platform, clinical, ops, marketing (growth.*, site.*) flags | Ops console, Flags page (kiorex-platform apps/ops), served by the control plane | Super admin: toggle at global, market or org scope, with reason and ticket. Gates tab for launch-locked flags (human evidence). |
| Per-organisation flags | Clinic admin, organisation flags panel; Pharmacy, Lab, Radiology, Dental equivalents read the same snapshot | Group admin of the org (org scope only). |
| Deploy-time env-var flags (54, listed in the inventory) | Infrastructure config per environment | Not runtime toggles by design. |

Marketing flags use the same service and page as every other flag; there is no separate marketing flag store, so no second admin was built.

## One-click disable, audit and step-up
- Disable: the toggle dialog defaults to OFF. Money-path flags use the two-person rule, or an audited emergency OFF.
- Audit: the control plane writes a FlagAudit row for every value change, gate record, request and approval (actor, old and new value, reason, ticket). Clinic org switches are audited by the HTTP interceptor and refused calls are recorded as DENIED.
- MFA step-up: **this change adds it.** Before, the control plane flag routes required the super_admin role but no fresh MFA step-up. Now value, gate, gate-all, revoke, definitions, approve, reject, review, product and sweep routes carry `@StepUp()`; the Ops Flags page asks for the step-up and lets the operator repeat the change.

## Tests added
- kiorex-platform `test/control-plane-stepup.int.spec.ts`: no or stale MFA is refused with STEP_UP_REQUIRED and nothing changes; with step-up a flag goes OFF then ON and each change leaves an audit row; ops_admin and patient are refused (403).
- kiorex-platform ops `flags.test.tsx`: a STEP_UP_REQUIRED response keeps the dialog open and applies nothing.
- Clinic `feature-flags/ff-admin-toggle.node.test.ts`: group admin OFF then ON, every other role refused, applied and refused switches are audited.

## Not done (needs the founder or an operator)
1. Deploy to the AWS test environment and open the test URLs to flip a flag OFF and ON: not done here. It needs a super-admin sign-in with MFA on the test Ops console.
2. Run `scripts/flags/test-env-flags.mjs` against the test control plane with a step-up token to read the real live values (UNVERIFIED until then).
3. Decide per launch-locked flag whether to record the human gate; none is recorded.
4. Founder instruction was "enable all"; the legal and provider rules above override it for the 112 flags.
