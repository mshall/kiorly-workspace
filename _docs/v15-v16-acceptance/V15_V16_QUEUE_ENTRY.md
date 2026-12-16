# V15–V16 queue entry — queued after V14, not started

Status: **QUEUED — NEXT AFTER V6 → V7 → V8 → V9 → V10 → V11 → V12 → V13 → V14. NOT STARTED.**
Durable queue: `_docs/v9-acceptance/V9_QUEUE.json`, position 10, id `V15-V16`, dependsOn V6–V14, started: false.

## Prompt preserved complete
- File: `_docs/v15-v16-acceptance/V15_V16_MASTER_PROMPT.txt` (exact copy of the founder attachment, 425,276 bytes, 1,975 lines).
- SHA-256: `8dfefcad61852acfe3496c6ddc4315dbff240c7cebf98e2eacd138e9bf1d513b` (source and copy identical).
- Structure: control section lines 1–259 (A execution control, B baseline/exactness, WS01–WS18, 90-day simulation, U01–U36, V16 G01–G18, decision protocol, outputs). Lines 260+ are the frozen V6–V14 archive with an archive index at the end; it is reference data, not scheduling instructions. Only the control section governs the run.
- Preserved counts: 258 existing E/X/S/B/T/D/Q/M/SP/AT/FA families plus V15 U01–U36 and V16 G01–G18; identity K01–K20 stays a separate suite.

## When prior streams conclude (resume)
1. Read their actual final handovers, release manifests, unresolved lists and deployed revisions; carry blockers forward explicitly.
2. Read the control section first. Use the archive byte/line index to load only the relevant historical requirement slices. Verify hashes before claiming byte identity.
3. Execute V15 first (implementation, tests, PRs, safe isolated AWS TEST evidence, freeze a candidate), then V16 against that frozen candidate from a clean checkout with fresh synthetic tenants and an independent oracle. V16 is independent qualification, not a restatement of V15 reports.
4. Only after all dependencies have concluded. No concurrent V15/V16 edits, PRs, deployments or schema changes. No automatic scheduler exists; this is a durable manual resume pointer only.
5. Hold Dr Ahmed's live Pilot: no merge/deploy that can reach Pilot; Clinic main deploys reach it. Use `[skip ci]` where required and keep TEST-only work.
