# KFB acceptance re-measure at 9 guides (2026-12-21)

> **Status:** MEASURED (static acceptance runner) · **Scope:** `_docs/kfb-guides/bundles/clinic` at workspace origin/main · **As of:** 2026-12-21T20:17Z (22 Dec 00:17 GST)

**Result:** **185 PASS / 48 FAIL / 48 UNVERIFIED / 7 NA** across 12 cells (clinic × ar/en/fr/es × web/ios/android) — **unchanged** from the 8-guide r2 measure (`b6896059`). Bundle at origin/main has **36 guide files = 9 guides × 4 locales** (INVITE added, ws #472).

| Metric | Value |
|---|---:|
| Guide files (9 guides × 4 locales) | 36 |
| Cells | 12 |
| PASS / FAIL / UNVERIFIED / NA | 185 / 48 / 48 / 7 |
| coverageGate | **FAIL** — 604 requirements `missing (not run)` (no run records in this static pass) |

Per-cell: ar web 15/4/4/1 · ar ios 16/4/4/0 · ar android 16/4/4/0 · en web 14/4/4/2 · en ios 15/4/4/1 · en android 15/4/4/1 · fr web 15/4/4/1 · fr ios 16/4/4/0 · fr android 16/4/4/0 · es web 15/4/4/1 · es ios 16/4/4/0 · es android 16/4/4/0.

Method: `node platform/kfb-guides/acceptance/run.mjs --bundle _docs/kfb-guides/bundles/clinic --out <dir>` from a clean worktree at origin/main (no node_modules needed for the static pass); report JSON read from `<dir>/acceptance-report.json`.

Caveat: this is the static acceptance report (no Playwright run records), so the coverageGate is FAIL and the FAIL/unverified counts are the same as the 8-guide r2 snapshot. Evidence label: MEASURED (static) — not VERIFIED_TEST.
