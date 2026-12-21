# iOS and Android coverage for the Clinic KFB bundle

- **Date:** 2026-12-21
- **Scope:** `_docs/kfb-guides/bundles/clinic` (Clinic KFB bundle) and the tooling in `platform/kfb-guides/`.
- **Evidence labels:** analysis = code reading of the cited lines; experiment = acceptance run on a throwaway copy of the bundle (the bundle itself was not edited).
- **Question:** Clinic acceptance fails on the `ios` / `android` cells with G02 "denominator is 0 for this cell". Should the native surfaces be justified N/A, or do they need inventory units, and which exact JSON fields/values does the tooling accept?

## 0. Answer

**Neither shortcut works: a whole-surface N/A is not a thing the tooling accepts, and the current web-only inventory is not a native denominator either.**

1. **The native cells are created from `products.json`, not from `inventory.json`.** `platform/kfb-guides/products.json:5` declares clinic ships `["web", "ios", "android"]`; `platform/kfb-guides/acceptance/run.mjs:21-22` iterates `(surfaces ?? shipped)` from that list. Passing `--surfaces web` narrows the run, but that is a bypass, not a fix.
2. **N/A is per task × device (× optional locale), never per product or per surface.** The only N/A the code reads is `tasks[].notApplicable[]` in `inventory.json`; a unit is generated only for devices already listed in that task's `tasks[].devices` (`platform/kfb-guides/src/bundle.mjs:17-21`). A `notApplicable` entry for `ios` on a task whose `devices` is `["web"]` is silently ignored — I verified that adding only `notApplicable` changes nothing.
3. **`matrix.json` cannot carry N/A.** `naJustification` is declared in `platform/kfb-guides/schema/matrix-row.schema.json:66` but is read by **no** code (grep finds it only in that schema and in SPEC prose). `classify()` reads N/A only from the inventory unit (`src/coverage.mjs:41-42`), which comes from `tasks[].notApplicable`. Matrix rows are only required for units that are **not** N/A (`acceptance/gates.mjs:46-48`).
4. **Even if every native unit were justified N/A, the native cells would still fail.** G04 (`gates.mjs:50-52`), G08 (`gates.mjs:81-83`) and G14 (`gates.mjs:125-126`) unconditionally fail a cell with no guide declaring that surface or no screenshot record for it; there is no per-cell skip for all-N/A cells (`run.mjs:24` maps every gate over every cell). Experiment confirmed: G02 turns PASS but G04/G08/G14 stay FAIL.
5. **Clinic's native surfaces are real, so a blanket N/A would also be false.** `_docs/mobile/FEATURE_TIER_MATRIX.md:19-52` records built Clinic screens in the native Kiorly app (schedule `:25`, home-visit rounds `:35`, prescriptions `:42`, lab results `:43`, …). The 151-task inventory was derived only from a web route table (`inventory.json:5-10`, `kind: "route-table"`), so it under-counts the product.

**Recommendation:** Clinic needs **real native inventory units** for what ships natively — `devices` including `ios`/`android`, matrix rows, guide articles declaring the native device, and native captures — plus **per-task `notApplicable` only for the tasks that genuinely have no native counterpart**. Section 3 gives the exact JSON for both.

## 1. Code map (what the tooling reads and ignores)

| Fact | Proof (`platform/kfb-guides/…`) |
|---|---|
| Clinic ships web, ios, android | `products.json:5` |
| Acceptance cells = product's shipped surfaces; every gate runs on every cell | `acceptance/run.mjs:21-22`, `:24` |
| A unit exists only for `device ∈ task.devices` × locale (locale defaults to all four) | `src/bundle.mjs:17-19` |
| N/A comes from `task.notApplicable[]` matching `device` and (`locale` omitted or equal) | `src/bundle.mjs:20-21` |
| Unit buckets: excluded (`status !== AVAILABLE`), `justifiedNA` (has `u.na`), `missing` (locale omitted without justification; no row; not run), `failed`, `blocked`, `covered` | `src/coverage.mjs:38-54` |
| Native captures accepted: `captureKind ∈ {native-simulator, native-emulator, native-device}` | `src/coverage.mjs:8,27` |
| G01 inventory valid, not derived from matrix/guides | `acceptance/gates.mjs:35-39` |
| G02 fails if the cell has zero classified units; passes only on `covered` + `justifiedNA` | `acceptance/gates.mjs:40-45` |
| G03 matrix row needed only for non-N/A units | `acceptance/gates.mjs:46-48` |
| G04 cell must contain ≥1 guide declaring the surface | `acceptance/gates.mjs:50-52`; cell view filters guides by `article.devices.includes(surface)` at `src/bundle.mjs:34` |
| G08 cell must contain ≥1 manifest record for the surface | `acceptance/gates.mjs:81-83`; records filtered by `platform.device === surface` at `src/bundle.mjs:35` |
| G10 native frames need a native captureKind; rows may not borrow another device's frame | `acceptance/gates.mjs:99-103` |
| G14 cell must contain ≥1 guide | `acceptance/gates.mjs:125-126` |
| Inventory schema: `devices` enum web\|ios\|android; `notApplicable[]` = `{device (required), locale (optional), justification (required, 20–400 chars)}`, no extra keys | `schema/product-inventory.schema.json:20-22`; `schema/common.schema.json:7,8` |
| Inventory validation: `devices` must be shipped by the product | `src/validate.mjs:176` |
| Matrix schema: `naJustification` exists but is inert | `schema/matrix-row.schema.json:66` (no reader anywhere) |
| Native matrix rows use `route.kind ∈ {screen, sheet, state}`, never `route` | `src/validate.mjs:81` |
| Guide article: every device in `article.devices` needs a per-device `imageRefs` for every step visible on it; `imageRefs[].device` must be in `devices` | `src/validate.mjs:100-117` |
| Spec: denominator = inventory tasks with that device; `justifiedNA` = inventory `notApplicable` with justification ≥ 20 chars | `_docs/kfb-guides/SPEC.md:63` |

## 2. Experiment (throwaway copies, bundle untouched)

Ran `node platform/kfb-guides/acceptance/run.mjs --bundle <copy> --out <tmp> --locales en` on three copies of `_docs/kfb-guides/bundles/clinic`; all copies were deleted afterwards.

| Variant | Change | G02 on ios / android (en) | Other native-cell failures |
|---|---|---|---|
| Baseline (bundle as-is) | none | FAIL "denominator is 0 for this cell" | G01, G04, G08, G14 also FAIL; `coverage.json` has only the 4 web cells (151 each, 0 covered) |
| A | add `notApplicable: [{device:"ios",…},{device:"android",…}]` only, `devices` unchanged | FAIL "denominator is 0 for this cell" (no effect) | G01, G04, G08, G14 |
| B | `devices: ["web","ios","android"]` **and** `notApplicable` for ios + android (justification ≥ 20 chars, no `locale`) | **PASS** "denominator 151: covered 0, justified N/A 151" | G01, **G04, G08, G14 still FAIL** ("no guides for this cell" / "no screenshots for this cell" / "no guides") |
| C | `devices: ["web","ios","android"]` with **no** `notApplicable` | FAIL 151 problems (`missing no matrix row`) | G03 also fails 151 (no matrix row) |

Variant B coverage totals: denominator 1812, justifiedNA 1208 (= 151 × 2 surfaces × 4 locales), missing 604 (web, unchanged). So `notApplicable` + `devices` is what turns G02 green, and it is the **only** JSON lever for N/A — but it does not by itself make the native cells pass.

## 3. Exact JSON

### 3.1 Legitimate per-task N/A (only when the task genuinely does not exist on that device)

`_docs/kfb-guides/bundles/clinic/inventory.json`, one task before → after (same shape for all 151 if the product owner confirms the feature is absent natively):

```json
// before
{ "taskId": "CLN.ADMIN:index", "featureId": "CLN.ADMIN", "module": "…", "status": "AVAILABLE", "devices": ["web"] }

// after
{
  "taskId": "CLN.ADMIN:index", "featureId": "CLN.ADMIN", "module": "…", "status": "AVAILABLE",
  "devices": ["web", "ios", "android"],
  "notApplicable": [
    { "device": "ios",     "justification": "<why this task does not exist in the native iOS app, 20–400 chars>" },
    { "device": "android", "justification": "<why this task does not exist in the native Android app, 20–400 chars>" }
  ]
}
```

Allowed values / constraints (all from the schema, enforced by `validateInventory` via `validate.mjs:168-178`; `additionalProperties: false` on both the task and each `notApplicable` entry):

| Field | Allowed values | Notes |
|---|---|---|
| `tasks[].devices[]` | `"web"`, `"ios"`, `"android"` | min 1, unique; must be in `products.json` devices for clinic (`validate.mjs:176`). `ios`/`android` **must** be present or G02 never sees the unit. |
| `tasks[].notApplicable[].device` | `"web"`, `"ios"`, `"android"` | required; must equal a device in `devices` to match a unit (`bundle.mjs:20`). |
| `tasks[].notApplicable[].locale` | `"ar"`, `"en"`, `"fr"`, `"es"` | optional. **Omit** to apply to all four locales; if set, it covers only that locale and the other three stay `missing`. |
| `tasks[].notApplicable[].justification` | string, **20–400 chars** | required; must state a real reason, not a placeholder. |
| `tasks[].locales[]` | `"ar"`, `"en"`, `"fr"`, `"es"` | optional, defaults to all four; leave out. |

`matrix.json`: **no change for N/A units.** No row is needed for a unit that is N/A (G03, `gates.mjs:48`), and `naJustification` is inert (`matrix-row.schema.json:66` has no reader). Do not add `ios`/`android` rows carrying only `naJustification`.

### 3.2 Real native coverage (what Clinic actually needs for what ships natively)

For each native feature the inventory must add an `AVAILABLE` unit on the native surface — either a new task or an existing task with `"ios"`/`"android"` added to `devices`. The inventory `derivedFrom` may cite a native screen registry (`kind: "screen-registry"` is allowed: `product-inventory.schema.json:12`). Then, per (task, device, locale):

1. **Matrix row** — `rowId: "<taskId>|ios|<locale>"` (pattern at `matrix-row.schema.json:10`), `device: "ios"`, `route: { "kind": "screen", "value": "<NativeScreenName>" }` (never `kind: "route"`, `validate.mjs:81`), `status: "AVAILABLE"`, `lastVerifiedResult` PASS with `verifiedAt` + `runId` + native `screenshotIds` (`validate.mjs:75-79`), native `deepLink` (`kiorly-business://…`).
2. **Guide article** — `devices` includes `"ios"` (resp. `"android"`), every step visible on that device has an `imageRefs` entry with `device: "ios"` (resp. `"android"`) (`validate.mjs:110-117`). A web-only article must keep `desktopOnlyHandoff` (`validate.mjs:101`).
3. **Screenshots** — manifest records with `platform.device: "ios"` / `"android"` and `captureKind` in `native-simulator` / `native-emulator` / `native-device` (`coverage.mjs:8,27`; `gates.mjs:99-103`); a resized web frame is rejected.
4. **Classification** — the unit becomes `covered` only when the row is AVAILABLE + PASS, article present/valid/declares the device, and every screenshot passes with a matching checksum (`coverage.mjs:11-36` `problemsFor`, `:38-54` `classify`).

Only tasks with a genuinely absent native counterpart should use §3.1. A mixed inventory (native-covered units + per-task N/A for web-only consoles) is the only configuration that can satisfy both G02 and G04/G08/G14 on the native cells: G04/G14 need at least one guide article declaring the surface and G08 needs at least one manifest record on it, per cell.

## 4. What this plan does not fix (separate blockers observed in the same run)

- **G01 fails on all 12 cells for a separate reason.** `gates.mjs:38` rejects any `derivedFrom[].path` matching `/matrix|guides?\//i`; Clinic's `inventory.json:8` has `"Docs/guides/clinic/inventory/routes.json"`, which contains `guides/` and trips the regex even though it is the product route table, not the guide catalogue. This needs a KFB-CORE tooling fix (or a product-repo path outside `guides/`); it is outside this bundle and outside this task's no-edit scope.
- **Web cells are far from green** (baseline): G02 — 151 units missing per locale, 0 covered; G07/G08/G19 fail (no manifest, no screenshots). Native work does not change that.
- **`--surfaces web` / editing `products.json`** would hide the native cells rather than cover them; `products.json` is programme-level product truth and out of the bundle's ownership.
- Native inventory truth (exact native screen registry path, which tasks exist natively) is a product-team confirmation, not something this bundle can infer; the current inventory only cites the web route table.

## 5. Status

- Bundle: **not modified** (analysis only).
- Tooling: **not modified**.
- Evidence: baseline + variants A/B/C **experiment** (local, temp copies); all code statements **analysis** of the cited lines; real native coverage path **BUILT** in the schemas/runner only — no real native captures exist in the bundle yet.
