# Provider-led acquisition loop (slice F, 12 December 2026)

Rules only: no AI, no model, no inferred health data. Everything below is an explicit rule, a template, a scheduled job or an accountable person. Providers stay mock or sandbox; nothing here sends a real message.

## What exists in code (read on 12 Dec) and what is added

| Piece | State | Where |
|---|---|---|
| Public booking link for a provider with a channel (`ch`: provider_link, qr, widget, referral) | BUILT, FIXTURE_TESTED (marketplace PR 113) | `lib/provider-links.ts`, `ProviderShareQr` |
| QR of that link | BUILT (reuses the referral QR image component) | `components/provider/ProviderShareQr.tsx` |
| First-touch channel kept for the visit and sent as an anonymous aggregate | BUILT, FIXTURE_TESTED | `lib/analytics.ts` |
| Clinic-issued referral link codes with attribution (PROVIDER_LINK) and 72 h signed tokens | EXISTS (server) | `apps/api/src/growth/links/*` |
| Patient referral invite QR and family invite API | EXISTS | `InviteQr`, `CareFamilyInviteBody` |
| Embeddable widget | EXISTS (its own app and Playwright job) | `apps/widget` |
| Appointment confirmation, one-tap rebooking | owned by slices A to C; not changed here | n/a |
| Queue link, result access link, prescription access link | NOT BUILT here: they open sensitive state, so they are sign-in gated one-time links resolved inside the patient app; needs Clinic events and the messaging hub (see "Transactional links") | missing |
| Provider-facing screen that shows the QR and link | NOT BUILT: lives in the Clinic and Business apps | missing |

## Two kinds of link, never mixed

| | Public share link | Transactional link |
|---|---|---|
| Who gets it | anyone (poster, card, public message, widget) | one named patient or their consented family member |
| Content of the address | public profile path and, at most, `?ch=<channel>` | an opaque one-time token only |
| Opens | the public profile (open times, fee, book) | after sign-in: queue position, result, prescription |
| May appear in marketing analytics | channel only | never; the token is stripped by `scrubUrl` and not sent |
| Checked by | `isPublicShareLink` (https, no credentials, no fragment, one key `ch`, profile path only) | API token service, expiry, single use, revocation |

No name, contact, appointment, queue number, result, diagnosis or clinical word is ever placed in a link, a link preview or a tracking parameter. A notification text for a result says only that something is available and asks the person to sign in.

## Permissions through the platform messaging hub (single sender)

| Purpose | Examples | Needs marketing consent | Quiet hours 21:00 to 09:00 Africa/Cairo |
|---|---|---|---|
| TRANSACTIONAL | confirmation, queue called, rebooking offer for a slot the person asked about | no | may send, urgent only |
| REMINDER | upcoming appointment | no (opt-out honoured) | held until 09:00 |
| CLINICAL / SECURITY | result available, sign-in code | no | may send |
| MARKETING | referral campaign, new-service notice | yes, per channel, withdrawable in one step | held; never sent without consent |

Rules on top of the existing consent gate: one message per event key (deduplication), a delivery status per attempt (queued, sent, delivered, failed, withdrawn), at most 3 attempts then stop and show the item to staff, fallback channel order set per organisation (WhatsApp sandbox, SMS, e-mail, push) and used only when the first channel reports failure, a withdrawal on any channel stops marketing on all channels at once. Family invitations send nothing until the invited person has consented; the inviter sees only "invited", "accepted" or "declined".

## Metrics (names for the allowlist; counts only)

- `distinct_new_activated_accounts` by channel (organic, provider_link, qr, widget, referral, paid): an account counts once, on its first completed activation, and never again as a repeat user or an existing account. Not computed in this repository; needs a server rule (BLOCKED on the shared contracts event list).
- Visits, repeat users and existing accounts are reported separately and never added to the line above.
- Cost per completed first visit by channel (organic, provider-led, paid) including support minutes: formula defined in `measurement/NORTH_STARS_AND_FUNNEL.md`; no figure exists yet and none is claimed.

## Status

Pieces marked BUILT are local fixtures. Nothing is deployed by this document. Queue, result and prescription links, the provider-facing QR screen, delivery status and fallback tests are open and listed in matrix F (11.11 to 11.14).
