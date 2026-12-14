# North stars and funnel events, final definitions (slice F, 12 December 2026)

Targets in the founder prompt are pilot hypotheses, not results. Each needs a baseline, sample size, window and exclusions before it is read. Demo, test and staff traffic are excluded from every cohort. Nothing here is measured yet, so no value is given.

## North star 1: monthly distinct completed care journeys with required steps resolved

Unit: one journey = one person, one care episode (a booking and what it needs). Counted once, in the month its last required step resolves. A journey that is reopened is the same journey.

| Step | Class | Resolved when |
|---|---|---|
| Booking confirmed | required | the provider's calendar holds the slot |
| Attendance recorded | required | arrived or no-show recorded by the facility |
| Visit completed | required | consultation or service closed by the provider |
| Payment settled | required when a fee was shown | paid, or waived by the provider with a reason |
| Result or document available | required when something was ordered | released to the patient and opened, or the patient declined it |
| Prescription fulfilment | required when one was issued | collected or delivered, or recorded as declined |
| Follow-up | optional | booked, or closed with a reason |
| Review | optional | submitted or skipped; never blocks completion |
| Insurance claim | externally completed | counted resolved when the insurer or payer outcome is recorded; the journey is not held open past 30 days for it |
| Item the patient declined (result, prescription, follow-up) | declined | recorded with a timestamp; counts as resolved, shown separately |
| Step done outside Kiorly (lab or pharmacy not on Kiorly) | externally completed | recorded by the facility or the patient; counts as resolved, shown separately |

Double counting rules: key is (person, episode); a family member is a separate person; a rebooking after cancellation is the same episode until a visit completes; a transfer to another facility continues the episode.

## North star 2: weekly active facilities completing meaningful operational work

A facility is active in a week when, on at least 3 distinct days, it completes at least one of: a visit closed, a queue ticket resolved, an order or result released, an invoice or collection recorded. Logins, page views and settings changes do not count. Eligible = live, not paused, not in setup. Counted once per facility per week.

## Funnel events (anonymous, allowlisted)

Marketing layer (consented, aggregate): home_viewed, search_started, results_viewed (size bucket), provider_viewed, booking_started, booking_confirmed, waitlist_optin, app_download_clicked, business_link_clicked. Properties allowed: surface, locale, platform, variant, market, care_type, result_bucket, channel. Never: names, contacts, clinical attributes, free text, search terms, document links, identifiers, query strings.

Wired in code today: home_viewed, search_started, results_viewed, booking_started, waitlist_optin (FIXTURE_TESTED). Not wired: provider_viewed, booking_confirmed (server fact), app_download_clicked, business_link_clicked.

Server facts (first-party, not sent to marketing tags): BookingInitiated, BookingConfirmed, BookingAttended, PatientRegistered, ReferralInviteShared, MessageOptOut, ComplaintFiled, PageError, PageSlow, BookingCancelled. Missing server fact: distinct new activated account by channel, launch-interest registration (BLOCKED on contracts).

## Stage definitions to keep technical failure apart from abandonment

A stage ends in exactly one of: advanced, abandoned (no action within the visit and 30 minutes), failed (the system returned an error or timeout, recorded as PageError or a booking failure). Abandonment is never counted as failure and failures are never counted as abandonment. Only cohorts older than the observation window are evaluated.

## Cost per completed first visit by channel

(channel spend + support minutes x agreed cost per minute) / completed first visits from distinct new activated accounts in that channel. Support cost needs a recorded rate; none exists, so the figure stays unknown.
