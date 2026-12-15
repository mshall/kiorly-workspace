# P0-11 concurrent booking and P0-10 receptionist browser verification (16 Dec 2026)

## P0-11 concurrent booking: FIXTURE_TESTED (local private Postgres 16, container on 127.0.0.1:55960)
Command: `cd apps/api && node --import tsx --test --test-concurrency=1 src/marketplace/p0-concurrent-booking.integration.test.ts src/appointments/e13-booking-concurrency.integration.test.ts`
Result: tests 9, pass 9, fail 0. Clinic PR mshall/kiorly-clinic#232 (merged, `[skip ci]`).
Barrier-released (not sleeps), N = 12: one slot, parallel holds -> 1 hold row, losers SLOT_TAKEN; parallel bookings -> 1 appointment, losers SLOT_TAKEN, 0 holds left;
hold + parallel confirms -> 1 appointment, 0 live holds; one idempotency key raced -> one appointment id; marketplace x4 racing front desk x4 -> 1 winner, losers 409.
No product defect found (advisory-lock design holds). Hosted kx-test: HOSTED UNVERIFIED (no authenticated harness / secrets available to this run).

## P0-10 receptionist / kiosk browser flows: LOCAL_VERIFIED
Local dev stack (API :3010, web :5174) on a private DB `test_p0`, repo demo seed accounts only.
Command: `cd apps/web && PLAYWRIGHT_NO_SERVER=1 PLAYWRIGHT_BASE_URL=http://127.0.0.1:5174 npx playwright test fs02-front-desk-check-in.spec.ts onboarding-kiosk.spec.ts onboarding-emergency.spec.ts --workers=2`
Result: 20 passed (35.8 s). Covers receptionist check-in (tablet, phone, keyboard-only, bad transaction ID), kiosk (Arabic/RTL, check-in by phone+DOB, appointment lookup, idle wipe, revoked session, axe AA x4), emergency chart open and check-in.
Gaps: "opening hours" and "address" answers are an AI-receptionist feature (excluded, not run). Screenshots not captured (Playwright default only keeps them on failure; none failed). Hosted kx-test: HOSTED UNVERIFIED (sign-in needs secrets).
