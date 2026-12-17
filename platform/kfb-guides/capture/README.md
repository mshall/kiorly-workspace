# KFB capture harness

Deterministic Playwright capture of web guide frames, plus the commands that move frames from candidate to published. Native iOS and Android: `native/README.md` (runner skeleton, BLOCKED without tooling). Web screenshots resized to phone width are NOT native evidence.

Status: BUILT, FIXTURE_TESTED against the tiny local demo page (`demo/`). Not yet run against any real product (UNVERIFIED): each product agent supplies `data-kfb-id` hooks, a training build that reads `kfbUser`, `kfbLocale`, `kfbNow` query parameters in test builds only, and scenarios.

## Safety defaults

- Isolated browser context per (scenario, locale, layout): new storage, service workers blocked, no permissions, no downloads.
- Only local hosts (`localhost`, `127.0.0.1`, `[::1]`, `*.localhost`, `*.test`) or hosts named in `allowedHosts` (a training environment) are accepted. Every other request is aborted and fails the frame.
- Fixed clock (`page.clock.setFixedTime`), fixed timezone, light scheme, reduced motion, animations/transitions/caret disabled, fonts and images awaited.
- A frame is published only if every check passes: `noConsoleErrors`, `noRequestErrors`, `fontsReady`, `waitFor`, `localeAndDirection`, `targetPresent` (target and every annotation element visible inside the viewport), `noUnexpectedControls` (allowed/forbidden `data-kfb-id` lists), `expectedControlsPresent`, `noStaleOverlay` (dialogs, toasts, spinners, skeletons, `aria-busy` unless declared expected), `noBlankRegion`, `dimensions`, `privacyScan`, `localizedText` (alt text and every caption present for the locale). Failed frames go to `rejected/`.
- The visibilitySignature of a frame is computed with the delivery filter (`signatureFor`) from the guide's predicates and the fixture user's real permissions, so the delivery service serves the frame only to callers with the same visible controls.

## Fixture and scenario formats

- `schema/training-org.schema.json`: organisation, branches, plan, market, users with permissions, custom overrides, explicit denials, entitlements, flags; fixed `fixedNow`; synthetic records. Validation also enforces fictional names (Demo/Test/Training marker), `.invalid`/`.example`/`.test` emails, `+999` phones, no secrets or identifiers.
- `schema/scenario.schema.json`: persona (`userKey`), locales, layouts, `startPath`, steps (`actions` by `data-kfb-id`, `capture` with target, numbered annotations with localized captions, localized alt text, control allow/forbid lists). `schema/native-scenario.schema.json` for ios/android.
- Resettable: `hooks.resetPath` (POST, local only) before every locale x layout run; the fixture seed is written by `seed`.

## Commands (`node src/cli.mjs <command> --config kfb.capture.json`)

| Command | Does |
|---|---|
| `seed --fixture f --out dir` | Validates the fixture and writes `seed.json` with its hash |
| `capture [--scenario id] [--stale]` | Runs scenarios into `<workDir>/candidates/` (images, `manifest.json`, `rejected.json`); `--stale` captures only frames invalidated by drift; exit 1 if any frame is rejected |
| `compare` | Candidate vs published pixels: NEW, UNCHANGED, CHANGED with diff ratio (tolerance 0.2%) |
| `inspect <screenshotId>` | Prints the record, exit 1 unless every check passed |
| `approve <ids...> --approval-ref approval:<id>` or `--all` | Records an approval reference you give it; refuses without one and refuses failed frames. It never invents sign-off |
| `publish` | Re-checks checksum and image privacy, copies approved frames into `<bundle>/screenshots`, merges and validates the manifest, snapshots the previous state under `screenshots/.history/<stamp>` (auto rollback if validation fails) |
| `rollback [--to stamp]` | Restores manifest and images from a snapshot and removes files the publish added |
| `drift [--mark]` | Hashes the configured sources and lists frames whose UI view, permissions, workflow or locale translations changed; `--mark` sets `invalidated` in the published manifest; writes `stale.json` for selective regeneration |
| `privacy <png...>` | Scans image files |

`kfb.capture.json` keys: `product, bundleDir, fixture, scenarios[], baseUrl, build {appVersion, gitSha}, sources {ui:{"*":[paths], "<sourceView>":[paths]}, permission[], workflow[], translation:{"<locale>":[paths]}}, sourceRoot, allowedHosts[], deviceScaleFactor, evidenceLabel (default LOCAL_VERIFIED), workDir, hooks {resetPath}, enabledDependencies[]`. Relative paths resolve against the config file.

## Drift and selective regeneration

Each frame stores the hashes of the sources that drive it (`ui:*`, `ui:<sourceView>`, `permission`, `workflow`, `translation:<locale>`). `drift` compares them with the current files: a translation change invalidates only that locale; a view's UI change invalidates only that view; a permission or workflow change invalidates all frames. `capture --stale` regenerates exactly those frames (navigation actions still run for state; only stale frames are captured).

## Privacy scan

Layer 1 (DOM at capture time): visible text and attribute values, title and URL against secrets (JWT, cloud and payment keys, private keys, bearer tokens, `password=` forms), email addresses outside `.invalid/.example/.test`, phone numbers outside the reserved `+999` range, Luhn-valid card numbers, national IDs, SSN, IBAN, external or private URLs, local file paths, and QR codes or elements marked `data-kfb-qr` / `data-kfb-sensitive`. Layer 2 (image file): PNG chunk allow-list (no text, EXIF, time or profile chunks) and a scan of any metadata strings. Not included (UNVERIFIED): pixel OCR. A product that draws sensitive text into a canvas or image must expose it through the DOM hooks above.

## Tests

`npm test` in `platform/kfb-guides` runs the demo-page tests (needs `@playwright/test` and Chromium: `npm ci` at the workspace root, `npx playwright install chromium`).
