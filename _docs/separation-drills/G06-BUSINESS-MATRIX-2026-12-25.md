# G06 business-level drill — per-endpoint matrix and enumerated remaining list

DeepSeek, 25 Dec 2026. Gate text (clinic `_docs/launch-gates/v20-1-evidence-ledger.json`): "Stop Marketplace runtime and block its endpoints in isolated TEST; direct provider operations continue; no hidden Marketplace traffic".

Method: on the TEST host (SSM, `docker stop kx-test-platform-api-1`) stop the Marketplace API; probe the rows below; start it again (`health 200`).
Evidence: `G06-business-<UTC>.json` artifacts (PARTIAL, REAL_TEST). From 25 Dec the report is ONE FYI per day or per provider/marketplace code change — not per TEST build.

## Per-endpoint matrix (measured while the Marketplace API was stopped)

| # | Provider operation (endpoint) | Expected while Marketplace down | Measured | Status |
|---|---|---|---|---|
| 1 | GET https://api.test.kiorly.com/api/v1/specialties | OK | 200 | OK |
| 2 | GET https://api.test.kiorly.com/api/v1/care-types | OK | 200 | OK |
| 3 | GET https://admin.test.kiorly.com/api/v1/health/ready | MUST-FAIL (marketplace down) | 502 | OK |
| 4 | provider search /api/v1/search/providers | OK | not measured | REMAINING |
| 5 | provider profile /api/v1/providers/:id | OK | not measured | REMAINING |
| 6 | provider slots (/slots) | OK | not measured | REMAINING |
| 7 | booking intent/confirm flow | OK | not measured | REMAINING |
| 8 | review summary read (`reviewsPublic`) | DEGRADED-BY-DESIGN (503, flag) | not measured | REMAINING |
| 9 | analytics aggregate (`analyticsAggregate`) | DEGRADED-BY-DESIGN (503 -> zeros + analyticsDegraded) | not measured | REMAINING |
| 10 | growth slug / widget policy (`growthOwner`) | DEGRADED-BY-DESIGN (503) | not measured | REMAINING |
| 11 | no hidden Marketplace traffic (provider outbound calls to the Marketplace host during the stop window) | 0 | not measured | REMAINING |

## Enumerated remaining list (which rows fail and which handle-read file each maps to)
- Rows 4-7 (provider search/profile/slots/booking): not measured — need synthetic TEST accounts / session credentials for the provider API; each is a provider-owned operation (no handle-read delegate).
- Row 8 review: `scripts/ratchet/handle-reads-contracts.json` delegate `review` -> contract `reviews.public-summary.v1` (handle reviewsPublic).
- Row 9 analytics: delegate `analyticsEvent` -> contract `analytics.event.v1` (handle analyticsAggregate).
- Row 10 growth: delegates `growthSlug`, `growthConfigVersion` -> contract `growthOwner` (growth.slug-projection.v1 / growth.widget-policy.v1).
- Row 11 no-hidden-traffic: not measured — needs a provider outbound counter/log read with the TEST role.
- Row 3 is a Marketplace endpoint (MUST-FAIL), not a provider operation.
