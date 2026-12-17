# KFB acceptance checklist G01 to G24

Runner: `node platform/kfb-guides/acceptance/run.mjs --bundle <dir>... --out <dir> [--strict]`. It produces, per product x locale x surface, `<out>/<product>/<locale>/<surface>.json` (24 gate results with details and evidence lines), `coverage.json`, `acceptance-report.json` and `ACCEPTANCE_REPORT.md`. Exit code 1 on any FAIL or a failed coverage gate; with `--strict` also on any UNVERIFIED. CI script: `platform/kfb-guides/ci.sh`.

The numbering G01 to G24 is KFB-CORE's mapping of the programme requirements (UNVERIFIED against any earlier numbering owned by the programme lead). Statuses: PASS, FAIL, UNVERIFIED (an input needed to decide was not supplied; never silently PASS), NA.

| Gate | Checks | Inputs beyond the bundle |
|---|---|---|
| G01 | Inventory exists, valid, derived from product sources not from the catalogue | |
| G02 | 100% coverage of the inventory denominator for the cell (covered + justified N/A only) | |
| G03 | Matrix rows schema-valid; a row for every non-N/A inventory unit | |
| G04 | Guide articles valid: nine parts, no placeholders, single-action steps, exact labels | |
| G05 | Predicates use only real keys, no role names | `--registry` (permissions, entitlements, flags) else UNVERIFIED |
| G06 | Steps renumber gaplessly under every predicate combination; branches consistent; each device keeps a step | |
| G07 | Every visible step has a surface image in the manifest; files exist; checksums match | |
| G08 | Frames passed capture checks; re-decoded: not blank, right size | |
| G09 | Privacy scan of image files (metadata) and manifest/alt/caption text | pixel OCR not included |
| G10 | Native surfaces backed by native captures; resized web frames never count | |
| G11 | No silent fallback: translated, right script, no English glossary words in fr/es/ar | |
| G12 | Review state honest; NATIVE_REVIEWED needs `approvals/<id>.json` with matching approvalId and locale | |
| G13 | Passport untranslated; no retired brand token | |
| G14 | Hidden features: zero-rights, unauthenticated and outage callers get nothing; supplied contexts match | `--contexts` optional (adds product contexts) |
| G15 | The four context-dependent states (unmet prerequisite, read-only, pending review, wrong context) exercised | `--contexts` else UNVERIFIED |
| G16 | Cache scope changes and clears on logout, subject, org, branch, role epoch, device, plan | reference filter self-test; product wiring UNVERIFIED |
| G17 | Recovery honest: supported actions only, no undo promise, no repeat payment advice | |
| G18 | Alt text, captions, RTL frames, text alternatives | viewer behaviour (zoom, contrast) is a manual/viewer test |
| G19 | Required layouts exist per visible step (RTL variant for Arabic); default web desktop, native phone | `requiredLayouts` option (add `text-200`, `tablet`) |
| G20 | Version equals app version; no invalidated frames; no source drift | `--capture-config` for drift else UNVERIFIED |
| G21 | Deep links identifier-free and match product routes | `--routes` else UNVERIFIED |
| G22 | Search aliases valid for the locale, canonical terms occur | |
| G23 | Public-repo hygiene on guide, matrix and manifest text | |
| G24 | Evidence labels allowed; PASS never on UNVERIFIED/BLOCKED/machine-draft labels | |

## Not automated (must be recorded by people, never by this tool)

Native-speaker review of ar, fr, es text (sets NATIVE_REVIEWED through an approval record); human check that each frame shows what the step says; viewer accessibility test with a screen reader at 200% text and in RTL; product team confirmation that the exact labels are the shipped labels.

## Placeholder and fallback rejection

Placeholders (`TODO`, `TBD`, `lorem ipsum`, `{{...}}`, empty strings) fail schema hooks (G04). Silent language fallback fails G11. Empty or blank screenshots fail capture (`noBlankRegion`), G07, G08. A zero denominator fails the coverage gate.

## Approval record format (`approvals/<approvalId>.json`)

`{ "approvalId": "native-ar-2026-12-20", "locale": "ar", "scope": ["g.clinic.appointment-booking.reschedule"], "approvedBy": "team:native-review-ar", "date": "2026-12-20" }`. Written by the reviewer's process, not by tooling.
