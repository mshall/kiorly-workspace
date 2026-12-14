# Enterprise depth — Radiology (mandatory scenario §29)

**Updated:** 2026-12-14  
**Repo:** `mshall/kiorly-radiology` branch `feat/enterprise-radiology-depth`  
**Evidence label:** FIXTURE_TESTED (synthetic, flags OFF)

## Scenario

Device/room conflict prevention; report amend preserving prior approved; share revoke.

| Step | Requirement | Status | Evidence |
|------|-------------|--------|----------|
| 1 | Device slot conflict (turnaround buffer) | FIXTURE_TESTED | `scheduling.ts` + `domain.test.ts` |
| 2 | Room occupancy: same room, different devices, overlapping window blocked | FIXTURE_TESTED | `room-scheduling.ts`, `v5-enterprise-radiology-depth.test.ts` |
| 3 | Amendment creates v2; v1 seal intact; v1 superseded only after signed amend | FIXTURE_TESTED | `reporting.ts`, `v5-amend-report.test.ts` |
| 4 | Share serves latest released amendment when pin is superseded | FIXTURE_TESTED | `report-share.ts` |
| 5 | Share revoke / expiry → NOT_FOUND | FIXTURE_TESTED | `revokeShare`, enterprise depth test |
| 6 | RIS HTTP amend + share revoke | IMPLEMENTED_UNVERIFIED | `depth-k2-scope-downtime-amend.e2e.test.ts` (not re-run this pass) |

## Maturity

| Slice | Level | Notes |
|-------|-------|-------|
| Pure §29 room + amend + share | L3 | Domain package only |
| `checkSlot` in booking API | L6 | `clinical.ts` |
| Room constraint in persistence | UNVERIFIED | DB exclusion for room not added this pass — pure rules only |

## Blockers

- Add `room_id` to booking rows + exclusion constraint if room rules must be DB-enforced (R-P0-4 pattern exists for equipment).
- `reading_assignment` shipped default ON on main — out of scope for this slice; no AI.