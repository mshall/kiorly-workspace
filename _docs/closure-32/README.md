# KIORLY_CLOSURE_32 working area

- Canonical prompt: `KIORLY_CLOSURE_32_PROMPT.txt` — sha256 `fe0a494d…` (55,124 bytes, 192 lines)
- Intake: `KIORLY_CLOSURE_32_INTAKE.json`
- Queue: `CLOSURE32_QUEUE_ENTRY.md` (position 14, QUEUED_AFTER_POST_V19)
- Manifest: `CLOSURE32_MANIFEST.json` — 32 sections S00–S32 scaffold; atomic rows Sxx-Rnnn to be authored.
- Snapshot: `CLOSURE32_STATE_SNAPSHOT_2026-12-17.md`

## Row schema (atomic requirement rows Sxx-Rnnn)

`id, section, kind, title, requirement, predecessorIds, currentBehavior, persona, capability, channel, tenantMarket, risk, dependency, owner, repoPath, reproduction, acceptanceAssertion, testIds, evidenceUri, pr, sha, deployedBuild, rollback, result, nextAction`

`kind`: requirement | prohibition | metric | scenario | contract | procedure
`result`: NOT_STARTED | PLANNED | RUNNING | BUILT | FIXTURE_TESTED | MERGED | DEPLOYED_TEST | VERIFIED_TEST | HUMAN_REVIEW_PENDING | PILOT_PENDING | ACCEPTED | BLOCKED | DEFERRED_BY_SCOPE

## Rules

- A generic task or screenshot must never close unrelated rows.
- One canonical implementation per capability; no silent cancellation of earlier streams.
- No production/Pilot mutation; nothing deployed without an isolated, allowlisted TEST target and green evidence.
- CI must detect missing sections, dropped rows, duplicated IDs, invalid evidence and denominator changes.
