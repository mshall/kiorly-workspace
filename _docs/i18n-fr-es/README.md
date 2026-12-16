# KIORLY_I18N_FR_ES: French and Spanish as first-class languages

Programme id `KIORLY_I18N_FR_ES`, queue position 13, registered 16 Dec 2026 by the Wave 0 lead. Founder: Mohamed Shall.

| File | What |
|---|---|
| `PLAN.md` | founder-readable plan: waves, work packages, parallelism, translation method, review tiers, risks, NEEDS_FOUNDER |
| `BASELINE_INVENTORY.md` | per-surface inventory, binary switches, hazards, deploy paths (LOCAL_VERIFIED, 16 Dec) |
| `CONTRACT.md` | the shared four-language contract (`@kiorly/contracts/i18n` 1.90.0), L01 matrix, pseudo tool |
| `ADDING_A_LANGUAGE.md` | procedure for a fifth language |
| `glossary.seed.json` | founder glossary seed, do-not-translate list |
| `glossary.json` | the full glossary (schema glossary/2, 130 terms): founder rows, actors, financial, clinical, UI; do-not-translate; forbidden crossovers (discharge is never logout) |
| `style-fr.md`, `style-es.md` | style guides: neutral international French (vous) and Spanish (usted) |
| `critical-keys.json` | T3 (native critical) surfaces, namespaces and key tokens |
| `TRANSLATOR_NOTES_TEMPLATE.md` | per-batch and per-key notes template |
| `DESIGN_RULES.md` | logical CSS, 30 to 50 percent expansion, bidi isolation, no flags, laterality, accessible language menu |
| `COVERAGE_MATRIX.md`, `COVERAGE_MATRIX.json` | generated L01 matrix for the 28 surfaces (`node platform/i18n/cli.ts matrix --write`) |
| `ACCEPTANCE_L01_L18.md`, `acceptance-catalogue.json` | generated executable acceptance catalogue L01 to L18 with child counts and money fixtures (`node platform/i18n/cli.ts acceptance --write`) |

## Registration facts

- **Status:** `EXECUTING_WAVE_0_COMPLETE`. Waves 1 to 5 are planned, not started.
- **Independent of the V6 to V19 queue order.** It was authorised directly by the founder (16 Dec 2026) and touches product repos in parallel with the queue. It is registered after POST_V19_ENTERPRISE_CLOSURE only to keep one ordered list; it does not wait for it and POST_V19 does not wait for it.
- **Supersedes bilingual-only assumptions** in the handoff rule "Arabic and English with RTL everywhere" (now four languages, Arabic default and RTL), the repository README stack line, and the comments "Accept-Language is never consulted" in the marketplace and Account site language code (contract resolution order replaces them when each surface adopts the package). The V17 to V19 and POST_V19 prompts are preserved by hash and **not edited**; their "Arabic and English" gates (V17 to V19 prompt lines 65, 99, 101, 196, 198; POST_V19 lines 28, 40, 45, 75, 85) were written before this programme. NEEDS_FOUNDER: say whether they widen to four languages or defer to this programme.
- **Dependency on POST_V19_ENTERPRISE_CLOSURE_AND_EGYPT_LAUNCH_READINESS** (file `Kiorly_Post_V19_Enterprise_Closure_and_Egypt_Launch_Readiness.txt`): found by name at `/Users/shall/Documents/Codex/2026-12-12/new-chat-2/` (73,892 bytes, sha256 `04fdf54dc71ceecf2000217beed9a3698df4c21ab359539a6f32d4a35e7d5401`). It is **not** present in the Drive-synced folder `…/CloudDocs/Documents/Me/Personal/Work/Kiorly/` (searched recursively on 16 Dec). The registered workspace copy `_docs/post-v19-acceptance/POST_V19_ENTERPRISE_CLOSURE_PROMPT.txt` (73,890 bytes, sha256 `d322eaee…d435`) differs from the source file only by the trailing newline (two bytes), checked with `diff`. Consequence for this programme: POST_V19 section 03 (the Clinic TEST isolation gate) is the thing that would give Clinic a hosted test target; it is not started (queue: NOT READY TO START), so Clinic fr and es hosted checks stay HOSTED UNVERIFIED.
- **No scheduler.** The workspace docs say none exists, and the local scheduled-tasks list is empty (checked 16 Dec). Queue entries and this registration do not start a process; a session must pick this programme up from this folder.
- **Live queue check (16 Dec):** open PRs: kiorly-clinic #272 (V6 storage metering), kiorly-lab #26 (naming parity restore, edits locale files), kiorly-health-twin #4 (rename). V6, V7, V8 EXECUTING, V9 to V19 and POST_V19 QUEUED, Migration Hub parent ACTIVE. No other branch of this programme exists besides `i18n/wave0-fr-es` (workspace) and the merged contracts PR.

## Evidence ledger

| Item | State |
|---|---|
| Contract `@kiorly/contracts/i18n` 1.90.0, PR #16, merge `426f972891902651d943b522792046c779d764ea` | FIXTURE_TESTED, merged; adopted by no product yet |
| Baseline inventory | LOCAL_VERIFIED |
| French and Spanish catalogues | none written (Wave 3); will be MACHINE_DRAFT, not human-reviewed |
| Hosted behaviour in any language | HOSTED UNVERIFIED (nothing deployed by this programme) |
| Production, Pilot, real data, payments, messages, store, external translation | not touched |
