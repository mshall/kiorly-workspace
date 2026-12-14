# 19 — Provider experience report (V6 / enterprise completion)

**Agent:** 8  
**Date:** 2026-12-14  
**Public TEST:** [business.test.kiorly.com](https://business.test.kiorly.com)  
**Repo:** `mshall/kiorly-account` (`main` @ `24e4bb5` / calculator `1e5400b`)

## Business website

| Defect / criterion | Status | Evidence |
|---|---|---|
| Quote-only calculator required-field noise on first paint | **CLOSED** | `1e5400b` calc-mount / blur behaviour; `calc-mount.test.ts` |
| ROI duplicate rows (nursing travel/recovered) | **CLOSED** | `sector-roi.test.ts` — separate `visitRecovered` / `travelSaved` lines |
| Clinic contribution rounding (20×24×10%×20%, half-up on money lines) | **CLOSED** | `sector-roi.test.ts` continuous hundredths → 3,360 EGP contribution |
| Max worthwhile subscription fixture | **VERIFIED** | `quote-viable.test.ts`: benefit 1000 − add-ons 200 → max base **800**; fee 600 → remainder **200**; setup 1200 → payback **6** months |
| Fake testimonials / AI claims | **Absent** | `quote-viable.test.ts` copy guard; no Control Center edits |

**Calculator verification (founder fixture):**

```
monthlyBenefit=1000, monthlyAddOns=200 → maxBase=800
monthlyFee=600 → remainder=200
setup=1200 → setupBreakEvenMonths=6
```

Run locally after `npm ci` in `kiorly-account`: `npm test -- apps/kiorly-site/test/quote-viable.test.ts`

**Deploy:** `DEPLOYED_TEST` per handoff (`1e5400bf` lineage, Actions deploy). No `[skip ci]` required on doc-only follow-ups.

## Provider registration (marketplace apply)

| Item | Status |
|---|---|
| Arabic applicant landing + progress copy | **CLOSED** (`apply.ar.json` aligned with EN structure) |
| Draft / editorial leaks | **CLOSED** (no “proposed wording” in apply strings) |

## Branded booking vs marketplace commission

| Rule | Status | Evidence |
|---|---|---|
| Provider-led channel never accrues marketplace commission | **Preserved** | Platform `decide.ts` + Clinic `KiorexCommissionCharge` intake tests |
| Provider-led evidence disputes can remove fee only | **Preserved** | `cr10-commission-intake.integration.test.ts` PROVIDER_LED_EVIDENCE path |
| SaaS subscription ≠ commission basis | **Preserved** | Control Center commercial sim contracts (unchanged this wave) |

## Open

- Playwright T24 pricing journey on TEST after deploy poll (not run on laptop CI per standing order).