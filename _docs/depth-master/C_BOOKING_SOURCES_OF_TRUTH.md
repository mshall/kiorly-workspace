# Slice C: booking, queue, waitlist and payment safety, sources of truth and allowed transitions (12 Dec 2026)

Evidence labels: BUILT, FIXTURE_TESTED, LOCAL_VERIFIED (real Postgres on the test database, sandbox-fake PSP), UNVERIFIED, BLOCKED. Nothing here was run against production, a real PSP or a live patient.

## Sources of truth

| Thing | Authority | Where | Projection |
|---|---|---|---|
| Appointment | Clinic `Appointment` row (`kiorly-clinic`, `apps/api/prisma/schema.prisma`) | created by front desk (`appointments.service.createInternal`), marketplace/widget/phone-link/WhatsApp (`marketplace-booking.service.createBooking`) | marketplace `BookingIntent.kiorlyAppointmentId` (adopts, never mints) |
| Slot hold | Clinic `SlotHold` (unique `externalRef`, `expiresAt`) | `slot-hold.service.createHold`; clock = `CLINIC_SLOT_HOLD_MINUTES`, default 5, clamped 2 to 15 | marketplace `BookingIntent.holdExpiresAt` (taken from the Clinic's `expiresAt`; fallback `HOLD_MINUTES`, default 5) |
| Payment | marketplace `PaymentIntent` + double-entry `LedgerTx/LedgerEntry` (Kiorly Pay, sandbox-fake PSP only) | `apps/api/src/pay/pay.service.ts` | booking `depositStatus` follows via outbox `pay.deposit_captured` |
| Queue position | Clinic `Appointment.queueStage/queueTicketNumber/checkedInAt/calledAt` | front-desk | patient estimate = `front-desk/queue-wait-estimate.ts` (pure, not yet wired) |
| Waitlist | marketplace `WaitlistEntry/WaitlistOffer`; Clinic-originated offers `source=CLINIC` | `waitlist.service.ts` | Clinic holds the slot of a CLINIC offer |

The advertised "five minutes": default of both clocks is 5, so the copy is true at defaults. The copy in `ar.json`/`en.json`/landing is static; if `CLINIC_SLOT_HOLD_MINUTES` is changed the live countdown (from `holdExpiresAt`) is right and the static sentence is not. Tested: the marketplace honours a 9 minute Clinic hold.

## Allowed transitions

Booking (`booking-state.ts`, KX-03 section 05): INTENT -> HELD -> PENDING_CLINIC | CONFIRMED -> CHECKED_IN -> COMPLETED; HELD/PENDING_CLINIC -> EXPIRED; CONFIRMED/PENDING_CLINIC -> CANCELLED | NO_SHOW; terminal states have no exits.
Payment: CREATED -> AUTHORIZED -> CAPTURED -> PARTIALLY_REFUNDED -> REFUNDED; CREATED/AUTHORIZED -> VOIDED; CREATED -> FAILED. Capture may now also be claimed from FAILED and VOIDED (the PSP's word that money moved wins, audited as `pay.capture_after_failed` / `pay.capture_after_void`).
Waitlist offer: OFFERED -> ACCEPTED (claimed first, atomically) | DECLINED | EXPIRED; an ACCEPTED offer without a booking returns to OFFERED on a transient failure and to EXPIRED on SLOT_TAKEN.
Slot: free -> HELD (`SlotHold`) -> appointment (hold consumed) | lapsed (swept, or replaced under the same reference).

## Defects found and fixed in this slice

1. Clinic: marketplace booking and front-desk booking of one slot used different locks and the marketplace transaction was Serializable (snapshot taken before the lock wait), so both could insert: two live appointments. Now one shared per-clinician lock first, ReadCommitted.
2. Clinic: front desk could book over a live marketplace hold (the held patient then lost the slot at confirm). Now 409 `SLOT_HELD` unless `allowDoubleBook`/`confirmOverlap`.
3. Clinic: re-holding with the same reference after the hold lapsed returned a false `SLOT_TAKEN` until the sweeper ran.
4. Marketplace: double tap on a waitlist Accept sent several holds, and a losing duplicate could mark the winner's offer EXPIRED and the entry WAITING behind the booking. Offer is now claimed before the Clinic is asked.
5. Marketplace: concurrent waitlist scans could offer one slot to two patients. Authoritative check now under a per-slot lock in the claiming transaction.
6. Marketplace: a PSP capture arriving after the payment was VOIDED was acknowledged and dropped (money moved, nothing recorded). Now ledgered once and audited.
7. Marketplace: a provider that stops being LIVE left existing bookings with no resolution. Now one traceable `DISRUPTION` event, one deduplicated notice (`PROVIDER_UNAVAILABLE`), unconfirmed holds released, and a patient cancellation of such a booking is refunded.
8. Clinic: offline draft note edits were last-write-wins (documented in `Docs/MOBILE.md`). Opt-in `baseUpdatedAt` compare-and-swap: 409 `ENCOUNTER_CONFLICT`, identical resend is a no-op, refused edit leaves the version untouched.

## Not done, and why

- Queue estimate: engine, Cairo DST handling, uncertainty and error measurement are built and unit tested; no service or endpoint reads the live queue yet, and the Clinic has no "skipped" stage or actual-start timestamp on the appointment. Patient UI not built. Gated by `clinic.queue_display_v2` (OFF).
- Waitlist offers for an existing booking (move earlier, original reservation kept until the change succeeds): the waitlist today serves patients without a booking. Not built.
- Patient cancel after a provider disruption can still be refused by the Clinic's own cancellation window (`CANCELLATION_WINDOW_CLOSED`); the Clinic must cancel (then refund is automatic) or ops intervene. Contract change needed.
- Partial refund by ops and reconciliation of provider settlement are covered by existing suites (PAY-02, PAY-05, scenarios F and H); only the interplay with a dying booking is new here.
- Gate D and Kiorly Pay live readiness untouched; PSP stays `sandbox-fake`.
