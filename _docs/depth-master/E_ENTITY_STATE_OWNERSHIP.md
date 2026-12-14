# Slice E follow-up: order transitions, Clinic appointment machine, membership ownership (12 Dec 2026)

Read from code at the default-branch tips on 12 Dec 2026. BUILT = documented from code, not a behaviour change. No product code was changed for this document.

## 1. Pharmacy marketplace order (`KiorexOrderStatus`, pharmacy `marketplace.service.ts`)

Every move is a compare-and-set (`updateMany where status = expected`), so two concurrent actors cannot both win; the loser gets `BAD_STATE` 409.

| From | To | Guard |
|---|---|---|
| RECEIVED | ACCEPTED or PARTIALLY_ACCEPTED | prescription orders need a pharmacist-validated Rx; first writer wins |
| RECEIVED | EXPIRED | SLA sweep (`SLA_EXPIRED`) |
| RECEIVED, ACCEPTED, PARTIALLY_ACCEPTED, READY, OUT_FOR_DELIVERY | REJECTED | reason and code required; CAS on the observed status |
| ACCEPTED, PARTIALLY_ACCEPTED | READY | dispensing must be SIGNED_OFF by a pharmacist |
| READY | OUT_FOR_DELIVERY | idempotent: already out returns the order |
| READY, OUT_FOR_DELIVERY (delivery orders), or counter | DISPENSED | `ALREADY_DISPENSED` 409 on repeat |
| any non-final | CANCELLED | cancels the system dispensing; refused after DISPENSED |
| RECEIVED | REJECTED | token check failure (`RX_INVALID`) |

Terminal: DISPENSED, REJECTED, CANCELLED, EXPIRED. Source of truth: the pharmacy. The marketplace holds a reference. The table is derived from guards in code; there is no single exported transition table, and a code-level table with a test that every guard agrees with it is the next step (not done).

## 2. Clinic appointment machine (`AppointmentStatus`: SCHEDULED, CONFIRMED, CHECKED_IN, COMPLETED, CANCELLED, NO_SHOW)

Finding: the Clinic has **no transition table**. `AppointmentsService.updateStatus` enforces only: COMPLETED is final ("Cannot change status of a completed appointment"); COMPLETED and CHECKED_IN need a complete patient profile; COMPLETED needs no open encounter and a collected scheduled-transfer fee; CHECKED_IN to a lower status is a revert that deletes draft encounters and reverses commission (`isRevertingAppointmentCheckIn`); cancellation patches the reason. Every other pair (for example CANCELLED to CONFIRMED, or NO_SHOW to CHECKED_IN) is accepted by this method.

Mapping to the marketplace machine (`booking-state.ts`, which treats the Clinic as authoritative): SCHEDULED is INTENT/PENDING_CLINIC, CONFIRMED, CHECKED_IN, COMPLETED, NO_SHOW, CANCELLED map one to one; HELD and EXPIRED exist only on the marketplace side. The marketplace table is therefore stricter than the system it mirrors: an event that reopens a CANCELLED Clinic appointment would be accepted by the Clinic and ignored by the marketplace projection.

Recommendation, not implemented because it changes live Clinic behaviour on the pilot branch: add the table SCHEDULED to CONFIRMED, CANCELLED, NO_SHOW; CONFIRMED to CHECKED_IN, CANCELLED, NO_SHOW; CHECKED_IN to COMPLETED, CONFIRMED (revert), CANCELLED; terminal COMPLETED, CANCELLED, NO_SHOW (with an explicit audited "reopen" for reception errors), enforce it behind an OFF flag, run it in shadow mode logging refusals for a week, then enforce. Risk if left: UNVERIFIED reopen paths used by reception today.

## 3. Membership ownership

"Membership" is four different things; none is a patient-wide membership today.
| Meaning | Owner | Where |
|---|---|---|
| A clinic's SaaS subscription to Kiorly (TRIALING, ACTIVE, PAST_DUE, GRACE, READ_ONLY, SUSPENDED, CANCELLED) | Clinic (platform admin) | `SubscriptionStatus`, `platform-admin.service.ts`; SUSPENDED blocks login |
| Corporate benefit member (employer receives counts only; one ACTIVE membership per person by a partial unique index) | Marketplace | `CorporateMember`, `growth/corporate` |
| Insurance membership of a patient | Marketplace | `PatientInsuranceMembership` |
| Household reward members, agency members | Marketplace | `RewardHouseholdMember`, `TravelAgencyMember` |
Decision recorded for the founder: no cross-product patient membership exists, so none needs a single owner yet. If one is introduced, the marketplace is the natural owner (it holds the person across providers), with providers holding only entitlements derived from it.
