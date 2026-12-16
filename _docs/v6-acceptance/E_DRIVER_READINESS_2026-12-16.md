# E01 / E02 / E17 / E20 — driver readiness review (16 December 2026)

**This is a readiness review only.** No hosted service was called, no secret was read, no product
test was edited, and no journey status changed. E01, E02, E17 and E20 stay `NOT_STARTED`, and S08
stays `BLOCKED`, exactly as recorded in
[CLOSURE_REGISTER_V6.md](./CLOSURE_REGISTER_V6.md) (S08 line 160; E01 line 172; E02 line 173; E17
line 188; E20 line 191). The V6 rule applies: a readiness check or component/direct-POST test never
closes a hosted business journey.

Sources inspected, read-only:

- this worktree at `ae512f30` (branch `swarm/e-driver-readiness`): `_docs/v5-closure/`,
  `_docs/enterprise-product-completion/`, `e2e/kx-test/`, `e2e/test/`, `e2e/src/`,
  `e2e/security-tools/`, `platform/test/`, `platform/traceability/`;
- the Clinic checkout `/Users/shall/Documents/Peraonal/Work/kx-depth/v6-clinic-entitlement-limits`
  at tip `cff15cd8` (paths below prefixed `kiorly-clinic:`), scanned only — not modified, no test
  run.

Verification for this document: `node --test platform/test/v6-acceptance-manifest-integrity.test.ts`
→ 6 tests, 6 pass, 0 fail (run in this worktree).

## 0. Summary

| ID | Register status | Closest evidence that exists | Where it really stops |
|---|---|---|---|
| E01 | NOT_STARTED | Hosted patient session + API booking in `e2e/kx-test/tests/03-patient-web.spec.ts:44` (direct POST, skipped while EG gate closed); local Clinic browser reception list in `kiorly-clinic:apps/web/e2e/qa01-golden-flow.spec.ts:83` (localhost only, staff-API booking); local real-Postgres hold→confirm→list in `kx04` and barrier race in `p0` | No isolated bookable synthetic market; no hosted reception browser session; no patient **UI** booking; no hosted cross-product link/outbox/reception-reload assertion; no hosted negative/tenant-isolation check; direct POST is not the browser driver |
| E02 | NOT_STARTED | Clinic `PATCH /appointments/:id` reschedule guard + real-Postgres `k1-clinic-day.integration.test.ts:77` / `e13`; patient-side marketplace reschedule `kx06-cancellation-policy.integration.test.ts:271` emits `RESCHEDULED` | No hosted linked booking; no hosted reception reschedule UI; **no notification consumer/template found for `RESCHEDULED`** and the L2 "patient notify" record is only the outbox envelope test; no exactly-one notification assertion; no stale-edit conflict+no-second-notification proof; old-slot release not asserted hosted |
| E17 | NOT_STARTED | Real barrier (explicit gate) in `kiorly-clinic:apps/api/src/marketplace/p0-concurrent-booking.integration.test.ts:32` (N=12, real Postgres, local); waitlist claim `fs03-waitlist-autofill.integration.test.ts:237` (`Promise.all`, same offer twice, no gate) | No hosted barrier harness at all; waitlist race is not two distinct acceptors with an expiring offer and is not barrier-synchronized; p0 calls services directly, not hosted HTTP; hosted flags (`clinic.waitlist_autofill`, `whatsapp_reminders`) and fixtures unprovisioned; no hosted recovery or single-claim evidence |
| E20 | NOT_STARTED | Pure core `daily-close.core.ts` + 14 node tests; real-Postgres service test `t22-daily-close-guard.integration.test.ts:118` (export mismatch, idempotent close, reopen reason/audit); per-currency fix `MONEY.md` (FIXTURE_TESTED) | No hosted close driver; **no Clinic web "Daily close / review / reopen" UI in this checkout**; no discrepancy-review state (only export mismatch / ledger `problems` blocking close); wallet/refund/discrepancy not exercised at service or HTTP level; finance role + `clinic.ops_depth_v4` flag not provisioned on a synthetic tenant; no private-DB read path from the hosted harness; deployed TEST revision unverified |

## 1. Shared driver landscape (what can be reused, and what is missing for all four)

### 1.1 Workspace `e2e/kx-test` — the only allowed-host browser harness

- Playwright suite that runs against the DEPLOYED kx-test hosts using HTTP and a real browser
  (`e2e/kx-test/README.md:1-3`). Hosts come from the URL registry via `e2e/kx-test/lib/hosts.ts`
  (`ENV_ID` default `test`, `URLS` per service, per-service override `KX_E2E_URL_<SERVICE>`); the
  suite already refuses foreign hosts in a browser assertion (`e2e/kx-test/tests/03-patient-web.spec.ts:85-90`).
- Config: `e2e/kx-test/playwright.config.ts` — chromium, `workers: 1` (serial because one-time codes
  and TOTP are single-use), 120 s timeout, no localhost host guard; it is designed for deployed hosts.
- Sessions: `e2e/kx-test/lib/session.ts:20-35` lists the personas (`patient`, `ops`, pharmacy/lab…).
  `signInAndSave` (`:64`) drives the REAL Passport hosted pages; `openAs` (`:99`) restores a saved
  context; `liveToken` (`:125`) reads the live OIDC access token. Phone OTPs are read from the
  Passport container log through SSM (`e2e/kx-test/lib/aws.ts:30-46`); the secret bag comes from
  Secrets Manager `/kx/test/e2e` (`lib/aws.ts:49-53`). Passport limits: 5 codes/phone/hour and
  20 codes/client IP/hour; a cold run costs ~9 codes (`e2e/kx-test/README.md:42`).
- Patient hosted coverage that is closest to E01: `e2e/kx-test/tests/03-patient-web.spec.ts:44-70`.
  It signs in the demo patient, searches providers through the public API, then creates the booking
  with **direct API POSTs** `/api/v1/bookings` (`:62`) and `/confirm` (`:64`), checks My appointments
  (`:67`), and cancels (`:69`). It is skipped while the Egypt gate is closed (`:45`) and performs no
  Marketplace UI search→provider→slot→book interaction.
- Clinic hosted coverage: `e2e/kx-test/tests/07-clinic-wiring.spec.ts:130-160` signs in the
  throwaway `[TEST] KX E2E Clinic` owner via **API** password login (`:137`, password from
  `CLINIC_E2E_OWNER_PASSWORD`, `:131`) and verifies org/provider sync; the spec header states no
  organisation, patient, hold or booking is created (`:11`). `e2e/kx-test/tests/27-clinic-erx.spec.ts:36-62`
  also logs in owner/doctor via API only (browser used only for the public `/rx/<token>` page).
- Clinic browser login exists only as a manual ui-review helper: `e2e/kx-test/ui-review/clinic-login.mjs`
  drives the real Clinic login page for the throwaway owner and saves `.auth/clinicOwner.json`.
  It is not under `tests/`, not in Playwright projects, and is not a test or evidence.
- README known gap: patient booking still needs the human `market.eg.live` gate and the throwaway
  organisation; "both stay `fixme`" (`e2e/kx-test/README.md:79-81`). The hosted suite has no
  `J01_STRICT` skip→failure semantics.
- Cross-tenant/authorization hosted probes are API-level only (`e2e/kx-test/tests/24-authorization-isolation.spec.ts:48-58`).

**Bottom line:** `e2e/kx-test` is the natural "allowed-host browser" home for E01/E02 (and the
browser half of E17/E20), but today it has patient-session API booking and API-only Clinic staff
auth; it lacks Clinic staff **browser** sessions (reception/finance), per-run synthetic market
fixtures, the actual Marketplace/Clinic UI journeys, notification sink assertions and a hosted
barrier.

### 1.2 Clinic `scripts/j01/*` — API orchestrator, not a browser driver

- `kiorly-clinic:scripts/j01/lib.sh:10-14` evidence rules: PASS/FAIL/SKIPPED/BLOCKED; BLOCKED is
  never PASS; `J01_STRICT=1` fails the gate on SKIPPED/BLOCKED (`:82-88`). `step_skip` is now an
  alias that records BLOCKED, never SKIPPED (`:70-74`). Reports are per-run `steps.jsonl` under
  `$TMPDIR/$J01_CORRELATION_ID` (`:33-59`); the V5 static copies are in `_docs/v5-closure/evidence/`.
  Synthetic-target guard refuses non-TEST/local hosts and `*drahmedshall*` (`:91-106`).
- `kiorly-clinic:scripts/j01/journey.sh`: J01.07 writes an appointment with `POST /api/v1/appointments`
  as a staff-API analogue (`:295-325`, explicitly "no externalReference: not a real marketplace
  booking"); J01.08 reads the list (`:328-339`); **J01.09 reception browser is `step_skip` → BLOCKED**
  with the reason "apps/web Playwright specs refuse non-localhost hosts and use demo-seed logins;
  no TEST browser driver" (`:342-345`).
- `kiorly-clinic:scripts/j01/e01-e20-matrix.sh`: E01 is only `availability/decision` probes — public
  EG closed probe (`:23-28`) plus a `bookingOpen=true` decision probe on
  `J01_E01_SYNTHETIC_MARKET` (`:30-37`, else BLOCKED); E02/E17/E20 get local L2 `try_l2` runs
  (`:63,:65,:71`) and E02/E17 `.hosted` are explicitly BLOCKED (`:73-75`).
  The recorded V5 run shows this exactly: `_docs/v5-closure/evidence/e01-e20-matrix.steps.jsonl`
  E01 BLOCKED, E01.public-closed PASS, E02 PASS = "Reschedule + patient notify L2 (L2 fixture, 5
  tests; not hosted proof)", E17 PASS = "Concurrent slot / optimistic concurrency L2 … not hosted
  proof", E20 PASS = "Daily close L2 … not hosted proof", E02.hosted/E17.hosted BLOCKED.
- `_docs/v5-closure/JOURNEY_MATRIX.md:86-111` is the readable summary: E01 BLOCKED (no isolated
  synthetic market, `:90`), E02 PASS L2 / hosted BLOCKED (`:91`), E17 PASS L2 / hosted BLOCKED
  (`:106`), E20 PASS L2 with no hosted counterpart (`:109`); line 111 repeats that `.hosted` rows are BLOCKED on
  a credentialed driver. J01.09 (`:34`) and J01.17 (`:42`) are FIXTURE_TESTED, hosted BLOCKED;
  line 49 lists the missing prerequisites (no synthetic owner password, no Passport token, no
  isolated bookable market, no allowed-host browser driver).
- `_docs/v5-closure/SUMMARY.md:6` and `SKIP_AUDIT.md:24-26`: no J01/E journey is DEPLOYED_TEST
  except anonymous probes; the Clinic local-dev Playwright suite "refuse[s] non-localhost hosts and
  use[s] demo-seed logins"; making them real "needs the synthetic bookable tenant, owner password,
  and an allowed-host browser driver".
- `kiorly-clinic:scripts/j01-aws-test-plan.sh:17,90-105`: `playwright-local` is localhost-only and
  labelled LOCAL, never AWS TEST evidence; `kiorly-clinic:scripts/j01/journey.sh:7-8` documents
  `J01_STRICT=1`. `_docs/enterprise-product-completion/23_J01_CONNECTED_JOURNEY.md:96,107` records
  J01.09 SKIPPED on TEST because "web Playwright refuses non-localhost".

### 1.3 Clinic local web Playwright — disallowed against hosted by its own guard

- `kiorly-clinic:apps/web/playwright.config.ts:5-11` throws unless the hostname is
  `localhost`/`127.0.0.1`/`[::1]`; `apps/web/e2e/helpers.ts:15-23` logs in with demo-seed
  `demo` passwords. The guard is deliberate: the deployed checks "live in the post-deploy smoke
  (`SMOKE_LOGIN_*` secrets) and e2e/kx-test of the workspace" (same file comments).
- Therefore `qa01-golden-flow.spec.ts` (J01 reception), `fs03-waitlist-autofill.spec.ts` and every
  other `apps/web/e2e/*.spec.ts` are **local-only** and cannot be pointed at `clinics.test.kiorly.com`
  without changing that product guard. The allowed-host browser work belongs in `e2e/kx-test`.

### 1.4 Workspace private-stack and ad-hoc drivers — not hosted

- `e2e/test/03-booking-golden.e2e.ts:6-100` (local private stack; hold→confirm; race uses
  `Promise.all` at `:76-95`), `e2e/test/12-waitlist.e2e.ts:54-91` (local private stack; sequential
  accept, replay 409 at `:91`), `e2e/src/slots.ts:1-24` (deterministic slot helpers) — all require
  a local stack and its DBs/HMAC secrets; never kx-test.
- `e2e/security-tools/races.ts:1-30` is an ad-hoc dev script (12 parallel holds via `Promise.all`,
  then confirms/cancels; console output only, no assertions, no barrier gate, local/dev stack only).

### 1.5 What S08 already says is missing

`CLOSURE_REGISTER_V6.md:160` — "Existing J01 evidence counts readiness/direct POST as pass";
required "real drivers, strict mode `J01_STRICT=1`"; next action "build allowed-host harness".
The four E rows' blocking dependencies: E01 synthetic bookable tenant + SMOKE_LOGIN/CLINIC_E2E
secrets + allowed-host browser driver; E02 linked synthetic booking from E01-style setup;
E17 synchronized barrier harness (not sequential clicks); E20 per-currency money fix and V5 close
evidence.

---

## 2. E01 — Patient books via Marketplace; reception sees the same booking after reload

Manifest definition: `CANONICAL_ACCEPTANCE_MANIFEST_V6.json:31` (`cases` E01). Register row:
`CLOSURE_REGISTER_V6.md:172`. Target proof level: `DEPLOYED_TEST`; current: `NOT_STARTED`.

### 2.1 Required steps (from the manifest entry / row)

1. Setup: isolated bookable synthetic market, Clinic organisation, practitioner and published slot;
   public Egypt stays `PRELAUNCH` with `bookingOpen=false`.
2. Actor/entry: patient browser through Marketplace search → provider → slot → book; then reception
   list after reload.
3. Producer/consumer: Marketplace `BookingIntent` → Clinic appointment feed + reception list.
4. Expected durable effects: one Clinic Appointment linked to the `BookingIntent`; slot hold
   consumed or released exactly once; outbox event delivered once; reception sees the same linked
   booking after reload.
5. Negative: a second concurrent booking of the same slot is denied; an unrelated tenant cannot see
   the booking.
6. Cleanup: delete synthetic tenant/org/booking records by run ID. Evidence must be per-run.

### 2.2 Existing closest test/driver (file:line)

| Layer | Existing | What it actually proves / does not |
|---|---|---|
| Hosted patient session, booking | `e2e/kx-test/tests/03-patient-web.spec.ts:44-70` | Signs in the demo patient through Passport; but books via **direct API POST** `/api/v1/bookings` (`:62`) and `/confirm` (`:64`), skipped while the public EG gate is closed (`:45`); cancels at `:69`. Not a UI journey; no reception; no linked-id assertion. |
| Hosted throwaway org | `e2e/kx-test/tests/07-clinic-wiring.spec.ts:130-160` | API password login of the `[TEST] KX E2E` owner, org/provider LIVE check; header `:11` says no booking/hold/patient is created. |
| Hosted allowed-host check | `e2e/kx-test/tests/03-patient-web.spec.ts:85-90` | Browser only calls registry hosts (patient web/API/Passport). |
| Hosted matrix probe | `kiorly-clinic:scripts/j01/e01-e20-matrix.sh:23-37`; `_docs/v5-closure/evidence/e01-e20-matrix.steps.jsonl` first 2 rows | Only anonymous decision probes: public EG closed PASS, E01 BLOCKED (`J01_E01_SYNTHETIC_MARKET` unset). A decision probe is not a booking. |
| Local Clinic browser reception + reload | `kiorly-clinic:apps/web/e2e/qa01-golden-flow.spec.ts:83-136` (`bookAppointmentViaApi` + `page.reload` at `:113`; helper `golden-flow-helpers.ts:75,129,303`) | Localhost only. Books through staff API `POST /appointments` with `bookingSource: KIOREX_MARKETPLACE` (`helpers:129`), not via the marketplace patient browser; no cross-product `BookingIntent`. |
| Local real-Postgres read model | `kiorly-clinic:apps/api/src/marketplace/kx04-marketplace-booking.integration.test.ts:264-360` and `:361-408` | Hold→confirm→`AppointmentsService.list` twice ("reload-equivalent"); asserts externalReference == idempotency key, status CONFIRMED, capacity drops. Fixture-level; service-level not HTTP, not browser, not hosted. |
| Local concurrency (real Postgres) | `kiorly-clinic:apps/api/src/marketplace/p0-concurrent-booking.integration.test.ts:32-48` (`raceAll` gate), `:104-160` | N=12 barrier-raced holds/bookings/confirms; one winner, losers `SLOT_TAKEN`, no orphan holds. Local Postgres, services constructed directly. |
| Local hosted-adjacent race | `e2e/test/03-booking-golden.e2e.ts:6-100`; `e2e/security-tools/races.ts` | Local private stack / dev script; `Promise.all`, not a barrier gate. |

### 2.3 What is missing exactly

1. **Isolated bookable synthetic market/tenant/fixture.** Public EG must stay closed; E01 needs a
   scoped synthetic market/provider/published slot (the throwaway Clinic org exists in kx-test
   wiring, but the patient booking test still skips on the gate and README:79-81 says booking stays
   `fixme`). `J01_E01_SYNTHETIC_MARKET` is unset in the recorded run. No per-run synthetic
   patient/slot/run-ID fixture exists.
2. **Reception browser session on hosted Clinic.** `e2e/kx-test/lib/session.ts` has no Clinic
   staff persona and no Clinic web sign-in helper; hosted Clinic tests use API password login only.
   `ui-review/clinic-login.mjs` is an ad-hoc script, not a test. Need a separate synthetic
   reception session (a second browser context, never the patient's storage state) bound to the
   throwaway/synthetic org.
3. **Patient books through the Marketplace UI.** No hosted test clicks search → provider → slot →
   book; `03-patient-web` uses direct POSTs, and the Clinic local browser spec uses the staff API
   to seed. Direct-POST substitution is exactly what S08 calls out and is not acceptable as the
   journey action.
4. **Linked durable effects asserted hosted.** No hosted assertion that the Clinic appointment is
   linked to the `BookingIntent` (externalReference), that the slot hold is consumed/released
   exactly once, that the outbox event is delivered once, or that the reception list shows the same
   linked booking after a hard reload. Local Postgres tests cover pieces on fixtures only.
5. **Negative hosted checks.** Second concurrent booking denied (hosted 409/SLOT_TAKEN with
   recovery) and unrelated tenant cannot see the booking (Clinic tenant isolation) have no hosted
   driver; local kx04/p0 only.
6. **Cleanup by run ID and immutable per-run evidence** for the new driver; current E01 evidence is
   an anonymous probe row in a static V5 copy, not a per-run record.
7. **Strict mode.** The kx-test suite has no `J01_STRICT=1` semantics; its booking test skips
   (`:45`) instead of failing/incomplete.

### 2.4 Suggested harness approach

- Add a new app-level spec set under `e2e/kx-test/tests/` (not part of this task), reusing
  `lib/hosts.ts`, `playwright.config.ts`, `lib/aws.ts`, `lib/session.ts`. New helpers: a Clinic
  staff session (`ensureClinicSession`/`openAsClinic`) that signs the synthetic reception user in
  through the real Clinic login page (the flow in `ui-review/clinic-login.mjs`) and stores a
  separate storage state; a per-run fixture layer that creates/records the synthetic market,
  provider, published slot, patient and run ID via the documented synthetic TEST admin path only.
- Patient: one browser context, drive the Marketplace search → provider → slot → book flow through
  the patient UI; record only the observed network/booking IDs for assertions (do not POST instead
  of clicking). Reception: a **separate** browser context signing in as the synthetic reception
  user, open `/appointments`, find the row (MRN/tag/booking reference), hard reload, assert the
  same linked booking and `KIOREX_MARKETPLACE` source. Capture the real response bodies and
  optionally take read-only DB/ledger/outbox checks through the approved host path.
- Assert: one Clinic Appointment linked to the BookingIntent; hold consumed or released exactly
  once; outbox delivered once; reception sees the same linked booking after reload. Assert public
  EG remains `PRELAUNCH`/`bookingOpen=false` throughout. Negative: second concurrent booking
  refused with recovery (reuse the E17 barrier pattern); a separate synthetic tenant's reception
  session cannot see the booking.
- Enforce strict mode for the new driver: a skipped/setup-missing step records BLOCKED and exits
  non-zero under `J01_STRICT=1`; no readiness/direct-POST row can be labelled PASS. Write an
  immutable per-run directory (`evidence/<journey>/<run-id>/…` incl. steps JSONL, request IDs, IDs,
  trace/screenshots) and delete synthetic rows by run ID in `finally`.

---

## 3. E02 — Clinic reschedule; one notification; old slot released; stale conflict

Manifest definition: `CANONICAL_ACCEPTANCE_MANIFEST_V6.json:56` (E02). Register row:
`CLOSURE_REGISTER_V6.md:173`. Target: `DEPLOYED_TEST`; current: `NOT_STARTED`.

### 3.1 Required steps

1. Setup: existing linked booking (from E01-style setup) and a notification sink.
2. Actors/entry: Receptionist in the Clinic reception reschedule flow; patient view.
3. Producer/consumer: Clinic Appointment reschedule → Marketplace booking projection +
   notification sink.
4. Expected durable effects: new time delivered once; old slot released; stale edit conflict
   recorded.
5. Negative: a stale edit is refused and produces no second notification.
6. Driver: hosted reschedule and reload. Cleanup: delete synthetic booking and notification rows by
   run ID.

### 3.2 Existing closest test/driver

| Layer | Existing | What it actually proves / does not |
|---|---|---|
| Clinic reschedule API + UI | `kiorly-clinic:apps/api/src/appointments/appointments.controller.ts:160` (`PATCH :id`); UI `kiorly-clinic:apps/web/src/features/appointments/appointment-detail-page.tsx:137-138,268-271,337-410,931`; guard `appointments.service.ts:508-512,1192-1200` (advisory lock + overlap → 409 `SLOT_CONFLICT`); emit `:1247-1255`; `messaging/appointment-outbox.service.ts:132-148` | The code path exists and emits `RESCHEDULED` only when `startsAt` changes. Guard-on/off unit `reschedule-guard-env.node.test.ts:5-22` is only the env switch. No browser spec for the staff reschedule flow (`apps/web/e2e` has no reschedule spec; `appointment-reschedule-page.tsx` is the public patient token page calling `/api/v1/public/appointments/reschedule/:token` at `:24-32`, not reception). |
| Local real-Postgres reschedule race | `kiorly-clinic:apps/api/src/k1-clinic-day.integration.test.ts:77-100` (walk-in + online + schedule change race via `Promise.allSettled`), `:102-111` (guard switch; refused leaves old time, succeeds frees original), `e13-booking-concurrency.integration.test.ts:35-43`, `p0-concurrent-booking.integration.test.ts:145-160` | Fixture/service level, local Postgres; `Promise.allSettled` (not an explicit barrier). No notification; no hosted. |
| Patient-side reschedule (marketplace) | `kiorly-clinic:apps/api/src/marketplace/marketplace-booking.service.ts:587-703`; `kx06-cancellation-policy.integration.test.ts:271-279` (startsAt moves, rescheduleCount 1, last outbox event `APPOINTMENT_RESCHEDULED`), `:281+` (window/limit refusals) | This is **patient** reschedule via marketplace, not the Clinic receptionist reschedule; local service fixtures; no notification count/delivery; no stale-edit case. |
| Notification | Only producer `messaging/appointment-outbox.service.ts:132-148`; `outbox-event-types.ts:4`; grep of Clinic `apps/api/src/messaging|comms-hub|notifications` found no `RESCHEDULED` consumer/template. `outbox-delivery.node.test.ts:5-37` asserts only stable eventId/signature determinism. | The V5 L2 record "Reschedule + patient notify L2 … `reschedule-guard-env.node.test.ts` `outbox-delivery.node.test.ts`" (`e01-e20-matrix.steps.jsonl`) tests the env switch and the delivery **envelope**, not that a reschedule notification is created, addressed to the patient, delivered once, or suppressed for a stale edit. |
| Hosted | `e01-e20-matrix.sh:73-75` marks `E02.hosted` BLOCKED; `JOURNEY_MATRIX.md:91`; `evidence/e01-e20-matrix.steps.jsonl` E02.hosted BLOCKED | No hosted reschedule driver exists. |

### 3.3 What is missing exactly

1. **A linked synthetic booking on hosted** (E01 dependency) with a known Clinic appointment ID,
   marketplace booking/projection reference and patient identity.
2. **Hosted reception reschedule browser flow**: a branded allowed-host Clinic reception session
   and a Playwright drive of the appointment detail time change/save; the local specs cannot be
   pointed at hosted and there is no hosted Clinic browser login helper (see §1.1).
3. **Notification sink and exactly-one assertion.** No notification sink is wired for the hosted
   harness and no consumer/template for `APPOINTMENT_RESCHEDULED` was found in the Clinic checkout.
   If delivery is expected in the product, the consumer path must be confirmed/implemented before a
   "new time delivered once" assertion can be written; otherwise the row cannot be claimed. The L2
   `outbox-delivery` envelope test must not be counted as notification evidence.
4. **Old slot release assertion**: after the reschedule, the old slot becomes available again in
   Clinic slots and marketplace capacity/projection, while the new slot is held. Code invalidates
   slots on update (`appointments.service.ts` around `:1275`) and the local race checks old-slot
   freeing only on success; nothing hosted asserts it.
5. **Stale edit conflict recorded**: need an explicit stale-edit definition (an update built from
   the pre-reschedule appointment state/time) that is refused and leaves the appointment
   unchanged, produces no second notification, and is recorded. Today only overlap conflicts have a
   recorded 409 code; there is no optimistic-version/stale-conflict artifact found on the
   reschedule path, and no test for "no second notification".
6. **Hosted patient view after reload** showing the new time (Marketplace booking projection) and
   the clinic reception view after reload showing the same updated appointment.
7. Cleanup of synthetic booking/notification rows by run ID; per-run immutable evidence; strict
   mode; no direct POST as the reschedule action.

### 3.4 Suggested harness approach

- Reuse the E01 spec/fixture: after E01 creates the linked booking, open a separate receptionist
  context and a patient context. Reception changes the time through the staff appointment detail
  UI (save), observe the `PATCH` response and capture the old/new `startsAt`.
- Assert notification sink: count new-time notifications for the run before and after = exactly one
  (use a controlled sink — a test/stub provider or the outbox/notification table through a
  read-only host check — never a real patient channel). Reload the reception view and the patient
  view; both show the new time.
- Assert old slot: read slots/capacity for the old time (available again) and the new time (held).
  Assert the marketplace projection (booking reads) reflects the new time.
- Stale edit: keep a second reception page/session (or captured prior state) holding the old
  appointment snapshot; submit the old-based edit after the first reschedule. Expect conflict
  (409/SLOT_CONFLICT or explicit stale code), appointment still at the new time, notification
  count unchanged. Record the conflict evidence row with the correlation id.
- `finally`: remove the synthetic booking/notification artefacts by run ID; write per-run evidence;
  skipped setup = BLOCKED, fails under strict mode.

---

## 4. E17 — Barrier-synchronized simultaneous booking; one winner; waitlist

Manifest definition: `CANONICAL_ACCEPTANCE_MANIFEST_V6.json:418` (E17). Register row:
`CLOSURE_REGISTER_V6.md:188`; S08 `:160` explicitly lists "J01.17 barrier". Target:
`DEPLOYED_TEST`; current: `NOT_STARTED`.

### 4.1 Required steps

1. Setup: one slot with a synchronized barrier; an expiring waitlist offer.
2. Actors: two patients/systems. Entry: booking and waitlist acceptance.
3. Producer/consumer: booking hold / waitlist claim → appointment and waitlist.
4. Expected durable effects: exactly one winner; the loser receives recovery; waitlist offer
   claimed once.
5. Negative: concurrent losers cannot double-book or double-claim.
6. Driver: **barrier-synchronized integration and hosted test** — "Use a synchronized barrier, not
   sequential clicks. Repeat with expiring waitlist offer and two competing acceptors." Cleanup:
   delete synthetic booking, hold and waitlist rows by run ID.

### 4.2 Existing closest test/driver

| Layer | Existing | What it actually proves / does not |
|---|---|---|
| Barrier-synchronized booking (local real Postgres) | `kiorly-clinic:apps/api/src/marketplace/p0-concurrent-booking.integration.test.ts:32-48` — `raceAll`: every worker is parked on a promise gate, all-ready promise resolves, then one `release()` wakes all in the same tick; N=12. Tests `:104-112` parallel holds (1 row, losers SLOT_TAKEN), `:113-122` parallel bookings (1 appointment, no holds), `:123-132` hold + parallel confirms, `:134-143` same idempotency key, `:145-160` marketplace x4 racing front desk x4 (1 winner, losers 409). | The only genuine barrier in the repo. Local private Postgres; services instantiated directly (`stack()`), not HTTP, not hosted, no browser. `_docs/v5-closure/P0-10-11-RECEPTIONIST-AND-CONCURRENCY.md:3-8` records 9/9 passing locally and "Hosted kx-test: HOSTED UNVERIFIED". |
| Parallel-but-not-barrier booking races | `kiorly-clinic:apps/api/src/marketplace/kx04-marketplace-booking.integration.test.ts:209-226,228-250`; `appointments/e13-booking-concurrency.integration.test.ts:35-43`; `k1-clinic-day.integration.test.ts:77-100` | `Promise.allSettled` only; no gate ensuring all are parked before release; local service level. Useful assertions but not the required synchronized barrier. |
| Waitlist offer/claim (local real Postgres) | `kiorly-clinic:apps/api/src/messaging/fs03-waitlist-autofill.integration.test.ts:177` (concurrent workers, DB unique constraints, one PENDING offer), `:221-236` (expired offer moves on; late Accept UNAVAILABLE, no booking), `:237-259` ("first to accept gets the slot; a second accept never double-books": two `handleReply` calls with `Promise.all` for the **same** provider message id; asserts outcomes BOOKED/UNAVAILABLE, one appointment, one entry BOOKED, audit `WAITLIST_SLOT_BOOKED`), `:262+` (front desk fills first). | `Promise.all` of two calls on the **same** offer; no barrier gate; not two distinct competing acceptors; no hosted; `now` is passed by the test. |
| Waitlist code | `kiorly-clinic:apps/api/src/messaging/waitlist-autofill.service.ts:299-380` `respondToOffer`: live = PENDING && expiresAt > now; atomic claim `tx.waitlistSlotOffer.updateMany({ where: { id, status: PENDING, expiresAt: { gt: now } }, … })` returning count 0 → no booking, inside one transaction; offer/claim gate lines `:299-380`, flags `whatsapp_reminders` `:134` and `clinic.waitlist_autofill` `:136` in `offerNext`, hold minutes 5–120 default 15 `:29-37`. Marketplace accept path `marketplace/marketplace-waitlist.service.ts:156-158` (`acceptOffer` → `respondToOffer` with kiorex client). | Proof that the claim is intended atomic; local integration `marketplace/kxw-marketplace-extras.integration.test.ts:168-251` covers join→offer→accept→appointment→leave and a second accept is a no-op (`:251`), sequentially. `marketplace/gc2-waitlist-events.integration.test.ts:42` covers offer CREATED/EXPIRED events. No barrier, no hosted. |
| E17 matrix record | `kiorly-clinic:scripts/j01/e01-e20-matrix.sh:71` runs `common/optimistic-concurrency.node.test.ts` + `scheduling/kx03-slot-engine.node.test.ts` as "E17 L2"; `:73-75` E17.hosted BLOCKED; `JOURNEY_MATRIX.md:106,111`; `evidence/e01-e20-matrix.steps.jsonl` E17/E17.hosted rows. J01.17 waitlist single winner is two **node** unit files, FIXTURE_TESTED, hosted BLOCKED (`JOURNEY_MATRIX.md:42`). | The recorded E17 L2 files are not the real-Postgres barrier integration at all; none of this is hosted evidence. |
| Local private-stack | `e2e/test/03-booking-golden.e2e.ts:76-95` (`Promise.all` two holds, local stack), `e2e/test/12-waitlist.e2e.ts:54-91` (sequential accept then replay 409), `e2e/security-tools/races.ts` (ad hoc `Promise.all` script) | Local only; `Promise.all` is not a synchronized gate; no hosted. |

### 4.3 What is missing exactly

1. **A hosted barrier harness.** Nothing in `e2e/kx-test` or the Clinic scripts parks N parties
   behind a shared gate and releases them at one instant against deployed TEST hosts. The only
   true gate (`raceAll`) exists inside one local Node test process with directly constructed
   services. Playwright's serial `workers: 1` config and the API orchestrator are sequential; E17
   explicitly forbids sequential clicks.
2. **Waitlist race with two distinct acceptors and an expiring offer.** Current fs03 test races the
   same offer twice (same provider message id), with `Promise.all`, not an explicit barrier, and
   uses an injected `now`. Need two distinct patients/acceptors, an offer with a short hold, a
   barrier-released accept race (plus a boundary/expired-accept case), and assertions that exactly
   one claim leads to an appointment while the other gets UNAVAILABLE/409, the offer/entry/slot
   states are final and consistent, and the loser gets recovery.
3. **Hosted flags and fixtures.** Hosted autofill requires `whatsapp_reminders` and
   `clinic.waitlist_autofill` enabled for the synthetic tenant (`waitlist-autofill.service.ts:134-136`),
   a short configured hold (market pack `offerHoldMinutes`, clamped 5–120), synthetic waitlist
   entries and a real freed slot. None is provisioned for a hosted run; no fixture creates a
   waitlist offer by run ID.
4. **Loser recovery.** Local p0 asserts loser errors/recovery in the hold test; the hosted journey
   must show the losing patient receives recovery (alternatives / waitlist offer / no silent
   failure) in the actual API/UI response.
5. **HTTP-level hosted integration.** p0/k1/kx04 call services directly. The hosted run must go
   through the real Marketplace/Clinic HTTP endpoints (browser for the journey where applicable;
   API clients for the synchronized race are acceptable as the "hosted test" only if the manifest's
   barrier-synchronized integration is driven against deployed endpoints and the browser path is
   covered separately; label browser vs API honestly).
6. **Strict mode, per-run immutable evidence, cleanup** of bookings/holds/waitlist rows by run ID.

### 4.4 Suggested harness approach

- **Integration (pre-hosting gate):** keep `p0-concurrent-booking.integration.test.ts` as the
  real barrier proof; add a waitlist two-acceptor barrier integration test (real Postgres, explicit
  `raceAll`-style gate) with an expiring offer and a controlled short hold; include expired-accept
  refusal and claim-once assertions. Do not substitute `Promise.all` or sequential accepts.
- **Hosted harness:** create two per-run patient sessions (two Playwright browser contexts via
  `e2e/kx-test/lib/session.ts` and/or two API request contexts with distinct patient tokens) and one
  slot. Use an explicit barrier coordinator: a small test-owned HTTP barrier service (or a shared
  gate in one runner process with two request workers) that waits until both prepared requests are
  parked, then releases both simultaneously; record barrier timestamps and server response
  timestamps. Never seed via direct service calls; drive the real hosted booking endpoints (or
  patient UI for a browser variant).
  - Race A: two bookings for the same slot released together → assert exactly one 201/CONFIRMED
    and one 409 `SLOT_TAKEN` with alternatives/recovery; read back one appointment and no
    double-booked/duplicate hold.
  - Race B: after a cancellation opens a slot offered to a waitlist entry (with
    `clinic.waitlist_autofill` + `whatsapp_reminders` on the synthetic tenant and a short offer
    hold), two distinct acceptors accept behind the barrier → exactly one accept books/claims, the
    other gets UNAVAILABLE/409; offer claimed once, one appointment; then an expired-offer accept
    is refused and does not book.
- Per-run evidence directory with barrier log and responses; cleanup rows by run ID in `finally`;
  strict mode treats any skip/BLOCKED as failure. No hosted run until the synthetic tenant/flags/
  sessions are authorised (§6).

---

## 5. E20 — Branch day close cash/card/wallet/refunds/discrepancies

Manifest definition: `CANONICAL_ACCEPTANCE_MANIFEST_V6.json:491` (E20). Register row:
`CLOSURE_REGISTER_V6.md:191`. Target: `DEPLOYED_TEST`; current: `NOT_STARTED`.

### 5.1 Required steps

1. Setup: cash, card, wallet, refund and discrepancy movements for one branch day.
2. Entry UI: Daily close, review and reopen flow.
3. Producer/consumer: Branch day close → Ledger and reports.
4. Expected durable effects: totals match source transactions; unexplained differences require
   review; reopen is restricted and audited.
5. Negative: an unreviewed difference cannot close the day.
6. Driver: hosted close journey with private-DB ledger checks. Cleanup: delete synthetic movements,
   close and ledger rows by run ID. Blocking dependency: per-currency money fix and V5 close
   evidence.

### 5.2 Existing closest test/driver

| Layer | Existing | What it actually proves / does not |
|---|---|---|
| Pure daily-close core | `kiorly-clinic:apps/api/src/ops-depth/daily-close.core.ts:12` methods `CASH|CARD|TRANSFER|INSURANCE|WALLET`, `:94` `buildDailyClose`, `:73-79` problem codes (`DUPLICATE_ENTRY_ID`, `REVERSAL_*`, `SPLIT_PAYMENT_MISMATCH`, `CURRENCY_MIXED`, `NEGATIVE_AMOUNT`, `PAYOUT_EXCEEDS_PAYABLE`), `:209` `reconcileExport`, `:225` `closeDay`, `:231` `reopenWithCorrection` (reason required, history versioned) | Strong pure logic; node fixture only. `apps/api/src/ops-depth/daily-close.node.test.ts:1-132` (V5 "E20 Daily close L2 — 14 tests") covers cash/card split, refund/reversal, duplicate replay, mixed currency, split mismatch, payout, export reconciliation and close/reopen reason+history. No wallet/transfer movement in the fixture; no DB/HTTP/hosted. |
| Close-session rules | `kiorly-clinic:apps/api/src/ops-depth/daily-close-session.core.ts:24-75` — `attemptClose` returns `EXPORT_MISMATCH` / `LEDGER_PROBLEMS` / `REOPEN_REQUIRED` / `REASON_REQUIRED`; `reopenAndClose` requires a reason and re-reconciles export | Pure functions; local. |
| Real-Postgres service wire | `kiorly-clinic:apps/api/src/ops-depth/ops-depth-daily-close.service.ts` — flag `OPS_DEPTH_FLAG = "clinic.ops_depth_v4"` `:15`; `FINANCE_ROLES` (`GROUP_ADMIN`, `FINANCE_OFFICER`, `CLINIC_ADMIN`) `:17`, `assertFinance` `:43-45`, `requireEnabled` `:47-51`; `loadLedger` from `RevenueEntry` + `BillingPaymentAllocation` `:64-131`; `revenue-ledger.adapter.ts:11-15` maps CASH/CARD/TRANSFER/WALLET/KIOREX_PAY, `:50-80` maps POSTED negative to `REFUND`; `reopen` `:261-300` refuses under period adjustments with `PERIOD_CLOSED_USE_ADJUSTMENT`. `ops-depth.controller.ts:118-137` routes `GET daily-close/preview`, `POST daily-close/close`, `POST daily-close/reopen`. `t22-daily-close-guard.integration.test.ts:118-165`: flag OFF close refused/preview works; mismatched export blocks close (`EXPORT_MISMATCH`), matching export closes, retry idempotent, one `OPS_DAILY_CLOSE` audit; new payment → close blocked `REOPEN_REQUIRED`; reopen with reason → version 2 and `OPS_DAILY_CLOSE_REOPENED` audit. | Service called directly on local real Postgres (`buildThWorld`); not HTTP, not hosted, not a browser. No wallet/refund/discrepancy movement in this integration fixture (only EGP revenue entries); flag is mocked ON/OFF. |
| Per-currency money fix / V5 close evidence | `_docs/v5-closure/MONEY.md` — MONEY-01 `dayCloseSplit` per-currency `byCurrency` (scalars null on mixed) and MONEY-02 clinic "today" `groupBy currency`; both `FIXTURE_TESTED` via `apps/api/src/enterprise/v5-money-closure.node.test.ts` (22/22 local, 15 Dec); J04.07 L2 PASS. Register deploy lines `CLOSURE_REGISTER_V6.md:20-22`: latest recorded Clinic deploy `d65e1e59`; current Clinic tip `cff15cd8` merged `[skip ci]`, no deploy. | The fix and local fixture evidence exist, but hosted deployment/verification of the per-currency behaviour is not recorded; "V5 close evidence" is L2 fixture only. E20's blocking dependency is therefore not closed for hosted proof. |
| Web UI | Scan of `kiorly-clinic:apps/web/src` for daily-close/dailyClose/close-day returned **no daily-close UI module**; `apps/web/e2e` has no daily-close spec. | E20's entryUi "Daily close, review and reopen flow" has no browser page in this checkout to drive. Only API routes exist under the finance role + flag. |
| Hosted | `e01-e20-matrix.sh:63` only runs the node L2 daily-close test as E20; `JOURNEY_MATRIX.md:109`; no hosted/E20 driver anywhere in workspace or Clinic. | Hosted E20 driver does not exist. |

### 5.3 What is missing exactly

1. **Hosted synthetic branch/finance fixture + flags.** A synthetic tenant/branch with a finance
   user (role in `FINANCE_ROLES` — owner may or may not qualify; needs verified role) and
   `clinic.ops_depth_v4` enabled for that tenant only, plus per-run tagged cash, card, wallet,
   refund and discrepancy movements posted through real API/payment paths. No such fixture or
   credential exists on kx-test; the throwaway org's finance role and the flag state are unproven.
2. **Browser UI for daily close/review/reopen.** Not present in the Clinic web checkout; E20's
   entryUi cannot be driven as a browser journey. Either the product surface must be built, or an
   explicit decision is needed that E20 is driven at API level and cannot claim the manifest's UI
   steps (the register's rule: a readiness/component check never closes the journey).
3. **Discrepancy review workflow.** "Unexplained differences require review" and the negative
   "an unreviewed difference cannot close the day" are not modelled as a review state: current code
   blocks close on export mismatch or `close.problems` (`LEDGER_PROBLEMS`), and `reopen` needs a
   reason. There is no reviewer identity/approval/exception object for differences, no
   cash-count-vs-ledger discrepancy input; only derived ledger problems. Need a discrepancy fixture
   and a real review/refusal assertion (or product gap escalation).
4. **Wallet/refund movements through the service/HTTP path.** Adapter maps `WALLET` and POSTED
   negative to `REFUND`, but no integration/HTTP test posts a wallet payment or refund into the
   close; cash/card are the only methods exercised in `daily-close.node.test.ts` (plus cash refund)
   and `t22` uses revenue entries only. Need hosted movements for all five categories.
5. **Private-DB ledger checks from the hosted harness.** `e2e/kx-test` is HTTP + real browser, with
   SSM read-only shell access for OTP/secret reads (`lib/aws.ts:13-27`); no approved read-only
   DB/ledger query path for a synthetic tenant is established. E20 explicitly needs private-DB
   ledger checks (or an equivalent reconciliation report/API) — decide and document the approved
   read-only path (never mutate, never read real orgs).
6. **Deployed revision with the money fix.** Register records no deploy for the current Clinic tip
   and MONEY-01/02 are FIXTURE_TESTED only; hosted close totals/per-currency behaviour must be
   checked on the actual deployed TEST SHA before a DEPLOYED_TEST claim.
7. Per-run cleanup (movements, close, ledger, audit rows by run ID), strict mode, immutable per-run
   evidence. Also the period-adjustment interaction (`clinic.period_adjustments_v1`): if enabled,
   `reopen` is refused by design (`PERIOD_CLOSED_USE_ADJUSTMENT`); the synthetic fixture must fix
   that flag state before asserting reopen.

### 5.4 Suggested harness approach

- Provision a dedicated per-run synthetic branch with finance role and `clinic.ops_depth_v4` ON
  (record flag state at start); post real tagged movements through payment/refund endpoints for
  one local branch day: cash, card, wallet, refund, and a deliberate discrepancy (e.g. missing/
  mismatched export row or count vs ledger). Capture source transaction/ledger IDs before close.
- Drive preview → close → reopen through the allowed-host browser if/once the Clinic web surface
  exists; otherwise the honest stop is an API-level hosted driver with the UI gap recorded (do not
  call it a browser journey). The close/reopen calls go through `POST /ops-depth/daily-close/{close,reopen}`
  as the synthetic finance user; assertions read only.
- Assert totals by method match source transactions (per currency — two-currency run to prove no
  cross-currency sum), refunds are applied, close fingerprint/idempotent retry creates no second
  audit row, unreviewed discrepancy blocks close (explicit code), authorised reopen with reason
  bumps version/history and emits `OPS_DAILY_CLOSE_REOPENED`; an unauthorised role/non-finance
  reopen is refused; private-DB checks read ledger/close/audit rows for the run ID.
- `finally`: delete synthetic movements/close/ledger/audit rows by run ID, or isolate in a
  throwaway tenant and record cleanup; per-run evidence; strict mode.

---

## 6. Blockers before first hosted run

Ordered by what stops a hosted run regardless of driver code:

1. **Authorisation + synthetic fixtures.** No hosted run until a synthetic bookable
   tenant/market/organisation, practitioner, published slot, synthetic patient/reception/finance
   identities, and per-run run-ID tagging are provisioned on TEST — public Egypt stays
   `PRELAUNCH`/`bookingOpen=false`; never Dr Ahmed Shall/Pilot/production. `J01_E01_SYNTHETIC_MARKET`
   is unset and the current E01 throwaway-org path still produces no booking (README:79-81).
2. **Secrets and sessions.** The allowed-host harness needs AWS CLI/SSM/Secrets Manager access
   (`/kx/test/e2e`), Passport mock-OTP reads and `CLINIC_E2E_OWNER_PASSWORD`; there is no hosted
   Clinic **reception** or **finance** session helper, and the throwaway owner's finance/reception
   role/flags are unproven. Respect Passport limits (5/phone/hour, 20/IP/hour); secrets never
   logged.
3. **Allowed-host browser driver.** Clinic `apps/web` Playwright refuses non-localhost and uses
   demo-seed logins, so it cannot be aimed at TEST. The workspace `e2e/kx-test` is the allowed-host
   home, but currently has: patient API booking only, API-only Clinic staff auth, no E01/E02 UI
   flows, no per-run evidence/strict mode. `ui-review/clinic-login.mjs` is not a test. E01/E02 (and
   browser parts of E17/E20) wait on new kx-test specs and a Clinic staff browser-session helper.
4. **True barrier harness for E17.** None exists outside one local Node test process. `Promise.all`
   (kx04/e13/k1, waitlist fs03, workspace e2e races) and sequential clicks are not the required
   synchronized barrier. The waitlist race is the same offer twice, not two distinct acceptors with
   an expiring offer; flags (`clinic.waitlist_autofill`, `whatsapp_reminders`), short hold config,
   waitlist entries and a freed-slot offer are not provisioned on a synthetic hosted tenant.
5. **E02 notification sink / consumer.** No `RESCHEDULED` consumer or notification template was
   found in the Clinic checkout, and the L2 "patient notify" record is only the outbox envelope
   determinism test. Without a real patient-notification path plus a controlled sink, "new time
   delivered once" and "no second notification on stale edit" cannot be asserted; stale-edit
   conflict recording also has no explicit product artifact yet.
6. **E20 product gaps.** No Clinic web "Daily close, review and reopen" page exists in this
   checkout; no discrepancy-review state beyond export mismatch/ledger problems; wallet and refund
   movements are untested through the service/HTTP path; the finance role and
   `clinic.ops_depth_v4` flag are unprovisioned; the deployed TEST revision containing the
   per-currency fix/V5 close evidence is unverified (register deploy lines 20-22, Clinic tip
   `cff15cd8` merged `[skip ci]`); no approved read-only private-DB ledger check path exists from
   the hosted harness.
7. **Evidence and strict gate.** `J01_STRICT=1` currently only exists in the Clinic shell
   orchestrator; the new allowed-host drivers need the same semantics (skip/BLOCKED exits
   non-zero, readiness/direct POST is not PASS), plus an immutable per-run evidence layout and
   cleanup by run ID. The existing V5 evidence is a static copy of a run containing only anonymous
   probes for E01 and FIXTURE_TESTED rows for E02/E17/E20 — those labels must not be carried into
   any DEPLOYED_TEST claim.

## 7. What this review did not do

- Did not run any hosted test, API call or secret read; did not edit product code, tests,
  manifests or the closure register; the only new file is this review.
- Did not re-run the Clinic suites; labels from `_docs/v5-closure/` and the register are carried
  as recorded, not re-verified in this pass.
- Did not resolve the product/flag/deploy blockers above; they require founder/product-owner
  authorisation and, for E02/E20, product work or an explicit scope decision before a hosted driver
  can claim the journeys.
