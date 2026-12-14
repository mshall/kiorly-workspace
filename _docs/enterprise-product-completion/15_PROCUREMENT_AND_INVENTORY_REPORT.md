# 15 — Procurement and inventory (Kiorly Pharmacy)

**Programme:** Enterprise Product Completion  
**Agent:** 5 (Pharmacy inventory & procurement)  
**Date:** 2026-12-14  
**Base SHA:** `8de11a2` (procurement draft + redistribution defaults ON, DEPLOYED_TEST)  
**Evidence:** synthetic / private Postgres e2e only — not production.

## Executive summary

Pharmacy already ships POS, FEFO allocation, partial eRx dispense policy, PO/GRN, E27 three-way match (ADVISORY default, ENFORCE + maker-checker), inter-branch transfers, and K2 stock integrity. This slice pins **§27 mandatory Rx workflow** in e2e, adds a **three-way match discrepancy ops queue** (API + command center), and documents honest L-levels for programme sections 16, 17, and 27.

## Maturity (L0–L6)

| Area | L-level | Evidence label | Notes |
|------|---------|----------------|-------|
| §16 Procurement — suppliers & PO | **L4** | FIXTURE_TESTED + E2E | Suppliers, PO, GRN, RFQ, approval tiers; `e27-three-way-match.e2e.test.ts` |
| §16 Three-way match | **L4** | FIXTURE_TESTED + E2E | `three-way-match.ts`, ENFORCE blocks payment; **new** `GET /purchasing/match-discrepancies` + `purchasing.match_discrepancy` command-center tile |
| §16 Replenishment drafts | **L3** | DEPLOYED_TEST (flag default ON) | `pharmacy.procurement_draft`, profit-center; not full central purchasing |
| §17 Inventory core (FEFO, recall block) | **L5** | E2E + DB trigger path | `lot-guard`, `allocateFefo`, `depth-k2-stock-reconciliation.e2e.test.ts` |
| §17 Reservations / cancel integrity | **L5** | E2E | K2 cancel serialisation; §27 parallel cancel case in `enterprise-s27-pharmacy-mandatory.e2e.test.ts` |
| §17 Inter-branch transfer | **L4** | E2E | `depth-k2` step 7; in-transit in schema |
| §27 Pharmacy POS & shifts | **L4** | E2E | `pos-suite.e2e.test.ts`, `depth-k2` offline replay |
| §27 eRx partial dispense | **L5** | E2E | `e16-dispense-closure.e2e.test.ts`, **§27 mandatory** e2e (clarification + partial + remainder) |
| §27 Mandatory scenario (full) | **L4** | LOCAL_E2E_TESTED | Pickup/delivery reconciliation not in same test; marketplace partial in K2 |
| §27 Redistribution proposals | **L3** | DEPLOYED_TEST | Flag default ON at `8de11a2`; advisory math only |
| Barcode-first POS / variants | **L2** | BUILT | Partial UX; not enterprise-complete |
| Supplier invoice OCR | **L1** | UNVERIFIED | Duplicate check advisory only (`595b631`) |

**Programme target L6** — not claimed. Production pilot data (Dr Ahmed Shall) untouched.

## Scenario coverage (§27 mandatory)

| Step | Status | Test |
|------|--------|------|
| Synthetic eRx intake | PASS | `enterprise-s27-pharmacy-mandatory.e2e.test.ts` |
| Insufficient eligible stock | PASS | `INSUFFICIENT_STOCK` on full qty |
| Professional clarification | PASS | WP5 workstation request + resolve |
| Authorized partial dispense | PASS | `REASON_REQUIRED` + FEFO lots |
| Recall lot excluded | PASS | RECALLED lot unchanged on hand |
| Parallel cancel — single restore | PASS | 3× cancel on signed-off draft |
| Remaining fulfillment | PASS | GRN replenish + second dispense |
| Quantity reconciliation | PASS | `qtyDispensed` 10, 2× DISPENSED rows |
| Repeat payment/idempotency | PASS | elsewhere (`e16`, `depth-k2`) |
| Delivery / pickup reconciliation | PARTIAL | K2 marketplace partial only |
| Three-way discrepancy queue | PASS | new API + command center |

## Gaps / next actions

1. **Playwright** §27 mandatory path on web workstation (RTL).  
2. **Delivery/pickup** leg in same e2e as §27 narrative (ERX_DELIVERY_POLICY).  
3. **§16** central purchasing across clinics (shared engine only; no marketplace).  
4. **§17** bin/serial enterprise depth beyond pharmacy CHAIN fixture.  
5. **OpenAPI** regenerate `Docs/openapi.json` for `match-discrepancies` route in CI follow-up.

## Pull request

Branch: `feat/enterprise-pharmacy-depth` — see GitHub PR URL in agent return summary.