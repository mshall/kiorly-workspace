// Logical owner engine per registered event, copied from the master prompt (section 6 "Engine-by-engine contract map" and Appendix A).
// This is a MAPPING TO VERIFY, not runtime fact: the contracts index lists only a product producer. The fitness check fails
// when a registered event has no owner here or when an owner event is not in the contracts index.
export const EVENT_OWNERS = {
  E01: ["subject.deleted", "session.revoked", "guardian.link.changed", "account.merged"],
  E04: ["membership.changed", "MarketOnboardingStateChanged"],
  E06: ["flag.changed"],
  E09: ["ProviderApplicationStatusChanged", "ProviderCredentialStatusChanged", "ProviderActivationChanged", "PROVIDER_PROFILE_UPDATED", "LISTING_STATUS_CHANGED", "ProviderVerificationUpdateRequested", "ProviderVerificationDecided"],
  E10: ["PatientRegistrationStarted", "PatientRegistrationCompleted", "PatientRegistrationFailed", "PatientIdentityCreated", "PatientIdentityVerified", "PatientIdentityMatched", "PatientIdentityConflictDetected", "PatientRecordLinked", "PatientIdentityMerged", "PatientMigrationCompleted", "HealthPassportRedeemed"],
  E11: ["PatientProfileUpdated", "PatientRelationshipCreated"],
  E12: ["AssessmentScored", "VISIT_SUMMARY_SHARED", "RECORD_SHARE_REVOKED", "DentalExamSigned"],
  E13: ["VerticalVisitOutcome", "VerticalBookingHeld", "VerticalBookingHoldResolved", "APPOINTMENT_CONFIRMED", "RESCHEDULED", "CANCELLED_BY_CLINIC", "CANCELLED_BY_PATIENT", "CHECKED_IN", "CHECK_IN_REVERTED", "COMPLETED", "NO_SHOW", "SLOTS_CHANGED", "WAITLIST_OFFER", "WAITLIST_OFFER_CREATED", "WAITLIST_OFFER_EXPIRED", "MARKETPLACE_BOOKING_CONFIRM_TIMEOUT", "RadiologyAppointmentBooked", "RadiologyPatientCheckedIn", "DentalAppointmentStateChanged"],
  E15: ["LabOrderPlaced", "LabOrderIssued", "LabOrderCancelled", "LabOrderSuperseded", "MedicationOrderShared", "RadiologyExaminationStarted", "RadiologyExaminationCompleted", "DentalImagingRequested", "DentalWorkOrderStateChanged"],
  E16: ["PrescriptionIssued", "PrescriptionCancelled", "PrescriptionSuperseded", "PRESCRIPTION_SHARED", "DispenseCompleted", "DentalPrescriptionIssued", "PrescriptionClarificationRequested", "PrescriptionClarificationAnswered",
    // e-Prescription and Digital Trust spec section 34 (contracts 1.85+/1.89.0, BUILT in contracts only): prescription
    // lifecycle, signing/trust, pharmacy intake, dispensing, fulfilment, refill and national submission all belong to the
    // Prescription Engine (E16), which owns signing, verify, cancel/supersede and relay.
    "PrescriptionCreated", "PrescriptionUpdated", "PrescriptionClinicalReviewCompleted", "PrescriptionReadyForSignature",
    "PrescriptionSignatureRequested", "PrescriptionSignatureCompleted", "PrescriptionSignatureFailed", "PrescriptionShared",
    "PrescriptionVerified", "PrescriptionVerificationFailed", "PrescriptionRevoked", "PrescriptionExpired",
    "PharmacyPrescriptionAccepted", "PharmacyPrescriptionRejected", "PharmacistClarificationRequested",
    "MedicationAvailabilityConfirmed", "MedicationReserved", "MedicationReservationExpired",
    "MedicationSubstitutionApproved", "MedicationDispensingAuthorized", "MedicationPartiallyDispensed",
    "MedicationFullyDispensed", "MedicationDispensingCorrected", "MedicationPickupCompleted",
    "MedicationDeliveryCompleted", "PrescriptionRefillRequested", "PrescriptionRefillAuthorized",
    "DigitalCertificateExpiring", "DigitalCertificateRevoked", "SigningProviderUnavailable",
    "NationalPrescriptionSubmissionRequested", "NationalPrescriptionAcknowledged", "NationalPrescriptionRejected"],
  E17: ["LabResultReleased", "ResultReviewed", "LabResultDeliveryHeld", "LabResultDeliveryResolved", "LabReportCorrected", "LabReportRevoked", "LabStructuredResultsShared", "RadiologyReportReleased", "RadiologyReportSigned", "RadiologyReportAmended", "ImagingQualityCheckCompleted"],
  E18: ["ReferralIssued", "RadiologyReferralIssued", "RadiologyReferralCancelled", "RadiologyReferralSuperseded", "RadiologyReferralCreated", "RadiologyReferralVerified"],
  E19: ["FormSubmitted", "PatientConsentUpdated", "PatientConsentGranted", "PatientConsentRevoked", "CommunicationOptOutRecorded", "RadiologyReportShared", "DentalConsentSigned"],
  E21: ["CARE_PLAN_SUGGESTED", "CARE_PLAN_CONFIRMED", "CARE_PLAN_ENDED", "DentalTreatmentPlanAccepted", "DentalTreatmentItemCompleted"],
  E22: ["SAFETY_ALERT_RAISED", "RecallInstructionIssued", "LabCriticalEscalated", "LabCriticalAcknowledged", "RadiologyCriticalFindingEscalated", "CriticalFindingAcknowledged", "DentalSterilizationRecallRaised"],
  E25: ["OrderReady", "OrderRejected", "LabOrderCreated", "LabOrderStatusChanged"],
  E26: ["SerialDispensed"],
  E28: ["OrderOutForDelivery", "HOME_VISIT_ASSIGNED", "HOME_VISIT_EN_ROUTE", "HOME_VISIT_ABORTED_UNSAFE"],
  E29: ["LabInvoiceIssued", "RadiologyChargeCaptured", "DentalInvoiceIssued"],
  E30: ["RefundDestinationChosen", "PaymentIntentStatusChanged", "PaymentRefundStatusChanged", "pay.recovery.refund_after_payout_requested.v1", "pay.recovery.refund_after_payout_approved.v1", "pay.recovery.refund_after_payout_executed.v1", "pay.recovery.planned.v1", "pay.recovery.executed.v1", "pay.recovery.failed.v1", "pay.recovery.closed.v1", "pay.balance.negative_opened.v1", "pay.balance.negative_closed.v1", "pay.reserve.created.v1", "pay.reserve.released.v1", "pay.hold.requested.v1", "pay.hold.activated.v1", "pay.hold.review_due.v1", "pay.hold.extended.v1", "pay.hold.partially_released.v1", "pay.hold.released.v1", "pay.hold.legally_restricted.v1", "pay.hold.resolved.v1", "pay.appeal.submitted.v1", "pay.appeal.decided.v1", "pay.policy.version_state_changed.v1", "pay.gate.inactive_blocked.v1"], // Kiorly Pay product callbacks (contracts 1.46+, WS1/WS2); contracts 2.27.0 (Kiorly Pay refund recovery and payout holds, W516 regeneration): recovery, negative balance, reserve, hold, appeal, policy-version and inactive-gate events belong to the Kiorly Pay engine (mapping to verify)
  E32: ["pay.reconciliation.exception_raised.v1"], // contracts 2.27.0 (W516 regeneration): reconciliation exceptions belong to Reconciliation and Settlement (mapping to verify)
  E31: ["LabPaymentRecorded", "ProviderCreditGranted", "ProviderCreditConsumed", "ProviderCreditExpired", "DentalPaymentRecorded", "accounting.period.state_changed.v1", "accounting.period.close_requested.v1", "accounting.period.close_approved.v1", "accounting.period.reopen_requested.v1", "accounting.period.reopen_approved.v1", "accounting.adjustment.posted.v1", "accounting.period.readiness_evaluated.v1", "accounting.guard.decision_audited.v1"],  // contracts 2.24.0 (accounting period engine, D-FIN-PERIOD-CLOSE-1, W504 regeneration): period lifecycle, dated adjustments and guard audit belong to the Financial Ledger
  E34: ["InsuranceClaimStateChanged"],
  E35: ["COMMISSION_CHARGE_CREATED", "COMMISSION_CHARGE_REVERSED", "COMMISSION_CHARGE_STATUS_CHANGED", "CommissionAdjusted"],
  E36: ["PrescriptionPharmacyChosen"],
  E37: ["SeoQualityGateFailed", "SeoVitalBudgetBreached", "growth.slug.upserted.v1", "growth.slug.removed.v1"],
  // ADR-101 single communication layer (contracts 1.28.0): the Kiorex MessagingHub is the only sender; Delivered/Failed realise the master prompt E38 candidates NotificationDelivered/NotificationFailed.
  E38: ["CommunicationRequested", "CommunicationDelivered", "CommunicationRead", "CommunicationFailed", "MedicationReminderScheduled"],
  E39: ["telehealth.session.created", "telehealth.session.started", "telehealth.session.ended", "telehealth.session.missed", "AssistantConversationEscalated"],
  E40: ["AttributionAssigned", "PatientAcquisitionRecorded", "ReferralLinkCreated", "ReferralLinkRevoked", "CampaignCreated", "CampaignStatusChanged", "CampaignBudgetThresholdReached", "CampaignApprovalDecided", "ReferralCodeIssued", "ReferralRelationshipCreated", "ReferralQualified", "ReferralRejected", "RewardIssued", "RewardRedeemed", "RewardReversed", "RewardExpired", "RewardHeld", "LifecycleDecisionRecorded", "ProductAcquisitionFact", "RewardRestored", "GoodwillGranted", "PROVIDER_PROMOTION_UPDATED", "PromotionReviewDecided", "SponsoredDiscountReserved", "SponsoredDiscountDebited", "SponsoredDiscountReleased", "SponsoredDiscountReversed", "CorporateAccountCreated", "CorporateCodeRedeemed", "CorporateLeadReferred", "ExperimentStarted", "ExperimentStopped", "ExperimentConcluded", "ExperimentSrmDetected", "ExperimentShipRequested", "FraudCaseOpened", "FraudCaseResolved", "GrowthJourneyPublished", "GrowthJourneyKilled", "LoyaltyPointsAccrued", "LoyaltyPointsConverted", "PartnershipCodeRedeemed"],
  E41: ["ProviderRatingUpdated", "REVIEW_INVITATION_ELIGIBLE", "REVIEW_REPLY_POSTED"],
  E42: ["AssistantBudgetBreakerTripped", "GrowthRecommendationProposed", "GrowthRecommendationDecided"],
  E45: ["IntegrationRunFailed"],
  E47: ["ImagingStudyReceived", "WalletPassStateChanged", "WalletPassRevoked"], // contracts 2.23.0 (KUXF-WALLET-SIGN-1, W504 regeneration): wallet pass lifecycle is an issued-document lifecycle; no dedicated wallet engine exists in E01..E50, owner to confirm (mapping to verify)
  E49: ["analytics.event.recorded.v1"], // contracts 2.3.0 (analytics.event.v1, provider handle-reads wave 3): the Marketplace owns the analytics event rows; the Provider emits this event instead of writing the table
  // 1.26.0 (G-P1-03): Radiology and Dental domain events added to E12, E13, E15, E16, E17, E18, E19, E21, E22, E29, E31 and E47 above (mapping to verify, like the rest).
};

/** Expected consumer ENGINES per owner engine (master prompt Appendix A; reference mapping to verify). */
export const EXPECTED_CONSUMER_ENGINES = {
  E13: ["E14", "E29", "E35", "E36", "E37", "E38", "E40", "E41"], E09: ["E36", "E37", "E48"], E35: ["E29", "E31", "E32", "E49"], E41: ["E36", "E37", "E40"], E12: ["E17", "E19", "E47", "E48"],
  E16: ["E12", "E22", "E25", "E28", "E36", "E38"], E36: ["E16", "E25", "E38"], E15: ["E16", "E17", "E18", "E22", "E25"], E25: ["E26", "E28", "E29", "E30", "E36", "E38"], E28: ["E25", "E36", "E38", "E22"],
  E17: ["E12", "E19", "E22", "E38", "E47"], E22: ["E12", "E17", "E38", "E48"], E29: ["E30", "E31", "E32", "E49"], E31: ["E30", "E32", "E35", "E49"], E01: ["E02", "E04", "E10", "E11"], E04: ["E02", "E06", "E09", "E36"],
  E06: ["E02", "E05", "E07", "E33"], E21: ["E12", "E13", "E38", "E44"], E18: ["E13", "E15", "E17", "E36"], E19: ["E10", "E11", "E12", "E15", "E16", "E17", "E18", "E38", "E40", "E42", "E47"], E40: ["E24", "E31", "E35", "E36", "E38", "E39", "E49"],
  E39: ["E38", "E40", "E42"], E42: ["E40", "E48", "E49", "E50"], E45: ["E48", "E49", "E50"], E30: ["E25", "E31", "E32"], E37: ["E36", "E40", "E49", "E50"], E10: ["E11", "E12", "E19", "E38", "E49"], E11: ["E10", "E12", "E19"],
};
