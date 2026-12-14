# 10 — Practitioner compensation report (Agent 2)

**Programme:** Kiorly Enterprise Product Completion  
**Wave:** 1 (scaffold)  
**Date:** 2026-12-14  
**Repo:** `kiorly-clinic` branch `feat/enterprise-financial-ledger`

## Scope

Pure compensation **contract model** for practitioners: base salary, flat % of net collected, or marginal tiers. Currency from tenant `baseCurrency` or market `defaultCurrency` — **no ETA/tax hardcodes**.

## Maturity (honest)

| Capability | L-level | Evidence |
|---|---|---|
| HR UI salary + `Employee.commissionPercent` | **L3** | Existing Employee model + `compensation-kit.tsx` |
| Payroll expense accrual from salary | **L3** | `payroll-expenses.service.ts` |
| Enterprise contract model (salary + % + tiers) | **L2** **FIXTURE_TESTED** | `enterprise/practitioner-compensation.core.ts` |
| Prisma persistence / payroll run / payslips | **L0** **UNVERIFIED** | Not in this wave |
| Market pack payroll tax parameters | **L1** | `market-tax-pack` covers invoice VAT only; no payroll tax engine |

## Fixtures proved (synthetic)

| Case | Assertion |
|---|---|
| Currency resolution | Tenant `SAR` wins over market `EGP`; empty → `CURRENCY_UNAVAILABLE` |
| Flat 25% on 2,000 EGP collected | Variable **500** minor + base |
| Tiered 20% / 30% marginal | Bracket math on 50k and 150k collected |

Local command:

```bash
cd apps/api && node --import tsx --test src/enterprise/practitioner-compensation.node.test.ts
```

## Gaps (next)

1. Map `PractitionerCompensationContract` → optional `Employee` extension or child table (additive migration only).
2. Feed **net collected** from `RevenueEntry` rollups per clinician (read model), never patch ledger.
3. Entitlement gate (`mod_payroll`) and audit on contract changes.
4. Arabic/English admin strings when UI ships.

## Exclusions respected

No AI compensation advice, no Control Center changes, no production deploy.