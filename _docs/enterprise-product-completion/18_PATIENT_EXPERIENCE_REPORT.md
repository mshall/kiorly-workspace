# 18 — Patient experience report (V6 / enterprise completion)

**Agent:** 8 (Patient experience, CRM, business websites)  
**Date:** 2026-12-14  
**Evidence environment:** AWS TEST (`test.kiorly.com`); CI on GitHub Actions only.

## Public patient web (`kiorex-platform`)

| Defect / criterion | Status | Evidence |
|---|---|---|
| Duplicate pre-launch copy on closed search | **CLOSED** | `837b0e30` on `main`: `PrelaunchPanel` `companionStrip` hides title/body when global strip shows; `results-availability.test.tsx`, e2e T01 |
| Draft marketing phrases in patient prelaunch JSON | **CLOSED** | `v5-demand-copy.test.ts` bans `صياغة مقترحة` / `Proposed wording` |
| Arabic EN parity for prelaunch / coverage | **CLOSED** | `searchDepth.ar.json` / `searchDepth.en.json` approved bodies; intent echo in notify confirmation (`doneIntent`) |
| Search prefs persistence (recent searches opt-in) | **CLOSED** | `feat/v6-p1-search-prefs`: `useSyncExternalStore` + `subscribeRecent` in `recentSearches.ts`; `recentSearches.test.ts`, e2e `search-availability` |
| Provider registration copy (apply portal) | **CLOSED** | `apply.ar.json` / `apply.en.json` — no draft labels; verified-applicant messaging only |
| Competing CTAs on landing (closed market) | **CLOSED** | Single hero notice (`hero-launch-notice`); footer CTA follows `resolveLandingNotice`; `landing.spec.ts` |
| Fake testimonials / AI / Control Center | **N/A (excluded)** | Not touched |

**Deploy:** Patient marketplace fixes on `main` (`92424682` tip includes `837b0e30`). Search prefs shipped via marketplace PR **#235** (merged this wave); live TEST HTML spot-check still **UNVERIFIED**.

## Patient CRM (Clinic)

| Item | Status | Evidence |
|---|---|---|
| Lifecycle + segmentation scaffolding (no clinical → marketing) | **BUILT** | `apps/api/src/patient-crm/*`; flag `clinic.patient_crm_v1` (launch-locked); `GET /patient-crm/segments/summary` counts only |
| Recall alignment | **Existing** | Clinician-approved `recall-queue` (ops depth); CRM segments separate from clinical recall |

## Attribution note (marketplace ↔ provider)

Provider-branded bookings (`CLINIC_LINK`, provider touches) remain **PROVIDER_LED** in platform attribution (`decide.unit.spec.ts`); Clinic commission intake preserves decisions (`cr10-commission-intake.integration.test.ts`). No rule changes in this wave.

## Open / UNVERIFIED

- Live `test.kiorly.com` HTML spot-check after next deploy without `[skip ci]` (prior `837b0e30` used `[skip ci]`).
- End-to-end CRM UI in Clinic web (API-only scaffolding).