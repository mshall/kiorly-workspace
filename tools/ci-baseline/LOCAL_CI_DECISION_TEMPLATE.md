# LOCAL_CI_BY_DECISION decision template (generic)

Copy into the registration PR description. A registration is a coordinator- or founder-approved change to `LOCAL_CI_BY_DECISION` in `requirements.mjs` plus a `PRIVATE_BY_DECISION` entry for the same slug.

| Field | Value |
|---|---|
| repo slug | |
| reason (>= 20 characters, why no hosted CI) | |
| owner | |
| approvedBy | coordinator or founder |
| expires (ISO date, at most 90 days ahead) | |
| requiredSteps (optional extra checkId slugs that must pass) | |
| expectedResidue (founder decision) | |

State plainly in the PR:
1. This is not a hosted-CI equivalent. A `PASS-LOCAL` result and an exit code 0 never mean hosted CI passed.
2. CB-08, CB-14 and CB-20 are never mapped and keep the checker red for a repo with no hosted workflows; CB-21 stays UNVERIFIED. The exact set of failures accepted as the expected residue is the `expectedResidue` list above (founder decision; consumers gate on the phase-2 verdict file, never on the exit code).
3. CB-09 fails until a scheduled local scan record exists.
4. An independent re-run of the preflight on the exact commit is required before the first push.
