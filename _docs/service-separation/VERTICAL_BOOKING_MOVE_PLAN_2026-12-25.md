# Vertical booking: ownership move to the PROVIDER zone (D09 wave 6, AH-C2), measure and plan (W471)

Author W471 (Claude), 25 Dec 2026. Status: PLAN plus one guard slice. Nothing deployed, no migration written, no data touched, no flag flipped, no gate set. Public repo: no hosts, accounts, IPs, secrets or findings.

Labels: **MEASURED** (command run by W471 on the stated head), **CODE-READ** (read, not executed), **UNVERIFIED** (not observed). Heads: marketplace `3fad58d5` (platform pin 0.14.1), provider-services `3a3bff2` (platform 0.16.0), backend-components `2f28e24` (0.16.1), workspace `3cc9b718`.

Slice PR: marketplace PR 564 (step P0 register). Related, not touched here: W451 (marketplace `Docs/DATA_SEPARATION_PLAN.md`, cross-access removals), W433 (Growth ops move, address port), W456 (contracts waves 1 to 5), the F-01 precedent (`PartnerRegistration`, Clinic `AH-C2_PARTNER_REGISTRY_OWNERSHIP_F01_2026-12-25.md`, W158 and W260).

## 1. What "vertical booking" is

`VerticalBooking` is the only table in wave 6 (row `verticalBooking` in the provider `handle-reads-contracts.json`: replacement `ownership-move`, owner field still `MARKETPLACE`). It records the slot a patient held and confirmed at Dental, Radiology, Nurse or Physio: ids, times and the provider's own references, no clinical data (schema comment). Its two siblings from the same programme wave already moved: `VerticalFormReceipt` and `VerticalPlanAcceptance` are placed `PROVIDER` in `data-split.json` (override, reason "the owning code moved to kiorly-provider-services"). They are the precedent for this wave.

Code that writes it lives only in the provider (`apps/api/src/verticals`): the patient routes (hold, confirm, release, list) and the partner events `VerticalBookingHeld` and `VerticalBookingHoldResolved`.

## 2. Measured crossings (MEASURED, commands below)

| # | Where | What | Count | Direction |
|---|---|---|---|---|
| 1 | provider `verticals/verticals.service.ts` | `marketAccess.verticalBooking()` findFirst 1, findMany 2, findUnique 1, update 3, updateMany 1, upsert 1 | 9 sites (3 writes + upsert + updateMany = 5 writes, 4 reads) | provider code to MARKETPLACE-owned table through `MARKETPLACE_OWNED_ACCESS` |
| 2 | provider `verticals/vertical-events.service.ts` | findFirst 2, findMany 1, update 2 | 5 sites (2 writes, 3 reads) | same |
| 3 | provider `onboarding-kpis/onboarding-kpis.service.ts` | `marketOwned.verticalBooking.groupBy` (first confirmed booking per organisation) | 1 read | provider to MARKETPLACE through `MARKETPLACE_OWNED_READS` |
| | **provider total** | baseline rows `delegate: verticalBooking` | **15 sites in 3 files** (of the 62 in 19 files, ceiling 62); 7 writes, 8 reads | |
| 4 | marketplace `care-hub/care-hub.service.ts:79` | `p.verticalBooking.findMany` (healthcare calendar, `CARE_VISIT` items) | 1 read, direct Prisma | MARKETPLACE reads a table that the target puts in PROVIDER |
| 5 | backend-components `ops/control-center-customer-success.service.ts` | `zoneReads.of('VerticalBooking')` groupBy and findFirst | 5 reads | shared code, already through `ZoneReads` (owner PROVIDER) |
| 6 | backend-components `reliability/reliability.service.ts` | `zoneReads.of('VerticalBooking')` findFirst, findMany x2 | 3 reads | same |
| 7 | marketplace non-spec source other than #4, raw SQL, specs | none | 0 | |

Marketplace writes to the table: **0**. The marketplace has no vertical-booking route (service-route-map: all `vertical*` patterns are provider routes, CODE-READ). Provider reads and writes the table in 15 places; the marketplace and shared packages read it in 1 + 8 places. Cross-database access rows in `data-split-access.json` for the model: 0 (the marketplace scan cannot see provider code, which is why the provider handle-reads guard is the instrument for #1 to #3).

Commands (re-runnable):
```
git -C <marketplace> grep -niE 'verticalBooking|vertical_booking' origin/main -- apps/api/src ':!*.spec.ts'        # 1 line (care-hub)
git -C <provider> show origin/main:scripts/ratchet/handle-reads-baseline.json | python3 -c "...delegate=='verticalBooking'..."   # 15 in 3 files
git -C <backend-components> grep -n "of('VerticalBooking')" origin/main -- src                                  # 8
git -C <backend-components> grep -nE "VerticalBooking|verticalBooking" origin/main -- src/common/ports src/model-databases.json
```

## 3. Findings the move must respect (CODE-READ unless stated)

1. **Three layers disagree about the owner.** `ZONE_READ_OWNER.VerticalBooking` and `owner-port-catalogue` say PROVIDER (the provider registers the read adapter `VerticalsZoneReads`). `MARKETPLACE_OWNED_DELEGATES`, `MARKETPLACE_OWNED_ACCESS_OPS.verticalBooking`, `src/model-databases.json` (`VerticalBooking: MARKETPLACE`) and the marketplace `table-ownership.json` (owner MARKETPLACE, note "marketplace commerce") say MARKETPLACE. The table-database-map has it `db MARKETPLACE, basis declared`.
2. **Latent read/write split in a three-database topology.** Shared reads (#5, #6) go to the owner named by `ZONE_READ_OWNER` (the provider's own delegate, so the provider database), while the provider's writes (#1, #2) go to the MARKETPLACE database through `MARKETPLACE_OWNED_ACCESS`. With one database they hit the same table, so nothing shows. After the split the Control Center and reliability views would read the provider database's copy (an empty derived table) while rows are written to the marketplace database. UNVERIFIED (needs two databases to show; section 6 says how to rehearse it).
3. **The provider cannot serve vertical booking without the marketplace.** While `owner-read-marketplace` is not remote, `MARKETPLACE_OWNED_ACCESS` is the `deniedTables` stand-in and every one of the 15 sites answers 503 `MARKETPLACE_HANDLE_UNAVAILABLE` (`marketplace-bridge.module.ts`, doc `PROVIDER_UNREACHABLE_HANDLES_2026-12-22.md` section 7). Hold, confirm, release, list and the partner resolve event are therefore Marketplace-dependent today. This is the independence defect the move removes.
4. **No DDL is needed to expand.** The provider baseline migration already creates `VerticalBooking` (with the `holdRef` unique index and both secondary indexes) and the provider schema has the model; the marketplace migration `20270508090000_vertical_patient` created the same table. Same situation as F-01.
5. **The read path to the new owner already exists.** The provider serves `zoneRead` for any `ZoneReads` model over the signed port (read ops include `findMany`, `findFirst`, `groupBy`), and `ZONE_READ_OWNER` already routes `VerticalBooking` to the provider. No new contract is required for the readers; wave 6 is a data move, as W456 found.
6. **The access scanner is blind to the alias form.** `module-dependency-map.mjs` (which feeds R4, `data-split report` and the strict R4 register) only sees `this.prisma.<model>`. `care-hub.service.ts` reads through `const p = this.prisma; p.verticalBooking`, so the scanner lists 0 VerticalBooking accesses while the file reads it (MEASURED: `scan().access` filtered by model, 0 rows). The same pattern, `const x = this.prisma;`, exists in 5 marketplace source files (`care-hub/care-hub.service.ts`, `care-hub/care-loop.service.ts`, `continuity/continuity.service.ts`, `continuity/recall.service.ts`, `passport-v2-g5/shadow.service.ts`, MEASURED by grep). The same care-hub calendar line also reads `bookingIntent` and `labBooking` (PROVIDER-owned), so R4 and the cross-access list undercount there. Not fixed here (scanner and care-hub are outside this lane); handed to W451 as a measurement fact. The P0 register therefore uses a plain text sweep.
7. **Moving the placement flips scanners.** If `model-databases.json` says PROVIDER while care-hub still reads the table directly, marketplace `data-split check` and the workspace scanner R4 report a cross-zone touch. The care-hub read must move first (step P1).

## 4. Ownership target per model

| Model | Today | Target | Writer after | Readers after |
|---|---|---|---|---|
| `VerticalBooking` | table in MARKETPLACE database; port catalogue says PROVIDER | **PROVIDER** | provider `verticals` module only | provider locally; marketplace care-hub, Control Center (5), reliability (3) through `ZoneReads` remote read of the provider |
| `VerticalFormReceipt` | PROVIDER (done) | PROVIDER | provider | unchanged |
| `VerticalPlanAcceptance` | PROVIDER (done) | PROVIDER | provider | unchanged |

Other tables named in the same wave text (surgical, travel, `RaDispute`) are W4 and stay `OUT_OF_SCOPE_DEFERRED` by the coordinator ruling of 25 Dec 0204Z. Not in this plan.

## 5. Expand-contract order (additive migrations only, no deletion, immutable history)

Each step is its own small PR, reversible alone, merged on exact-head green. Migration history stays immutable (G02 Option B): no existing migration is edited.

| Step | Repo and change | Rollback | Evidence to close |
|---|---|---|---|
| **P0** (this PR) | Marketplace: shrink-only register `apps/api/src/vertical-booking-boundary-register.unit.spec.ts` (text sweep, because of finding 6) freezes the marketplace-side mentions at the single care-hub file and records the placement as pre-move. New file only. | delete the file | red proof (extra site fails), green on main |
| **P1 reads first** | Marketplace `care-hub`: read `VerticalBooking` through `ZoneReads.of('VerticalBooking')` with a flagged local fallback (see section 7, kill switch K1) so single-database behaviour is byte identical. Red-first: a stub reader returns rows, the calendar shows them; reader down gives a typed degraded answer, never another account's rows | flip K1 off | unit + one marketplace integration on private Postgres; calendar answer equal before and after on the same fixture |
| **P2 declare ownership** (expand) | backend-components minor: add `verticalBooking` to `PROVIDER_OWNED_DELEGATES` and `PROVIDER_OWNED_ACCESS_OPS` (same op list), set `model-databases.json` to PROVIDER; keep it in the two MARKETPLACE lists for one transition release (as 0.5.0 did for `PartnerRegistration`). Marketplace: `table-ownership.json` owner PROVIDER, regenerate maps (`data-split state`), pin bump. Provider: pin bump, `data-split` placement follows | revert the pin bump (lists still carry both owners) | `data-split check`, `ownership-registry --check`, R4 scanner 0 for the model, platform unit specs |
| **P3 backfill** (idempotent) | provider `scripts/vertical-booking-backfill.mjs` (plan, run, verify; dry-run default; insert-only `ON CONFLICT (id) DO NOTHING`; a differing row under the same `holdRef` or `id` is reported, never overwritten; digest of (id, sub, product, orgRef, holdRef, status, startsAt, bookingRef); `--apply` only with `KX_ENV=test`; same source and target database is a no-op). Pattern: `partner-registry-backfill.mjs` | rows are insert-only, so a rerun or a stop is harmless; the source copy is untouched | counts and digests equal on rehearsal; second run inserts 0 |
| **P4 switch provider writes** | provider `verticals` and `onboarding-kpis`: use the module's own `prisma.verticalBooking` (15 sites), through one `VerticalBookingStore` seam so the swap is one line per site. Transition release: after a successful local write, a best-effort mirror upsert to the marketplace copy through `MARKETPLACE_OWNED_ACCESS` when that port is remote (so K2 off restores the previous behaviour with current rows). Handle-reads baseline drops 15 sites (ceiling 62 to 47) | K2 off (section 7) | provider guard: baseline shrinks, never grows; unit + `vertical-events.int` and `reliability.int` adapted to read the owned table; standalone test with the marketplace port denied: hold, confirm, release, list, partner resolve all succeed |
| **P5 contract** | marketplace: drop the table; platform: remove `verticalBooking` from the MARKETPLACE lists; provider: remove the mirror | not reversible after the drop (restore from the P5 snapshot only) | **FOUNDER-ONLY, parked** |

Order constraints: P1 before P2 (finding 7); P2 and P3 before P4 (the owner must hold the rows before it is the only writer); platform release before the two pin bumps; **provider before marketplace** on any TEST release (same hazard W260 recorded: a marketplace image that reads through the provider port before the provider image serves it fails closed with 503).

## 6. Contracts, ports and handles needed

- Readers: none new. `ZoneReads.of('VerticalBooking')` over the existing signed `zoneRead` port (finding 5). The read answers carry only booking ids, times, provider names and references (no clinical data).
- Writer seam: `VerticalBookingStore` interface in the provider (`hold`, `confirm`, `release`, `expire`, `list`, `groupByOrg`), with a marketplace-port implementation (today) and an owned-table implementation (target), chosen by K2. It keeps P4 a swap, not a rewrite. Not built here.
- Degraded behaviour (fail closed for authorisation-relevant reads, typed unavailable for display reads): calendar shows no care visits and says the list is incomplete; Control Center adoption shows `UNKNOWN`, never zero.
- No new event, no new contract version. The handle-reads contract row `verticalBooking` changes its `owner` field from MARKETPLACE to PROVIDER at P2 (provider-side edit by the provider guard owner, not W471).

## 7. Kill switches

Per the founder rule all flags register default ON; these are rollback controls, not feature gates, and none is MFA-gated or launch-locked.
- **K1** `marketplace.care_hub_vertical_read_owner` ON: calendar reads through `ZoneReads`; OFF: local Prisma read (valid only while the table is still in the marketplace database).
- **K2** `provider.vertical_booking_owned_store` ON: provider uses its own table and mirrors; OFF: the `MARKETPLACE_OWNED_ACCESS` path of today.
- Flag keys are proposals to be checked against the flag catalogue naming gate in the implementing PRs.

## 8. TEST rehearsal (one database today)

Today TEST runs the marketplace and the provider on **one** database, and the provider migration step reports `SKIPPED_SHARED_LEDGER` (scoreboard section 4). What that changes:
- P1, P2 and P4 can be exercised on TEST in single-database mode, and they must prove byte identical behaviour (both paths hit the same rows). That proves no regression, not the split.
- P3 is a **no-op** on one database (same source and target). It and finding 2 cannot be proven on TEST until a second database exists.
- So the split rehearsal runs locally on private Postgres 18 containers with three database names (the marketplace `data-split-rehearsal-seed.mjs` and `data-split.mjs bootstrap` tooling): seed synthetic bookings in the marketplace database, run P3, switch K2, run the Control Center and reliability reads and compare with the P3 digest, run the standalone-provider test with the marketplace port denied, then roll K2 and K1 back and re-compare. Containers are deleted afterwards. This is the only place finding 2 can be shown and it is the acceptance for P3 and P4.
- A TEST window (coordinator-granted, one at a time) is requested only for P1/P2/P4 smoke on the shared database, provider image first.

## 9. Risks

| Risk | Mitigation |
|---|---|
| Hold expiry: `expiresAt` sweeps (`updateMany` in `list`) race the backfill | backfill at a freeze of provider writes on the split rehearsal; insert-only; digest compared after a final delta run |
| `holdRef` unique index: a provider-side row under the same `holdRef` with a different id | reported as a conflict, never merged; counts must equal before P4 |
| Partner `HoldResolved` events arriving mid-switch | provider webhook idempotency (`WebhookReceipt`) already dedupes; replay after K2 flips is safe because writes are by `holdId` and idempotent |
| Calendar hides a booked visit during an owner outage | typed degraded answer with an incomplete marker, never an empty success |
| Shared packages (`ops`, `reliability`) already read the provider; wrong until the split | nothing to change for them: they become correct once the rows live in the owner |
| Pin skew (marketplace platform 0.14.x, provider 0.16.x) | P2 pins both to the same new platform minor; D-T compat gate runs |
| Overlap with W433 and W469 in backend-components | P2 claims `src/common/ports/owner-reads.port.ts` and `src/model-databases.json` only after their PRs merge |

## 10. Founder-only and parked

- **P5** (drop the marketplace copy: irreversible data deletion) and any **production data backfill or LIVE migration**: parked. Coordinator ruling 4: the AH-C2 three-database split stays TEST-only until its LIVE criteria are met and the founder approves the cutover (irreversible data topology). Ruling 1: a LIVE pilot code deploy needs additive migrations, a restore point, the same SHA green on TEST and a rollback without data rewrites; data backfills stay founder-gated.
- Gates G01 to G20, MFA-gated and launch-locked flags: not touched.
- No Pending row is needed: no founder decision is asked now; P5 is already inside the existing "retire/contract after cutover" gate. If the coordinator wants a row, the text is: "Drop marketplace `VerticalBooking` after the provider owns and holds all rows (D09 W6 P5)".

## 11. Who does what next

| Step | Suggested owner | Depends on |
|---|---|---|
| P1 care-hub read | a marketplace lane (care-hub is claimed by nobody today) | P0 merged |
| P2 platform declaration | backend-components owner after W433/W469 merge | P1 |
| P3 backfill script and rehearsal | provider lane (DeepSeek) or a Claude lane with a provider worktree | P2 pin |
| P4 provider switch | provider lane | P3 |
| P5 | founder gate | cutover approval |
