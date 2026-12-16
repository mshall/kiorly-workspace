# S06 period adjustments — as-closed vs adjusted review (16 Dec 2026)

**Status: read-only review; no code, flag or data changed.** This document is the remaining
"review as-closed vs adjusted gaps" item for the S06 row of the closure register
(`CLOSURE_REGISTER_V6.md:158`, status **FIXTURE_TESTED**). It does not promote S06.

**Evidence base**

- Clinic checkout read-only at **`cff15cd80b5418cfff36a2683ddf5203c9b76038`** (local
  `v6-clinic-entitlement-limits`); all `:line` citations below are against that SHA. The
  implementation landed in `#235` (commits `6e746be94`, `99b52e85`) with flag
  `clinic.period_adjustments_v1` (OFF). Files read: `period-adjustment.core.ts`,
  `ops-depth-period-adjustment.service.ts`, `ops-depth-daily-close.service.ts`,
  `daily-close.core.ts`, `daily-close-session.core.ts`, `ops-depth.controller.ts`,
  `feature-flag-keys.ts`, `prisma/schema.prisma`, `reports.service.ts`,
  `accountant-export.service.ts`, `compliance/void-revenue-adjustments.ts`, the two tests,
  `docs/FEATURE_FLAGS.md:42`, and Clinic's V5 register `_docs/v5-closure/CLINIC_REGISTER.md:15`.
- Workspace baseline `ae512f30`; S06 closure row and interim founder report
  (`FOUNDER_REPORT_V6_INTERIM_2026-12-16.md:25-27` "ما زال FIXTURE_TESTED مع مراجعة فجوة
  as-closed/adjusted").
- Test counts quoted are the recorded S06 row counts (core node 5/5, fin04 integration 9/9,
  local seeded Postgres) and the case names/assertions are from the test source. **The
  Clinic tests were not re-run in this review**; no hosted/CI run for this row was inspected.

---

## 1. What is implemented (with file:line)

### 1.1 Closed-period fingerprint captured on the adjustment

- Pure planner takes the closed-day list and returns the close identity it saw:
  `closed = i.closedDays.find((c) => c.day === i.originalDay)`; absent →
  `ORIGINAL_PERIOD_NOT_CLOSED` (`period-adjustment.core.ts:75-76`); success copies
  `originalCloseVersion: closed.version`, `originalCloseFingerprint: closed.fingerprint`
  (`period-adjustment.core.ts:92-93`), typed at `:15`, `:38-39`.
- Posting day rules: must not be in the future (`:77`), must be strictly after the original day
  (`:78`), and must not itself be closed (`:79`); negative/invalid `POSTING_BEFORE_ORIGINAL`,
  `POSTING_DAY_IN_FUTURE`, `POSTING_PERIOD_CLOSED` are explicit refusal codes
  (`:24-29`).
- Service loads `opsDailyClose` for `[originalDay, postingDay]` inside the transaction after
  the advisory lock, and passes them to the planner
  (`ops-depth-period-adjustment.service.ts:159-176`); persists version and fingerprint on the
  row (`:190-191`); returns them as `closedAtAdjustment` (`:91`); writes them into audit
  metadata (`:214-215`).
- Flag constant `PERIOD_ADJUSTMENT_FLAG = "clinic.period_adjustments_v1"` (`:15`); endpoints
  are `@RequiresFeature(PERIOD_ADJUSTMENT_FLAG)` (`ops-depth.controller.ts:140-159`); service
  also checks the flag (`ops-depth-period-adjustment.service.ts:70-72,116`); flag key exists
  in the registry (`feature-flag-keys.ts:356`).

### 1.2 Closed day is not mutated; reopen refused while the flag is ON

- `reopen` throws `PERIOD_CLOSED_USE_ADJUSTMENT` when periods are ON, with the message pointing
  to `POST /ops-depth/adjustments` (`ops-depth-daily-close.service.ts:265-268`).
- Posting writes only `financialPeriodAdjustment.create` and `auditLog.create`
  (`ops-depth-period-adjustment.service.ts:182-221`); no write to `opsDailyClose`, `revenueEntry`
  or `billingPayment`.
- `close()` with periods ON serializes against posting on `periodLockKey(clinicId)` and aborts
  with `PERIOD_CHANGED_DURING_CLOSE` if the count of adjustments dated to the day changed
  between read and persist (`ops-depth-daily-close.service.ts:239-245`); posting takes the same
  lock (`ops-depth-period-adjustment.service.ts:16-17,160`).
- `OpsDailyClose` stores only day, version, fingerprint, closedBy, closedAt, history
  (`prisma/schema.prisma:4579-4596`) — **no figures, no adjustment ids**.
- `preview` returns `adjustments` only while the flag is ON, otherwise `null`
  (`ops-depth-daily-close.service.ts:184-185`); `close` returns the day's adjustments and writes
  their ids to audit metadata `adjustmentsInPeriod` (`:215,255,258`).

### 1.3 Linked original ("compensation") reference

- Allowed original types are only `REVENUE_ENTRY` and `BILLING_PAYMENT`
  (`period-adjustment.core.ts:12`). The service looks the original up scoped to tenant **and**
  clinic (`ops-depth-period-adjustment.service.ts:146-154`), refuses if not found
  (`ORIGINAL_NOT_FOUND`, `:154`), refuses when the entry's real local day differs from the
  claimed `originalDay` (`ORIGINAL_DAY_MISMATCH`, `:155-157`), and passes the original's
  currency and magnitude into the planner (`:169-170`). Currency mismatch is refused in the
  core (`period-adjustment.core.ts:73`).
- Over-recovery bound: cumulative signed adjustments for the same original ref may not take the
  net below `-originalMagnitudeMinor`, counting earlier adjustments
  (`period-adjustment.core.ts:80-83`; prior sum loaded at
  `ops-depth-period-adjustment.service.ts:162,171`). Increases are uncapped. Amount must be a
  non-zero safe integer of minor units (`period-adjustment.core.ts:69-70`), currency `^[A-Z]{3}$`
  (`:71-72`), reason required (`:64-65`).
- Idempotency: `Idempotency-Key` required (`ops-depth-period-adjustment.service.ts:117-118`),
  key hashed with tenant + user (`:119`), canonical body hash (`:120`), replay returns the first
  row (`:105-110,121-122`), same key + different body → `IDEMPOTENCY_KEY_REUSED` (`:108`),
  unique-race handled via `P2002` re-read (`:125-130`).
- Roles: finance roles only (`:19,66-68`); refusals are audited as
  `PERIOD_ADJUSTMENT_REFUSED` (`:96-103`), posted rows as `PERIOD_ADJUSTMENT_POSTED`
  (`:201-221`).

### 1.4 As-closed vs adjusted view (what exists today)

- `dayAdjustmentView(day, rows)` splits rows into those **posted on** `day` (`postedDay === day`)
  and those that **later corrected** it (`originalDay === day`), each with per-currency totals,
  and emits a fixed note when corrections exist (`period-adjustment.core.ts:125-136`).
  `totalsByCurrency` never adds currencies (`:112-123`).
- `dayView` queries `OR: [{ postedDay: day }, { originalDay: day }]` (`:249-256`); `list` filters
  by `postedDay`, `originalDay` or posted range and returns per-currency totals
  (`ops-depth-period-adjustment.service.ts:229-246`); endpoints `GET/POST /ops-depth/adjustments`
  (`ops-depth.controller.ts:140-159`).
- The closed day's own view lists later corrections and a note, and returns no posted-in-period
  rows (`period-adjustment.core.ts:126-135`). That is the whole "as closed vs adjusted" surface:
  two lists of adjustment rows plus totals. There is no adjusted total
  (`asClosed + netMinor`), no reconciliation, no statement, no UI.

### 1.5 Re-export / other reports

- `ledgerToExportRows` maps ledger entries only (`daily-close-session.core.ts:26-28`);
  `reconcileExport` compares export rows to ledger rows only (`daily-close.core.ts:205-220`).
  `close()` falls back to `ledgerToExportRows(entries)` (`ops-depth-daily-close.service.ts:197`).
  Adjustments are not ledger entries and never appear in that export.
- Revenue/expense reports aggregate `revenueEntry` only (`reports.service.ts:268-295`);
  accountant export builds from `invoice`, `creditNote`, `billingPayment`
  (`accountant-export.service.ts:42-47`); neither reads `financialPeriodAdjustment`
  (repo-wide grep: the only production readers are the adjustment service itself and the
  daily-close preview/close hooks). The V5 register records the same: "no web UI; revenue/
  financial-intelligence reports other than the daily close do not yet read the table
  (UNVERIFIED)" (`CLINIC_REGISTER.md:15`).
- There is no server-side export endpoint for adjustments; `GET /ops-depth/adjustments` is the
  only read route (`ops-depth.controller.ts:148-159`).

**Evidence limitation (source-level):** `list()` does not call `requireEnabled()`
(`ops-depth-period-adjustment.service.ts:229-246`) — the flag is enforced on the route only —
and there is no web surface for adjustments anywhere in `apps/web/src` (grep for
`period_adjustments`/`/ops-depth/adjustments` returned only unrelated revenue-share statement
adjustments).

---

## 2. What the tests actually prove

### 2.1 Core node test — `period-adjustment.core.node.test.ts` (5 cases, pure, no I/O)

| Case (line) | Proved |
|---|---|
| posts to open day, records ref + close version/fingerprint it saw (`:26-42`) | The planner passes the supplied `{version: 2, fingerprint: "fp-10"}` through to the plan object; it does not derive or verify a fingerprint. |
| each refusal has its own explicit code (`:44-64`) | The validation envelope: reason, kind, ref type/id, amount, currency pattern, currency mismatch, invalid dates, original-not-closed, future day, same/earlier posting day, closed posting day. |
| may not take back more than original, counting earlier adjustments; increases allowed (`:66-73`) | Bound arithmetic including `priorAdjustedMinor` and uncapped increases. |
| day views: posting day carries adjustment, closed day only lists it as later correction (`:75-90`) | The list-split contract and note; no total is derived from ledger + adjustments. |
| totals never add currencies together (`:92-99`) | Per-currency grouping only. |

### 2.2 Integration test — `fin04-period-adjustments.integration.test.ts` (9 cases, real Postgres)

Proved:

- Flag OFF → `FEATURE_DISABLED` and nothing written (`:85-90`).
- Posting to open `today` from a closed original 3 days earlier returns
  `postedDay=today, originalDay, amountMinor=-5000, currency=EGP` and
  `closedAtAdjustment = { version: 2, fingerprint: "fp-closed-original" }` (`:92-106`);
  the `OpsDailyClose` row is byte-identical after, including `updatedAt` and `history`
  (`:99-100`), and the original `RevenueEntry.netAmount` is still 200 (`:101-102`); the audit
  metadata carries the fingerprint (`:103-105`).
- Refusals are explicit and audited: claimed day ≠ real entry day (`ORIGINAL_DAY_MISMATCH`),
  open original day, same-day posting, future posting day, closed posting day; ≥ 5
  `PERIOD_ADJUSTMENT_REFUSED` rows (`:108-120`).
- Input refusals: reason, kind, zero/NaN amount, currency mismatch, invalid ref type, unknown
  entry, **another clinic's entry** (`ORIGINAL_NOT_FOUND`), non-finance role, missing
  idempotency key (`:122-133`).
- Over-recovery across sequential adjustments: 200 original, −50 already → −160 refused,
  −150 accepted (total 200), then −1 refused (`:135-140`).
- Idempotency: same key + same body → same id, `idempotentReplay: true`; changed body with
  same key → `IDEMPOTENCY_KEY_REUSED`; two parallel same-key posts yield one row
  (`:142-154`).
- Preview visibility: today's `postedInPeriodTotals` are EGP −20000 and AED 1500; the closed
  day's preview still shows `closed.fingerprint === "fp-closed-original"`, has 0
  `postedInPeriod`, `correctingThisDay.length === today.postedInPeriod.length`, and a note;
  `list({originalDay})` totals EGP −20000 (`:156-169`).
- With the flag ON, reopening the closed day refuses `PERIOD_CLOSED_USE_ADJUSTMENT`; with the
  flag OFF the legacy reopen path runs (refused for a different reason: no valid export) and
  the stored fingerprint is still `"fp-closed-original"` (`:171-178`).
- Closing the adjusted `today` returns `adjustments.postedInPeriod.length >= 3`, the
  `OPS_DAILY_CLOSE` audit metadata lists exactly those ids, and afterwards posting to the
  closed day (default posting day, or explicit `originalDay`) fails `POSTING_PERIOD_CLOSED`
  (`:180-190`).

Not proved (important for acceptance):

1. **The fingerprint is a literal, not a real close.** The test inserts
   `prisma.opsDailyClose.create({ ..., day: originalDay, version: 2,
   fingerprint: "fp-closed-original", history: [{ v: 1 }, { v: 2 }] })` directly
   (`fin04-period-adjustments.integration.test.ts:75`). No test runs `close()` to produce a
   `buildDailyClose` fingerprint and then posts an adjustment against it, so the link
   "adjustment fingerprint = the closed day's actual computed fingerprint" is never exercised
   end to end. Likewise the core fixture is hand-written (`period-adjustment.core.node.test.ts:5`).
2. **Never re-validated.** No test (or code) compares a stored `originalCloseFingerprint` /
   `originalCloseVersion` with the current `OpsDailyClose` row. Test `:171-178` shows that with
   the flag OFF the legacy reopen path is allowed; nothing checks what happens to an adjustment
   linked to a close version that was later superseded and the flag re-enabled.
3. **The close/post race is untested.** `PERIOD_CHANGED_DURING_CLOSE` and the
   `period-close:{clinicId}` advisory lock serialization exist in code
   (`ops-depth-daily-close.service.ts:239-245`, `ops-depth-period-adjustment.service.ts:16-17,160`)
   but no test forces an adjustment to land between `loadLedger` and persist.
4. **No adjusted-total assertion.** Preview is asserted for row lists, totals of adjustment
   rows, the frozen fingerprint and the note (`:156-169`); no test asserts an adjusted figure
   equal to as-closed figure + adjustments. `preview` itself returns only
   `ledgerEntryCount`, `exportRowCount`, `splitTotals`, `visits`, `overpayments` and
   `adjustments` — not the `DailyClose` figures (`ops-depth-daily-close.service.ts:175-186`).
5. **No export/re-export assertion.** Both `close()` calls in the test pass
   `exportRows = undefined` (`:182`), so the export is derived from the ledger only; no test
   checks that adjustments survive or appear in an export, nor that a re-export reconciles.
6. **No post-close ledger-mutation test.** Nothing checks that the referenced revenue entry
   (or any other entry of the closed day) cannot be changed after close; the code does not
   prevent it (see G2).
7. **No scale/limit test.** `dayView` and `list` use `take: 1000` without pagination
   (`ops-depth-period-adjustment.service.ts:242,253`); totals would silently cover only the
   first 1000 rows.
8. **Evidence level.** The register's counts are local runs against seeded Postgres; no
   hosted/CI evidence for this row exists and none was re-run for this review.

---

## 3. Verdicts for each sub-requirement

| # | Sub-requirement for "as-closed vs adjusted" acceptance | Verdict | Basis |
|---|---|---|---|
| R1 | Adjustment records the closed period identity it saw (original day, close version, close fingerprint) | **VERIFIED** (fixture) | `period-adjustment.core.ts:75,92-93`; `ops-depth-period-adjustment.service.ts:190-191,91`; test `:92-106` (but the fingerprint is a literal, see G6). |
| R2 | Closed day is never mutated; reopen refused while `clinic.period_adjustments_v1` is ON | **VERIFIED** (fixture) | `ops-depth-daily-close.service.ts:265-268`, `ops-depth-period-adjustment.service.ts:182-221`; test `:99-102,171-178`. Caveat: only while the flag is ON, and only the `OpsDailyClose` row — the day's revenue ledger is not protected (G2). |
| R3 | Linked compensation: adjustment references an existing original in the same tenant/clinic/day/currency, over-recovery bounded, idempotent, refused refusals audited | **VERIFIED** (fixture) | `period-adjustment.core.ts:12,68,73,80-83`; `ops-depth-period-adjustment.service.ts:146-157,162,171,105-131`; tests `:108-154`. Limited to `REVENUE_ENTRY`/`BILLING_PAYMENT`; no compensating ledger entry is posted. |
| R4 | As-closed vs adjusted presentation: closed day stays as closed, shows later adjustments; posting day carries them; per currency | **PARTIAL** | Lists/totals/note exist (`period-adjustment.core.ts:125-136`) and are tested (`:156-169`); but no adjusted totals or reconciliation, no stored as-closed figures (`schema.prisma:4579-4596`), preview exposes no `DailyClose` figures (`ops-depth-daily-close.service.ts:175-186`). |
| R5 | Adjusted figures reflected in financial reporting/ledger (P&L, revenue reports, accountant export) | **NOT_FOUND** | Adjustments are only rows in `FinancialPeriodAdjustment`; `reports.service.ts:268-295` reads `revenueEntry` only; `accountant-export.service.ts:42-47` reads invoices/credits/payments; Clinic V5 register `CLINIC_REGISTER.md:15` says other reports do not yet read the table. |
| R6 | Re-export of the closed/adjusted period: export includes adjustments and reconciles to the adjusted position | **NOT_FOUND** | `ledgerToExportRows`/`reconcileExport` are ledger-only (`daily-close-session.core.ts:26-28`, `daily-close.core.ts:205-220`); `close()` only reconciles the ledger export (`ops-depth-daily-close.service.ts:197,202-212`); no adjustment export route (`ops-depth.controller.ts:140-159`); no test. |
| R7 | Operator-facing/API surface and flag fail-closed | **PARTIAL** | `POST/GET /ops-depth/adjustments` + preview/close hooks exist; no web UI anywhere (V5 register: "no web UI"); `list()` lacks a service-level `requireEnabled()` (`ops-depth-period-adjustment.service.ts:229-246`), flag is route-only. |
| R8 | Evidence sufficient to close the "as-closed vs adjusted" acceptance item | **PARTIAL** | Core node 5/5 + integration 9/9 local (per register), but literal fingerprint, untested lock race, no adjusted-total/export assertions, no hosted/CI re-run. S06 must stay **FIXTURE_TESTED**. |

**Overall verdict: PARTIAL.** The period-adjustment core (fingerprint capture, immutability of the
close row while the flag is on, linked original reference, idempotency, per-currency adjustment
list) is implemented and fixture-tested. The **as-closed vs adjusted** acceptance item is not
closed: there is no adjusted figure or statement that reconciles as-closed + adjustments, the
as-closed figures are not stored or reproducible from the close record, and no report or
re-export reads the adjustment table.

---

## 4. Remaining gaps (with evidence)

- **G1 — As-closed figures are not stored or reproducible.** `OpsDailyClose` persists only
  `version`, `fingerprint`, `closedBy`, `closedAt`, `history` (`prisma/schema.prisma:4579-4596`).
  `preview` re-loads the live ledger each time (`ops-depth-daily-close.service.ts:169`) and
  returns only counts, not figures. You cannot render "as closed: X, later adjustments: Y,
  as adjusted: Z" from stored data.
- **G2 — The closed day's ledger can still drift under its frozen fingerprint.** Revenue void
  paths rewrite rows unconditionally: `voidPostedRevenues` sets `status: VOID, grossAmount: 0,
  netAmount: 0` (`compliance/void-revenue-adjustments.ts:16-31`), and no revenue mutation path
  checks `OpsDailyClose` or `FinancialPeriodAdjustment` (repo-wide grep over
  `compliance/`, `billing/`, `revenue-share/`, `invoices/`, `operations/` finds no period
  check). The close row then keeps a fingerprint that no longer describes the ledger, while
  preview recomputes from the mutated ledger (`ops-depth-daily-close.service.ts:165-186`).
- **G3 — Adjustments never reach the ledger or any report except the daily-close hook.**
  `postOnce` creates only `financialPeriodAdjustment` + `auditLog`
  (`ops-depth-period-adjustment.service.ts:182-221`). P&L/revenue reports aggregate
  `revenueEntry` (`reports.service.ts:268-295`); accountant export uses
  invoices/credits/payments (`accountant-export.service.ts:42-47`). Only `preview`/`close`
  (`ops-depth-daily-close.service.ts:185,215,255,258`) and `GET adjustments` expose them.
- **G4 — No adjusted arithmetic or reconciliation.** `dayAdjustmentView` returns raw
  `postedInPeriod`/`correctingThisDay` lists and their totals plus a note
  (`period-adjustment.core.ts:126-136`); nothing computes as-closed total + adjustment net =
  adjusted total, checks it against the close fingerprint, or surfaces a difference.
- **G5 — Re-export is absent.** The only export concept is the accountant row export
  reconciled to the ledger (`daily-close.core.ts:205-220`,
  `daily-close-session.core.ts:26-28`), and the ledger is only `revenueEntry` rows
  (`ops-depth-daily-close.service.ts:64-130`). Adjustments are not export rows, not in the
  accountant file, and have no server-side export endpoint or CSV/PDF output.
- **G6 — Fingerprint links are never revalidated and can be superseded.** The service stores
  `originalCloseVersion`/`originalCloseFingerprint` at posting time and never reads
  `OpsDailyClose` again for that adjustment. With the flag OFF, `reopen` follows the legacy
  path (`ops-depth-daily-close.service.ts:265-268`, proved by test `:171-178`), so a closed
  day referenced by an adjustment can be reopened and re-closed with a new version/fingerprint;
  after the flag is turned back ON nothing marks those adjustment links stale or refuses new
  adjustments against the new close. The tests' fingerprint is a hard-coded string
  (`fin04-period-adjustments.integration.test.ts:75`), so this lifecycle is untested.
- **G7 — No flag-OFF consistency guard.** While the flag is OFF, adjustments are hidden from
  preview (`ops-depth-daily-close.service.ts:185`) and the legacy reopen is allowed, yet the
  `FinancialPeriodAdjustment` rows remain; there is no rule preventing a reopen of a day that
  has linked adjustments, nor a read path that shows them.
- **G8 — Test hardening gaps.** No test derives a real fingerprint via `close()`; no test
  exercises the `PERIOD_CHANGED_DURING_CLOSE` advisory-lock race
  (`ops-depth-daily-close.service.ts:239-245`); no test asserts an adjusted total or a re-export;
  no test covers post-close revenue edits; counts are local only.
- **G9 — Silent 1000-row truncation.** `list` and `dayView` both use `take: 1000` with no
  pagination (`ops-depth-period-adjustment.service.ts:242,253`); totals over the returned rows
  would understate a busy clinic's period.
- **G10 — No operator UI.** Adjustments exist only as API routes; `apps/web/src` has no
  period-adjustment screen (and the V5 register records "no web UI").

---

## 5. Next steps (short, ordered)

1. **Define and build the "as-closed vs adjusted" statement:** persist an as-closed snapshot
   with the close (at least per-currency netBilled/collectedNet and entry ids, or a frozen
   ledger snapshot) and compute `asAdjusted = asClosed + net adjustments` per currency for the
   closed day and for the posting day; add a node test for the arithmetic and an integration
   test over a real `close()`-produced fingerprint.
2. **Freeze the closed period in the ledger:** make revenue mutations (void, adjust, detach)
   refuse or redirect to a dated adjustment when the day is closed and the flag is ON; add an
   integration test that a closed day's `RevenueEntry` rows cannot change under a frozen close
   fingerprint.
3. **Let reports and exports read adjustments:** at minimum include adjustments in the daily
   close view/statement and the accountant export, or explicitly document them as excluded;
   add a server-side adjusted-period (re-)export (ledger rows + adjustment rows with original
   day/ref, close version/fingerprint) and reconcile it in a test.
4. **Revalidate fingerprint links:** on posting and on day views compare
   `originalCloseVersion`/`originalCloseFingerprint` with the current `OpsDailyClose`; mark or
   refuse stale links. Decide the flag-OFF policy (e.g. block reopen of days with linked
   adjustments) and test the flag toggle sequence.
5. **Harden the tests:** produce the fingerprint by calling `close()` with a real ledger in the
   integration fixture (not the literal `"fp-closed-original"`); add a concurrent
   close-vs-post test for `PERIOD_CHANGED_DURING_CLOSE`; add limit/pagination tests; re-run
   node + integration on CI and record hosted/CI evidence for the S06 row.
6. **Surface and flag parity:** add `requireEnabled()` inside `list()` for direct-service
   parity, and (if in scope) a web UI for listing/ posting adjustments and viewing the
   as-closed vs adjusted statement. Keep S06 at **FIXTURE_TESTED** until steps 1–5 land and are
   re-run; this review makes no flag, code, or deployment change.
