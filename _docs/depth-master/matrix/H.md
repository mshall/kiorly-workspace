# Depth Master matrix, slice H (Health Twin staging, investor demo mode, T16), 12 Dec 2026

Evidence labels: BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, UNVERIFIED, BLOCKED. Nothing here is deployed or enabled.

**AI is excluded by founder V3.** Every section 12 AI row below is "excluded by founder V3": nothing was built, procured, evaluated or planned for it, and nothing depends on it. The AI engine, evaluation fixtures and help assistant built earlier in this slice were removed again (workspace and marketplace PRs of 12 Dec). The assistant that already existed in the marketplace before this programme was not touched.

| ID | Repo | Status | Note |
|---|---|---|---|
| 12.01 navigation, reception and onboarding assistance | marketplace | excluded by founder V3 | removed |
| 12.02 drafts (follow-up, documents, clinician notes, revenue, inventory, branch operations) | workspace | excluded by founder V3 | removed |
| 12.03 permission-aware retrieval | workspace | excluded by founder V3 | removed |
| 12.04 approved providers only | workspace; marketplace | excluded by founder V3 | removed |
| 12.05 Arabic and English evaluation fixtures | workspace | excluded by founder V3 | removed |
| 12.06 uncertainty and escalation | workspace | excluded by founder V3 | removed |
| 12.07 cost controls, opt-out, manual fallback | workspace | excluded by founder V3 | removed |
| 12.08 no clinical decisions, silent financial change or automatic send | workspace | excluded by founder V3 | removed |
| 12.09 AI metrics | workspace | excluded by founder V3 | removed |
| T16 assistant unavailable, wrong-context assistant request | workspace | excluded by founder V3 | removed |

## Health Twin (V1 and V2)

| ID | Repo | Code ref | Status | Change | Test | Result | Residual risk |
|---|---|---|---|---|---|---|---|
| 12.10 V1 educational model: layers, keyboard, reset, pause, list fallback | health-twin | `LayerPanel.tsx`, `Stage.tsx`, `session.ts` `rotate` | verified | Keyboard camera added: with the stage focused, arrows turn, plus and minus zoom, 0 resets, Space pauses idle. List fallback without WebGL and keyboard structure list already existed | `test/browser.mjs` (25 checks) | PASS in desktop Chromium; typecheck, boundaries, 75 unit tests, build and build:demo pass | 390 px is emulated; no touch screen reader run |
| 12.10 WCAG | health-twin | optional axe-core pass (`HT_AXE`) | partial | axe (WCAG 2.x A/AA) found 4 contrast and 5 accessible-name failures; fixed | axe EN and AR | PASS after fix, no serious or critical | Automated rules only. Manual screen reader, zoom and keyboard-only review are a human item; not a conformance claim |
| 12.11 V2 region records with source, date, correction history | health-twin | `src/twin/region-records.ts` | partial | Only authorized records coded to the region; real, sample and generic anatomy kept apart; correction and replacement history | `test/region-records.test.ts` 4 | FIXTURE_TESTED | Not wired to a product; vault items carry no anatomy codes |
| 12.11 knee asset | health-twin | none | blocked | Needs an approved anatomy source, licence confirmation and anatomist review | none | n/a | Human item |
| 12.12 generic vs sample vs real distinguished | health-twin | `RecordOrigin` groups | partial | three groups, real first | test | FIXTURE_TESTED | No UI on the new view |
| 12.13 lazy load, no essential control needs WebGL, BodyParts3D credit visible | health-twin | `Stage.tsx`, `LayerPanel.tsx`, atlas assets load on open | verified (existing) | none | browser tests | PASS | none new |
| 12.14 wearables, V3 | health-twin | none | deferred | none | none | n/a | none |

## Investor demo mode (section 04) and T16

| ID | Repo | Code ref | Status | Change | Test | Result | Residual risk |
|---|---|---|---|---|---|---|---|
| 04.demo modes | workspace | `platform/engines/demo-mode.ts` | partial | Four deployment modes fail closed; persistent label text (AR, EN); `DemoWorkspace` isolated, resettable, captured undelivered sends | `demo-mode.test.ts` 5 | FIXTURE_TESTED | Reference contract; the marketplace has its own copy |
| 04.demo providers | marketplace | `common/providers/mode-guard.ts` `realModeDecision` | verified after change | One gate for messaging, push and payment adapters: `KIORLY_DEPLOYMENT_MODE` INVESTOR_DEMO, INTERNAL_TEST or unrecognised refuses real mode, approval and exemption notwithstanding | `mode-guard-isolated.unit.spec.ts` 2 | FIXTURE_TESTED (CI is the evidence; jest here cannot load ESM Nest) | A sender that bypasses the gate was not audited line by line; variable set nowhere |
| 04.demo journey | marketplace | `apps/api/src/demo/*` | partial | `/demo/journey`, `/demo/journey/advance`, `/demo/reset`: search, book, reminder (captured), visit, review (unpublished), payment (simulated, nothing moved), follow-up (captured); 404 unless INVESTOR_DEMO; no database, no provider | `demo-journey.unit.spec.ts` 3 | FIXTURE_TESTED | No screen drives it; staff-side views not included |
| 04.demo label | marketplace | `DeploymentModeBanner.tsx`, `lib/deployment-mode.ts` | verified | Persistent, non-dismissible AR/EN banner from `VITE_DEPLOYMENT_MODE`; unknown value shows the test label | web test 2 | PASS | Set in no build |
| T16 demo reset | marketplace; workspace | `DemoJourney.reset`, `DemoWorkspace.reset` | partial | Back to the start, captures cleared, fixtures never mutated | unit tests | FIXTURE_TESTED | Not exercised over HTTP |
| T16 consent withdrawal | n/a | none | n/a | The only consent-withdrawal behaviour in this slice was AI-related and was removed | none | n/a | Platform consent is covered by other slices |
