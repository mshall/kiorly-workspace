# Final Product Maturity — Execution Checkpoint (Kiorly-only)

**Updated:** 12 Dec 2026  
**Scope:** **Kiorly only** (Clinic+Nurse, Pharmacy, Lab, Dental, Radiology, Staff). Kiorex marketplace / patient OS / platform Surgical Care **excluded** from active track.  
**Canonical revision:** [`KIORLY_ONLY_UPDATE_REVISION_2026-12-12.md`](./KIORLY_ONLY_UPDATE_REVISION_2026-12-12.md)  
**Enablement:** NO-GO (flags OFF; Gates D/F/G external)

## Tip SHAs (fetch before trusting)

| Product | SHA |
|---|---|
| Clinic | `9b389b58` |
| Pharmacy | `1ed748d` |
| Lab | `4f1a730` |
| Dental | `d4f2948` |
| Radiology | `a5cf010` |
| Staff | `137e021` |

## Wave status under Kiorly-only remapping

| Wave | Status |
|---|---|
| 0 Discovery | Complete (historical) |
| 1 P0 integrity (identity library, Staff audit, Radiology confirm, insurance ageing helpers) | Largely complete for **Kiorly consumers** |
| 2 Shared registration / FI in verticals | **Largely shipped** on Pharmacy, Lab, Radiology, Dental; Clinic reception UX still deepen |
| 3 Six-vertical excellence | Continue **standalone** depth only |
| 4 Kiorex + Surgical | **OUT OF SCOPE** |
| 5–10 | Re-scope to Kiorly provider pilot when authorized; do not block on marketplace |

## Historical Wave 1 notes (kept for evidence; platform items not active)

- Staff App npm audit GREEN `b51a621` / `48084516942`
- Radiology `confirmPatientKey` for PHONE_NAME_DOB
- patient-identity link gates / Mode G / EmpiRegistry / registration catalogue (now 0.3.x on tips)
- Platform / surgical / marketplace follow-ups: **do not resume as P0**

## Next executable actions (Kiorly)

1. Shared registration UX depth on Clinic reception (policy already in library).  
2. Wire or explicitly DEFER Clinic Nurse pure modules (replacement ranking / recall).  
3. Keep FI / claims / registration regressions green via GitHub Actions.  
4. No Clinic AWS deploy without explicit authorization.  
5. Do not resume platform marketplace / Surgical Care as P0.

## Non-goals

- Kiorex patient home, Insurance Wallet product UI, marketplace discovery  
- Live Pay / live insurance partners / eKYC  
- Claiming 90/100 maturity without fresh per-product qualification
