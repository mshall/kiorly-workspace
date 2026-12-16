# S06 as-closed snapshot — implementation proposal (16 Dec 2026)

**Status: proposal only; no code, schema, migration, flag, test or data was changed by this task.**
This document answers the gaps G1–G9 of the round-35 S06 review
(`S06_PERIOD_ADJUSTMENT_REVIEW_2026-12-16.md`, verdict **PARTIAL**). It is the "persist as-closed
snapshot, freeze closed ledger, reports/exports read adjustments, revalidate fingerprints" next
action recorded on the S06 row (`CLOSURE_REGISTER_V6.md:160`). S06 stays **FIXTURE_TESTED** until
the slices below land and are re-run on CI/hosted evidence.

**Evidence base (read-only)**

- Clinic checkout `v6-clinic-entitlement-limits` read at **`e2e3d6ba68`**. `git diff
  cff15cd80b5418cfff36a2683ddf5203c9b76038..HEAD -- apps/api/src/ops-depth
  apps/api/src/compliance apps/api/src/reports apps/api/prisma/schema.prisma
  apps/api/src/common/visit-fee-ledger.ts apps/api/src/billing/patient-money.ts` is empty, so
  every `:line` citation in the review still resolves at `e2e3d6ba68`. Paths below are relative
  to the Clinic repository root.
- Workspace baseline `0735722c`; S06 closure row `CLOSURE_REGISTER_V6.md:160`.
- Verification for this document: `node --test platform/test/v6-acceptance-manifest-integrity.test.ts`
  (6/6) in this worktree. Clinic tests were **not** run.

**Facts this proposal is built on (current code)**

- `close()` computes a `DailyClose` through `buildDailyClose` but persists only
  `version/fingerprint/closedBy/closedAt/history` (`daily-close-session.core.ts:43-72`,
  `daily-close.core.ts:94-201`, `ops-depth-daily-close.service.ts:202-236`); the computed figures
  are discarded. `preview` re-loads the live ledger and returns counts, not figures
  (`ops-depth-daily-close.service.ts:165-187`).
- `buildDailyClose` is single-currency: entries whose currency differs from the day currency are
  reported as `CURRENCY_MIXED` (`daily-close.core.ts:94-103`) and `close()` refuses a non-empty
  `problems` (`daily-close-session.core.ts:51-52`). A real close is therefore one currency; only
  `FinancialPeriodAdjustment` rows can carry another currency into the same clinic day.
- `dayAdjustmentView` splits rows by `postedDay === day` and `originalDay === day`
  (`period-adjustment.core.ts:125-136`) and `close()` already reads the first set to write
  `adjustmentsInPeriod` into audit metadata (`ops-depth-daily-close.service.ts:214-215,255`).
- The only production readers/writers of `OpsDailyClose` are `ops-depth-daily-close.service.ts`
  (preview/close/reopen) and `ops-depth-period-adjustment.service.ts:161`. A schema/flow change
  here touches no other module.
- Ledger mutation paths: `compliance/void-revenue-adjustments.ts:14-40` (`voidPostedRevenues`,
  also reachable through the deprecated `voidPostedRevenuesWithFiscalReturns` alias at `:43-51`,
  callers `operations.service.ts:1116,1133,1442,1494`, `visit-fee-ledger.ts:154,463,511,513`,
  `encounters.service.ts:1478`), `:59-85` (`reducePostedRevenueNet`, caller
  `visit-fee-ledger.ts:228`), `:6-12` (`detachRevenueFromEncounter`, caller
  `encounters.service.ts:1479`), and direct `revenueEntry.update*` calls in
  `common/visit-fee-ledger.ts:123,160,356,443,529`, `compliance/operation-revenue-ledger.ts:13`,
  `compliance/post-revenue.ts:68` (create), plus `staging/sales-demo-reset.ts` and
  `admin/data-explorer/admin-data-explorer.service.ts`. None checks a close or an adjustment.
- Reports: `reports.service.ts:90-133` (`profitLoss`) and `:136-205` (`performanceSummary`) sum
  `revenueEntry` through `reports-aggregation.ts:18-52,54-77`; `clinicBreakdown` `:208+`,
  `monthlySeries` `:458+` likewise; report exports flatten these objects
  (`reports-export.service.ts:69-99`). Accountant export reads `invoice`, `creditNote`,
  `billingPayment` only (`accountant-export.service.ts:42-47`) and hands them to
  `ledgerDocs`/`ledgerExport.buildExport` (`:54`). No adjustment is read anywhere outside the
  adjustment service and the daily-close preview/close hooks.

---

## 0. Invariants the implementation must hold

| # | Invariant |
|---|---|
| I1 | **As-closed figures are written once per close version**, in the same DB transaction as the `OpsDailyClose` row, from the exact `DailyClose` object whose `fingerprint` is persisted. Nothing recomputes them from the live ledger on read. |
| I2 | **A frozen closed day's ledger cannot change.** Once a close is frozen (or any adjustment links the day), updates, voids, reductions, detaches and back-dated creates against that day's `RevenueEntry` rows are refused with an explicit code; the fix is a dated adjustment. The freeze is durable across a later flag-OFF toggle. |
| I3 | **as-closed vs adjusted is per-currency arithmetic, never cross-currency.** `asClosedNetBilled[ccy] = ledgerNetBilled(close.currency == ccy ? from snapshot : 0) + carriedAdjustmentsNet[ccy]`; `adjustedNetBilled[ccy] = asClosedNetBilled[ccy] + laterCorrectionsNet[ccy]`. `collectedNet` is cash and stays as closed. |
| I4 | **Every adjustment link is revalidated on read and pinned on write.** Valid only if the current `OpsDailyClose` row still has the pinned `version` **and** `fingerprint`. Stale links are surfaced (never hidden, never silently repaired); pinned columns are immutable. |
| I5 | **Legacy compatibility.** A pre-migration close (`frozenAt IS NULL`, no snapshot, no linked adjustments) keeps today's flag-OFF reopen/mutate workflow. The existing `t22` and `e49` test paths must still pass unchanged. |

---

## 1. Persist the as-closed figures (G1, G4)

### 1.1 Which figures are "as closed"

`close()` already has everything needed in the `DailyClose` returned by `buildDailyClose`
(`daily-close.core.ts:47-70`): `netBilled`, `collectedGross`, `collectedByMethod`, `refunds`,
`reversedPayments`, `collectedNet`, `outstanding`, `commission`, `facilityPayout`,
`branchTotals`, `scheduled`, `recovered`, plus `entryIds` behind every figure. That object is the
frozen ledger side.

The period side of "as closed" is the set of adjustments **posted on that day** at the moment it
closes (the rows `close()` already lists as `adjustmentsInPeriod`, `ops-depth-daily-close.service.ts:214-215,255`).
They are part of the period's revenue when it closes, so the snapshot freezes their ids and
per-currency totals next to the ledger figures. Adjustments that later correct the day
(`originalDay === day`) are by construction posted on a later open day (`POSTING_BEFORE_ORIGINAL`,
`period-adjustment.core.ts:78`) and are **not** in the snapshot; they are the "later corrections"
added by the adjusted view. The two sets are disjoint, so no adjustment is counted twice.

### 1.2 Frozen payload shape (pure TypeScript)

New pure module `apps/api/src/ops-depth/period-statement.core.ts` (integer minor units, no I/O,
like `period-adjustment.core.ts` / `daily-close.core.ts`):

```ts
export type AsClosedSnapshotV1 = {
  schemaVersion: 1;
  day: string;                    // YYYY-MM-DD clinic-local day
  version: number;                // the OpsDailyClose.version this snapshot belongs to
  fingerprint: string;            // === DailyClose.fingerprint persisted on OpsDailyClose
  currency: string;               // close currency (single, from buildDailyClose)
  /** Full frozen buildDailyClose output, including every Figure.entryIds array. */
  figures: DailyClose;
  /** Stable hash of the ledger rows used to build `figures` (see 1.4): drift detector for legacy closes. */
  ledgerDigest: string;
  /** Adjustments posted ON this day (`postedDay === day`) at close time. Immutable given rows are insert-only. */
  carriedAdjustments: {
    count: number;
    ids: string[];
    byCurrency: Record<string, { netMinor: number; increaseMinor: number; decreaseMinor: number; count: number }>;
  };
  /** I3: ledger netBilled (close currency only) + carried adjustments, per currency. asAdjusted adds later corrections. */
  asClosedNetBilledByCurrency: Record<string, number>;
};
```

`figures` keeps the complete `DailyClose`, not only the scalar columns, because the report must
be able to show `collectedByMethod`, `branchTotals`, `outstanding.byVisit`, `commission.bySource`
and the entry ids behind each figure without reading the (mutable) ledger. The scalar columns
below exist for cheap SQL/report reads and for a compact statement response.

### 1.3 Schema: new `OpsDailyCloseSnapshot` table + `OpsDailyClose.frozenAt`

Prefer a separate append-only snapshot table over a JSON column on `OpsDailyClose`:

- one row per `(closeId, version)` keeps v1's figures visible after a v2 reopen instead of being
  overwritten; `history` today keeps only fingerprints (`daily-close.core.ts:222-237`);
- typed `BigInt` minor-unit columns are directly summable/queryable in SQL (precedent:
  `ClaimRemittanceReceipt.amountMinor BigInt`, `apps/api/prisma/schema.prisma:4249`);
- an append-only trigger (precedent: `20261128110000_growth_links_attribution/migration.sql:198-207`)
  can protect the rows later without touching the mutable `OpsDailyClose` row;
- `frozenAt` on the parent gives the mutation guard a one-row lookup.

```prisma
/// V5/S06 period adjustments: immutable as-closed figures for one OpsDailyClose version.
/// Written once in the same transaction as the close row; never updated or deleted.
model OpsDailyCloseSnapshot {
  id                  String   @id @default(cuid())
  tenantId            String
  clinicId            String
  closeId             String
  close               OpsDailyClose @relation(fields: [closeId], references: [id], onDelete: Cascade)
  day                 String
  version             Int
  currency            String
  fingerprint         String
  /// Frozen scalar ledger figures, BigInt minor units (safe: Decimal(14,2) <= 1e14 minor < 2^53).
  chargesGrossMinor   BigInt
  discountsMinor      BigInt
  reversedChargesMinor BigInt
  netBilledMinor      BigInt
  collectedGrossMinor BigInt
  refundsMinor        BigInt
  reversedPaymentsMinor BigInt
  collectedNetMinor   BigInt
  outstandingMinor    BigInt
  scheduledValueMinor BigInt
  /// Full AsClosedSnapshotV1 payloads (see period-statement.core.ts).
  figures             Json
  carriedAdjustments  Json
  asClosedNetBilledByCurrency Json
  /// Integrity: sha256 over canonical(figures) / canonical(sorted ledger rows used to build it).
  figuresHash         String
  ledgerDigest        String
  capturedBy          String
  capturedAt          DateTime @default(now())

  @@unique([closeId, version])
  @@index([tenantId, clinicId, day])
}
```

Add to `OpsDailyClose` (`schema.prisma:4579-4596`):

```prisma
  /// S06: set when the day's ledger is frozen against mutation (period adjustments ON at close,
  /// or written by the backfill tool). NULL = legacy/pre-migration close.
  frozenAt DateTime?
  snapshots OpsDailyCloseSnapshot[]
```

No existing column is altered or made non-null; `history`, `fingerprint`, `version` keep their
meaning. `frozenAt` is **not** touched by adjustment posting, so the existing byte-identical
`OpsDailyClose` assertion in `fin04-period-adjustments.integration.test.ts:99-100` still holds.

### 1.4 Snapshot construction + hashes

- `asClosedSnapshotOf({day, version, fingerprint, currency, figures, ledgerDigest, carried})`
  in `period-statement.core.ts` builds the typed snapshot and computes
  `asClosedNetBilledByCurrency`: start from `{ [currency]: figures.netBilled.minor }`, then add
  each `carriedAdjustments.byCurrency[ccy].netMinor`. It never adds two currencies together
  (same rule as `totalsByCurrency`, `period-adjustment.core.ts:112-123`).
- `figuresHash = sha256(canonical(snapshot))` and `ledgerDigest = sha256(canonical(rows))` are
  computed in the service (node:crypto + `canonical` from `audit/audit-integrity`, already used
  at `ops-depth-period-adjustment.service.ts:120`) so the core stays dependency-free. `rows` are
  the `entries: LedgerEntry[]` actually passed to `buildDailyClose`, projected to
  `{id, at, branchId, type, amountMinor, currency, reversesEntryId?, paymentGroupId?}` sorted by
  `id` — enough to detect any ledger rewrite.
- Hashing is integrity/equality detection, not tamper-proof storage; the close fingerprint stays
  `fingerprintOf` (`daily-close.core.ts:83-88`) and remains the link identity adjustments pin.

### 1.5 Transaction that writes close + snapshot (replaces the current persist block)

1. `loadLedger` + `attemptClose` run as today (`ops-depth-daily-close.service.ts:195-213`).
   **Change `CloseAttemptResult` ok branch** (`daily-close-session.core.ts:13`) to also return
   `figures: DailyClose` (the object `buildDailyClose` produced) from both `attemptClose` and
   `reopenAndClose`. No fingerprint or close logic changes.
2. Read `adjustmentsBefore = dayView(...)` as today when `periodsOn` (needed for the race check
   and the carried ids). Build the snapshot candidate from `result.figures` +
   `asClosedSnapshotOf(...)` + the two hashes.
3. Persist in **one** `prisma.$transaction` (`ops-depth-daily-close.service.ts:216-246`):
   - `periodsOn`: `lockKey(tx, periodLockKey(clinicId))` (same advisory lock as posting,
     `period-adjustment.service.ts:16-17,160`), then re-read the carried rows inside `tx`
     (`tx.financialPeriodAdjustment.findMany({ where: { tenantId, clinicId, postedDay: dayKey } })`)
     and compare **id set and signed net per currency** with `adjustmentsBefore.postedInPeriod`.
     Any difference → `ConflictException { code: "PERIOD_CHANGED_DURING_CLOSE" }` (existing code,
     stronger than today's count-only check at `:242-243`).
   - `upsert OpsDailyClose` as today; when `periodsOn` also set `frozenAt: existing?.frozenAt ?? at`
     in create and in update only when it is null (`update: { ..., ...(periodsOn && !existing?.frozenAt ? { frozenAt: at } : {}) }`).
   - `create OpsDailyCloseSnapshot` with `closeId: saved.id`, `version: saved.version`, the
     candidate payload and column values. Use `create` (not upsert): a `P2002` on
     `closeId_version` is re-read — if `figuresHash` equals the candidate it is the idempotent
     retry path; if it differs throw `ConflictException { code: "SNAPSHOT_CONFLICT" }` (must be
     impossible because `closeDay` only bumps the version when the fingerprint changes).
   - Idempotent close (`result.idempotent`, same fingerprint as `prev`): if the snapshot for the
     current version already exists, return it unchanged (no write); if it is missing (a legacy
     close whose recomputed fingerprint equals the stored one), create it — this is the safe
     on-demand backfill path for one day.
   - Flag OFF: the same transaction without the advisory lock and without setting `frozenAt`;
     the snapshot is still written so every go-forward close has a faithful as-closed record.
4. Audit metadata keeps existing fields and adds `snapshotId`, `figuresHash`, and the carried ids
   (already present as `adjustmentsInPeriod`). Return adds `snapshot: { id, figuresHash, capturedAt }`.

Reopen (`:261-313`): under the new policy in 1.6 a frozen close never reaches the legacy path;
an allowed legacy reopen writes the v+1 close row **and** its v+1 snapshot row in one
`$transaction` (old snapshot rows are retained; `frozenAt` stays null for a legacy reopen, or is
set when `periodsOn` — though `periodsOn` is refused earlier at `:265-268`).

### 1.6 Freeze policy for reopen (G7)

In `reopen()`, after `requireEnabled(OPS_DEPTH_FLAG)` and the existing `periodsOn` refusal:
1. `periodsOn` → `PERIOD_CLOSED_USE_ADJUSTMENT` (unchanged, `:265-268`);
2. `existing.frozenAt != null` → `ConflictException { code: "PERIOD_FROZEN_USE_ADJUSTMENT",
   message: "This day was closed with period adjustments; post a dated adjustment to the open period" }`
   — durable even if the flag was later turned OFF;
3. `financialPeriodAdjustment.count({ tenantId, clinicId, originalDay: day }) > 0` →
   `ConflictException { code: "PERIOD_DAY_HAS_ADJUSTMENTS", message: "Linked adjustments exist; ..." }`
   — protects legacy closes that acquired a link (and any white-box insert) from being reopened
   and silently superseding those links.

Days with none of the above (legacy unfrozen close, flag OFF) keep today's reopen path
(`t22-daily-close-guard.integration.test.ts:142` continues to pass).

---

## 2. Freeze / guard closed-ledger mutations (G2, G7)

### 2.1 Predicate

A clinic day is **frozen** when an `OpsDailyClose` row exists for `(tenantId, clinicId, day)` and
either `frozenAt != null` (closed while `clinic.period_adjustments_v1` was ON, or backfilled), or
`FinancialPeriodAdjustment` has a row with that `originalDay` (covers legacy closes that were
linked before `frozenAt` existed). The flag is deliberately **not** read by the mutation guard:
the freeze is a property of the data, so toggling the flag OFF cannot thaw a closed day.

New module `apps/api/src/ops-depth/closed-day-guard.ts` (imported by compliance helpers; depends
only on `Prisma.TransactionClient`, luxon, Nest exceptions — no feature-flags service, so plain
functions such as `voidPostedRevenues(tx, ...)` can call it):

```ts
/** Resolves the clinic-local day of each postedAt and refuses a frozen closed day. */
export async function assertClosedDayMutable(
  tx: Prisma.TransactionClient,
  input: { tenantId: string; rows: Array<{ id: string; clinicId: string; postedAt: Date }> },
): Promise<void>;

/** Refuses a new revenue row whose postedAt falls on a frozen closed day (back-dated posting). */
export async function assertBackdateAllowed(
  tx: Prisma.TransactionClient,
  input: { tenantId: string; clinicId: string; postedAt: Date },
): Promise<void>;
```

- Day resolution: `clinic.timezone` (fallback `"Africa/Cairo"`), `DateTime.fromJSDate(postedAt).setZone(tz).toFormat("yyyy-MM-dd")`
  — the same rule `loadLedger`/`dayBounds` and `ops-depth-period-adjustment.service.ts:148,151` use.
- Queries: one `clinic.findMany({ where: { id: { in: clinicIds } }, select: { id, timezone } })`, one
  `opsDailyClose.findMany({ where: { tenantId, clinicId, day: { in: days } }, select: { id, clinicId, day, version, fingerprint, frozenAt } })`,
  and, only for days that have a close with `frozenAt === null`, one
  `financialPeriodAdjustment.groupBy({ by: ["originalDay"], where: { tenantId, clinicId, originalDay: { in: days } }, _count: { _all: true } })`.
- Error: `ConflictException { code: "PERIOD_CLOSED_LEDGER_FROZEN", day, closeVersion, closeFingerprint,
  message: "Day YYYY-MM-DD is closed and frozen (vN); post a dated adjustment to the open period instead" }`;
  back-dated create uses `code: "PERIOD_CLOSED_BACKDATED_POST"`.
- All guards run inside the caller's existing transaction, before the write; a refusal rolls back
  the whole caller transaction.

### 2.2 Call sites that must call the guard (exhaustive at `e2e3d6ba68`)

| File:line | Operation | What to pass |
|---|---|---|
| `compliance/void-revenue-adjustments.ts:14-40` `voidPostedRevenues` | status → VOID, amounts → 0 | the `rows` already fetched (`id, clinicId, postedAt` added to the select) |
| `compliance/void-revenue-adjustments.ts:59-85` `reducePostedRevenueNet` | gross/net rewrite | the row already fetched at `:67-70` (`clinicId, postedAt` in select) |
| `compliance/void-revenue-adjustments.ts:6-12` `detachRevenueFromEncounter` | `encounterId: null` | pre-load `findMany({ where: { tenantId, encounterId }, select: { id, clinicId, postedAt } })` and guard; do not detach a frozen day's rows |
| `common/visit-fee-ledger.ts:123,160,443,529` | direct `revenueEntry.update` | the row being updated (rows are loaded in the same function) |
| `common/visit-fee-ledger.ts:356` | direct `updateMany` (claim) | the claimed rows' `id, clinicId, postedAt` before the write |
| `compliance/operation-revenue-ledger.ts:13` | direct `updateMany` | matching rows before the write |
| `compliance/post-revenue.ts:68` | `revenueEntry.create` | `assertBackdateAllowed(tx, { tenantId, clinicId: params.clinicId, postedAt })` |
| `staging/sales-demo-reset.ts`, `admin/data-explorer/admin-data-explorer.service.ts` | direct writes | guard; demo reset is sample-tenant scoped, data-explorer edits of frozen days must be refused (`PERIOD_CLOSED_LEDGER_FROZEN`) rather than bypassed |

The deprecated aliases (`voidPostedRevenuesWithFiscalReturns`, `reducePostedRevenueNetWithFiscal`)
delegate to the guarded functions, so their callers (`operations.service.ts:1116,1133,1442,1494`;
`visit-fee-ledger.ts:154,228,463,511,513`; `encounters.service.ts:1478-1479`) are covered without
touching them. `encounters.service.ts:1478-1479` voids first, which already refuses frozen days;
`detach` is guarded independently for any other caller.

Secondary reference integrity: adjustments may reference `BILLING_PAYMENT`
(`period-adjustment.core.ts:12`). Add a guard for `billingPayment` mutation/delete when the
payment is a `FinancialPeriodAdjustment.originalRef` (`originalRefType = 'BILLING_PAYMENT'`,
`originalRefId = id`) or its `createdAt` local day is frozen-and-linked: refuse with
`PERIOD_CLOSED_LEDGER_FROZEN` (same code, `originalRef` in details). Extend the site inventory to
the `billingPayment.(update|updateMany|delete|deleteMany)` occurrences in the billing module when
implementing that slice.

### 2.3 Coverage guard against future bypass

Add a node test `closed-day-guard.coverage.node.test.ts` that scans `apps/api/src/**/*.ts`
(excluding tests) for `revenueEntry.(update|updateMany|create|createMany|upsert|delete|deleteMany)`
and fails unless the enclosing file is on a small allowlist (`compliance/void-revenue-adjustments.ts`,
`compliance/post-revenue.ts`, `compliance/operation-revenue-ledger.ts`, `common/visit-fee-ledger.ts`,
`staging/sales-demo-reset.ts`, `admin/data-explorer/admin-data-explorer.service.ts`) and the file
references the guard import. This is how the "no revenue mutation path checks `OpsDailyClose`"
finding stays closed as new code lands.

### 2.4 Optional phase-2 defense in depth

After the service guards are tested, an append-only / no-mutation DB trigger can back them up:
- `OpsDailyCloseSnapshot`: `BEFORE UPDATE OR DELETE` → `RAISE EXCEPTION 'OpsDailyCloseSnapshot is append-only' USING ERRCODE = '55000'`
  (pattern of `20261128110000_growth_links_attribution/migration.sql:198-207`).
- `RevenueEntry`: `BEFORE UPDATE OR DELETE` trigger that returns NULL/raises when a frozen
  `OpsDailyClose` or a linked adjustment exists for `(tenantId, clinicId, (postedAt AT TIME ZONE clinic.timezone)::date)`.
The trigger is not the first cut because timezone-aware error details, the "post an adjustment
instead" redirect and legacy flag-OFF behavior are easier and better tested in the service
guard; record it as a follow-up with the trigger SQL in the same migration family.

---

## 3. Adjusted view, statement, preview, list (G4, G9, R7)

### 3.1 Pure arithmetic in `period-statement.core.ts`

```ts
export type CloseLinkStatus = "VALID" | "STALE_CLOSE_VERSION" | "STALE_CLOSE_FINGERPRINT" | "ORIGINAL_CLOSE_MISSING";

export function closeLinkOf(
  pinned: { originalDay: string; originalCloseVersion: number; originalCloseFingerprint: string },
  current: { version: number; fingerprint: string } | null,
): { status: CloseLinkStatus; currentVersion?: number; currentFingerprint?: string };

export type DayPositionLine = {
  currency: string;
  asClosedLedgerNetBilledMinor: number;   // snapshot.figures.netBilled.minor when currency === snapshot.currency, else 0
  carriedAdjustmentsNetMinor: number;     // snapshot.carriedAdjustments.byCurrency[currency]?.netMinor ?? 0
  asClosedNetBilledMinor: number;         // I3: the two above added (never across currencies)
  laterCorrectionsNetMinor: number;       // rows originalDay === day (posted after close), same currency
  adjustedNetBilledMinor: number;         // asClosedNetBilledMinor + laterCorrectionsNetMinor
  collectedNetMinor: number | null;       // snapshot.figures.collectedNet.minor (close currency only); cash, not adjusted
};

export function adjustedDayPosition(input: {
  day: string;
  close: { version: number; fingerprint: string; closedAt: Date } | null;
  snapshot: AsClosedSnapshotV1 | null;
  rows: readonly AdjustmentRow[];         // rows with postedDay === day OR originalDay === day
}): {
  day: string;
  currency: string | null;
  asClosed: { version: number; fingerprint: string; figures: DailyClose; carriedAdjustments: ... } | null;
  snapshotMissing: boolean;               // close exists, snapshot null (legacy)
  byCurrency: DayPositionLine[];          // sorted by currency
  laterCorrections: AdjustmentRow[];
  links: Array<{ adjustmentId: string; originalDay: string; status: CloseLinkStatus }>;
  reconciliation: { ok: boolean; problems: Array<{ code: string; [k: string]: unknown }> };
};
```

Rules:
- `snapshot === null` and a close exists → `snapshotMissing: true`, `asClosed: null`, no adjusted
  figure is fabricated (`byCurrency` still lists later corrections with the ledger side 0 and
  `asClosed: null`); `reconciliation.ok = false`, problem `NO_AS_CLOSED_SNAPSHOT`. No throw.
- `laterCorrections` are rows with `originalDay === day` (they cannot be in
  `carriedAdjustments.ids`, which are `postedDay === day`; assert disjoint and report
  `SNAPSHOT_CARRIED_MISMATCH` if a row id appears in both).
- `links` validates each correction's pinned version+fingerprint against `close`; any non-`VALID`
  → `reconciliation.ok = false`, problem `STALE_CLOSE_LINK`. Figures are still returned with the
  warning (operator sees them; never hidden).
- No cross-currency sum; unknown currencies in `rows` still get their own line.

### 3.2 `preview` and new read endpoints

`preview` (`ops-depth-daily-close.service.ts:165-187`) keeps every existing field and adds:
`asClosed` (from the current-version snapshot, ledger figures + carried ids/totals; `null` when
no snapshot) and, only when `periodsOn` (same gate as `adjustments`), `asAdjusted` =
`adjustedDayPosition(...)`. When the flag is OFF `adjustments` stays `null`; `asClosed` is plain
frozen close data and may still be returned. The response no longer requires recomputing figures
from the live ledger to show what was closed.

New routes in `ops-depth.controller.ts` (same finance-role + `@RequiresFeature(PERIOD_ADJUSTMENT_FLAG)`
pattern as `:140-159`):
- `GET /ops-depth/daily-close/statement?clinicId&day` → `adjustedDayPosition` plus adjustment
  rows with `closeLink` per row; finance roles only; service calls `requireEnabled`.
- `GET /ops-depth/daily-close/re-export?clinicId&day&format=csv|json` → section 5.

`list` (`ops-depth-period-adjustment.service.ts:229-246`):
- add `await this.requireEnabled(tenantId)` for direct-service parity (R7);
- return `closeLink` per item: batch-load current closes for the distinct `originalDay`s and call
  `closeLinkOf` — one extra `findMany({ where: { tenantId, clinicId, day: { in: days } }, select: { day, version, fingerprint } })`;
- drop the silent `take: 1000` truncation for totals (G9): compute `totalsByCurrency` from a
  `groupBy({ by: ["currency"], _sum: { amount: true }, _count: { _all: true } })` over the full
  filter, and paginate `items` with the repo's `parsePageParams`/`paginate` (or an explicit
  `take/skip` + `nextCursor`) instead of a hidden cap. `dayView` (`:249-256`) must likewise
  aggregate all rows for the day (or paginate explicitly); a day's adjustment count is small, but
  the statement arithmetic must not silently ignore row 1001.

---

## 4. Revalidate fingerprint links (G6)

- **Write path.** Inside `postOnce`'s transaction after `lockKey`, the existing query at
  `ops-depth-period-adjustment.service.ts:161` additionally selects `id, frozenAt, snapshots:
  { where: { version: <row version> }, select: { id: true } }` (or simply all snapshots for the
  close id and pick the current version). Refusals added to the plan/service envelope:
  - `ORIGINAL_CLOSE_SNAPSHOT_MISSING` (409): the original day has a close row but no snapshot for
    its current version → legacy close; run the backfill tool or re-close under the new code.
    Posting an adjustment against a close we cannot render as-closed would reproduce G1.
  - `ORIGINAL_LEDGER_DRIFTED_REOPEN_FIRST` (409): when the original close is not yet frozen
    (`frozenAt === null`, closed while periods were OFF), recompute the ledger fingerprint with
    the shared loader (section 6) and compare with the close row; a mismatch means the ledger
    already drifted from the frozen fingerprint — refuse and require the legacy reopen first.
    For a frozen close the ledger cannot drift (section 2), so the check is skipped.
  - `CURRENCY_DIFFERS_FROM_CLOSE` (400): currency must equal the snapshot's `currency`. A real
    close is single-currency (`daily-close.core.ts:102`), so an adjustment in another currency
    could not be added to its as-closed figure (I3); this turns the `fin04` AED-against-EGP
    fixture situation into an explicit refusal. (Existing `CURRENCY_MISMATCH` against the
    original entry at `period-adjustment.core.ts:73` stays first.)
  The planner still copies the current close's `version`+`fingerprint` into the row
  (`period-adjustment.core.ts:92-93`, service `:190-191`); the caller never supplies them.
- **Read path.** `mapRow` (`:80-94`) gains `closeLink: { status, currentVersion, currentFingerprint }`
  filled by batch lookup in `list`, `dayView`, preview/statement. Stale rows (e.g. legacy rows
  pinned to a version superseded by a direct DB edit or a flag-OFF reopen before this code) are
  returned with `STALE_CLOSE_VERSION` / `STALE_CLOSE_FINGERPRINT` (or `ORIGINAL_CLOSE_MISSING` if
  the close row vanished), the statement lists them in `reconciliation.problems`, and
  `GET /ops-depth/adjustments` exposes them. Nothing is hidden and nothing is auto-repaired.
- **Remediation (documented, no mutation of pinned columns).** A stale link is resolved by
  posting a new adjustment against the current close (it pins the new version/fingerprint); the
  old row stays visible and flagged for audit. No `revalidate` endpoint mutates
  `originalCloseVersion`/`originalCloseFingerprint` — they are evidence of what was seen.

---

## 5. Reports and exports read adjustments (G3, G5)

### 5.1 Revenue / P&L reports (`reports.service.ts`, `reports-aggregation.ts`)

New helper in `reports-aggregation.ts`:

```ts
export async function sumAdjustmentsByCurrency(
  prisma: PrismaService,
  where: { tenantId: string; clinicIds?: string[] | null; fromDay: string; toDay: string },
): Promise<Map<string, number>>;
```

One `financialPeriodAdjustment.groupBy({ by: ["currency"], where: { tenantId, ...(clinicIds?.length ? { clinicId: { in: clinicIds } } : {}), postedDay: { gte: fromDay, lte: toDay } }, _sum: { amount: true } })`,
`Math.round(Number(sum.amount) * 100)` per currency (signed minor). `postedDay` is the clinic-local
date the adjustment is dated to; the report's `periodFrom/periodTo` (`resolveReportingRange`,
`common/reporting-range.ts:32-56`) is inclusive `YYYY-MM-DD` in the tenant reporting zone, so the
filter is `postedDay >= periodFrom && postedDay <= periodTo` (lexical on ISO dates). Note in the
response/README: for a tenant whose reporting zone differs from a clinic's zone, the boundary day
in which an adjustment is counted follows the clinic-local `postedDay` (the date finance chose
when posting); a per-clinic conversion can be added later if a multi-zone tenant needs it.

`mergeCurrencyTotals` (`reports-aggregation.ts:18-52`) gets an optional
`adjustmentsByCurrency` argument and emits, per currency:

```
revenue            // unchanged: ledger revenueEntry sum (as posted)
adjustments        // signed sum of posted adjustments dated into the range
adjustedRevenue    // revenue + adjustments (minor-unit exact before /100)
```

and the `byCurrency` currency set is the union including adjustment-only currencies (e.g. a
clinic with only an AED adjustment shows an AED line with revenue 0, adjustments X). `profitLoss`
(`reports.service.ts:90-133`) returns the new fields plus top-level `adjustedRevenue` and
`adjustedNetProfit = adjustedRevenue - expenses` next to unchanged `revenue`/`netProfit`.
`performanceSummary` (`:136-205`) gets the same `adjustments`/`adjustedRevenue` per currency and
top-level, keeping `revenue`, visits, new patients, appointments untouched. `reports-export.service.ts`
flattens `byCurrency` and `revenue` (`:69-79,83-99`) — add the new columns explicitly to the
profit-loss and performance exports. Keeping `revenue` ledger-only and adding clearly named
adjusted fields is additive and does not break existing report tests/consumers; the adjusted
figure is the one the S06 acceptance reads.

Other report methods:
- `clinicBreakdown` (`reports.service.ts:208+`): add adjustments grouped by `clinicId, currency`
  for the range; each branch/currency row gains `adjustments` and `adjustedRevenue`.
- `monthlySeries` (`:458+`): bucket adjustments by `postedDay.slice(0, 7)` (month) or
  `postedDay` (day) — already the clinic-local date — and add `adjustments`/`adjustedRevenue`
  to each bucket.
- `operationAcquisitionRevenue` (`:577+`) and `encounterAcquisitionRevenue` (`:694+`) attribute
  revenue to an operation/encounter; `FinancialPeriodAdjustment` carries no operationId or
  encounterId, so these attribution breakdowns stay ledger-only in the first cut and the
  response/documentation states that adjustments are excluded there (they are not the P&L
  total). If product wants attribution, join `originalRefType = 'REVENUE_ENTRY'` to
  `RevenueEntry.operationId/encounterId` in a later slice.
- Physician-scoped views (`buildReportsRevenueWhere` adds `encounter.clinicianId`,
  `reports-aggregation.ts:70-73`): an adjustment has no clinician, so for a viewer holding only
  `PHYSICIAN` do not add adjustments to that viewer's numbers (`adjustmentsIncluded: false`);
  finance/manager/clinic-wide views include them. Do not attribute a clinic-wide adjustment to
  one physician.

No feature-flag gate on reading adjustments in reports: rows only exist because posting was
flag-enabled, and hiding them when the flag is later turned OFF would reintroduce G7. Report
responses may include `adjustmentsIncluded: true` when the tenant has any adjustment in range.

### 5.2 Accountant export (`accountant-export.service.ts:42-47,54-68`)

Adjustments are revenue corrections without invoices or VAT lines; do **not** push them through
`ledgerDocs`/`ledgerExport` (that would corrupt VAT totals and the ledger schema). Instead, in
the same service, query the month's adjustments:
`financialPeriodAdjustment.findMany({ where: { tenantId, clinicId, postedDay: { gte: `${month}-01`, lt: nextMonthFirstDay } }, orderBy: [{ postedDay: "asc" }, { createdAt: "asc" }] })`
(month window as ISO date strings, same month argument validated at `:25`), resolve each row's
`closeLink` from the current close, and add:
- **XLSX**: an extra sheet `PeriodAdjustments` (always present when rows exist; absent or empty
  header-only when none — test chooses header-only so sheet set is stable) with columns:
  `adjustment_id, posted_day, original_day, kind, currency, amount, original_ref_type,
  original_ref_id, original_close_version, original_close_fingerprint, link_status,
  created_by, created_at, reason`.
- **CSV**: keep the existing ledger CSV table byte-identical when the month has no adjustments
  (existing golden/row-count tests stay green). When adjustments exist, append a clearly
  delimited second block after a blank line: `# period_adjustments` then the same header row
  and rows. Consumers that split the ledger block on the blank line are unaffected; a consumer
  reading the whole file must split on the marker (documented in the service comment).
- The ledger rows, VAT totals, `result.rows`, `result.totals` and filename/format stay unchanged;
  audit metadata adds `adjustments: n`. Only finance/manager/owner roles as today (`:18-22`).

### 5.3 Adjusted-period re-export endpoint (G5, R6)

`GET /ops-depth/daily-close/re-export?clinicId&day&format=csv|json` (finance roles,
`@RequiresFeature(PERIOD_ADJUSTMENT_FLAG)`, service `requireEnabled`) returns, for one closed day:
- `close` + `snapshot` identity (version, fingerprint, figuresHash);
- `ledgerRows`: the day's ledger export rows derived from the snapshot's `Figure.entryIds` and
  current `RevenueEntry` rows. For a frozen day the guard makes current rows equal the snapshot;
  if they differ (legacy drifted close) return `{ ok: false, code: "LEDGER_DRIFTED_FROM_SNAPSHOT",
  day }` instead of exporting inconsistent data.
- `adjustmentRows`: every adjustment with `postedDay === day` (the period's carried entries):
  `{ adjustmentId, postedDay, originalDay, originalRefType, originalRefId, kind, currency,
  amountMinor, reason, originalCloseVersion, originalCloseFingerprint, createdAt }`; and
  `laterCorrections`: rows with `originalDay === day` (the "as adjusted" side).
- `reconciliation`: built by a new pure `reconcileAdjustedExport` in `period-statement.core.ts`:
  exported ledger rows must equal the snapshot entry ids/amounts/types; exported adjustment rows
  must equal the DB rows for the scope (ids + signed amounts); per-currency
  `carriedNet = sum(adjustmentRows.amountMinor)`; `ledgerNetBilled(ccy)` from snapshot;
  `asClosedNetBilled = ledger + carried` must equal `snapshot.asClosedNetBilledByCurrency`;
  `adjustedNetBilled = asClosedNetBilled + laterCorrectionsNet` must equal the statement's
  `adjustedDayPosition.byCurrency[ccy].adjustedNetBilledMinor` (the statement is the authority;
  equality here is the reconciliation). Result
  `{ ok, rowCountLedger, rowCountAdjustment, missingFromExport, extraInExport, amountMismatch,
  totalsLedgerMinor, totalsAdjustmentMinor, adjustedNetBilledByCurrency, problems }`, currency-
  separated.
- `format=csv`: ledger block (existing `ExportRow` columns) plus `# period_adjustments` block as
  in 5.2; `format=json`: the object above. Do **not** alter `ExportRow`, `ledgerToExportRows`,
  `reconcileExport` (`daily-close.core.ts:205-220`, `daily-close-session.core.ts:26-28`) — the
  close path keeps reconciling ledger-only export exactly as today (`t22` unchanged).

---

## 6. Shared ledger loader (breaks a would-be circular dependency)

The drift check (4) and the statement/re-export need the same `loadLedger` currently private to
`OpsDepthDailyCloseService` (`:64-130`). Extract it to
`apps/api/src/ops-depth/ops-depth-ledger.loader.ts`:
`loadDayLedger(prisma, tenantId, clinicId, day, timezone)` returning `{ entries, splitTotals,
visits, currency? }` unchanged (pure move of `:64-130`; daily-close service calls it). The
adjustment service imports the loader, not `OpsDepthDailyCloseService`; the daily-close service
keeps its optional `periods` injection. No Nest module/provider changes beyond the existing
`ops-depth.module.ts` wiring.

---

## 7. Migration outline

Migration directory `apps/api/prisma/migrations/20271217120000_s06_as_closed_snapshot/` (repo
uses timestamped SQL migrations applied by `prisma migrate deploy`, `apps/api/package.json:20-23`):

```sql
-- S06: immutable as-closed snapshot per OpsDailyClose version + durable freeze marker.
ALTER TABLE "OpsDailyClose" ADD COLUMN IF NOT EXISTS "frozenAt" TIMESTAMP(3);

CREATE TABLE "OpsDailyCloseSnapshot" (
  "id" TEXT NOT NULL,
  "tenantId" TEXT NOT NULL,
  "clinicId" TEXT NOT NULL,
  "closeId" TEXT NOT NULL,
  "day" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "currency" TEXT NOT NULL,
  "fingerprint" TEXT NOT NULL,
  "chargesGrossMinor" BIGINT NOT NULL,
  "discountsMinor" BIGINT NOT NULL,
  "reversedChargesMinor" BIGINT NOT NULL,
  "netBilledMinor" BIGINT NOT NULL,
  "collectedGrossMinor" BIGINT NOT NULL,
  "refundsMinor" BIGINT NOT NULL,
  "reversedPaymentsMinor" BIGINT NOT NULL,
  "collectedNetMinor" BIGINT NOT NULL,
  "outstandingMinor" BIGINT NOT NULL,
  "scheduledValueMinor" BIGINT NOT NULL,
  "figures" JSONB NOT NULL,
  "carriedAdjustments" JSONB NOT NULL,
  "asClosedNetBilledByCurrency" JSONB NOT NULL,
  "figuresHash" TEXT NOT NULL,
  "ledgerDigest" TEXT NOT NULL,
  "capturedBy" TEXT NOT NULL,
  "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OpsDailyCloseSnapshot_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OpsDailyCloseSnapshot_closeId_fkey" FOREIGN KEY ("closeId")
    REFERENCES "OpsDailyClose"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "OpsDailyCloseSnapshot_closeId_version_key" ON "OpsDailyCloseSnapshot"("closeId", "version");
CREATE INDEX "OpsDailyCloseSnapshot_tenantId_clinicId_day_idx" ON "OpsDailyCloseSnapshot"("tenantId", "clinicId", "day");

-- Optional phase-2 append-only trigger (after the service guards are green):
-- CREATE OR REPLACE FUNCTION ops_daily_close_snapshot_append_only() RETURNS trigger AS $$
-- BEGIN RAISE EXCEPTION 'OpsDailyCloseSnapshot is append-only: % is not allowed', TG_OP USING ERRCODE = '55000'; END;
-- $$ LANGUAGE plpgsql;
-- CREATE TRIGGER ops_daily_close_snapshot_append_only BEFORE UPDATE OR DELETE ON "OpsDailyCloseSnapshot"
--   FOR EACH ROW EXECUTE FUNCTION ops_daily_close_snapshot_append_only();
```

Then `prisma generate`. Properties:

- **Expand-only / online-safe**: `ADD COLUMN` nullable with no default rewrite; new table; no
  existing column or index changed. No data backfill in the migration (legacy rows stay
  `frozenAt NULL`, zero snapshot rows) so it is fast and reversible on large tables.
- **Backfill tool** (separate, idempotent, dry-run by default): `apps/api/scripts/s06-freeze-legacy-closes.ts`
  (or an admin CLI in the ops-depth module, not a public route), per existing `OpsDailyClose`
  row: recompute the ledger with `loadDayLedger` and `buildDailyClose`; if the recomputed
  fingerprint equals the stored `fingerprint`, insert the snapshot (capturedBy `"backfill"`,
  carried adjustments from current `postedDay` rows, `frozenAt = now` only when the tenant's
  `clinic.period_adjustments_v1` is currently ON or the day already has linked adjustments),
  otherwise report `DRIFTED` and write nothing (manual review / legacy reopen only). Unique
  `(closeId, version)` makes re-runs no-ops.
- **Deploy order**: migrate + generate → deploy API (new closes write snapshots; reads treat
  missing snapshot as legacy `null`) → per tenant, run backfill for historical closes that must
  accept adjustments → turn `clinic.period_adjustments_v1` ON. Because posting requires a
  snapshot for the original close, turning the flag ON before backfill simply limits adjustments
  to closes made by the new code; nothing breaks.

---

## 8. Rollback and compatibility notes

- **Rollback code only**: old code ignores `frozenAt` and the new table; `OpsDailyClose` gained
  only a nullable column, so old reads/writes keep working. Snapshot rows written before
  rollback remain (harmless, append-only). Note that rolling the code back also removes the
  freeze guard and `reopen` refusal: a frozen day could then be reopened by old code. Snapshot
  rows remain; on re-deploy the statement would report the resulting stale links
  (`STALE_CLOSE_VERSION`) rather than hide them. If rollback plus legacy reopen is intended,
  record the reason in the reopen audit (already does) and treat the snapshot as the historical
  as-closed record.
- **Rollback migration**: `DROP TABLE "OpsDailyCloseSnapshot"; ALTER TABLE "OpsDailyClose" DROP COLUMN "frozenAt";`
  (destroys only the new snapshot data; no existing data depends on it). Prefer shipping code
  rollback with schema left in place (expand-only) and dropping the schema only in a later
  cleanup.
- **Flag behavior**: with `clinic.period_adjustments_v1` OFF, `reopen`/ledger mutation behavior
  for legacy closes is unchanged (I5); snapshots are still captured at close, adding no visible
  behavior except the additive `preview.asClosed` / `close.snapshot` fields. New statement /
  re-export routes are gated on the periods flag; `list()` gains the missing
  `requireEnabled` (R7). Turning the flag OFF after a freeze does **not** thaw the day (I2);
  turning it ON again is safe and existing links remain valid because closed rows were never
  rewritten after freeze.
- **Read compatibility**: all existing response fields keep their names and meaning (`preview`,
  `close`, `list`, `profitLoss` `revenue`/`netProfit`, `performanceSummary`, `accountant-export`
  rows/totals/columns, `ExportRow`, `reconcileExport`). New fields are additive. Zero-adjustment
  reports/exports and zero-adjustment accountant CSV are byte-identical to today.
- **Numeric bounds**: minor units fit in `Number` safe integers because `Decimal(14,2)` amounts
  are ≤ 1e14 minor (< 2^53); DB columns are `BigInt` so the 32-bit `Int` limit (≈21.47M major)
  is never hit. Conversion helpers assert `Number.isSafeInteger` and `<= Number.MAX_SAFE_INTEGER`
  before `Number(bigint)`; outside that range the close refuses `AMOUNT_OUT_OF_RANGE` (defensive,
  unreachable under the current Decimal precision).
- **Single-currency close**: because `close()` refuses mixed-currency ledgers, the snapshot's
  ledger side is one currency; adjustments in other currencies were previously possible only
  through the test fixture and are now refused (`CURRENCY_DIFFERS_FROM_CLOSE`). Existing
  production data cannot contain such rows (the flag has never been enabled — `FEATURE_FLAGS.md`
  OFF); a pre-flight query is in the migration runbook:
  `SELECT count(*) FROM "FinancialPeriodAdjustment" a JOIN "OpsDailyClose" c ON ... WHERE a.currency <> c.currency;`
  expected 0.
- **Existing tests that change**: `fin04-period-adjustments.integration.test.ts:75` creates the
  closed day with a literal fingerprint; it must be rewritten to close a real ledger with
  `close()` and assert the computed fingerprint end to end (this is also the missing test from
  review gap 1). `:99-100`'s byte-identical `OpsDailyClose` check still holds because posting
  never writes the close row. `t22-daily-close-guard.integration.test.ts` is unchanged (legacy
  unfrozen path, no adjustments). `e49-reporting-integrity` and accountant-export tests keep
  passing because additions are zero when no adjustments exist.

---

## 9. Tests to add

Clinic test layout: pure core `*.node.test.ts` (`node --import tsx --test`), integration
`*.integration.test.ts` on the seeded local Postgres (`npm run test:integration -w apps/api`,
`apps/api/package.json:27-28`). None of these were run for this proposal.

### 9.1 Node (pure) — `apps/api/src/ops-depth/period-statement.core.node.test.ts`

| Case | Proves |
|---|---|
| `asClosedSnapshotOf` from a real `buildDailyClose` fixture freezes `figures`, `entryIds`, `asClosedNetBilledByCurrency`; carried EGP adjustment is added only to EGP | G1/I3 |
| carried adjustment in another currency does not change the close-currency figure; currencies stay separate | I3 |
| `adjustedDayPosition`: asClosed + later corrections = adjusted per currency; `collectedNet` unchanged; rows with `postedDay === day` go to `carried`, rows with `originalDay === day` go to `later`; a row in both sets reports `SNAPSHOT_CARRIED_MISMATCH` | G4 |
| snapshot `null` with close → `snapshotMissing`, `asClosed null`, no throw, `NO_AS_CLOSED_SNAPSHOT` | G1 compat |
| `closeLinkOf`: matching version+fingerprint → `VALID`; version differs → `STALE_CLOSE_VERSION`; same version different fingerprint → `STALE_CLOSE_FINGERPRINT`; no current close → `ORIGINAL_CLOSE_MISSING` | G6 |
| stale link makes `reconciliation.ok === false` with the adjustment id listed, figures still returned | G6 |
| `reconcileAdjustedExport`: exact match ok; missing/extra/mismatched ledger row fails; adjusted total hand-computed equals statement; tampered adjustment amount fails; ledger net + carried == snapshot asClosed | G5/R6 |
| `figuresHash` / `ledgerDigest` stable under row order; any amount/type/id change changes the hash (service-level hash helper) | integrity |
| empty-adjustment zero case: adjusted == asClosed | compat |

### 9.2 Integration (new file) — `apps/api/src/ops-depth/fin06-period-snapshot.integration.test.ts`

1. **Real close produces a real fingerprint + snapshot.** With `clinic.ops_depth_v4` and
   `clinic.period_adjustments_v1` ON, create ledger entries for a past day via `postRevenue`,
   call `close(finance, clinicId, day, undefined)`. Assert: `record.fingerprint` equals
   `buildDailyClose` on the same inputs; exactly one `OpsDailyCloseSnapshot` for
   `(closeId, version)`; its `fingerprint`, scalar columns and `figures` match the computed close;
   `asClosedNetBilledByCurrency[ccy] === figures.netBilled.minor`; `frozenAt` not null; preview
   returns the same `asClosed` figures after the live ledger is read again. (Closes the literal
   fingerprint gap of `fin04:75` and gap 1 of the review.)
2. **As-closed stable while adjusted moves.** After the real close, post a `-5000` EGP
   adjustment to an open later day against a closed-day entry. Assert the closed day's statement:
   as-closed figures and `asClosedNetBilledByCurrency` unchanged; `laterCorrectionsNetMinor =
   -5000`; `adjustedNetBilledMinor = asClosed - 5000`; posting day's statement carries `-5000`
   in its `asClosed` only once it closes (carried adjustments). Close the posting day and assert
   its snapshot's `carriedAdjustments.ids` includes the adjustment and its
   `asClosedNetBilledByCurrency` = ledger net + (-5000). Re-read the closed day: its own
   snapshot untouched.
3. **Closed ledger cannot drift under a frozen fingerprint (flag ON).** Take a closed (frozen)
   day with a `RevenueEntry`. Assert `voidPostedRevenues`, `voidPostedRevenuesWithFiscalReturns`,
   `reducePostedRevenueNet`, `detachRevenueFromEncounter` each reject with
   `PERIOD_CLOSED_LEDGER_FROZEN` and the row is byte-identical afterwards; same for the direct
   `visit-fee-ledger` update path (`upsertEncounterVisitFeeRevenue` on that encounter) and
   `postRevenue` with a back-dated `postedAt` in the frozen day (`PERIOD_CLOSED_BACKDATED_POST`).
   A mutation on a different (open) day still succeeds.
4. **Flag-OFF legacy path preserved; freeze durable.** Create a legacy fixture close the old
   way (no snapshot/frozenAt, no adjustments): with the periods flag OFF, the t22 flow still
   allows a new payment on that day and reopen-with-reason. After a real frozen close, remove
   the periods flag and assert `reopen` still refuses (`PERIOD_FROZEN_USE_ADJUSTMENT`); assert
   ledger mutation on that day still refuses. A legacy close that has a linked adjustment (insert
   via normal posting after backfill, or white-box insert) refuses reopen with
   `PERIOD_DAY_HAS_ADJUSTMENTS` even with the flag OFF.
5. **Reopen guard + versioned snapshots.** Flag ON: `reopen` → `PERIOD_CLOSED_USE_ADJUSTMENT`
   (existing). Legacy unfrozen close, flag OFF: `reopen` succeeds and writes a new snapshot for
   version+1 while the version-1 snapshot row still exists unchanged.
6. **Link revalidation end to end.** Normal posting pins `closedAtAdjustment` equal to the real
   close's version+fingerprint and `list`/`dayView`/statement report `closeLink.status = VALID`.
   Simulate legacy corruption by a direct `prisma.opsDailyClose.update` bumping version and
   fingerprint for the original day (test-only bypass): the existing adjustment now reports
   `STALE_CLOSE_VERSION` (or `_FINGERPRINT` when only the fingerprint changes) in `list`,
   `dayView`, preview and statement; statement `reconciliation.ok === false`; no code path
   "repairs" the row. Deleting the close row → `ORIGINAL_CLOSE_MISSING`.
7. **Posting guards.** Legacy close without snapshot → `post` rejects
   `ORIGINAL_CLOSE_SNAPSHOT_MISSING`. Unfrozen close whose ledger drifted (direct DB edit after
   close, flag OFF) → `ORIGINAL_LEDGER_DRIFTED_REOPEN_FIRST`. Currency different from snapshot
   currency → `CURRENCY_DIFFERS_FROM_CLOSE`. Posting never changes `OpsDailyClose` version,
   fingerprint, updatedAt, history.
8. **Close-vs-post race (review gap 3).** Use two Prisma connections: connection A opens a tx,
   takes `SELECT pg_advisory_xact_lock(hashtext('period-close:<clinicId>'))` via `lockKey` and
   inserts a `FinancialPeriodAdjustment` for the closing day, then holds. Start
   `close.close(...)` on the main prisma (it reads `adjustmentsBefore` before the lock → sees no
   new row, then blocks on the lock inside its tx). Commit A; close resumes, re-reads carried
   rows inside the lock, sees the changed id set/net, and rejects
   `PERIOD_CHANGED_DURING_CLOSE`; no `OpsDailyClose`/snapshot write from the failed attempt.
   (Also assert the reverse order: with no race, snapshot carried ids === adjustment ids read.)
9. **Reports read adjustments.** `profitLoss` and `performanceSummary` for a range covering the
   posting day: `revenue` unchanged (ledger), `adjustments = -5000 EGP`,
   `adjustedRevenue = revenue - 5000`, `adjustedNetProfit` follows; the range covering only the
   original (closed) day has no adjustment in `revenue`/`adjustments` (it was posted later);
   an AED adjustment creates an AED line without changing the EGP line; with the periods flag
   turned OFF after posting, the report still includes the posted adjustment; `clinicBreakdown`
   and `monthlySeries` include it in the right branch/month; physician-scoped viewer gets no
   clinic-wide adjustment (`adjustmentsIncluded: false`). Existing e49 assertions with no
   adjustments remain equal.
10. **Accountant export.** Month with no adjustments: CSV/XLSX rows, totals, and CSV bytes are
    identical to today. Month with an adjustment: XLSX has the `PeriodAdjustments` sheet with the
    row (posted_day, original_day, kind, signed amount, refs, pinned close version/fingerprint);
    CSV keeps the ledger block unchanged and appends `# period_adjustments` block; ledger
    rows/totals unchanged; stale link reflected in `link_status`.
11. **Re-export reconciliation.** Day close + later correction: `re-export` JSON reconciles
    (`ok: true`, ledger rows equal snapshot entry ids, adjustment rows equal DB rows, adjusted
    totals equal statement); tamper one exported row → `ok:false` with the id listed; CSV has
    both blocks. Calling re-export on a legacy close without snapshot → explicit
    `NO_AS_CLOSED_SNAPSHOT` (not a crash, not a recomputation from live ledger).
12. **>1000 rows / truncation (G9).** Insert 1001 adjustment rows? (practical variant: 1001
    revenue entries on an open day then close). Assert `list` totals and `dayView`/statement
    arithmetic include every row (groupBy/cursor totals), not the first 1000; assert pagination
    metadata walks all items.

### 9.3 Existing tests to update/add

- `fin04-period-adjustments.integration.test.ts`: replace the direct
  `opsDailyClose.create({...fingerprint:"fp-closed-original"})` fixture (`:75`) with a real
  `close()` of a single-currency ledger and assert the computed fingerprint; remove/adjust the
  mixed-currency `AED` adjustment against the EGP close to a second EGP-currency case or a
  separate AED-closed day fixture (posting now refuses `CURRENCY_DIFFERS_FROM_CLOSE`); the
  `:99-100` byte-identical close-row assertion stays; `:171-178` flag-OFF reopen assertion moves
  to the new `PERIOD_FROZEN_USE_ADJUSTMENT`/`PERIOD_DAY_HAS_ADJUSTMENTS` expectations where the
  fixture is a real close.
- `t22-daily-close-guard.integration.test.ts`: no behavior change expected (legacy unfrozen,
  periods OFF); run it as the compat gate.
- `accountant-export.integration/node` and `e49-reporting-integrity` / `rp*-export`: add the
  zero-adjustment identity assertions and new field assertions in the new fin06 file only.
- New `apps/api/src/ops-depth/closed-day-guard.coverage.node.test.ts` (source-scan allowlist,
  2.3).

Suggested commands (not run here): `cd apps/api && npx prisma migrate deploy && npx prisma
generate`, `node --import tsx --test src/ops-depth/period-statement.core.node.test.ts`,
`node --import tsx --test --test-concurrency=1 src/ops-depth/fin06-period-snapshot.integration.test.ts`,
then the existing `t22`, `fin04`, `e49`, `accountant-export` files.

---

## 10. Slices, acceptance mapping, and what stays open

| Slice | Content | Gaps closed | Depends on |
|---|---|---|---|
| S1 | `period-statement.core.ts` pure types/functions + node tests; `CloseAttemptResult.figures`; shared ledger loader | G1 (shape), G4, G6 (pure) | — |
| S2 | Migration + `OpsDailyCloseSnapshot` + `frozenAt` + close/reopen write snapshots (tx, race check by ids/net) + backfill tool | G1, G7 (reopen) | S1 |
| S3 | `closed-day-guard.ts` + all §2.2 call sites + coverage test + `reopen` durable guards + posting refusals (`ORIGINAL_CLOSE_SNAPSHOT_MISSING`, `ORIGINAL_LEDGER_DRIFTED_REOPEN_FIRST`, `CURRENCY_DIFFERS_FROM_CLOSE`) | G2, G6 (write), G7 | S2 |
| S4 | `preview.asClosed/asAdjusted`, `closeLink` on `list`/`dayView`, statement + re-export endpoints, pagination/aggregate totals | G4, G5 (endpoint), G6 (read), G9, R7 list parity | S1–S3 |
| S5 | Reports (`profitLoss`, `performanceSummary`, `clinicBreakdown`, `monthlySeries`, exports) + accountant export adjustments + report tests | G3, G5 (reports) | S1 |
| S6 | Test hardening (real fingerprint `fin04` rewrite, race test, backfill idempotence, CI run), docs (`FEATURE_FLAGS.md`, V5 register), register evidence | G8, R8 | S1–S5 |

**Still out of scope of this proposal (explicit):** an operator web UI for the statement (G10 —
remains API-only, as S06/R7 is already PARTIAL for UI); attribution of adjustments to
operation/encounter/physician breakdowns (documented exclusion); multi-timezone tenant boundary
conversion beyond clinic-local `postedDay`; DB-level mutation trigger (phase-2 defense in depth);
hosted/deployed evidence (S06 stays **FIXTURE_TESTED** until slices S1–S6 run on CI and the
register is updated; this document does not change the register, the flag, or any code).

**Acceptance it enables (to be claimed only after implementation + CI):** R4/R5/R6 move from
PARTIAL/NOT_FOUND toward VERIFIED with node + integration evidence over a real
`close()`-produced fingerprint, an immutable snapshot per close version, a frozen closed ledger
with explicit refusal codes, reports/accountant export/adjusted re-export that read adjustments
and reconcile, and link revalidation that reports stale links instead of hiding them.
