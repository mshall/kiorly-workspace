# KFB visual guides: shared specification (normative)

Programme: KFB_VISUAL_GUIDES. Owner of this spec and the tooling: KFB-CORE. Status: BUILT, FIXTURE_TESTED (schemas, validator, filter); everything about real product content is UNVERIFIED until a product agent supplies it.
Words MUST, MUST NOT, SHOULD follow RFC 2119. Evidence labels used everywhere: BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, UNVERIFIED, BLOCKED, NEEDS_FOUNDER, MACHINE_DRAFT, NEEDS_NATIVE_REVIEW. No human sign-off is ever written by a tool; a translation is NATIVE_REVIEWED only with an `approvalRef` pointing at a recorded approval.

## 1. Scope and hard rules

1. Role-based, visual, in-product user guides for every Kiorly for Business product, in `ar` (Egyptian-friendly), `en`, `fr` (formal-neutral, "vous"), `es` (broad, "usted"), on web and on native iOS and Android.
2. Public repositories: no credentials, employee identities, internal URLs, security findings or test passwords in any guide, fixture, screenshot or manifest. Synthetic fictional data only; contacts use non-routable domains (`.invalid`, `.example`, `.test`).
3. No live data, providers, patients, payments or messages; no production changes; no store submission; no external media upload; no AI features in guides or capture.
4. The internal admin Help Center (Control Center, workstream F) is independent. Naming is aligned where sensible (see `ALIGNMENT.md`); articles, privileges and files are never shared or overwritten.
5. Guides never decide authorization. The server filters by the caller's real permissions (DELIVERY.md). A role name is never an input; `persona` is a descriptive label only.

## 2. Bundle layout (one per product, in the product repository)

```
docs/kfb-guides/            (path recommended; any root works, the validator takes the directory)
  inventory.json            denominator source, built from the product's own routes/menus/permissions (section 6)
  matrix.json               feature-to-guide matrix        schema/matrix-row.schema.json   envelope {schemaVersion:1, product, rows:[]}
  guides/<guideId>.<locale>.json   guide article           schema/guide-article.schema.json
  screenshots/manifest.json screenshot manifest            schema/screenshot-manifest.schema.json   envelope {schemaVersion:1, product, records:[]}
  screenshots/<locale>/<stepId>.<device>.png               images referenced by `file`
  scenarios/*.json          capture scenarios (platform/kfb-guides/capture)
  fixtures/training-org.json synthetic training organisation (capture/schema)
```

Schemas live in `platform/kfb-guides/schema/`. Validate with `node platform/kfb-guides/src/cli.mjs <matrix|guide|manifest|inventory|coverage|bundle> <path>`. A worked, valid example is `platform/kfb-guides/examples/demo-bundle/` (fictional, FIXTURE_TESTED).

## 3. Feature-to-guide matrix row

One row per `(taskId, device, locale)`. Required fields: `rowId` (`taskId|device|locale`), `product`, `module`, `featureId` (`CLN.APPOINTMENT-BOOKING`), `taskId` (`featureId:kebab-verb`), `route {kind: route|screen|sheet|state, value, state?}`, `actionType`, `preconditions[]`, `persona` (`persona:front-desk`), `permissionPredicate`, `plan[]`, `orgBranchConstraints {scope, requiresMultiBranch?, marketAllow?, branchTypes?}`, `featureGates[]` (flag keys), `dependencies[]` (`module:`, `ent:`, `task:`), `device` (`web|ios|android`), `locale`, `riskTier` (`low|medium|high|critical`), `guideId` (`g.<product>.<feature>.<task>`), `stepId` (the step where the feature's own action happens), `deepLink` (no identifiers; `{placeholders}` only; `null` when none), `screenshotIds[]`, `contentOwner` (`team:...`, never a person), `sourceVersion {appVersion, gitSha, sourceHashes{ui,permission,translation,workflow}}`, `lastVerifiedResult {result PASS|FAIL|BLOCKED|NOT_RUN, evidenceLabel, verifiedAt?, runId?, blockedReason?}`, `status` (`AVAILABLE|PLANNED_PRIVATE|DISABLED`). Optional: `naJustification`.

Rules the validator enforces: ids are stable and never reused; `featureId` prefix of `taskId`; `device` is shipped by the product (`platform/kfb-guides/products.json`); `permissionPredicate` uses real keys (section 3.1); an AVAILABLE `PASS` row has `verifiedAt`, `runId`, at least one screenshot and a non-negative evidence label; `BLOCKED` carries a reason; native rows use `screen|sheet|state` routes; screenshot ids agree with the row's device and locale.

### 3.1 Predicate language
Atoms `ns:key` with `ns` in `perm, ent, flag, plan, device, state, market, dep`; keys lowercase `[a-z0-9_.-]`; operators `&&`, `||`, `!`, parentheses; `*` is always true. Role names and titles (`admin`, `doctor`, `role.*`) are rejected. Implementation: `platform/kfb-guides/delivery/predicate.ts`. Unparsable predicates evaluate to false (fail closed).

## 4. Guide article (per task, per locale): nine mandatory parts

Top-level keys map one-to-one to the parts; all are required:

| Part | Key | Content |
|---|---|---|
| 1 | `outcome` | outcome title (goal first), purpose, who, what this user can do, expected result |
| 2 | `start` | exact breadcrumb, permission-checked `openShortcut {deepLink, requires}`, `mobileAlternative` or `desktopOnlyHandoff` (the latter required when no native device is covered) |
| 3 | `prerequisites` | each with optional `visibleWhen` and `unmetState` (what the user sees and where to fix it) |
| 4 | `steps` | single-action steps: `stepId`, `action`, `exactLabel` (exact visible label for this locale), `imageRefs` (one per device the step is visible on), `enter`, `requirement` mandatory/optional, `example`, `whatChanges`, `recognise`, `shortcut {keyboard,scan}` |
| 5 | `branches` | read-only, edit, pending approval, offline, plan difference; each has `visibleWhen`, optional `stepIds` |
| 6 | `confirmation` | expected confirmation and where to verify (breadcrumb, deepLink) |
| 7 | `recovery` | correct / cancel / reverse / escalate using actual supported actions only |
| 8 | `errors` | what you see / likely reason / safe next step |
| 9 | `closing` | related guides, FAQ, accessibility alternative, `lastVerifiedVersion`, feedback |

Rules: step numbers are NEVER stored. The server removes steps whose `visibleWhen` is false and the client numbers the remaining steps 1..n without gaps. Every step visible on a declared device has an `imageRef` for that device. `correct|cancel|reverse` MUST carry `supportedTaskId` pointing at a task in the inventory, otherwise the guide may not promise it; text mentioning undo without a `reverse` action fails validation. An error flagged `paymentStatusAmbiguous` MUST use `retryAdvice: check-status-first`, and no error may advise paying again (checked in all four languages). Guide examples use fictional data only. `reviewStatus` is `MACHINE_DRAFT` or `NEEDS_NATIVE_REVIEW` until a recorded approval exists.

## 5. Screenshot manifest record

`screenshotId` (`ss.<product>.<path>.<device>.<locale>.<layout>`), `product, taskId, stepId, locale, platform {device, captureKind, os?, deviceModel?}, layout, visibilitySignature (vs:<16 hex> over the sorted visible-control atoms), build {appVersion, gitSha, sourceHashes}, scenario (sc.*), sourceView, targetLocator {elementId,...}, dimensions, altText, annotations[] {n, elementId, caption, bbox}, file, checksum (sha256 of the PNG bytes), lastVerification {result, evidenceLabel, verifiedAt, checks{}}`, optional `approval`, `invalidated`.
Rules: `ios|android` records MUST have `captureKind` native-simulator, native-emulator or native-device. A web page resized to phone width is `web-browser` and is NEVER native evidence. Callouts are numbered 1..n without gaps, anchored to stable element ids (`data-kfb-id` on web, accessibilityIdentifier / testTag / resource-id on native), and each caption is also present in the article text, so an image is never the only carrier. `ar` frames use an `-rtl` layout.

## 6. Inventory and coverage (denominators)

`inventory.json` is derived from the product's own route table, menus, permission registry, screen registry, flag registry and workflow registry (`derivedFrom` lists them with git sha). It MUST NOT be derived from the matrix or the guide catalogue. Denominator for a `(product, locale, surface)` cell = inventory tasks with that device (and locale, default all four). Each denominator unit lands in exactly one bucket: `covered` (matrix row AVAILABLE + PASS, guide article present and valid, every imageRef present in the manifest with PASS checks), `failed`, `blocked`, `justifiedNA` (inventory `notApplicable` with a justification of at least 20 characters) or `missing`. The gate passes only when `failed = blocked = missing = 0`. Rows or guides for tasks absent from the inventory are listed as `orphans` and never raise coverage. `PLANNED_PRIVATE` and `DISABLED` inventory tasks are excluded from the denominator and listed separately; they must also produce no delivered guide (hidden feature, no guide, no count, no preview).

## 7. Delivery

See `DELIVERY.md`. Reference filter and types: `platform/kfb-guides/delivery/`.

## 8. Capture

Web: `platform/kfb-guides/capture/` (Playwright, deterministic). Native: Maestro or XCUITest/Espresso/Detox runner skeleton plus the approved-automation notes in `capture/native/README.md`. See `capture/README.md`.

## 9. Localisation, editorial, accessibility

See `EDITORIAL.md` and `platform/kfb-guides/glossary/`. Machine-written translations are `MACHINE_DRAFT`; they move to `NEEDS_NATIVE_REVIEW` when queued and to `NATIVE_REVIEWED` only through a recorded approval.

## 10. Acceptance

G01 to G24, one automated checklist per surface: `ACCEPTANCE.md`, runner `platform/kfb-guides/acceptance/run.mjs`. The numbering is KFB-CORE's own mapping of the programme requirements (UNVERIFIED against any earlier list; rename if the programme owner has a canonical one).

## 11. What sibling agents must conform to

1. Write `inventory.json` first, from the product's code, then rows and guides. Never size the work from the catalogue.
2. Use only permission, entitlement and flag keys that exist in the product; no role names.
3. Run `kfb-validate bundle <dir>` and `node platform/kfb-guides/acceptance/run.mjs --bundle <dir>` before opening a PR.
4. Keep stable `data-kfb-id` / accessibility identifiers on every control a guide points at (a product change, in the product repo).
