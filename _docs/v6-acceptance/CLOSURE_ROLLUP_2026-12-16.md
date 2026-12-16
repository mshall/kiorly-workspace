# Kiorly V6 closure register — status rollup (16 December 2026)

Programmatic rollup of the closure register only. Counts below are a pure function of the markers in `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md`; nothing is hand-tallied or inferred from prose. No register row was changed to produce this document.

- **Source:** `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md` — 82,301 bytes, sha256 `9e382dfbec0f9171f9d6ca9bc00007e404b15a5f2b303bc7c643a2c4ae903be6`.
- **Snapshot:** the register as of **Checkpoint 36 (16 Dec 2026 ~23:20 Asia/Dubai)** — the last checkpoint number recorded in the register (see §6).
- **Coverage:** **188 ID rows** with a `Status` column counted across **34 ID families**; **49 non-status table rows excluded** (listed in §1). No status-table ID is duplicated.
- **What the register carries:** V6 closure sections 1–6 hold 116 rows; the V7 addendum (C/B) holds 42; the V8 addendum (P/T) holds 30. All 188 are counted in one matrix; the addenda are V7/V8, not V6 product acceptance passes.
- **Validator at rollup time:** `node --test platform/test/v6-acceptance-manifest-integrity.test.ts` → 6 tests, 6 pass, 0 fail. That test covers the canonical E/X manifest only; it does not read this rollup or the register tables.

## 1. Parsing rule (reproducible)

A small dependency-free Node parser (appendix §8) reads the register and applies these rules in order:

1. **Tables.** Scan lines; a run of consecutive lines starting with `|` is one Markdown table: header line, delimiter line (every cell matches `:?-{3,}:?`), then data rows. Cells are obtained by splitting on `|`, dropping the outer pipes, and trimming. No row contains an escaped `\|`, and every row in a table has the same cell count as its header, so this split is exact.
2. **Counted rows.** A table is counted only if its header has `ID` as the **first** column and a `Status` column (header text exactly `Status`). Data rows of those tables are the register rows. Other tables are not counted (rule 7).
3. **ID and family.** The ID is the first cell. The family is the leading `[A-Z]+` prefix of the ID: `S01`→`S`, `BE-01`→`BE`, `POS-02b`→`POS`, `PRICE-01`→`PRICE`, `C01`→`C`, `B01`→`B`, `P01`→`P`, `T01`→`T`, `CLINIC-DEPTH`→`CLINIC`, `FREE-FOREVER`→`FREE`, `BOUNDARY-HUB`→`BOUNDARY`.
4. **Primary status keyword.** From the `Status` cell: delete backticks and `*` emphasis, collapse whitespace, then take the leftmost match of `^[A-Z][A-Z0-9_]*` (the leading uppercase token, case-sensitive). **Each row goes into exactly one bucket**, so bucket counts sum to the row count (188).
5. **Secondary keywords.** In the rest of the `Status` cell, whole-word uppercase tokens that are themselves status keywords are recorded separately. Only two rows carry one (S06 `FIXTURE_TESTED + PARTIAL`, ID-01 `NOT_STARTED / BLOCKED`); they do not change the primary bucket (see §5).
6. **Vocabulary.** The Legend (register lines 44–45) lists: `NOT_STARTED`, `IN_PROGRESS`, `BUILT`, `FIXTURE_TESTED`, `LOCAL_VERIFIED`, `CI_VERIFIED`, `DEPLOYED_TEST`, `SIGNED_IN_VERIFIED`, `UNVERIFIED`, `BLOCKED`, `BLOCKED_FOUNDER`, `NOT_APPLICABLE`, `DONE`. The table `Status` cells actually use 14 leading keywords: `NOT_STARTED`, `MAPPING_REQUIRED`, `FIXTURE_TESTED`, `IN_PROGRESS`, `DONE`, `RESOLVED`, `UNVERIFIED`, `PARTIAL`, `BLOCKED`, `DEPLOYED_TEST`, `BUILT`, `MERGED`, `NOT_APPLICABLE`, `BLOCKED_EXTERNAL`. Four Legend words never occur as a leading keyword: `LOCAL_VERIFIED`, `CI_VERIFIED`, `SIGNED_IN_VERIFIED`, `BLOCKED_FOUNDER`. Five used leading words are not in the Legend list — `RESOLVED`, `PARTIAL`, `MERGED`, `MAPPING_REQUIRED`, `BLOCKED_EXTERNAL` — and are counted as written, not remapped.
7. **Excluded rows.** Tables without a `Status` column, or whose first column is not `ID`, are excluded. They are listed below so the arithmetic closes: 237 table data rows = 188 counted + 49 excluded.

### Tables in the register (14 found; 10 counted, 4 excluded)

| # | Register section | Columns | Data rows | Counted? |
| ---: | --- | ---: | ---: | --- |
| 1 | Durable queue (after the active V6-V8 work) | 4 | 11 | no — Status column but no ID column (queue positions 1–11) |
| 2 | 1. Release evidence, baseline and safety (P0) | 12 | 11 | yes — Status column at index 10, ID at 0 |
| 3 | 2. P0/P1 leads, regressions and S-tests | 12 | 13 | yes — Status column at index 10, ID at 0 |
| 4 | 3. E01–E20 and X01–X08 (definitions in the manifest; run data separate) | 7 | 28 | yes — Status column at index 5, ID at 0 |
| 5 | 4. F01–F25 capabilities | 7 | 25 | yes — Status column at index 5, ID at 0 |
| 6 | 5. Sector operating depth and shared enterprise workflows | 6 | 12 | yes — Status column at index 4, ID at 0 |
| 7 | 6. Cross-cutting V6 requirements (brand, UX, marketplace, conversion, pricing, identity, flags, performance, release) | 5 | 27 | yes — Status column at index 3, ID at 0 |
| 8 | 7. Founder-only / external blockers (not engineering) | 5 | 10 | no — no Status column |
| 9 | 9. V7 addendum — Kiorly for Business subscription collection, revenue operations and enterprise growth | 6 | 18 | yes — Status column at index 2, ID at 0 |
| 10 | 9. V7 addendum — Kiorly for Business subscription collection, revenue operations and enterprise growth | 5 | 18 | no — no Status column |
| 11 | 9. V7 addendum — Kiorly for Business subscription collection, revenue operations and enterprise growth | 5 | 24 | yes — Status column at index 2, ID at 0 |
| 12 | 10. V8 addendum — Kiorly Business Balance, top-ups, affordable plan selection and prepaid renewal | 6 | 10 | yes — Status column at index 2, ID at 0 |
| 13 | 10. V8 addendum — Kiorly Business Balance, top-ups, affordable plan selection and prepaid renewal | 5 | 10 | no — no Status column |
| 14 | 10. V8 addendum — Kiorly Business Balance, top-ups, affordable plan selection and prepaid renewal | 5 | 20 | yes — Status column at index 2, ID at 0 |

**Excluded tables in detail (49 rows):**

- **Durable queue** — 11 rows, positions 1–11; it has a `Status` column but no `ID` column (statuses are `EXECUTING` on positions 1–3 and queued text on 4–11). Not register rows and not counted.
- **§7 Founder-only / external blockers** — 10 rows, `FND-01`…`FND-10`; the table has no `Status` column (`ID | Blocker | Owner role | Safe workaround | Next executable verification`). Not counted in any status bucket.
- **§9 C mapping (first pass)** — 18 rows, `C01`…`C18`; no `Status` column (it is evidence/mapping detail). These reuse the same IDs as the C status table, so counting them would double-count.
- **§10 P mapping (first pass)** — 10 rows, `P01`…`P10`; no `Status` column; same-ID reuse as above.

## 2. Totals by primary status keyword (all 188 rows)

Sorted by row count (ties in first-appearance order). Share is rounded to one decimal and may not sum to exactly 100%.

| Primary status keyword | Rows | Share of 188 |
| --- | ---: | ---: |
| `NOT_STARTED` | 134 | 71.3% |
| `MAPPING_REQUIRED` | 27 | 14.4% |
| `FIXTURE_TESTED` | 7 | 3.7% |
| `IN_PROGRESS` | 5 | 2.7% |
| `DONE` | 2 | 1.1% |
| `RESOLVED` | 2 | 1.1% |
| `UNVERIFIED` | 2 | 1.1% |
| `PARTIAL` | 2 | 1.1% |
| `BLOCKED` | 2 | 1.1% |
| `DEPLOYED_TEST` | 1 | 0.5% |
| `BUILT` | 1 | 0.5% |
| `MERGED` | 1 | 0.5% |
| `NOT_APPLICABLE` | 1 | 0.5% |
| `BLOCKED_EXTERNAL` | 1 | 0.5% |
| **Total** | **188** | **100%** |

Reading the top line: **134 of 188 rows (71.3%) are `NOT_STARTED`**; the next largest bucket is `MAPPING_REQUIRED` (27, all V7 C / V8 P capabilities).

## 3. Family × primary status keyword

`0` means the keyword does not occur for that family. Rows are the 30 V6 families then the V7 and V8 addendum families. Family totals are on the right.

### V6 core (register sections 1–6)

| Family | `NOT_STARTED` | `FIXTURE_TESTED` | `IN_PROGRESS` | `DONE` | `RESOLVED` | `UNVERIFIED` | `PARTIAL` | `BLOCKED` | `DEPLOYED_TEST` | `BUILT` | `MERGED` | `NOT_APPLICABLE` | Total |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `BE` | 4 | 0 | 0 | 2 | 2 | 2 | 0 | 0 | 1 | 0 | 0 | 0 | 11 |
| `PRICE` | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `S` | 0 | 5 | 0 | 0 | 0 | 0 | 2 | 2 | 0 | 0 | 0 | 0 | 9 |
| `FIN` | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 1 |
| `POS` | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| `E` | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 20 |
| `X` | 8 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8 |
| `F` | 25 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 25 |
| `CLINIC` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `PHARMACY` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `LAB` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `RADIOLOGY` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `DENTAL` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `NURSING` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `SHARED` | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 6 |
| `BRAND` | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `UX` | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 |
| `MKT` | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 |
| `CONV` | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 |
| `FREE` | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | 1 |
| `PRICING` | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 2 |
| `ID` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `PRIV` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `FLAGS` | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `PERF` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `OPS` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `DELIVERY` | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `REPORT` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `INHERITED` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `BOUNDARY` | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 2 |
| **V6 total** | **90** | **7** | **5** | **2** | **2** | **2** | **2** | **2** | **1** | **1** | **1** | **1** | **116** |

### V7 addendum (§9: C capabilities, B supplemental tests)

| Family | `NOT_STARTED` | `MAPPING_REQUIRED` | `BLOCKED_EXTERNAL` | Total |
| --- | ---: | ---: | ---: | ---: |
| `C` | 0 | 17 | 1 | 18 |
| `B` | 24 | 0 | 0 | 24 |
| **V7 total** | **24** | **17** | **1** | **42** |

### V8 addendum (§10: P capabilities, T acceptance)

| Family | `NOT_STARTED` | `MAPPING_REQUIRED` | Total |
| --- | ---: | ---: | ---: |
| `P` | 0 | 10 | 10 |
| `T` | 20 | 0 | 20 |
| **V8 total** | **20** | **10** | **30** |

Families seen: `BE`, `PRICE`, `S`, `FIN`, `POS`, `E`, `X`, `F`, `CLINIC`, `PHARMACY`, `LAB`, `RADIOLOGY`, `DENTAL`, `NURSING`, `SHARED`, `BRAND`, `UX`, `MKT`, `CONV`, `FREE`, `PRICING`, `ID`, `PRIV`, `FLAGS`, `PERF`, `OPS`, `DELIVERY`, `REPORT`, `INHERITED`, `BOUNDARY`, `C`, `B`, `P`, `T`.

## 4. IDs in each bucket

Every status-table ID appears in exactly one primary bucket below (188 distinct IDs, no duplicates). Runs use an en dash and are inclusive and contiguous.

### `NOT_STARTED` — 134 rows

- **BE** (4): BE-06, BE-08–BE-10
- **E** (20): E01–E20
- **X** (8): X01–X08
- **F** (25): F01–F25
- **CLINIC** (1): CLINIC-DEPTH
- **PHARMACY** (1): PHARMACY-DEPTH
- **LAB** (1): LAB-DEPTH
- **RADIOLOGY** (1): RADIOLOGY-DEPTH
- **DENTAL** (1): DENTAL-DEPTH
- **NURSING** (1): NURSING-DEPTH
- **SHARED** (6): SHARED-A, SHARED-B, SHARED-C, SHARED-D, SHARED-E, SHARED-F
- **UX** (3): UX-01–UX-03
- **MKT** (5): MKT-01–MKT-05
- **CONV** (5): CONV-01–CONV-05
- **PRICING** (2): PRICING-01, PRICING-02
- **ID** (1): ID-01
- **PRIV** (1): PRIV-01
- **PERF** (1): PERF-01
- **OPS** (1): OPS-01
- **REPORT** (1): REPORT-01
- **INHERITED** (1): INHERITED-01
- **B** (24): B01–B24
- **T** (20): T01–T20

### `MAPPING_REQUIRED` — 27 rows

- **C** (17): C01–C07, C09–C18
- **P** (10): P01–P10

### `FIXTURE_TESTED` — 7 rows

PRICE-01, S01, S02, POS-02, S04, S06, S07

### `IN_PROGRESS` — 5 rows

POS-02b, BRAND-01, FLAGS-01, DELIVERY-01, BOUNDARY-CC

### `DONE` — 2 rows

BE-01, BE-04

### `RESOLVED` — 2 rows

BE-02, BE-03

### `UNVERIFIED` — 2 rows

BE-07, BE-11

### `PARTIAL` — 2 rows

S03, S09

### `BLOCKED` — 2 rows

S08, S10

### `DEPLOYED_TEST` — 1 row

BE-05

### `BUILT` — 1 row

FIN-05

### `MERGED` — 1 row

FREE-FOREVER

### `NOT_APPLICABLE` — 1 row

BOUNDARY-HUB

### `BLOCKED_EXTERNAL` — 1 row

C08

### ID-sequence completeness (observed, not assumed)

- E01–E20: 20/20 present
- X01–X08: 8/8 present
- F01–F25: 25/25 present
- C01–C18: 18/18 present
- B01–B24: 24/24 present
- P01–P10: 10/10 present
- T01–T20: 20/20 present
- BE-01–BE-11: 11/11 present
- S01–S10: 9/10 present — missing S05
- Note: the register has **no `S05` row**. `FIN-05`'s acceptance check names "S05 scenarios" (register line 156), but the status table has only S01–S04 and S06–S10 as S-family rows (9 rows). S05 was not invented here.

## 5. Qualified and composite status cells

160 of 188 `Status` cells are the bare keyword. 28 carry extra text after the leading keyword — the counts in §2–§4 use only the primary keyword, so the qualifiers below are where those buckets get their limits.

**Two cells contain a second status keyword:**

- `S06` — `FIXTURE_TESTED + PARTIAL review (#278): …` → primary bucket `FIXTURE_TESTED`, also states `PARTIAL`.
- `ID-01` — `NOT_STARTED / BLOCKED (founder/cloud)` → primary bucket `NOT_STARTED`, also states `BLOCKED`.

**All qualified cells (28 rows; text after the leading keyword, abridged with `…` only where marked, register line given for verification):**

| ID | Primary bucket | Register line | Text after the leading keyword |
| --- | --- | ---: | --- |
| `BE-01` | `DONE` | 136 | (merged) |
| `BE-02` | `RESOLVED` | 137 | (workspace main architecture green) |
| `BE-03` | `RESOLVED` | 138 | (main green) |
| `BE-04` | `DONE` | 139 | (workspace main architecture green) |
| `BE-05` | `DEPLOYED_TEST` | 140 | (founder-triggered; includes #242/#243/#244) |
| `BE-11` | `UNVERIFIED` | 146 | (flake) |
| `PRICE-01` | `FIXTURE_TESTED` | 152 | (already fixed on main; regression present) |
| `S01` | `FIXTURE_TESTED` | 153 | + integration: patient/appointment/branch/clinician/assistant-seat limits atomic; #277 swarm: clinicDay spring… |
| `S02` | `FIXTURE_TESTED` | 154 | + local integration: measured, overlay-exposed, concurrent cap proven; expense proofs, order results PDFs, emp… |
| `S03` | `PARTIAL` | 155 | — #278 evidence doc `S03_PRICE_PUBLICATION_EVIDENCE_2026-12-16.md`: live public plans show Pharmacy/Lab TO_BE_… |
| `FIN-05` | `BUILT` | 156 | (API), NOT DEPLOYED |
| `S04` | `FIXTURE_TESTED` | 159 | (partial) |
| `S06` | `FIXTURE_TESTED` | 160 | + PARTIAL review (#278): closed-period identity/fingerprint/linked compensation verified (fixture); as-closed… |
| `S07` | `FIXTURE_TESTED` | 161 | (pure guard; no gateway/provider runtime yet) |
| `S09` | `PARTIAL` | 163 | — dated runtime export + alias-aware reconcile confirmed unchanged; decision brief lists 7 mismatch options +… |
| `S10` | `BLOCKED` | 164 | (founder/cloud authorization) |
| `CLINIC-DEPTH` | `NOT_STARTED` | 237 | (hosted) |
| `PHARMACY-DEPTH` | `NOT_STARTED` | 238 | (hosted) |
| `LAB-DEPTH` | `NOT_STARTED` | 239 | (hosted) |
| `RADIOLOGY-DEPTH` | `NOT_STARTED` | 240 | (hosted) |
| `DENTAL-DEPTH` | `NOT_STARTED` | 241 | (hosted) |
| `NURSING-DEPTH` | `NOT_STARTED` | 242 | (hosted) |
| `BRAND-01` | `IN_PROGRESS` | 254 | (text sweep done; identifiers/flags/hosts/packages/DB remain; runbook gated) |
| `MKT-01` | `NOT_STARTED` | 258 | (recheck) |
| `FREE-FOREVER` | `MERGED` | 268 | #237 (flag OFF); no UI; storage not measured |
| `ID-01` | `NOT_STARTED` | 271 | / BLOCKED (founder/cloud) |
| `FLAGS-01` | `IN_PROGRESS` | 273 | (#298 aliases OPEN) |
| `BOUNDARY-HUB` | `NOT_APPLICABLE` | 279 | (out of scope) |

Qualifiers that most affect reading the counts: `FIXTURE_TESTED` rows are fixture/local or pure-guard evidence, not deployed/hosted passes (S07: "pure guard; no gateway/provider runtime yet"; S04: "partial"; S06 adds `PARTIAL`); `FIN-05` is `BUILT (API), NOT DEPLOYED`; `S10` is `BLOCKED (founder/cloud authorization)`; `FREE-FOREVER` is `MERGED #237 (flag OFF); no UI; storage not measured`; `BE-11` is `UNVERIFIED (flake)`; the six `*-DEPTH` rows are `NOT_STARTED (hosted)`.

## 6. Last checkpoint and quoted main SHAs

### Last checkpoint in the register

- **Last checkpoint number: 36** — register line 112. Heading: **Checkpoint 36 (16 Dec 2026 ~23:20 Asia/Dubai):**; the entry begins "Swarm round 35 — 8 concurrent worktree-isolated workers …" and names Clinic #278 `e2e3d6ba` ([skip ci], no deploy).
- **Checkpoint heading sequence (observed):** line 27 is an unnumbered heading, `**Checkpoint 16 Dec 2026 ~05:00 Asia/Dubai (V6 baseline pass, in progress):**` (the `16` is a date, not a sequence number); numbered headings then run `Checkpoint 2` … `Checkpoint 15` and `Checkpoint 17` … `Checkpoint 36`. That is 34 numbered headings (2–15 = 14; 17–36 = 20) plus the 1 unnumbered baseline heading = 35 checkpoint headings. **No heading is numbered 1 and none is numbered 16** (15 jumps to 17).

### Main SHAs as quoted in the register rows / LLM_HANDOFF (not re-fetched)

These are quotes from the two documents at the cited lines; this rollup did not run `git fetch` or query GitHub. Where an earlier register header line (16–22) differs from a later checkpoint, the later checkpoint is the one shown and the older quote is noted.

| Repo | Most recent quoted main SHA | Quoted at | Notes / older quotes in the same sources |
| --- | --- | --- | --- |
| workspace | `8da7851a` | `_docs/LLM_HANDOFF.md` line 282: "Workspace main 8da7851a (docs only; architecture CI SUCCESS)" | Register's newest workspace-main quote is `8a5ad25a` ("workspace PR #203 merged as `8a5ad25a`", register line 48; rows BE-01–BE-04); baseline at register open `8026a8eb` (line 17). |
| clinic | `e2e3d6ba` | register line 112 (Checkpoint 36: Clinic #278 `e2e3d6ba` `[skip ci]`, no deploy); `_docs/LLM_HANDOFF.md` line 204 (round 35) | prior `cff15cd8` (Clinic #277, register line 110 / handoff line 206; S01/S02 Deployed-SHA cells, "merged [skip ci], no deploy"); last Clinic deploy `d65e1e59` SUCCESS (BE-05 line 140; Checkpoint 6 line 54); baseline `99b52e85` (line 17). |
| marketplace | `efaa1395` | register line 54 (Checkpoint 6 "kx-test deployed: Marketplace efaa1395"); `_docs/LLM_HANDOFF.md` line 282 ("kx-test deployments match main") | baseline at open `2f7311af` (line 17); the register header's "Latest recorded deploy" (line 21) still says marketplace `23c386e` — older than Checkpoint 6. |
| account | `73d6c06b` | register line 54 (Checkpoint 6); S03 row line 155 ("account main 73d6c06b"); `_docs/LLM_HANDOFF.md` line 282 | baseline `f61a1db8` (line 18); the header line 21 and PRICE-01 row line 152 still cite `f61a1db8` (older). |
| pharmacy | `0b32c0d9` | register line 54 (Checkpoint 6); `_docs/LLM_HANDOFF.md` line 282 | baseline `74c0b4b6` (line 18). |
| lab | `13b12a49` | register line 54 (Checkpoint 6); `_docs/LLM_HANDOFF.md` line 282 | baseline `7fc8e368` (line 18). |
| radiology | `36657981` | register line 54 (Checkpoint 6); `_docs/LLM_HANDOFF.md` line 282 | same as baseline (line 18). |
| dental | `73f53073` | register line 54 (Checkpoint 6); `_docs/LLM_HANDOFF.md` line 282 | baseline `339f3f27` (line 18). |
| contracts | `23d9d5dd` (baseline; no later SHA quoted) | register line 19 | version "contracts 1.89.1" recorded at register line 29 (baseline pass) and BE-02 line 137. |
| staff app | `4e35fae7` (baseline; no later SHA quoted) | register line 19 | — |
| migration hub | `cc2affd0` (baseline) | register line 19 | `_docs/LLM_HANDOFF.md` records the separate Migration Hub stream main `40d479ca` (line 270) and later `ebbc1b6a` ("Hub main `ebbc1b6a`", line 268); not reconciled with the register baseline. |

Other SHAs recorded next to these entries (not branch mains): `@kiorly/commerce-kernel` 0.1.4 `21903604` (PR #208) and the V8 ownership map `9dc280db` (register line 50; `_docs/LLM_HANDOFF.md` line 290); V10 queued prompt `c6b5897b` (register line 52).

**Main is not deployed.** Clinic main rows `e2e3d6ba` (#278) and `cff15cd8` (#277) were merged with `[skip ci]` and not deployed; the register's deployed-SHA column records `d65e1e59` for BE-05 and `cff15cd8` for S01/S02 with the note "merged [skip ci], no deploy", and Checkpoint 6 records the last Clinic deploy as `d65e1e59` SUCCESS (Pilot path). The only row whose primary status is `DEPLOYED_TEST` is BE-05 (Clinic deploy state), not an E/X journey.

- **Git fact at rollup time (not a register/handoff quote):** this worktree's `origin/main` is `0735722c` (commit `docs(v6): checkpoint 36 — swarm round 35 …`), the base of this rollup branch. The register and handoff themselves quote workspace main as `8da7851a` / `8a5ad25a`, so treat the source-quoted SHA and the worktree ref as different records.

## 7. What this means — counts are not product completion

These are counts of register **labels**, not evidence that a product is complete. The register's own preamble says it: "Status is a label, not a promise: `VERIFIED` only with current evidence at the named level." Specifically:

- **134 of 188 rows (71.3%) are `NOT_STARTED`.** That includes all 28 E/X acceptance definitions (hosted journeys), all 25 F capabilities, all 12 sector/shared-depth rows, 21 of 27 cross-cutting V6 requirements, all 24 V7 B tests and all 20 V8 T tests.
- **Zero E/X rows are passed at any level.** E01–E20 and X01–X08 are all `NOT_STARTED`; no row in the register has primary status `SIGNED_IN_VERIFIED`, `LOCAL_VERIFIED` or `CI_VERIFIED`. The single `DEPLOYED_TEST` row is BE-05, a Clinic deploy-state item, not a patient/clinic journey.
- **`FIXTURE_TESTED` (7 rows) is fixture/local evidence only** — not deployed, not hosted. The status cells qualify it themselves: S07 is a "pure guard; no gateway/provider runtime yet", S04 is "partial", S06 adds a `PARTIAL` review, and S01/S02 carry open residual items (appointment-import quota bypass; dedupe not wired; expiry open).
- **`DONE` / `RESOLVED` (4 rows) are workspace/documentation/architecture items** (BE-01–BE-04), not product journeys. The single `MERGED` row (FREE-FOREVER) is explicitly `flag OFF; no UI; storage not measured`.
- **The addenda are not V6 passes.** `MAPPING_REQUIRED` (27) is V7 C capabilities (C01–C07, C09–C18) and V8 P capabilities (P01–P10) whose owning service/contract/delta have not been proven; `BLOCKED_EXTERNAL` (1) is C08; 24 B and 20 T tests are `NOT_STARTED`. They sit in the same register but are V7/V8 scope.
- **One row is not one unit of work.** The 188 rows mix documentation fixes, blockers, capabilities, journeys, tests and cross-cutting requirements across three programme versions; the counts cannot be converted into a "% complete" or used as a launch/completion claim. A row that says `FIXTURE_TESTED` or `DONE` means only what its qualifier and evidence link in the register say.
- **Snapshot, not live state.** Counts are tied to the source digest at the top of this document and the last checkpoint (36). Any later register edit changes them: re-run the parser (appendix §8).

## 8. Appendix — parser used for these counts

Save as a file (e.g. `/tmp/closure-rollup.mjs`) and run from the repo root with `node /tmp/closure-rollup.mjs`. Node 18+, no dependencies. It reads only `_docs/v6-acceptance/CLOSURE_REGISTER_V6.md` and prints the source digest, rows by primary keyword, the family × status matrix, the bucket ID lists and the composite status cells.

```js
// Closure register status rollup parser. Run from the repo root.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const FILE = "_docs/v6-acceptance/CLOSURE_REGISTER_V6.md";
const text = readFileSync(FILE, "utf8");
const lines = text.split(/\r?\n/);

const VOCAB = new Set([
  "NOT_STARTED","IN_PROGRESS","BUILT","FIXTURE_TESTED","LOCAL_VERIFIED","CI_VERIFIED",
  "DEPLOYED_TEST","SIGNED_IN_VERIFIED","UNVERIFIED","BLOCKED","BLOCKED_FOUNDER",
  "NOT_APPLICABLE","DONE","RESOLVED","PARTIAL","MERGED","MAPPING_REQUIRED","BLOCKED_EXTERNAL",
]);

const cells = (l) => l.split("|").slice(1, -1).map((s) => s.trim());
const isSep = (c) => c.length > 0 && c.every((x) => /^:?-{3,}:?$/.test(x));
const family = (id) => (id.match(/^[A-Z]+/) ?? [id])[0];

const rows = [];
let i = 0;
while (i < lines.length) {
  if (!lines[i].startsWith("|")) { i++; continue; }
  const block = [];
  while (i < lines.length && lines[i].startsWith("|")) block.push(lines[i++]);
  const header = cells(block[0]);
  if (block.length < 2 || !isSep(cells(block[1]))) continue;
  const statusIdx = header.indexOf("Status"), idIdx = header.indexOf("ID");
  if (statusIdx < 0 || idIdx !== 0) continue; // only tables with ID (col 0) + Status are counted
  for (const row of block.slice(2)) {
    const c = cells(row);
    const clean = c[statusIdx].replace(/[`*]/g, " ").replace(/\s+/g, " ").trim();
    const primary = (clean.match(/^[A-Z][A-Z0-9_]*/) ?? ["(UNPARSED)"])[0];
    const rest = clean.slice(primary.length);
    const secondary = [...new Set((rest.match(/\b[A-Z][A-Z0-9_]*\b/g) ?? []).filter((w) => VOCAB.has(w) && w !== primary))];
    rows.push({ id: c[idIdx], family: family(c[idIdx]), primary, secondary });
  }
}

const bad = [...new Set(rows.map((r) => r.primary))].filter((k) => !VOCAB.has(k));
if (bad.length) throw new Error("unknown primary keywords: " + bad.join(","));
const ids = rows.map((r) => r.id);
if (new Set(ids).size !== ids.length) throw new Error("duplicate status-table ID");

const families = [...new Set(rows.map((r) => r.family))];
const keywords = [...new Set(rows.map((r) => r.primary))];
console.log(`sha256 ${createHash("sha256").update(text).digest("hex")} · ${text.length} chars · ${rows.length} rows · ${families.length} families`);
console.log("\nRows by primary keyword:");
for (const k of keywords) console.log(`  ${k}\t${rows.filter((r) => r.primary === k).length}`);
console.log("\nFamily × primary keyword:");
const head = ["family", ...keywords, "total"];
console.log(head.join("\t"));
for (const f of families) {
  const fr = rows.filter((r) => r.family === f);
  console.log([f, ...keywords.map((k) => fr.filter((r) => r.primary === k).length), fr.length].join("\t"));
}
console.log("\nIDs by keyword:");
for (const k of keywords) console.log(`\n${k} (${rows.filter((r) => r.primary === k).length}): ${rows.filter((r) => r.primary === k).map((r) => r.id).join(", ")}`);
console.log("\nComposite status cells:");
for (const r of rows) if (r.secondary.length) console.log(`${r.id}: primary=${r.primary} secondary=${r.secondary.join(",")}`);
```

Expected key output for the source digest above: `188 rows · 34 families`; `NOT_STARTED 134`, `MAPPING_REQUIRED 27`, `FIXTURE_TESTED 7`, `IN_PROGRESS 5`, `DONE 2`, `RESOLVED 2`, `UNVERIFIED 2`, `PARTIAL 2`, `BLOCKED 2`, `DEPLOYED_TEST 1`, `BUILT 1`, `MERGED 1`, `NOT_APPLICABLE 1`, `BLOCKED_EXTERNAL 1`; composites `S06: FIXTURE_TESTED + PARTIAL` and `ID-01: NOT_STARTED + BLOCKED`.
