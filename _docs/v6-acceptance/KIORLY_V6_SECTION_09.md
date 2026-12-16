# Kiorly V6 Master Prompt — section 09 (preserved source)

Preserved verbatim from the Kiorly Enterprise Implementation Master Prompt V6 (16 December 2026).
The machine-readable manifest is CANONICAL_ACCEPTANCE_MANIFEST_V6.json, generated from canonical-acceptance-v6.mjs.

## 09. MANDATORY END-TO-END ACCEPTANCE MATRIX

Patient searches, selects a slot and books via Marketplace. Reception sees the same linked booking after reload. Exactly one slot and appointment are committed.
Clinic reschedules. Patient receives the new time once, old slot is released, stale edits conflict.
Cancel prepaid booking. Refund follows policy, receipt reconciles, slot returns and repeated cancel produces no second refund.
Authorized clinician issues prescription. Correct pharmacy receives only authorized data, verifies and completes fulfillment. Timeline and inventory agree.
Partial dispense then authorized remainder. Two simultaneous attempts never exceed prescribed quantity. Retry preserves stock.
Lab order through collection, release and correction. Patient and clinician see current approved results, prior versions follow access policy.
Imaging order, device scheduling, synthetic study, report, amended report and share revocation. No room collision or stale unauthorized link.
Dental staged plan with deposit, installment, revised stage and final settlement. Outstanding balance and history reconcile.
Home visit requested, assigned, reassigned and completed after offline sync. Superseded assignment cannot complete. One payout.
Provider starts, resumes, delegates, replaces rejected document, obtains independent approval and becomes discoverable only in an eligible synthetic market. Also test rejection, appeal and expiry.
Trial, paid activation, renewal, failure, recovery, upgrade, downgrade and cancellation. Billing status and entitlements follow effective dates.
Authorized central price change through approval and publication. Verify localized Business display, checkout, invoice, renewal, existing customer protection and rollback.
Invite staff, accept, change role and revoke. Existing session loses restricted access within the defined limit across products.
Guardian receives limited access then loses it. Prove successful authorized access first, then verify denial on refresh, downloads, old links and alternate device.
Fail a notification, retry and replay. Verify one permitted delivery, correct language and no send after opt-out where applicable.
Terminal disconnects after provider authorization. Reconcile ambiguous response before retry. Exactly one charge, receipt and journal outcome.
Simultaneous bookings contend for one slot. Use a synchronized barrier, not sequential clicks. Exactly one winner. Repeat with expiring waitlist offer and two competing acceptors.
Cancel partially collected service. Deposit, outstanding amount, refund or credit and commission follow policy without duplicate posting.
Operate standalone, connect Marketplace, receive a booking, disconnect and reconnect. Preserve internal operations, original IDs and history without duplicating patients or publishing private records.
Close branch day across cash, card, wallet, refunds and discrepancies. Totals match source transactions, unexplained differences require review, reopening is restricted and audited.

## ADDITIONAL CONNECTED JOURNEYS — X01–X08

Clinic → Lab → Radiology → Clinic → patient. A synthetic clinician creates two authorized requests from one encounter. Fulfill them independently and out of order, amend one report and revoke an old share. Prove one timeline with correct versions, separate invoices, two completed handoffs, one targeted follow-up and no stale unauthorized access.
Clinic → Pharmacy → delivery → patient → finance. Split fulfillment, reserve the last unit, cancel the remainder, fail delivery and reconcile return using authorized stock disposition. Verify prescription quantity, reservation, receipts, refund, commission and notifications with no duplicate effects.
Dental → independent Radiology → Dental → staged invoice. Resolve the correct synthetic subject with scoped consent, reject an unrelated match, return an amended report, revise an approved stage and reconcile the initial deposit with the final invoice.
Clinic → Nursing → Lab → guardian. Schedule a home service with an authorized collection request, reassign a visit during an offline interval, deliver the resulting status to the authorized recipient, revoke guardian permission and verify a queued notification cannot disclose restricted content.
Unmet demand → CRM → approved provider → business trial → paid → eligible listing → booking. Test consent, duplicate lead, assisted completion, rejection/resubmission, pricing, active availability, notification sink, acquisition attribution and unknown activity when Passport is unavailable.
Multi-branch enterprise. Transfer an eligible booking after resource outage, move permitted inventory, complete one visit, resolve an excess payment, close both branches and reconcile the consolidated statement and ERP export. Verify unauthorized cross-entity views are denied.
Configuration propagation. Through authorized existing admin contracts change localized content, publication status, an ordinary product flag and an eligible future price. Verify all affected sites and clients, cache invalidation, explicit OFF persistence, old-contract protection and rollback. Never build a competing admin tool.
Failure and recovery. Interrupt a downstream consumer after committing the source transaction, retry duplicate messages and restore the consumer. Verify the integration health view, exception ownership, reconciled final state, one user-visible outcome and matching accounting totals.
