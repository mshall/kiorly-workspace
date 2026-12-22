# KFB capture harness

Deterministic Playwright capture of web guide frames, plus the commands that move frames from candidate to published. Native iOS and Android: `native/README.md` (runner skeleton, BLOCKED without tooling). Web screenshots resized to phone width are NOT native evidence.

Status: BUILT, FIXTURE_TESTED against the tiny local demo page (`demo/`). Not yet run against any real product (UNVERIFIED): each product agent supplies `data-kfb-id` hooks, a training build that reads `kfbUser`, `kfbLocale`, `kfbNow` query parameters in test builds only, and scenarios. Prerequisites are in place: a fixture-level **synthetic login/storageState** path, a **`data-kfb-id` selector registry** (file + loader), and loaders/schemas plus Clinic example inputs for the four CLI documents **`--registry`, `--contexts`, `--capture-config`, `--routes`**.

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
- Synthetic login / storageState: a fixture user may carry `session: { cookies: [{ name, value, domain, path?, expires?, httpOnly?, secure?, sameSite? }], origins: [{ origin, localStorage: [{ name, value }] }] }`. Validation accepts only localhost / `127.0.0.1` / `*.test` cookie domains and origins, and requires every cookie and localStorage value to be an explicit `synthetic-*` placeholder; the privacy scan also runs on the whole fixture. The harness turns the scenario user's `session` into a Playwright `storageState` (`storageStateFor` in `src/fixture.mjs`) and passes it to each isolated `browser.newContext` — one copy per locale x layout, never shared between runs. `storage-state --fixture f --user u [--out file]` prints or writes that storageState. Real cookies, tokens and credentials must never be committed; training builds still read `kfbUser`, `kfbLocale`, `kfbNow` and no real login form flow is automated. Demo fixture `u-front-desk` and Clinic fixture `u-front-desk` carry synthetic placeholders only.

## Selector registry (`data-kfb-id`)

- File: `capture/clinic/registry/selectors.clinic.json` (schema `capture/schema/selector-registry.schema.json`, loader `capture/src/registry.mjs`). Config key `selectors` or CLI `--selectors f`; paths resolve against the config file.
- Shape: `{ schemaVersion: 1, product, status: "proposed"|"present", selectors: [{ elementId, taskId, guideId, stepId, role, selector, presentInProduct }] }` where `selector` must equal `[data-kfb-id="<elementId>"]`.
- Additive only: the Clinic file covers the pilot guides `g.clinic.invite.index` and `g.clinic.login.index` plus the visible steps of every other Clinic guide (31 entries for all 9 guides). Every entry is a proposal (`presentInProduct: false`) until the Clinic web training build exposes the hook; the Clinic product repo is not in this worktree, so none is verified present in the product.
- Loader lookup: `loadSelectorRegistry(path)`, `selectorsForTask(reg, taskId)`, `selectorsForStep(reg, taskId, stepId)`, `assertScenarioSelectors(scenario, reg)`. Preflight (used by `capture` and the harness when a selector registry is supplied) checks every element id a scenario references — capture target, annotations, waitFor, expected/allowed/forbidden controls and action targets — is registered for its `taskId`. Extra registered selectors not used by the scenario are allowed. Missing/unregistered ids fail before any browser launch.

## Four CLI inputs: `--registry`, `--contexts`, `--capture-config`, `--routes`

| Flag | Shape (validated by `capture/src/inputs.mjs`) | Consumed by |
|---|---|---|
| `--registry f` | `{ permissions: [], entitlements: [], flags: [] }` (optional `schemaVersion`, `product`, `source`, `verifiedAgainstProductRepo`); keys match `^[a-z0-9][a-z0-9_.-]*$`, no duplicates | G05 atom check; capture preflight rejects fixture user permission/flag/entitlement keys missing from the registry |
| `--contexts f` | `{ contexts: [{ name, ctx: { ...AuthContext overrides; ctx.locale/ctx.device restrict the cell }, expect: { "<guideId>": "<delivery state>" } }] }`; states: `ok, unavailable, temporaryFailure, unmetPrerequisite, readOnly, pendingReview, wrongContext, denied` | G15/G14 delivery-state checks (acceptance); validated by the capture CLI for hand-off |
| `--routes f` | raw array `["/invite", "/login/:id", ...]` or `{ routes: [...] }` | G21 deep-link route check; capture preflight rejects a scenario `startPath` not in the route table |
| `--capture-config f` | the `kfb.capture.json` config (also accepted by capture CLI as `--capture-config`; `--config` still works). Its `sources` drive G20 drift; its `inputs: { registry, contexts, routes }` and `selectors` blocks are the default file paths for the flags above, relative to the config file | G20 drift; defaults for `--registry`/`--contexts`/`--routes`/`--selectors` |

- Defaults: `node acceptance/run.mjs --bundle <dir> --capture-config capture/clinic/kfb.capture.json` loads the registry, contexts and routes from the config's `inputs` block automatically; explicit `--registry`/`--contexts`/`--routes` override the defaults. The capture CLI (`capture/src/cli.mjs inputs --capture-config ...`) validates all four documents and prints a summary; exit 1 on any scenario preflight issue. Loaders throw with schema/semantic issues; nothing is defaulted to a permissive value.
- G20 honesty: `acceptance/run.mjs` only passes a drift result to the gates when `sources` actually tracks at least one path. An empty `sources: {}` leaves G20 **UNVERIFIED** rather than claiming "no drift".
- Clinic example inputs (all additive, pilot = `CLN.INVITE:index` / `g.clinic.invite.index`; synthetic fixture, scenario and capture config):
  - `capture/clinic/inputs/registry.json` — keys declared by the Clinic bundle predicates (`authenticated`, `clinic.prearrival_checkin`); `verifiedAgainstProductRepo: false` (Clinic repo not in this worktree).
  - `capture/clinic/inputs/contexts.json` — 20 contexts (5 per locale on web) for the pilot guides `g.clinic.invite.index` and `g.clinic.login.index`: `ok`, `readOnly`, `pendingReview`, `wrongContext`, `unavailable`. **Known gap:** all 604 Clinic matrix rows declare `preconditions: []`, so `unmetPrerequisite` cannot be produced by `deliverGuide`; G15 reports it as not exercised until the docs/matrix lane adds a row precondition predicate. Native cells have no Clinic guides yet, so G15 cannot be satisfied there either.
  - `capture/clinic/inputs/routes.json` — the 10 routes declared by the Clinic bundle (`/`, `/login`, `/signup`, `/pricing`, `/switch`, `/legal`, `/check-in`, `/invite`, `/sign-in`, `/reset`).
  - `capture/clinic/fixtures/training-clinic.json` — synthetic training fixture (`fx.clinic-training.v1`) with a synthetic `session` cookie/localStorage placeholder; `capture/clinic/scenarios/invite.json` — proposed pilot scenario for the Invite guide (4 locales, target ids from the registry); `capture/clinic/kfb.capture.json` — capture config wiring `selectors` and `inputs`; `sources` intentionally `{}` (Clinic product sources are not in this worktree) and `baseUrl` is a local placeholder `http://localhost:3000`.

## Commands (`node src/cli.mjs <command> [--capture-config kfb.capture.json]`)

| Command | Does |
|---|---|
| `seed --fixture f --out dir` | Validates the fixture and writes `seed.json` with its hash |
| `storage-state --fixture f --user u [--out file]` | Prints/writes the user's synthetic Playwright storageState (fails if the fixture user has no synthetic `session`) |
| `inputs [--registry f] [--contexts f] [--routes f] [--selectors f]` | Validates the four input documents plus every scenario's selectors/startPath against the registry and route table; prints a summary; exit 1 on issues |
| `capture [--scenario id] [--stale] [--registry f] [--contexts f] [--routes f] [--selectors f]` | Runs scenarios into `<workDir>/candidates/` (images, `manifest.json`, `rejected.json`); `--stale` captures only frames invalidated by drift; preflights registry/selectors/routes and passes the fixture user's synthetic storageState to each isolated context; exit 1 if any frame is rejected |
| `compare` | Candidate vs published pixels: NEW, UNCHANGED, CHANGED with diff ratio (tolerance 0.2%) |
| `inspect <screenshotId>` | Prints the record, exit 1 unless every check passed |
| `approve <ids...> --approval-ref approval:<id>` or `--all` | Records an approval reference you give it; refuses without one and refuses failed frames. It never invents sign-off |
| `publish` | Re-checks checksum and image privacy, copies approved frames into `<bundle>/screenshots`, merges and validates the manifest, snapshots the previous state under `screenshots/.history/<stamp>` (auto rollback if validation fails) |
| `rollback [--to stamp]` | Restores manifest and images from a snapshot and removes files the publish added |
| `drift [--mark]` | Hashes the configured sources and lists frames whose UI view, permissions, workflow or locale translations changed; `--mark` sets `invalidated` in the published manifest; writes `stale.json` for selective regeneration |
| `privacy <png...>` | Scans image files |

`kfb.capture.json` keys: `product, bundleDir, fixture, scenarios[], baseUrl, build {appVersion, gitSha}, sources {ui:{"*":[paths], "<sourceView>":[paths]}, permission[], workflow[], translation:{"<locale>":[paths]}}, sourceRoot, allowedHosts[], deviceScaleFactor, evidenceLabel (default LOCAL_VERIFIED), workDir, hooks {resetPath}, enabledDependencies[], selectors?, inputs {registry?, contexts?, routes?}`. Relative paths resolve against the config file.

## Drift and selective regeneration

Each frame stores the hashes of the sources that drive it (`ui:*`, `ui:<sourceView>`, `permission`, `workflow`, `translation:<locale>`). `drift` compares them with the current files: a translation change invalidates only that locale; a view's UI change invalidates only that view; a permission or workflow change invalidates all frames. `capture --stale` regenerates exactly those frames (navigation actions still run for state; only stale frames are captured).

## Privacy scan

Layer 1 (DOM at capture time): visible text and attribute values, title and URL against secrets (JWT, cloud and payment keys, private keys, bearer tokens, `password=` forms), email addresses outside `.invalid/.example/.test`, phone numbers outside the reserved `+999` range, Luhn-valid card numbers, national IDs, SSN, IBAN, external or private URLs, local file paths, and QR codes or elements marked `data-kfb-qr` / `data-kfb-sensitive`. Layer 2 (image file): PNG chunk allow-list (no text, EXIF, time or profile chunks) and a scan of any metadata strings. Not included (UNVERIFIED): pixel OCR. A product that draws sensitive text into a canvas or image must expose it through the DOM hooks above.

## Tests

- Pure Node prerequisites tests (no Playwright/browser, built-ins only): `node --test platform/kfb-guides/capture/test/prerequisites.test.mjs` — synthetic storageState validation, selector registry loader/preflight, the four input loaders, harness preflight rejections before browser launch, and acceptance G05/G14/G15/G20/G21 wiring on the Clinic bundle.
- `npm test` in `platform/kfb-guides` runs the demo-page tests (needs `@playwright/test` and Chromium: `npm ci` at the workspace root, `npx playwright install chromium`). `capture/test/capture.test.mjs` and `test/acceptance.test.mjs` import `@playwright/test` at module load, so they cannot run in a worktree without it.
