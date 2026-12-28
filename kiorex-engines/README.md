# @kiorly/engines

Capability-engine contracts and runtimes shared by the Kiorly products (ADR-099, ADR-100). Pure, dependency-free and I/O-free: policy (E02), config precedence (E07), consent (E19), terminology (E20), care pathway (E21), clinical safety rules (E22), procurement and three-way match (E27), reconciliation (E32), claims (E34), engagement (E40), AI orchestration (E42), access-controlled retrieval (E43), event inbox (E46) and SLO burn rate (E50), plus the extracted runtimes: audit hash chain with seal and verify over an `AuditStore` port (E48, `auditChain`), the async inbox runner over an `InboxStore` port (E46, `inboxRunner`), request statistics and the availability SLO report (E50, `requestStats`), the maker-checker decision (E02/E22/E24, `makerChecker`) and the policy parity helper (E02, `policy.parityMismatches`).

- **Source of truth:** `../platform/engines/*.ts`, tested by `../platform/test` (`cd platform && npm test`).
- **Build:** `node build.mjs` compiles to CommonJS and type declarations in `dist/`. `npm pack` makes `kiorly-engines-<version>.tgz`.
- **Consume:** copy the tarball into the product's `vendor/` and add `"@kiorly/engines": "file:../../vendor/kiorly-engines-<version>.tgz"`; then `import { procurement, reconcile, slo } from "@kiorly/engines"`.
- **Release rule:** always bump the version before re-packing; lock files record the tarball hash, so a same-version rebuild is silently ignored.
- **Consumers today:** Pharmacy (tier decision, three-way match), Lab (reconciliation matching, SLO maths). Not adopted by any product: the other engines.

## 1.0.0 (BREAKING): Kiorly spellings only

Founder rule: Kiorly names only, nothing old accepted, no alias window. Producers and consumers upgrade together.

| Kind | Old | New |
|---|---|---|
| Package / tarball | `@kiorex/engines`, `@kiorex/engines/testkit`, `kiorex-engines-<v>.tgz` | `@kiorly/engines`, `@kiorly/engines/testkit`, `kiorly-engines-<v>.tgz` |
| Wire enum (`OperatingMode`) | `KIOREX_MARKETPLACE` | `KIORLY_MARKETPLACE` |
| Wire enum (onboarding event source) | `"KIOREX"` | `"KIORLY"` |
| Wire enum (acquisition attribution) | `NEW_KIOREX_USER` | `NEW_KIORLY_USER` |
| Input fields | `alreadyLinkedToKiorex`, `hadExistingKiorexAccount` | `alreadyLinkedToKiorly`, `hadExistingKiorlyAccount` |
| Type | `KiorexVerification`, `KiorexRiskRecords` | `KiorlyVerification`, `KiorlyRiskRecords` |
| Headers (comms client signer) | `X-Kiorex-Product-Key`, `X-Kiorex-Contract-Version` | `X-Kiorly-Product-Key`, `X-Kiorly-Contract-Version` |
| Receiver paths (`COMMS_RECEIVER_PATHS`) | `/api/v1/webhooks/kiorex/communications...` | `/api/v1/webhooks/kiorly/communications...` |
| Product value (`fi-command-center`) | `"kiorex"` | `"kiorly"` |
| Deep link | `buildDeepLink('kiorex' \| 'kiorly')`, default schemes `kiorex`, `kiorly` | `buildDeepLink(product: string)`, default scheme `kiorly` only (other apps supply theirs via `push.deepLinkSchemes`) |
| Secret reference examples / Huawei name mapping | `/kiorex/prod/...`, `kiorex-prod-...` | `/kiorly/prod/...`, `kiorly-prod-...` (same mapping rule, new prefix; environments must hold secrets under the new prefix) |
| HL7 / ASTM sending application | `KIOREX` | `KIORLY` (lab analyser interface configs that filter on it must change) |
| PDF | `/Producer (Kiorex document engine)`, font name `KiorexDocFont` | `Kiorly ...`, `KiorlyDocFont` (golden byte hashes updated) |
| OTP SMS text | `Your Kiorex verification code` / Arabic brand word | `Your Kiorly verification code` / `كيورلي` |

The source directory is still named `kiorex-engines/` (a path, not a package or wire name; a directory move would collide with other open work and is left to the repo owner). The fitness kit accepts both directory spellings for the relative-import rule.

## 1.1.0 (additive): Accounting Period Engine rules, `accountingPeriod` (D-FIN-PERIOD-CLOSE-1, unit U1)

Pure rules for accounting periods, shared by every product that keeps provider accounting records (Clinic, Pharmacy, Laboratory, Radiology, Dental, Nursing, Physiotherapy, Pay statement periods). No I/O, no clock (callers pass instants), money is integer minor units, output is deterministic. Adapters (U2, U7, U8, U9) own storage, locks and the facts the rules need. Design: Clinic `_docs/architecture-hardening/ACCOUNTING_PERIOD_ENGINE_DESIGN.md` (sections 3 to 8, 12, 14). Backward compatible: new modules only, no existing export changed.

| Module (namespace on the package index) | Purpose | Main exports |
|---|---|---|
| `accountingPeriodTypes` | vocabulary | `PERIOD_KINDS` (DAILY_OPERATIONAL, MONTH, QUARTER, FISCAL_YEAR, CUSTOM), `PERIOD_STATES` (seven), `PERIOD_ROLES`, `hasCapability`, `isMinor` |
| `accountingPeriodCalendar` | kinds, tenant fiscal calendars, IANA zone math | `FiscalCalendar`, `validateFiscalCalendar`, `generateFiscalYear`, `selectCalendar`, `validateCalendarChange`, `dailyPeriodOf`, `startOfLocalDayMs`, `makeCustomPeriod`, `findPeriodForInstant` |
| `accountingPeriodState` | transition table with guards and reason codes | `TRANSITIONS`, `authoriseTransition`, `checkIdempotency`, `requestFingerprint`, `eventsFrom` |
| `accountingPeriodGuard` | closed-period posting decision, adjustment planner | `decidePost`, `planAdjustment`, `defaultAdjustmentPolicy` |
| `accountingPeriodReadiness` | readiness catalogue and evaluators (compose `financialClose.prepareClose` per currency) | `READINESS_CATALOGUE`, `evaluateReadiness`, `acceptException`, `readinessFingerprint` |
| `accountingPeriodReopen` | reopen request model, maker-checker (`makerChecker.decideMakerChecker`), time box | `decideReopenRequest`, `decideReopenApproval`, `reopenWindowState`, `isInScope`, `emptyReopenPolicy` |
| `accountingPeriodPolicy` | tenant policy defaults, country policy registry | `emptyAccountingPolicy`, `emptyCountryPolicy`, `validateCountryEntry`, `isCountryRuleActive`, `reportLabel` |
| `accountingPeriod` | barrel over all of the above (one import for adapters) | everything above, `ACCOUNTING_PERIOD_ENGINE_API` |

Rules worth knowing before you adopt it:
- No default fiscal calendar exists. Without one only DAILY_OPERATIONAL periods can be generated; month, quarter and year close are inactive. Fiscal year start day is 1 to 28 so no month ever clamps. Week patterns (4-4-5) need explicit anchored year starts; the last period of a year absorbs a 53rd week and a year with no next start fails closed.
- A period stores local dates and the resolved UTC instants as a half-open interval. Resolve entries against the stored instants (`findPeriodForInstant`), never against a recomputed rule. A local day is 23, 24 or 25 hours across daylight-saving changes; a day whose midnight does not exist starts at the transition.
- A refusal is a returned value with a reason code (never a throw) so the adapter can write it to the audit trail. Every missing fact counts as not satisfied (fail closed). An empty materiality means every discrepancy is material.
- Every country parameter is empty and UNVALIDATED. The engine never invents a legal value, never labels a report statutory, and keeps a rule inactive until a value, a validator and an evidence reference exist (A-17).
- `SOLO_ATTESTED` (a single operator holding every role) is a documented OPEN ITEM and is NOT implemented: a reopen request is never approved by its requester, whatever the policy says.
- Tests: `platform/test/accounting-period-*.test.ts` (79 tests, mapped to design acceptance A-1 to A-4, A-6, A-7, A-9, A-12, A-13, A-15, A-17, A-18, A-21 for the pure parts). Adapter-level acceptance (database, concurrency under a real lock, triggers, tenant filters, screens) stays with U2 and the later units.

## 1.2.0 (additive): country policy governance core, `policyGovernance` (D-FIN-POLICY, W493 CP-U1, W513)

One lifecycle and one fail-closed evaluator for country policy (Pay, accounting period, and any later domain are registries of data, not engines). Pure, no I/O, no clock (callers pass `now` and `asOf`), no default country, no legal or accounting value. Design: Clinic `_docs/architecture-hardening/COUNTRY_FINANCIAL_POLICY_MANAGEMENT_DESIGN.md`. Backward compatible with the 1.1.0 source of the same module: only additions (one optional event field, one exported function, one request event).

| Area | Exports |
|---|---|
| Lifecycle | `POLICY_STATES` (nine), `TRANSITIONS` (the only legal edges), `transition` (guards, roles, MFA, tickets, segregation of duties), `stateAt`, `effectiveStateAt` (lazy activation, lapse and expiry) |
| Window close (W513) | request event `CLOSE_WINDOW` with `closesAt`, `windowEnd(bundle)`: ends an ACTIVE or SUSPENDED version early so a successor or a rollback clone can take over |
| Evaluation | `evaluate` (GATED, ALWAYS_AVAILABLE, NOT_OFFERED; per key; most specific scope wins; suspended entity values shadow broader ones), `PolicyEvaluation` with reason codes and readiness |
| Audit | `eventHash`, `verifyEventChain` (hash chain over the append-only log), `contentHash` |

Rules worth knowing before you adopt it:
- **Close a window, never edit a version.** Version content is immutable after DRAFT, so an early end is an append-only `CLOSE_WINDOW` event (not a state change): role APPROVER, fresh MFA, ticket, reason, `closesAt` not before now and strictly earlier than the current end (it can only shorten, never extend or be undone), ACTIVE or SUSPENDED versions only. `windowEnd` is the earliest end in the log; lazy expiry, `SUPERSEDE` (predecessor end equals successor start), `EXPIRE` and `RESUME` all use it. Rollback = close the current version at the clone's `effectiveFrom`, schedule the clone, activate it at that instant. The close needs no second approver (design T5, T15: one approver with fresh MFA).
- **A suspended specific value never falls back.** If a more specific set (entity, product, provider class) has a version that is in force but SUSPENDED (or whose validation lapsed) and holds a key, that key is BLOCKED for matching contexts: `VERSION_SUSPENDED` / `INACTIVE_SUSPENDED` (lapse: `VALIDATION_RECORD_MISSING` / `INACTIVE_UNVALIDATED`). Keys the suspended version does not hold, and other entities, are unaffected. An equally specific suspended set (another dimension) also blocks; a suspended broader set never shadows a more specific active one; a set never shadows itself. Stores must NOT add their own shadowing wrapper any more.
- **Lifecycle differences from pay-contract 2.3.0 `POLICY_MACHINE`** (the preview `evaluateGate` is tested against the same vectors): `VALIDATION_LAPSED` on a SCHEDULED version returns it to PENDING_VALIDATION; there is no APPROVED to ACTIVE edge (SCHEDULE first); a SCHEDULED version cannot be suspended; SUPERSEDE needs predecessor end equal to successor start. Vectors: `platform/test/conformance/policy-governance-vectors.json` (22 scenarios plus the lifecycle table and differences), generated by `node platform/test/conformance/policy-governance-vectors.ts --write` and checked by `platform/test/policy-governance-conformance.test.ts`.
- Tests: `platform/test/policy-governance*.test.ts` (53 tests, seeded property tests, mutation runs recorded in the PR).


## 1.3.0 (additive API, changed retry default): `outboxRunner` deferred result (Q-214)

Retryable delivery failures no longer dead-letter an event after `maxAttempts` (the old default killed a row after 254 s of receiver outage). `deliverDue` now reports them as **deferred** and keeps the row `PENDING` on the slow backoff cadence (default 2^n seconds capped at 600 s, so every 10 minutes after eight fast attempts), so events outlive a marketplace outage longer than 4 minutes and are delivered when the receiver recovers.

| Change | Meaning |
|---|---|
| `DeliverReport.deferred` (new) | Count of retryable failures at or past `maxAttempts` this pass that stay `PENDING` (a subset of `failed`); `dead` counts only rows parked as `FAILED` this pass. `sent`, `failed`, `dead`, `skipped` keep their meaning. |
| `policy.maxAttempts` (same name, new role) | The fast-attempt budget. After it, a retryable row is deferred, not dead-lettered; `policy.backoffMs(attempts)` still chooses the next delay. |
| `policy.deadAfterMs` (new, optional) | Wall-clock horizon before a retryable row is dead-lettered: default `OUTBOX_DEAD_AFTER_MS` = 72 h. The horizon starts at `row.horizonStartedAt` when set (replay anchor), else `row.occurredAt`, else the payload envelope's `occurredAt`. A row without any of these retries until delivered or refused. |
| `OutboxPermanentFailure` (new error class) and `policy.isPermanent` (optional classifier) | A refusal a retry cannot fix (for example a 4xx other than 408/429). Such a row is dead-lettered at once, `onDead` is called once. The default classifier recognises `OutboxPermanentFailure` and any error with `retryable === false`; products can pass their own `isPermanent`. |
| `OutboxRow.occurredAt` / `OutboxRow.horizonStartedAt` (new optional fields) | Store adapters should return them from `findDue` so the horizon follows the row's own clock; `resetFailed` should set the replay anchor (`horizonStartedAt`) so an operator replay gets a fresh horizon. `MemoryOutboxStore` already does both. |

Tests: `platform/test/outbox-runner.test.ts` — the outage test (fake clock, default policy, receiver down for more than 4 minutes, then back) failed on 1.2.0 (row `FAILED` at attempt 8) and passes on 1.3.0 (row stays `PENDING`, reported `deferred`, then `SENT`); permanent refusal, caller classifier, horizon death and replay anchor each have a test.

## Rule: engines are shared, never copied (ADR-100)

Before writing reusable runtime code in a product, look here. If it is missing, add it to `../platform/engines` as pure logic plus a small port (storage, clock), test it in `../platform/test`, bump the version, and adopt it; the product supplies only an adapter (about 30 lines). A copy fails the architecture fitness test (rule D1).

### Ports a product implements

| Engine | Import | Port (implement over your DB) | Product code left |
|---|---|---|---|
| E48 audit | `import { auditChain } from "@kiorly/engines"` | `auditChain.AuditStore`: `checkpoints`, `latestCheckpoint`, `rows(orgId, after, upTo)`, `insertCheckpoint` (return `"CONFLICT"` on a unique seq clash) | Prisma store, `sealAudit(store, orgId, {marginMs})` / `verifyAudit(store, orgId)` from your controller, your own `audit.seal` row |
| E38/E39 communications (ADR-101) | `commsClient` | `commsClient.CommsOutboxStore`: `enqueue` (unique orgId + idempotencyKey), `claimDue(now, limit, leaseMs)` (FOR UPDATE SKIP LOCKED), `update`; reference DDL `COMMS_OUTBOX_DDL`; an HTTP function `CommsHttp` (fetch with a timeout) | `new CommsClient({baseUrl, productKey, secret, http})`, `new CommsDispatcher(store, client)` ticking from your scheduler, `verifyCommsCallback` + `parseCommsStatusEvent` in your callback route, `sendWithLocalFallback` for SAFETY_ALERT, `shadowDiff` in shadow mode. Products never hold provider credentials. |
| Kiorly Pay G15 secrets | `secretStore` | `secretStore.SecretStorePort` (`get(path)`, optional `getPrevious(path)`); adapters shipped: `AwsSecretsManagerStore` (SigV4 over the injected `HttpTransport`), `HuaweiCsmsStore` (ShowSecretVersion, X-Auth-Token), `LocalDevStore`, `EnvStore` | `createSecretResolver(bindingFromEnv(env), {transport, awsCredentials \| huaweiToken, env})` at boot, `assertAll(refs)` as the readiness gate, `resolve("secret:/kiorly/<env>/<purpose>")` returns a redacting `SecretHandle` (`reveal()` only where the value is used), `resolveForVerification` for webhook HMACs during rotation, `invalidate` on rotation events. Configuration holds neutral `secret:` references; the environment picks the cloud (`SECRET_STORE`). |
| E46 inbox | `inboxRunner` | `inboxRunner.InboxStore<Tx>`: `find`, `save` (upsert), `applyOnce` (claim row and handler in ONE transaction), `resetDead`, optional `isDuplicateError` | Prisma store, `new InboxRunner(store)`; `register`, `run`, `deliver`, `replayAndApply`; your list query and audited replay route |
| E50 SLO | `requestStats` | none (state only): `new ApiStats()` per process | middleware calling `stats.record(...)`; `GET /ops/slo` returns `availabilityReport(stats, {name, target})` |
| E22/E24 maker-checker | `makerChecker` | none | `decideMakerChecker({state, makerId}, {id, qualified}, pendingState)`, map the codes to your messages |
| E02 parity | `policy` | none | `policy.parityMismatches(roleTable, permissions)` must be `[]` |

### Vertical world-class engines (0.12.0 and 0.13.0, wave 1 `wc-engines`, contracts pin 1.56.0)

Shared by two or more of Dental, Radiology, Pharmacy, Nurse and Physio (gap table rows in `_docs/verticals/gap-table.json`). Products bind them through the KVF adapter or directly; flags stay in the products (`<vertical>.*`, contracts 1.56.0). All provider adapters are FIXTURE_TESTED; none is verified against a real provider.

| Row | Import | What it gives | Product supplies |
|---|---|---|---|
| S06 core | `insuranceCore` | payer and plan registry, contracted price lists by date (plan beats payer, no price is never zero), patient share (copay, coverage, annual limit), eligibility (MANUAL or deterministic MOCK; REAL refused), pre-authorisation and claim state machines matching contracts 1.56.0, idempotent `ClaimBook`, adjudication, remittance, short payment, resubmission, `denialSummary`, `claimStateChangedData` for `InsuranceClaimStateChanged` (no member number) | storage of payers, price lists and claims; staff screens to record payer answers |
| S07 | `followupReminders` | rules (periodic, supply refill, next session, recommended date), `dueList`, consent-aware `planReminders` producing MessagingHub requests with idempotent keys, attempt caps, `outcomeStats` | subject anchors from its own data; send each planned item with `commsClient` |
| S08 | `feedback` | survey validation, `nps`, `csatBps`, low-score rule, one `planInvitation` per visit (REVIEW_INVITATION), `ComplaintDesk` with SLA and overdue list | survey storage, the patient form, the manager queue |
| S10 core | `inventoryCore` | items, lots with expiry, append-only movement ledger, FEFO, expired/quarantined lots never consumed (safety, not a flag), kits per procedure (all or nothing), adjustments with reason, `expireLots`, `nearExpiry`, `reorderSuggestions` (lines for `procurement`), `usageByProcedure` | persistence of items, lots and movements |
| S12 rule | `credentialExpiry` | `effectiveStatus`, `decideRight` (fail-safe; earliest expiry bounds the decision), `expiryAlerts` (90/60/30/7/0 days, dedupe keys), `verify` (no self-verification) | credentials (from Passport claims or its own records), the right rules per act |
| S15 core | `telehealthSession` | session window, consent before join, ACTIVE with both parties, MISSED and overrun handling, recording only with everyone's consent, join tokens (hash stored), `sessionEventData` for `telehealth.session.*`; `videoFamily` fixture port | the video room adapter once a provider is approved; event publishing |
| S17 | `pdfDocument`, `arabicText`, `qrCode` | server PDFs: Arabic shaping and bidi, RTL layout (title, heading, paragraph, fields, table), pagination, embedded TrueType subset with ToUnicode, verification QR and seal footer, `documentHash` for the seal hook; missing glyphs refused | a licensed Arabic TrueType font (bytes), the seal service (code + verify URL) |
| S18 | `ledgerExport` | `LEDGER_EXPORT_COLUMNS` (same in every product), configurable VAT categories (inclusive or exclusive, exact half-up per line), credit notes negative, tax numbers as recorded, CSV with formula neutralising; records only (ADR-011) | its documents mapped to `LedgerDoc` |
| S19 | `dataProtection` | retention decisions per market and record type (no counsel-approved period = retain; legal hold wins), `disposalRun`, data-subject requests with market deadlines, identity first, one extension, `erasurePlan`, `exportManifest` with hashes | market pack periods and deadlines; the actual disposal and export |
| S22 port | `providerSpeech` | `SpeechPort`, fixture adapter, `acceptDraft` (only the author accepts; nothing reaches a record automatically) | nothing until a provider and the clinical-use decision; flags stay OFF |
| S25 | `routePlanner` | `planRoutes` (cheapest insertion + 2-opt, windows, shifts, skills, capacity, unassigned with reason), `estimatedMatrix` (haversine; plans labelled ESTIMATED) | stops and workers; a maps-provider matrix once approved |
| S09 core | `xlsxWriter` (0.13.0) | `.xlsx` workbooks without a library: several sheets, typed columns (text, integer, number, exact money from minor units with the currency exponent, real dates, percent, boolean), bold frozen header, column widths, autofilter, right-to-left sheets; text is never a formula; deterministic bytes; `xlsxSimple(name, header, rows)` keeps Pharmacy's former signature | its rows; replaces local copies (Pharmacy `common/xlsx-writer.ts`) |
| S09/S18 | `csvWriter` (0.13.2) | formula-safe CSV built on `ledgerExport.csvCell`: `toCsv(rows, {delimiter, quote, bom, eol})`, `csvDocument(header, rows)`, `csvField`, `moneyCell(minor, exponent)` (exact), BOM and CRLF by default; output equals Pharmacy's former catalogue `toCsv` byte for byte. The shared guard `neutraliseFormula` leaves plain numbers alone and neutralises everything else that starts with = + - @ tab CR (0.13.2 tightened it: "-1+cmd" is now neutralised) | its rows; replaces local CSV helpers |
| S26 port | `objectStore` | `ObjectStorePort`, upload policy (sniffed type, size per category, fail-closed malware scan, keys without patient data), `readFor` (tenant check + hash check), fixture and S3-compatible SigV4 REST adapter (no `@aws-sdk`) | a bucket per environment (infra approval), `malware` adapter |

0.13.0 also fixes the S17 seal footer on A5 (the hash and URL wrap in the column beside the QR; the footer grows to fit). `layoutDocument` exposes the page layout for checks.

`providerSigv4` gained `payloadHash` (binary bodies) and `presignV4` (query-string URLs), both checked against AWS's published S3 examples. `dayMath` holds the shared calendar-date helpers.

### Provider onboarding and credentialing (0.14.0, ADR-109; backlog OB-01, OB-02 loader, OB-03, OB-06, OB-07, OB-08)

| Import | What it gives |
|---|---|
| `providerOnboarding` | `adviceFor` (ONE advice helper for every product; replaces the six copied adapters), `activationDecision` / `activationGates` (closed with no tasks, on REJECTED/WITHDRAWN/EXPIRED/SUSPENDED, or with any unmet mandatory requirement; reason codes), `resolvePolicy` / `packFor` (the market is honoured, unknown markets fail closed), EXPIRED renewal path, SANCTIONS_HIT blocks, `analyseDocumentFixture(i, { mode: "FIXTURE" })` (refuses otherwise and in production) |
| `providerPolicyPacks` | versioned, effective-dated layers (country, vertical, organisation type, operating mode, organisation) with two-approver and rollback metadata; `PolicyPackRegistry`, `loadPolicyPackJson`; the Egypt layers with a separate syndicate per profession, all NEEDS_COUNSEL_REVIEW; tax registration is document evidence only (ADR-011) |
| `providerOnboardingWorkflow` | durable workflow: versioned state machine, application state separate from task state, parallel tasks with dependencies, person-only verification, idempotent commands, optimistic concurrency through `OnboardingStore` (`MemoryOnboardingStore` reference), credential lapse restricts only the capabilities it backs, expiry and renewal, compensation, workflow-version migration |
| `providerOcr` | `DocumentIntelligencePort` with confidence and provenance, routing (low confidence to manual review; nothing ever verified), fixture adapter only in simulated mode outside production |
| `providerRiskSignals` | configurable, explainable risk engine over Kiorly-held records only (duplicates by blind index, reused documents, inconsistencies, expired credentials, failed attempts, bank ownership conflicts, sanctions); `blindIndex` |
| `providerSanctions` | sanctions screening port, mock only (a fixture "no match" is never a clearance) |
| `credentialExpiry` | `ONBOARDING_REMINDER_DAYS` (90/60/30/14/7/0), `capabilityRestrictions` (narrows to the affected capability, never suspends the organisation) |

Adopting `adviceFor` removes the product copies that the duplicate check (D1) now reports in Lab, Pharmacy, Radiology and Dental.

### Feature flags (`flagGate`), 0.13.1 safety fix

`flagGate.evaluate` honours the contracts 1.56.0 `orgScope`: a `FlagDefinition` may carry `orgScope {editions, packs}` and `FlagContext` carries `edition` and `packs`. An organisation outside the scope, or a call with no context, gets OFF with `scope: "org"` and `reason: "out_of_org_scope"`, whatever the snapshot says, so Nurse and Physiotherapy flags never reach general clinics. Unscoped flags evaluate exactly as before. Build definitions from the contracts catalogue **including `orgScope`**, and pass the organisation's edition and packs on every call. Parity with contracts `evaluateFlag` is tested over the whole 1.57.0 catalogue (`platform/test/e06-flag-gate-orgscope.test.ts`).

### Test kit: `import { tenantSweep, routePolicy, ledger, archFitness } from "@kiorly/engines/testkit"`

- `tenantSweep` (E03): `routesFromOpenApi`, `buildInventory`, `makeLeakDetector`, `assertCoverage`, `detectorSeesOwnData`, `crossTenantSweep`, `lowPrivilegeSweep`, `wideningSweep`, `unauthenticatedSweep`, `assertUnchanged`. You supply two seeded tenants, the OpenAPI document and a bound `Caller` per actor.
- `routePolicy` (E02): `auditRoutePolicies(routes, reviewedSignedInOnly)`; `collectNestRoutes(nestSymbols, app, {IS_PUBLIC, REQUIRES_PERM})` for Nest products.
- `ledger` (E31): exact decimal-string `sum/eq/cmp`, `assertBalanceMatchesEntries`, `assertWithin`, `assertReplayPostsNothing`, `expectedCash`, `assertPaymentsCover`.
- `archFitness`: `productFitness({root, moduleRoots, baseline})` returns `{engineImports, modules, duplicates}` each with `found`, `fresh`, `fixed`. Copy `kiorly-pharmacy/apps/api/src/arch-fitness.node.test.ts` and `arch-baseline.json` as the starting point; `UPDATE_BASELINE=1` regenerates the baseline once, after that it may only shrink.

## Financial Intelligence and Business Action Center (0.22.0)

`fiMetrics` (definitions and computation), `fiDetectors` (leakage rules), `fiActionCenter` + `fiActionStore` (lifecycle, Postgres DDL with RLS), `fiTwin` (what-if estimates), `fiBriefing` (AR/EN, MessagingHub template + variables), `fiCommandCenter` (`FiAdapter` and the view model). How a product adopts them: `_docs/final-closure-2026-12-09/FINANCIAL_INTELLIGENCE_INTEGRATION_CONTRACT.md`. `businessMetrics` (0.18.0) stays for existing callers; its `ActionStatus` lifecycle is superseded by `fiActionCenter`.
