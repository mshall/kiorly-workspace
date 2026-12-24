# Changelog

## 0.1.5 (23 Dec 2026)

Additive (ADR-212 rule 1, D-G, PR 2). `price-book.ts` behaviour is unchanged; `PriceBookError` gains the codes PRICE_VALID_FROM_REQUIRED, PRICE_RANGE_INVALID, PRICE_OVERLAP, PRICE_AMBIGUOUS.

- New `price-schedule.ts`: `ScopedPlanPrice` (tenant, cohort, timezone, supersedesId), `schedulePlanPrice` (mandatory validFrom, optional validTo, scheduled future versions, no overlap, replay-safe, one currency per segment, never silently closes a later row), `resolveScopedPrice` (deterministic, most specific scope wins, null when none, PRICE_AMBIGUOUS on corrupt data), `validatePriceSchedule` (health check of stored rows), `startOfLocalDay` (date-only boundary in the market's IANA zone, DST-safe), `rangesOverlap`, `segmentKey`.
- Products still enforce the invariant in their own database (per-segment advisory lock + exclusion constraint on the range); this module is the rule logic only.

## 0.1.4 (16 Dec 2026)

- Build tooling (D-F, 23 Dec 2026): `build.mjs` pins `typescript@5.9.3` exactly (was the floating `typescript@5`), `scripts/repro-check.mjs` builds and packs twice and fails unless both tarballs are byte-identical (`--expect <sha256>` also proves a published tarball is rebuildable), and `test/build-pin.test.ts` guards the pin. The compiled output is unchanged: rebuilding 0.1.3 from commit `b96dd0f0` with the pinned compiler gives the committed 0.1.3 tarball byte for byte (sha256 `14bebbe878e97583f2a15ac0c4df9522466825330bad68c3685db8d6e1b6a029`), so 0.1.3 needs no corrected version and stays as published.

- `businessBalanceAffordability` / `BusinessBalanceLot` (V8 P03/P09 seed): pure server-side affordability and shortfall from eligible Business Balance lots. Enforces one currency, seller legal entity, country, product and expiry scope; reservations are earmarks (own counted once, other-purpose holds excluded); discloses minimum top-up, fee, net credit and excess. Fixtures only; no provider, ledger writer or UI yet.

## 0.1.3 (4 Dec 2026)

- `SubscriptionEngine.readiness(orgId)` (provider onboarding, ADR-109 OB-16): subscription readiness for the software-subscription activation gate. Ready when the subscription is ACTIVE and either on Lite or with a payment method on file. Reason codes: ORG_NOT_FOUND, PAST_DUE, SUSPENDED, NO_PAYMENT_METHOD.

## 0.1.2 (4 Dec 2026)

Requested by close-pharmacy for its price books.

- `nextPrice` is append-only. A new version must start strictly after the newest existing version of that item, otherwise it throws `PriceBookError` `PRICE_NOT_AFTER_LATEST` with { newestEffectiveFrom, newestVersion }. Before, it could close a row at a time before that row's own start.
- `nextPrice(..., { skipUnchanged: true })` returns { unchanged: true } when the amount and currency equal the open row, so nothing is written. Without the option, the return shape is the same as before, plus `unchanged: false`.
- New `nextPlanPrice`, which applies the same rules to plan prices.
- Price errors are typed (`PriceBookError`: PRICE_NOT_AFTER_LATEST, PRICE_CURRENCY_MISMATCH, PRICE_NEGATIVE) instead of `RangeError`.

## 0.1.1 (4 Dec 2026)

Additive, from close-lab's adoption of 0.1.0 (kiorly-lab b13d1f6).

- `KiorlyPayBillingCharge` accepts `opts.isConfigError`, and `classifyPayError` also recognises `CONFIG_ERROR_CODES` and error names like `*NotConfigured*`. Before, only the code `PROVIDER_NOT_CONFIGURED` was recognised, so another product's configuration error read as "pending". That was safe for money, but an operator never saw it. Now the renewal records `renewal_charge_error` and withdraws the invoice.
- README: Postgres stores insert invoices and notices with `ON CONFLICT DO NOTHING`, and never catch P2002 inside the transaction (it aborts the transaction). The known ledger limit (no transaction handle, no posting key) is listed.

## 0.1.0 (4 Dec 2026)

First published version, extracted from the Kiorly Lab and Kiorly Pharmacy local kernels and subscription services.

### Modules

- **Plans and entitlements:** `PlanCatalog`, `decideEntitlement`, `checkLimit`, `KernelEntitlements`.
- **Price book:** `resolvePrice`, `nextPrice`, `planPriceFor`.
- **Policy:** the SUB-01 subscription policy, under the products' names.
- **Billing:** the billing port, with the mock, Kiorly Pay and mode-selected adapters. Live payments are OFF by default.
- **Store:** the `SubscriptionStore` port and `MemoryStore`.
- **Lifecycle:** `SubscriptionEngine`, covering activation, renewal, dunning, downgrade to Lite and the Kiorly Pay callback, with post-commit hooks.
- **Ledger:** ledger balances, the credit wallet and order settlement.

### Fixes relative to the products' copies

- A charge error withdraws the fresh invoice. Pharmacy's copy didn't.
- Monthly periods clamp to the month's end.
- Late callbacks after a downgrade no longer make a Lite organisation past due, and are never counted as a renewal.
- Dunning and callback writes are conditional.
- Money is in minor units with the currency's own exponent.

### Tests

18 tests, all fixture-based:
- money and state invariants over a 400-day randomised run, which passes for 26 seeds;
- red-then-green proofs for the charge-error withdrawal, the month-end clamp and the late callbacks.
