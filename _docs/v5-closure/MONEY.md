# V5 closure: money (no duplicate posting, no cross-currency totals)

Clinic repo `mshall/kiorly-clinic`, PR #230. Synthetic data only. Labels: FIXTURE_TESTED (command run, result below). DB-level idempotency suites are run by the PR CI job, see CI line.

## Defects found and fixed at the root

| ID | Defect | Where | Fix | Red/green |
|---|---|---|---|---|
| MONEY-01 | `dayCloseSplit` added applied, unapplied-credit and suspense minor units across currencies into one scalar (EGP 500 + AED 500 = 1000), and counted a replayed `paymentId` twice | `apps/api/src/enterprise/overpayment.core.ts` (V5 FIN-05, merged in #228) | per-currency `byCurrency`; scalars are null when more than one currency; same paymentId counted once (`replays`), a replay with different currency/amounts is reported in `conflicts` and not counted | `enterprise/v5-money-closure.node.test.ts` |
| MONEY-02 | Clinic "today" `collected` and the assistant today snapshot `collectedToday` used one `aggregate` over `RevenueEntry.netAmount` for every currency | `dashboard/dashboard.service.ts` `clinicToday`, `assistant/assistant-scoped-queries.service.ts`, `assistant-live-data.service.ts` | `groupBy currency`; `collected` null when mixed plus `collectedByCurrency`; web tile (`dashboard-page.tsx`, `api-hooks.ts`) shows per-currency amounts; assistant lists amounts per currency | same file, "clinic 'today' collected is per currency" |

MONEY-02 is a real fix that should ship, but only changes output for a tenant with posted revenue in more than one currency (single-currency tenants see the same number). The Clinic main merge uses `[skip ci]`, so the live pilot is not deployed by this stream; it ships with the next authorised deploy.

## Tests (all FIXTURE_TESTED)

| Property | Test | Result |
|---|---|---|
| Mixed currencies never summed (`singleCurrencyTotal` null, `totalsByCurrency` per currency) | `apps/api/src/enterprise/v5-money-closure.node.test.ts` | pass |
| Day-close split per currency; open exceptions in two currencies not summed | same | pass |
| Replay of a plan (same paymentId) counted once; conflicting replay reported | same | pass |
| `planPayment` deterministic per key (same key, same journal, exception id `exc:<paymentId>`) | same | pass |
| `ledger.open` twice keeps one; `resolveExcess` twice (also after branch close) posts once; different action refused; owner cannot approve own exception | same | pass |
| Replayed revenue row (same id) posts to daily close once; foreign-currency row excluded and reported | same (revenue-ledger adapter + `buildDailyClose`) | pass |
| Clinic today collected per currency (EGP + AED gives null + both rows; one currency keeps scalar; none is 0) | same (in-memory Prisma stub) | pass |
| Prior suites kept: FIN-05 overpayment, V4-P0-FIN financial integrity, daily close | `overpayment.node.test.ts`, `financial-integrity-r01-r04.node.test.ts`, `ops-depth/daily-close.node.test.ts` | pass |

Command: `cd apps/api && node --import tsx --test src/enterprise/v5-money-closure.node.test.ts src/enterprise/overpayment.node.test.ts` gave tests 22, pass 22, fail 0 (15 Dec 2026). `bash scripts/j01/j01-l2.sh` record `J04.07.l2` ran 63 tests across the four money files: PASS.

## Existing DB-level idempotency suites (run by CI, not locally)

`apps/api/src/e31-ledger-invariants.integration.test.ts` (credit grant/consume same key posts once, split payment Idempotency-Key replay posts nothing, paying a balance twice refused) and `billing/qa02-billing-money-path.integration.test.ts` need Postgres. No local Postgres or Docker daemon was used here; their result is the PR #230 CI job (see PR checks). Until it is green they are UNVERIFIED for this tip.

## Read-path audit

Searched the Clinic API for aggregates over money: dashboard group overview, reports (`reports-aggregation.ts` `mergeCurrencyTotals`), revenue, operations, nurse metrics (currency-guarded), mobile (`otherCurrencies`) are per currency. Not exhaustively proven: `billing/claims.service.ts` lines 173 and 247 sum claim lines inside one batch whose `currency` is a single column, so they are same-currency by construction; `operations.service.ts` groups by currency in the same query. Remaining services were not individually audited: UNVERIFIED.
