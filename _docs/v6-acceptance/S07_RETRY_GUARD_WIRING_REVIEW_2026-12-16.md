# S07 terminal retry guard — wiring review (16 Dec 2026)

Read-only review of the Clinic checkout at `cff15cd80b5418cfff36a2683ddf5203c9b76038`
(pinned snapshot; no code was changed by this review). All `apps/api/...`, `platform/...` and Clinic
`_docs/...` citations below are relative to that Clinic checkout; `_docs/v6-acceptance/...` citations
are relative to this workspace.

**Current S07 state (unchanged):** `FIXTURE_TESTED (pure guard; no gateway/provider runtime yet)`.
Register row `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:159`; checkpoint 8 (`#248`, `64057f82`)
at `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md:58`. The row's remaining work is
"wire retry guard into a real dispatch/gateway path; verify one debit with sandbox provider when
available". This document identifies that path, the data it needs and the blockers; it does not
close the row.

## 1. What already exists

- **Policy core (pure).** `apps/api/src/ops-depth/terminal-retry-guard.core.ts:1-6` — "Pure, no I/O,
  no provider call, no card data." 7 node tests in `terminal-retry-guard.node.test.ts:11-70`.
  Its only importer today is that test file (`:3-7`); no production call site exists anywhere in
  `apps/` or `packages/`.
- **Dispatch authorisation core (pure).** `terminal-dispatch-guard.core.ts` (7 node tests) plus the
  HTTP front door `OpsDepthTerminalDispatchService.authorize` and its 12-test integration suite
  `fin05-terminal-dispatch.integration.test.ts`. The service authorises only; it "never calls a
  payment provider" (`ops-depth-terminal-dispatch.service.ts:28-31`).
- **Clinic's own V5 register already recorded the gap:** "no payment-provider integration calls
  this endpoint yet; ambiguous-charge status query before retry remains OPEN"
  (`_docs/v5-closure/CLINIC_REGISTER.md:8`). The retry core added by `#248` supplies the
  ambiguous-status policy, but not a caller or a store.

## 2. Exported guard API and state machine

### 2.1 `terminal-retry-guard.core.ts` (the pure retry/inquiry policy)

| Export | Lines | Shape |
|---|---|---|
| `TerminalAttemptOutcome` | `:8-14` | `"APPROVED" \| "DECLINED" \| "NO_EFFECT" \| "CANCELLED_BEFORE_DISPATCH" \| "PENDING" \| "UNKNOWN"` |
| `TerminalInquiryResult` | `:16` | `"APPROVED" \| "DECLINED" \| "NOT_FOUND" \| "INCONCLUSIVE"` |
| `RetryAction` | `:18` | `"FINAL_APPROVED" \| "QUERY_ORIGINAL_REFERENCE" \| "NEW_ATTEMPT_ALLOWED" \| "REQUIRES_REVIEW"` |
| `RetryDecision` | `:20-26` | `{ action, code, reference, retryAllowed }` — `reference` is always the original stable dispatch reference |
| `decideAfterTerminalAttempt(input)` | `:35-52` | maps `{ dispatchId, outcome }` to a `RetryDecision` |
| `decideAfterTerminalInquiry(input, inquiry, opts?)` | `:60-89` | maps `{ dispatchId, outcome: PENDING \| UNKNOWN }` + provider inquiry to a `RetryDecision`; `opts.inquiryAuthoritative` only changes `NOT_FOUND` |
| `retryReferenceIsFresh(original, new)` | `:92-96` | true only when both trimmed references are non-empty and differ |

**Attempt outcome → action** (`decideAfterTerminalAttempt`, `:38-51`):

| Stored outcome | `action` | `code` | `retryAllowed` |
|---|---|---|---|
| `APPROVED` | `FINAL_APPROVED` | `APPROVED_FINAL_NO_RETRY` | `false` (`:39-40`) |
| `DECLINED` | `NEW_ATTEMPT_ALLOWED` | `DEFINITIVE_DECLINE_NO_CHARGE` | `true` (`:41-42`) |
| `NO_EFFECT` | `NEW_ATTEMPT_ALLOWED` | `DEFINITIVE_NO_EFFECT` | `true` (`:43-44`) |
| `CANCELLED_BEFORE_DISPATCH` | `NEW_ATTEMPT_ALLOWED` | `NEVER_SENT` | `true` (`:45-46`) |
| `PENDING`, `UNKNOWN` or any other value | `QUERY_ORIGINAL_REFERENCE` | `AMBIGUOUS_STATUS_REQUIRES_INQUIRY` | `false` (`:47-50`) |
| blank / non-string `dispatchId` | `REQUIRES_REVIEW` | `DISPATCH_REFERENCE_REQUIRED` | `false` (`:28`, `:36-37`) |

**Provider inquiry → action** (`decideAfterTerminalInquiry`, `:64-88`). A blank reference is
`REQUIRES_REVIEW` (`:65-66`). Only stored `PENDING`/`UNKNOWN` are inquiry-able: a stored `APPROVED`
returns `FINAL_APPROVED` (`:67-69`); any other stored outcome returns the attempt-outcome decision
unchanged (`:70-73`), so an inquiry can never reopen a definitive outcome.

| Inquiry answer (for `PENDING`/`UNKNOWN`) | `action` | `code` | `retryAllowed` |
|---|---|---|---|
| `APPROVED` | `FINAL_APPROVED` | `APPROVED_BY_ORIGINAL_REFERENCE_NO_RETRY` | `false` (`:75-76`) |
| `DECLINED` | `NEW_ATTEMPT_ALLOWED` | `DECLINED_BY_ORIGINAL_REFERENCE` | `true` (`:77-78`) |
| `INCONCLUSIVE` | `QUERY_ORIGINAL_REFERENCE` | `INQUIRY_INCONCLUSIVE_KEEP_QUERYING` | `false` (`:79-80`) |
| `NOT_FOUND` + `inquiryAuthoritative === true` | `NEW_ATTEMPT_ALLOWED` | `AUTHORITATIVE_INQUIRY_NOT_FOUND` | `true` (`:81-83`) |
| `NOT_FOUND` default / not authoritative | `QUERY_ORIGINAL_REFERENCE` | `INQUIRY_NOT_FOUND_NOT_AUTHORITATIVE` | `false` (`:84-85`) |
| anything else | `QUERY_ORIGINAL_REFERENCE` | `AMBIGUOUS_STATUS_REQUIRES_INQUIRY` | `false` (`:86-87`) |

**Invariants and limits of the core:**

- The inquiry decision's `reference` is the trimmed original dispatch id (`:28`, `:65`, `:76-85`),
  never a newly generated retry reference.
- `retryAllowed: true` is **not** a new dispatch authorisation: "A new attempt after a definitive
  decline/no-effect still needs a fresh dispatch authorization (new dispatchId), not a replay of
  this one" (`:30-34`). The `decide*` functions do not check freshness themselves;
  `retryReferenceIsFresh` is a separate helper (`:91-96`) with no production caller.
- The module is stateless: no persistence, no transition function over stored state, no
  idempotency key, no clock, no provider call, no card data. It decides only from the
  `dispatchId`/`outcome`/`inquiry` passed in.

### 2.2 `terminal-dispatch-guard.core.ts` (the pre-dispatch gate)

- Imports `authorizeDispatch` from `pos-device-picker.core.ts` (`terminal-dispatch-guard.core.ts:8`).
- Exports `DispatchGuardCode` (`:10-24`), `GuardShift` (`:26`), `GuardInput` (`:28-40`),
  `GuardResult` (`:42-47`), `authorizeTerminalDispatch` (`:51-85`) and `refusalStatus` (`:88-103`).
- `authorizeTerminalDispatch` checks, in order and with a distinct code/stage:
  `REQUEST` (dispatch id, cashier id, safe positive integer `amountMinor`, 3-letter currency,
  `:52-56`) → `TENANT` (`:58`) → `ROLE` (`canHandleMoney`, `:59`) → `IDENTITY`
  (declared cashier = authenticated user, `:60`) → `CLINIC` scope (`:61`) → `SHIFT`
  (exists, same tenant, `OPEN`, same clinic, same cashier, same currency, `:63-69`) → `DEVICE`
  (`:71-80`).
- On success it returns the authorisation record
  `{ dispatchId, shiftId, cashierId, clinicId, deviceId, registerId, amountMinor, currency, authorisedAtMs }`
  (`:81-84`). It never charges, never returns a provider handle and never records the attempt.
- The device check requires a `PAYMENT_TERMINAL` with capability `SALE`, branch = clinic and the
  given register, and **`sandboxSimulationAllowed: false`** (`:71-79`), so a `SIMULATED` device can
  never authorise real money. `authorizeDispatch` (`pos-device-picker.core.ts:109-144`) returns
  `SIMULATION_FORBIDDEN` for it (`:127-130`), `NOT_EXECUTABLE` for `PAIRED`/`REMEMBERED`
  (`:134-136`), and requires a fresh `CONNECTED` heartbeat (`:137-142`, helper
  `heartbeatAgeMs` `:66-71`).
- `refusalStatus` maps request errors to 400, role/identity/tenant/clinic to 403, shift/device
  state to 409 (`:88-103`).

## 3. Where a dispatch call site exists today

Exactly one runtime call chain exists:

1. **HTTP:** `POST /api/v1/ops-depth/pos/terminal-dispatch/authorize` — controller prefix
   `@Controller("ops-depth")` at `ops-depth.controller.ts:99`, route at `:162-168`; global prefix
   `api/v1` at `apps/api/src/main.ts:70`. Body type `TerminalDispatchBodyDto`
   (`ops-depth.controller.ts:44-55`): `dispatchId`, `clinicId`, optional `shiftId`, `cashierId`,
   `amountMinor`, `currency`, `deviceId`, `registerId`, client-supplied `deviceView`, optional
   `nowMs`.
2. **Service:** `OpsDepthTerminalDispatchService.authorize`
   (`ops-depth-terminal-dispatch.service.ts:40-89`): requires a tenant (`:41-42`), gates on
   `TERMINAL_DISPATCH_FLAG = "clinic.terminal_dispatch_guard_v1"` (`:11`, `:43`), loads the clinic
   scoped to the tenant (`:46-47`), the explicit or open shift (`:49-51`) and the clinic scope
   (`:52`), then makes the **only** call to `authorizeTerminalDispatch` (`:54-64`).
3. **Audit only:** writes `TERMINAL_DISPATCH_AUTHORISED` / `TERMINAL_DISPATCH_REFUSED` with
   metadata including `providerCalls: 0` (`:66-83`), returns the decision (`:85`) or throws the
   mapped refusal (`:86-88`). No database row for the attempt, no provider call, no token/lease
   that a gateway must present before charging.
4. **Wiring:** `OpsDepthTerminalDispatchService` registered in `ops-depth.module.ts:7,23,32`;
   injector at `ops-depth.controller.ts:109`; flag key at
   `feature-flags/feature-flag-keys.ts:368`; flag enforcement classifies it as a controller flag over
   `ops-depth.controller.ts` + `ops-depth-terminal-dispatch.service.ts`
   (`feature-flags/flag-enforcement.ts:188`).
5. **Tests:** `terminal-dispatch-guard.core.node.test.ts:28-88` (7 tests);
   `fin05-terminal-dispatch.integration.test.ts:84-151` (12 tests; flag OFF at `:84-88`,
   `providerCalls: 0` at `:90-96`, `SIMULATED` refused at `:142`, audit trail at `:145-151`).
   `terminal-retry-guard.node.test.ts:11-70` (7 tests).
6. **What does not exist:** grep across `apps/` and `packages/` finds no other importer or caller of
   either guard; `apps/api/prisma/schema.prisma` has no dispatch/attempt/terminal model
   (`dispatchId`, `TerminalAttempt`, terminal-dispatch grep = 0 rows/migrations). There is no
   outcome-report route, inquiry route, retry route, reconciliation job, web client or provider
   adapter that calls this endpoint.

**The real money-record paths do not call the terminal guards at all:**

- `POST /billing/payments` (`billing/billing.controller.ts:198-210`) → `BillingService.recordPayment`
  (`billing/billing.service.ts:119-176`) creates a `BillingPayment` + `BillingPaymentAllocation`
  rows. A `CARD` allocation is gated only by the `card_payments` feature flag in the controller
  (`billing.controller.ts:205-209`); no shift, role, terminal or attempt check.
- `POST /billing/split-payments` (`billing/split-payments.controller.ts:21-25`) →
  `SplitPaymentService.record` / `recordCore` (`billing/split-payment.service.ts:73-92`, `:103+`)
  creates one allocation per method, with `Idempotency-Key` replay on the payment row (`:73-96`),
  but again no terminal dispatch reference or shift guard.
- Deposit endpoints (`billing/patient-money.controller.ts:75-81` take/apply, `:95-112` mark-paid)
  likewise record a payment method; none of these paths talk to a terminal.

## 4. Concrete candidate wiring points

| # | Candidate | Where (Clinic files) | What to wire | Why / caveat |
|---|---|---|---|---|
| A | **Authorise boundary → durable attempt** (primary, required) | `ops-depth-terminal-dispatch.service.ts:40-89`; route `ops-depth.controller.ts:162-168` | After `authorizeTerminalDispatch` returns `ok`, insert an attempt row keyed `(tenantId, dispatchId)` in the same flow, and refuse a `dispatchId` that already exists for the tenant (explicit 409 code, zero provider calls). Return the same authorisation plus the stored reference/state. | Today authorise is stateless: it neither records the attempt nor rejects reuse of a reference. Without this the retry guard has nothing durable to consult later. |
| B | **Outcome report** (new method + route) | new method on `OpsDepthTerminalDispatchService` / `ops-depth.controller.ts` (same flag, e.g. `POST pos/terminal-dispatch/:dispatchId/outcome`) | The gateway/provider reports `TerminalAttemptOutcome` for the original reference. Load the attempt by tenant + reference, call `decideAfterTerminalAttempt({ dispatchId, outcome })`, persist the resulting state and audit the decision. | This is the first real call site of `terminal-retry-guard.core.ts`. A timeout/transport failure must be reported as `UNKNOWN`/`PENDING`, never optimistically `APPROVED`. |
| C | **Inquiry** (new method + route) | new method/route (same flag, e.g. `POST pos/terminal-dispatch/:dispatchId/inquire`) + a new terminal-provider adapter | Only for stored `PENDING`/`UNKNOWN`: call provider status **by the original reference**, map to `TerminalInquiryResult`, call `decideAfterTerminalInquiry({ dispatchId, outcome: storedOutcome }, result, { inquiryAuthoritative })`, persist `FINAL_APPROVED` / definitive-declined / still-unresolved, audit. | No inquiry capability exists today (see §6). Do not send a new charge before this returns a `NEW_ATTEMPT_ALLOWED` decision. |
| D | **Retry / new-attempt admission** | `OpsDepthTerminalDispatchService.authorize` (`:54-64`) + attempt store | Accept an explicit `retryOf` original reference. Admit only when the original stored state is `NEW_ATTEMPT_ALLOWED` and `retryReferenceIsFresh(original, newDispatchId)` is true; then run the normal `authorizeTerminalDispatch` on the new reference as a brand-new attempt. Reject replay of the original reference and any retry from `APPROVED`/`PENDING`/`UNKNOWN`. | `retryAllowed: true` is not authorisation and `retryReferenceIsFresh` is unused today; enforcement must be in the service because the pure core cannot see stored attempts. |
| E | **Money-record gate** (secondary, ledger consistency) | `billing/billing.service.ts:119-176`; `billing/split-payment.service.ts:103+`; `billing/billing.controller.ts:198-210` | Require a terminal attempt reference whose stored state is authorised/captured before accepting a `CARD` terminal allocation, and link the `BillingPaymentAllocation` to the attempt. | These paths record revenue but do not call a provider. If left unconnected, card payments can still be recorded while bypassing the guard; if wired carelessly, revenue is recorded twice or the attempt is not reconciled against the ledger. |
| F | **Shift closed between intent and dispatch** | `billing/cashier-shift.service.ts:108+` (`close`); attempt stores `shiftId` | Re-check the stored `shiftId` is still `OPEN` (same clinic/cashier/currency/device) at capture/outcome time, or invalidate/flag the attempt `REQUIRES_REVIEW` when the shift closed after authorisation. | Named explicitly in the S07 row and not covered by the current one-shot gate at `terminal-dispatch-guard.core.ts:63-69`. A closed shift after authorise must not silently reach a capture. |
| G | **Not a wiring point:** POS device fixtures | `ops-depth.controller.ts:273-279`; `ops-depth-launch-fixtures.service.ts:76-90` | None — evaluation/demo only. | It exercises the picker, not dispatch; `SIMULATED` remains forbidden for real money (`terminal-dispatch-guard.core.ts:76`). Never cite it as debit proof. |

## 5. What data a real call would need

| Data | Source today / required shape | Evidence |
|---|---|---|
| Authenticated principal + tenant | JWT user: `userId`, `tenantId`, `canHandleMoney`; `tenantId` required | service `:41-42`, `:59`; guard `:34` |
| Clinic + clinic scope | `clinic { id, tenantId }` from DB; `clinicScopeIds` from `fetchClinicScopeIds` | service `:46-47`, `:52`; guard `:35-37` |
| **Stable dispatch reference** | Non-empty `dispatchId`, supplied at authorise, trimmed and returned in the authorisation; must be persisted verbatim per tenant and reused for outcome/inquiry. `terminal-retry-guard` refuses blank/non-string (`:28`, `:36-37`, `:65-66`). There is no store or uniqueness check today. | guard `:52`, `:83`; retry guard `:28`, `:36-37`; service `:55`, `:67` |
| Shift | `GuardShift { id, status, clinicId, tenantId, openedBy, currency }` loaded from `CashierShift` (explicit `shiftId` or the clinic's OPEN shift) | service `:49-51`; guard `:26`, `:63-69` |
| Device snapshot | `DevicePickerView` + `deviceId`, `registerId`, `nowMs` — gateway's claim, no device registry; requires `PAYMENT_TERMINAL`, `SALE`, branch/register match, fresh `CONNECTED` heartbeat | service `:23-25`, `:63`; guard `:39`, `:71-79`; picker `:109-144` |
| Amount + currency | Safe positive integer `amountMinor`; 3-letter currency equal to the shift currency | guard `:54-56`, `:69` |
| Attempt outcome | One of `TerminalAttemptOutcome` from the gateway/provider for the original reference: `APPROVED`, `DECLINED`, `NO_EFFECT`, `CANCELLED_BEFORE_DISPATCH`, `PENDING`, `UNKNOWN`. Must distinguish "definitely declined / never sent" from "we did not hear back". | retry guard `:8-14`, `:38-51` |
| Inquiry answer | One of `TerminalInquiryResult` for the original reference from a provider status API, plus an explicit provider-level `inquiryAuthoritative` boolean (true only where `NOT_FOUND` guarantees no charge). | retry guard `:16`, `:74-88` |
| Fresh retry reference | A new, non-empty `dispatchId` distinct from the original, checked with `retryReferenceIsFresh`, then separately authorised by `authorizeTerminalDispatch`. Never reuse the original reference for a second debit. | retry guard `:30-34`, `:91-96` |
| Durable attempt state | Attempt row: `tenantId`, `dispatchId` (unique per tenant), `clinicId`, `shiftId`, `cashierId`, `deviceId`, `registerId`, `amountMinor`, `currency`, stored outcome/state, optional `providerRef` / `paymentId`, `inquiryAuthoritative`, timestamps. Lock/unique constraint for concurrent outcome/inquiry/retry. **Does not exist in `schema.prisma` today.** | schema grep = no rows; retry guard is stateless (`:1-6`) |
| Audit record | Existing pattern: action, actor, clinic, `dispatchId`, shift/cashier/device/amount/currency, `providerCalls` count, decision code/stage — no card data, no PHI | service `:66-83`; `audit.service.ts:254-272` |
| Provider configuration | Terminal provider identity (merchant/terminal id), sandbox endpoint, credentials, authoritative-inquiry setting — none exists in the product today | see §6 |

Never collect, log or pass PAN/CVV through the API: the retry core says "no card data" (`:5`),
existing payment code forbids PAN/CVV keys (`billing-platform/kiorly-payment-no-pan.ts:1-13`) and
the Paymob gateway states tokenization/charges never accept PAN/CVV on Kiorly APIs
(`payment-gateways/paymob.gateway.ts:25`), and the authoritative card entry must remain on the
provider's side.

## 6. Risks and blockers

1. **No terminal sandbox provider exists (main blocker).** Provider modes cover
   `"email" | "whatsapp" | "sms" | "push" | "psp" | "maps" | "turn"` — there is no
   terminal/POS kind (`apps/api/src/common/provider-mode.ts:12`). The only payment gateway interface
   is online/card-not-present: `createPaymentLink`, `createCardSession`, `tokenizeFromWebhook`,
   `chargeToken` (takes `tokenRef`, `invoiceId`, `idempotencyKey`), `verifyWebhookSignature`,
   `parseWebhook`, `refund` (`billing-platform/payment-gateways/payment-gateway.interface.ts:82-92`;
   request shapes `:23-29`); the registry only wires Paymob/Fawry/InstaPay/bank/kiorly_pay
   (`payment-gateway.registry.ts:22-31`). There is **no in-person terminal charge and no
   status/inquiry-by-reference method**. Therefore "verify one debit with sandbox provider" cannot
   be executed yet; it needs a sandbox terminal provider (or an explicitly accepted fake adapter for
   contract/fault-injection tests, which is not the same as sandbox-provider proof).
2. **`SIMULATED` hardware cannot stand in.** `authorizeTerminalDispatch` hard-codes
   `sandboxSimulationAllowed: false` (`terminal-dispatch-guard.core.ts:76`), the picker returns
   `SIMULATION_FORBIDDEN` (`pos-device-picker.core.ts:127-130`), and the integration test asserts it
   (`fin05-terminal-dispatch.integration.test.ts:142`). The POS fixture endpoint
   (`ops-depth.controller.ts:273-279`) only evaluates picker states. No real terminal or hardware
   proof exists (`_docs/v5-closure/CLINIC_REGISTER.md:8` "no real terminal or hardware (UNVERIFIED)").
3. **No durable attempt store; audit is not a state machine.** The retry core is pure and the
   service writes only `auditLog` events (`ops-depth-terminal-dispatch.service.ts:66-83`). No model
   exists for a dispatch attempt or its state, so two concurrent callers can both obtain a decision;
   nothing prevents a second authorisation on the same reference. Persistence + unique key +
   conditional transitions are prerequisites for enforcement.
4. **Client-supplied reference and device view.** `dispatchId`, `deviceView`, `deviceId`,
   `registerId` and `nowMs` all come from the request body (`ops-depth.controller.ts:44-55`;
   service `:63`), and device state is explicitly "the gateway's claim" (`service :23`, `:29-31`).
   A buggy or malicious gateway/client can replay or vary `dispatchId`; today there is no duplicate
   check. The trusted source for device health would be a device registry/gateway heartbeat feed,
   which does not exist.
5. **Shift can close between intent and dispatch.** The guard checks the shift only at authorise
   time (`terminal-dispatch-guard.core.ts:63-69`); `CashierShiftService.close`
   (`billing/cashier-shift.service.ts:108+`) can then close it before any capture because the
   authorisation is not consumed at capture. The S07 row names this scenario; a capture-time
   revalidation is required.
6. **Flag and flag-enforcement bookkeeping.** `clinic.terminal_dispatch_guard_v1` is OFF
   (`feature-flag-keys.ts:368`; denied at service `:43`) and its enforcement entry lists only
   `ops-depth.controller.ts` and `ops-depth-terminal-dispatch.service.ts`
   (`flag-enforcement.ts:188`). New routes/services must be added to the flag coverage and registry
   tests (e.g. `ff01-registry.node.test.ts`), or the flag gate will not protect them.
7. **No inquiry/reconciliation loop.** A timed-out charge (stored `UNKNOWN`) would stay unresolved
   forever unless something calls the provider status API. The policy requires re-querying until a
   definitive/authoritative answer (`terminal-retry-guard.core.ts:79-85`); a scheduler or webhook
   handler is needed. There is also no way to make inquiry authoritative per provider yet.
8. **Ledger can diverge from attempts.** Card payments can be recorded through `recordPayment`
   and split payments without any dispatch reference (§3); an approved terminal attempt must map
   to exactly one `BillingPaymentAllocation`/revenue record, and a retry allowed after
   `DECLINED`/`NO_EFFECT` must not duplicate revenue or a ledger movement.
9. **No UI or gateway client.** Nothing calls the authorise endpoint today; a real dispatch path
   also needs the terminal gateway/UI client to carry the authorisation reference and report the
   outcome.

## 7. Minimal wiring proposal

The smallest slice that turns the pure retry guard into a real runtime decision, without needing
hardware first; the sandbox provider follows as a separate step.

### Phase A — durable attempt ledger + outcome report (no provider required)

1. **Add a `TerminalDispatchAttempt` Prisma model + migration** (new table only; no change to
   existing payment tables): `tenantId`, `dispatchId`, `clinicId`, `shiftId`, `cashierId`,
   `deviceId`, `registerId`, `amountMinor`, `currency`, `state` (e.g.
   `AUTHORISED`/`PENDING`/`APPROVED`/`DECLINED`/`NO_EFFECT`/`CANCELLED_BEFORE_DISPATCH`/`UNKNOWN`/
   `REQUIRES_REVIEW`), optional `providerRef`, `paymentId`, `retryOf`, `inquiryAuthoritative`,
   `createdAt`/`updatedAt`. `@@unique([tenantId, dispatchId])`; index by tenant/clinic/state; no
   card data.
2. **Make `authorize` create the attempt atomically.** Keep `authorizeTerminalDispatch` as the
   first gate (`ops-depth-terminal-dispatch.service.ts:54-64`); on `ok`, insert the attempt with
   the reference before returning. A duplicate reference hits the unique key → explicit 409 (e.g.
   `DISPATCH_REFERENCE_ALREADY_USED`), zero provider calls. On refusal, persist nothing except the
   existing audit event. Keep the flag gate and response shape.
3. **Add `POST pos/terminal-dispatch/:dispatchId/outcome`** (same controller/service, same flag):
   body `{ outcome: TerminalAttemptOutcome }`. Load the attempt by tenant + reference; call
   `decideAfterTerminalAttempt({ dispatchId, outcome })`; persist the mapped state only when the
   transition is allowed (never move `FINAL_APPROVED` back to retry-able); audit
   `TERMINAL_DISPATCH_OUTCOME_RECORDED` with the action/code/reference and provider-call count;
   return `{ action, code, reference, retryAllowed }`. This endpoint is the first production caller
   of the retry guard.
4. **Enforce retry admission on `authorize`.** Add optional `retryOf` to the body. When present:
   load the original attempt for the tenant; require its persisted state is `NEW_ATTEMPT_ALLOWED`
   (from a definitive outcome or an inquiry), require `retryReferenceIsFresh(original, new)` and the
   usual `authorizeTerminalDispatch` on the new reference, then create a **new** attempt row with
   `retryOf = original`. Reject replay of the original reference and any retry from
   `APPROVED`/`PENDING`/`UNKNOWN`. Add a read route (`GET pos/terminal-dispatch/:dispatchId`) if
   the gateway/UI needs to display the state.

### Phase B — inquiry adapter (same flag)

5. **Define a small terminal-provider port**, e.g.
   `TerminalProvider { inquire(reference: string): Promise<TerminalInquiryResult> }` (and, when
   the provider arrives, `charge(attempt): Promise<...>`). Ship an in-memory fake for tests
   (configurable `inquiryAuthoritative`) and an HTTP adapter only when a sandbox terminal provider
   exists. Do **not** force this into the existing `PaymentGateway` interface — that contract is
   hosted-checkout/token charging, not in-person terminal status by reference.
6. **Add `POST pos/terminal-dispatch/:dispatchId/inquire`**: allowed only for stored
   `PENDING`/`UNKNOWN`; call `provider.inquire(originalReference)`; map the answer to
   `TerminalInquiryResult`; call
   `decideAfterTerminalInquiry({ dispatchId: original, outcome: storedOutcome }, result, { inquiryAuthoritative })`;
   persist `FINAL_APPROVED` on `APPROVED`, definitive `DECLINED` on `DECLINED`, and keep
   `PENDING`/`UNKNOWN` on `INCONCLUSIVE` / non-authoritative `NOT_FOUND` (`:79-85`); audit every
   decision. Only a persisted `NEW_ATTEMPT_ALLOWED` unlocks step 4.
7. **Reconciliation:** a scheduled idempotent job queries `PENDING`/`UNKNOWN` attempts through the
   same inquiry path until resolved; every state transition is conditional on the current state so
   concurrent reports/inquiries cannot both permit a retry.

### Phase C — sandbox terminal provider, capture revalidation, ledger link

8. When a sandbox terminal provider is available: wire authorise → provider charge using the stable
   `dispatchId` as the provider idempotency key; map success/decline/timeout to an outcome report
   (timeout = `UNKNOWN`, never optimistic approval); inquire by the original reference; re-check the
   stored shift is still `OPEN` at capture (step F) and otherwise mark `REQUIRES_REVIEW`; record
   one `BillingPaymentAllocation` linked to the attempt idempotently. Only then can S07 claim a
   sandbox-provider debit proof.

### Expected state machine after wiring

```
NEW (authorize)
  └─ AUTHORISED/PENDING ──outcome report──┬─ APPROVED ──────────────────────────► FINAL (no retry)
                                          ├─ DECLINED / NO_EFFECT / CANCELLED ──► NEW_ATTEMPT_ALLOWED
                                          │        └─ authorize(retryOf=orig, fresh dispatchId) → NEW attempt
                                          └─ PENDING / UNKNOWN ──inquire(original ref)──┬─ APPROVED ─► FINAL
                                                                                        ├─ DECLINED ─► NEW_ATTEMPT_ALLOWED
                                                                                        ├─ NOT_FOUND (authoritative) ─► NEW_ATTEMPT_ALLOWED
                                                                                        └─ INCONCLUSIVE / NOT_FOUND (not auth.) ─► stays PENDING/UNKNOWN
Reusing the original dispatchId for a new attempt is always rejected.
```

## 8. Tests to add when this is implemented (not part of this review)

1. **`terminal-retry-guard.wiring.node.test.ts`** (pure orchestration with in-memory attempt store
   and fake terminal provider):
   - PENDING/UNKNOWN attempt: a retry `authorize` with a new reference is rejected; same reference
     replay is rejected; inquiry is only issued with the original reference.
   - Inquiry `APPROVED` → no second attempt admitted, provider charge count stays 1.
   - Inquiry `DECLINED` or authoritative `NOT_FOUND` → a fresh reference is admitted, original
     reference is not; new attempt gets its own row.
   - Inquiry `INCONCLUSIVE` / non-authoritative `NOT_FOUND` → still no retry; inquiry can be
     repeated.
   - `DECLINED`/`NO_EFFECT`/`CANCELLED_BEFORE_DISPATCH` → retry allowed only with fresh reference
     (`retryReferenceIsFresh` true) and a passing dispatch authorisation.
   - `APPROVED` is final; a later inquiry (e.g. `APPROVED`) cannot reopen it; blank reference →
     `REQUIRES_REVIEW`.
   - Concurrent outcome/inquiry/retry calls admit exactly one new attempt; double outcome report
     does not double-count.
   - Blank/whitespace reference and `retryOf` pointing at another tenant's attempt are refused.
2. **`terminal-retry-wiring.integration.test.ts`** (Postgres, same seeded pattern as
   `fin05-terminal-dispatch.integration.test.ts`):
   - flag OFF: new endpoints 403 `FEATURE_DISABLED` with zero provider calls;
   - duplicate `dispatchId` → 409, a fresh reference is accepted after a definitive outcome/inquiry;
   - persisted state and audit events for AUTHORISED / OUTCOME / INQUIRY / RETRY_REFUSED /
     NEW_ATTEMPT with the original reference;
   - cross-tenant attempt/reference is indistinguishable from not found;
   - shift closed between authorise and outcome is detected (attempt flagged `REQUIRES_REVIEW`, no
     capture admitted).
3. **Fake/sandbox provider contract + fault injection:**
   - timeout after charge → `UNKNOWN` → inquiry `APPROVED` → exactly one debit, no second charge;
   - timeout → inquiry `DECLINED` → exactly one further charge on a fresh reference;
   - `NOT_FOUND` with `inquiryAuthoritative=false` never triggers a charge; with `true` it does
     only after the decision is persisted;
   - assert the provider charge call count is exactly 1 for the single-debit scenarios and the
     request carries the stable original reference for inquiry.
4. **Flag bookkeeping:** extend the flag registry/enforcement tests for any new flag-covered
   file/route, and keep the existing suites green: retry core 7, dispatch core 7, fin05 integration
   12 (`terminal-retry-guard.node.test.ts`, `terminal-dispatch-guard.core.node.test.ts`,
   `fin05-terminal-dispatch.integration.test.ts`).

## 9. Review verification and change scope

- New file only: `_docs/v6-acceptance/S07_RETRY_GUARD_WIRING_REVIEW_2026-12-16.md`.
- No Clinic file, API code, schema, flag registry, register row or test was changed; the Clinic
  checkout was read at `cff15cd8` only.
- `node --test platform/test/v6-acceptance-manifest-integrity.test.ts` passes on this branch.
- S07 stays `FIXTURE_TESTED (pure guard; no gateway/provider runtime yet)` until a real
  dispatch/gateway path calls the retry guard and one debit is proven with a sandbox provider.
