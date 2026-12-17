# Alignment with the Control Center Help Center (workstream F)

Checked 17 Dec 2026 (UNVERIFIED against any merged state). Source inspected read-only: the local worktree of marketplace branch `recovery/ws-f-help` (apps/api/src/help/*, tools/help/*, Docs/help/*). That branch was not on `origin` at the time (`git fetch origin` in the marketplace repo showed no `recovery/ws-f-*` branch) and its files were uncommitted, so names below may still change. Nothing from it was copied, edited or shared. Re-run this comparison when the branch is pushed.

## Boundary (unchanged by this alignment)

The internal admin Help Center and the Kiorly for Business guides are separate programmes: separate content stores, separate authorization, separate delivery endpoints. No internal admin article is ever delivered by the KFB guide service; no KFB privilege grants access to the internal Help Center. Shared are only naming conventions and presentation components.

## Field mapping

| Concept | Control Center help (observed) | KFB guides (this spec) | Decision |
|---|---|---|---|
| Stable feature key | `featureId` (`CC.WORKSPACE-HOME`), `alsoFeatureIds` | `featureId` (`CLN.APPOINTMENT-BOOKING`), plus `taskId` (`featureId:verb`) | Same shape (PREFIX.KEBAB). KFB prefixes are per product and 2 to 6 uppercase characters. |
| Article id | `articleId` | `guideId` (`g.<product>.<feature>.<task>`) | Different because a KFB guide is per task and per locale file. |
| Who may see it | `requires: { capabilities[] (any-of), products?, verticals?, markets? }`; articles never name a role; capability registry maps seats to capabilities | `permissionPredicate` expression over `perm: ent: flag: plan: market: dep:` atoms; role names rejected | Same principle (capabilities, not roles). KFB uses a boolean expression because product permissions combine with plan, flags and workflow state. A `perm:` key is the analogue of a Control Center capability key. |
| Informational audience | `supportedRoles` ("typically used by", never authorization) | `persona` (`persona:front-desk`), never authorization | Same intent. |
| Availability | `availability.status` available / flagged / partial / planned (+ `envFlag`) | `status` AVAILABLE / PLANNED_PRIVATE / DISABLED, `featureGates[]` | Mapping: available = AVAILABLE; flagged = AVAILABLE + featureGates; planned = PLANNED_PRIVATE. KFB never delivers planned content (hidden feature, no guide). |
| Lifecycle | `status` draft / in_review / approved / published / archived | lifecycle is held outside the file (PR review); delivery serves only AVAILABLE rows | Gap: KFB has no per-article archive state. If KFB needs archive/restore, copy the append-only control-log pattern (`HelpArticleControl`) rather than adding a field. |
| Translation review | `reviewStatus` per language: MACHINE_DRAFT, HUMAN_REVIEWED, NATIVE_CRITICAL_APPROVED | `reviewStatus` per article file: MACHINE_DRAFT, NEEDS_NATIVE_REVIEW, NATIVE_REVIEWED (+ `approvalRef`) | Differs. KFB follows the programme evidence labels. A bridge table is needed if both ever display review state: MACHINE_DRAFT = MACHINE_DRAFT; NEEDS_NATIVE_REVIEW = queued; NATIVE_REVIEWED ~ NATIVE_CRITICAL_APPROVED (only with a recorded approval). HUMAN_REVIEWED has no KFB equivalent. |
| Languages | `languages` with `dir` ltr/rtl and `source` flag; fallback chain requested language then English | Four fixed locales, one file each; no silent fallback (gate G11) | Differs on purpose: a guide in the wrong language would mislead a task. KFB shows "unavailable" rather than English text. |
| Media | `media[] {id, file, alt{lang}, callouts[{n, label{lang}}], capturedFrom}` | Manifest record: `screenshotId`, `altText` (per locale file), `annotations[{n, elementId, caption, bbox}]`, `sourceView`, checksum, `visibilitySignature` | Same callout idea (numbered, localized). KFB anchors callouts to stable element ids and adds capture evidence. `capturedFrom` ~ `sourceView` + `scenario`. |
| Staleness | `lastVerified`, `lastVerifiedAppVersion`, `sourceHash` per language | `lastVerifiedResult {verifiedAt, runId}`, `closing.lastVerifiedVersion`, `sourceVersion.sourceHashes {ui, permission, translation, workflow}`, frame `invalidated` | KFB hashes four source kinds and invalidates frames; the Control Center hash covers article text. Compatible: both can store a source hash per language. |
| Test link | `testScenarioId` | `scenario` (`sc.*`) on each frame | Same idea. |
| Coverage | `feature-map.json` + `coverage-baseline.json {minCoveredFeatures}` ratchet; features may be `planned` or `exempt` with a reason | `inventory.json` denominators; gate is 100% with `justifiedNA` (>= 20 character justification) | KFB is stricter: no ratchet below 100%. Denominator comes from the product inventory, as in the Control Center's feature map vs routes check. |
| Search / list authorization | One predicate guards listing, search, direct URL, media, export, feedback | Same, specified in DELIVERY.md and tested in the reference filter | Aligned. Fails closed on unknown role / suspended seat. |
| Custom roles | A custom role resolves to its active base role and can only narrow | `customOverrides {grant, revoke}` plus `explicitDenials` (denial wins) as inputs from the product's own authorization layer | Different inputs, same fail-closed rule. KFB does not compute seats; it consumes effective permissions. |

## Reuse candidates (not done here; for the owners to decide)

1. Article/media viewer components (callout rendering, zoomable image, language and RTL handling) once the Control Center ones are merged: reuse as a package, feed them the KFB delivered shape (`DeliveredGuide`).
2. The coverage check script pattern (`tools/help/check-coverage.mjs`): the KFB coverage report is a superset; no code shared.
3. The append-only archive/restore log, if KFB needs article withdrawal.

## Differences that must stay

KFB guides are per task and per device with numbered steps that renumber after authorization filtering; the Control Center articles are per feature. KFB deep links use product routes; Control Center links stay inside the internal console.
