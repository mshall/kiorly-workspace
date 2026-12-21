# KFB Clinic capture feasibility — can real screenshots be produced for G07/G08?

> **Status:** investigation complete, proposal only (no product code changed, nothing installed, no browser session run)
> **Worktree:** `swarm/r2-3-capture` at `b6896059` · **Date:** 2026-12-21
> **Scope:** `platform/kfb-guides/capture/**` (read-only), Clinic bundle `_docs/kfb-guides/bundles/clinic`
> **Evidence labels:** harness = BUILT / FIXTURE_TESTED (demo only); Clinic-on-TEST capture = **BLOCKED** as-is; product hooks, routes and training mode = UNVERIFIED.

## 1. Verdict

**No — the current harness cannot produce real Clinic screenshots from TEST. The capture path is blocked on Clinic product work, not on the workspace repo.**

| Question | Answer | Evidence |
|---|---|---|
| Is the harness real? | Yes, a working Playwright harness, but only ever run against its tiny local demo page | `platform/kfb-guides/capture/README.md:5`; only demo fixture/scenario exist |
| Is `https://test.kiorly.com/login` the Clinic web app? | **No.** That is the patient-facing Kiorly web app. Clinic web on TEST is **`https://clinics.test.kiorly.com`** (`/login` returns the SPA shell, HTTP 200) | `_docs/registry/service-url-registry.yaml:67,332-359`; `e2e/kx-test/lib/hosts.ts`; `e2e/kx-test/tests/07-clinic-wiring.spec.ts:19-22`; curl probes in §10 |
| Can the harness log in to TEST? | **No.** No credential, login or `storageState` path exists; each context is fresh and the app is expected to accept `kfbUser`/`kfbLocale`/`kfbNow` in a training build | `capture/src/harness.mjs:81-93`; `capture/README.md:5` |
| Are Playwright browsers available? | Browsers are cached on this machine, but **`@playwright/test` is not installed/resolvable in this worktree** (no `node_modules`; not global). Capture fails before launching a browser | §2.3; probe in §10 |
| Can frames be produced after product work? | **Yes.** 68 deterministic desktop frames (17 steps × 4 locales) through the unchanged harness, then `approve` + `publish` clears web G07/G08/G19 | §5, §7, §8 |
| Effort | **Estimate:** 3–5 working days if Clinic already has a test-only training/seed + four-locale UI; **2–4 weeks** if training mode / i18n must be built; 1–2 days of capture-lane authoring either way | §9 |

> **Note:** `_docs/kfb-guides/plans/acceptance-gap-report.md` predates the 8th guide (`check-in`): it reports 7 guides / 15 steps / 60 missing images. Current facts are 8 guides / 17 steps / 68 frames (§2.1).

## 2. Current state (verified in this worktree)

### 2.1 Clinic bundle

- `_docs/kfb-guides/bundles/clinic/guides/` — **32 files = 8 guides × 4 locales** (`en`, `ar`, `fr`, `es`): login, signup, pricing, switch, legal, check-in, forgot-password, reset-password. All `reviewStatus: MACHINE_DRAFT`, all `devices: ["web"]`.
- **17 visible steps per locale**, 68 `imageRefs` total, every one named `ss.clinic.<guide>.s<nn>.web.<locale>.desktop`.
- `matrix.json` — **604 rows**, all web: **32 AVAILABLE** (8 guides × 4 locales), **572 PLANNED_PRIVATE**. All 604 have `lastVerifiedResult: {result: "NOT_RUN", evidenceLabel: "UNVERIFIED"}`, and **0 rows carry a `screenshotId`**.
- `screenshots/manifest.json` and `screenshots/*.png` **do not exist**.
- Available rows all use `permissionPredicate: "perm:authenticated"`, `orgBranchConstraints: {scope:"branch"}`, `plan: ["*"]`, `featureGates: []`, `dependencies: []`, `preconditions: []`, `persona: "persona:front-desk"`.

Fresh acceptance run at `b6896059` (`node platform/kfb-guides/acceptance/run.mjs --bundle _docs/kfb-guides/bundles/clinic --out <tmp>`, exit 1):

| Gate | Result | Detail |
|---|---|---|
| G07 | FAIL in 4 web cells | `17 problem(s)` per locale: `g.clinic.<guide> sNN: no manifest image for web` (68 total) |
| G08 | FAIL in 12/12 cells | `no screenshots for this cell` (4 web + 8 native) |
| G19 | FAIL in 4 web cells | `17 problem(s)` per locale: no `desktop` frame (en/fr/es) or no `desktop-rtl` frame (ar) |
| G09/G18 | PASS vacuously | `0 frame(s)` on web |

### 2.2 Where the harness is strict (what a real capture must satisfy)

| Requirement | Behaviour | Source |
|---|---|---|
| Host allow-list | Only local hosts or `allowedHosts`; every other request is aborted and fails the frame | `harness.mjs:14,18-22,84` |
| Start URL | `new URL(scenario.startPath, baseUrl)` plus `?kfbUser=<userKey>&kfbLocale=<locale>&kfbNow=<fixedNow>` | `harness.mjs:91` |
| Auth | `authContextFromFixture(...)` — always `authenticated: true`; no login form flow is built in (actions can only target `data-kfb-id` elements) | `harness.mjs:93`; `fixture.mjs:65-72` |
| Browser context | New, isolated per locale×layout; `serviceWorkers: "block"`, no permissions, no downloads | `harness.mjs:81` |
| Viewport | desktop 1280×800, deviceScaleFactor 2 (default) → PNG 2560×1600; target and every annotation element must be **fully inside the viewport** | `harness.mjs:15,70,110,133` |
| Locale/RTL | `html[lang]` must start with `en/ar/fr/es`, and `dir` must be `rtl` for `ar` | `harness.mjs:16,105` |
| Target hooks | `[data-kfb-id="<id>"]` must exist and be visible for `targetElementId` and each annotation `elementId` | `harness.mjs:27,107-111` |
| Console/network | Any `console.error`, `pageerror`, failed request, HTTP ≥400 or blocked external host fails the frame | `harness.mjs:85-88,103-104` |
| Overlays | Dialogs, toasts, `[aria-busy=true]`, `.skeleton`, `.spinner`, `.loading` fail unless declared in `expectedOverlays` | `harness.mjs:30,119-122` |
| Privacy | DOM text/attributes/title/URL scanned for non-`.invalid/.example/.test` emails, non-`+999` phone-like numbers, cards/IDs/IBANs, secrets, local paths, and `http(s)` URLs outside `allowedHosts`; PNG chunks allow-listed | `capture/src/privacy.mjs:23-44`; `harness.mjs:124-135` |
| Fixture validity | Org name and person names need a Demo/Test/Training marker; emails `.invalid/.example/.test`; phones `+999 …`; no real data | `fixture.mjs:12,18,25-27` |
| Bundle coupling | For every scenario the bundle must already have matrix rows + a guide for `(taskId, locale)` or `recordFor` throws; the frame signature comes from the guide predicates + fixture user | `manifest.mjs:24-27`; `harness.mjs:137` |
| Approval | `approve` refuses without `--approval-ref approval:<id>`; `publish` only copies approved PASS frames | `cli.mjs:81-119` |
| Output ids | `ss.<product>.<task-slug>.<stepId>.<device>.<locale>.<layout>` where the Arabic desktop layout is **`desktop-rtl`**; file `screenshots/<locale>/<task-slug>/<stepId>.web.<layout>.png` | `harness.mjs:24-26,136,139`; `_docs/kfb-guides/SPEC.md:58` |

### 2.3 Tooling availability

| Check | Result |
|---|---|
| `package.json` (repo root) | `devDependencies: { "@playwright/test": "1.65.1", "@types/node": "^22.10.0" }`; `package-lock.json` pins `playwright`/`playwright-core` 1.65.1 |
| `node_modules`, `platform/kfb-guides/node_modules` | **absent** in this worktree (git-ignored, not checked out; worktrees do not inherit them) |
| `npx --no-install playwright --version` | fails: package not found (wants to download `playwright@1.66.1`) |
| Global npm root | only `corepack`, `npm` |
| `~/Library/Caches/ms-playwright` | present, 1.4 GB: `chromium-1255`, `chromium_headless_shell-1255`, `chromium-1260`, `chromium_headless_shell-1260`, `ffmpeg-1013`, `firefox-1572`; `.links` point at `playwright-core` installs in other checkouts (`kiorex-v2`, `kiorly-clinics-management`, another worktree) — **not usable from this worktree under worktree isolation** |
| Probe | `node platform/kfb-guides/capture/src/cli.mjs seed --fixture …/demo/…/training-org.json --out <tmp>` → `seeded fx.demo-clinic.v1 hash 0e94adb4f90f` (works without Playwright) |
| Probe | `node platform/kfb-guides/capture/src/cli.mjs capture --config <demo config>` → exit 1, `capture needs @playwright/test (workspace devDependency) … Cannot find package '@playwright/test'` — fails before any browser launch |

Whether cached `chromium-1255` matches `@playwright/test@1.65.1` was **not verified** (no package to ask). No install, no browser download, no browser session was performed (assignment: disk tight, read-only investigation).

## 3. Why TEST capture is blocked as reported

The reported URL `https://test.kiorly.com/login` is wrong for Clinic: it returns the patient web app (`<title>كيورلي | احجز طبيبًا موثّقًا…`). The Clinic host is `https://clinics.test.kiorly.com` (`<title>Kiorly Clinic</title>`). All of `/login`, `/sign-in`, `/signup`, `/pricing`, `/switch`, `/legal`, `/check-in`, `/reset` return 200 because the SPA fallback serves `index.html` for any path (`e2e/kx-test/tests/07-clinic-wiring.spec.ts:22`); **200 does not prove the route or page exists**. Route confirmation against Clinic's `apps/web/src/app/router.tsx` is UNVERIFIED here — that file is in the separate Clinic repo, not in this worktree.

Even with the right host, these blockers apply:

| # | Blocker | Why it stops a TEST capture | Owner to resolve |
|---|---|---|---|
| B1 | **No training mode in the product** | Harness authenticates only by appending `kfbUser/kfbLocale/kfbNow`; the real TEST app ignores them, so protected pages redirect to `/login` and `targetPresent`/`localeAndDirection` fail. The README states the product must supply a training build that reads these params in test builds only. | Clinic product |
| B2 | **No `data-kfb-id` hooks** | Nothing in this workspace repo (outside the harness/schema/demo) carries `data-kfb-id`. Scenario targets/annotations must anchor to hooks the Clinic app does not expose yet. Hook status in the Clinic repo is UNVERIFIED from here. | Clinic product |
| B3 | **Synthetic data only; real TEST org is live pilot data** | Fixture validation and privacy scan reject real names/emails/phones/URLs; the TEST Clinic is wired to the real pilot organisation (registry note: Dr Ahmed Shall). Capturing it would violate the no-live-data rule. `seed` only writes `seed.json`; it does not create data in the product. A synthetic training org + reset endpoint must exist in the deployed training build. | Clinic product + capture lane |
| B4 | **Side-effect steps cannot run on live TEST** | Guides include submit/email/account/check-in flows: login s02 submits credentials; signup s02 creates an account; forgot-password s02 sends a reset email, s03 opens the link from that email; reset-password s01 uses an emailed token, s02 submits a new password; check-in opens a clinic-sent link and confirms patient name/phone; pricing s02 is "Contact sales". Real execution sends messages/changes state or is impossible (no mailbox). Training mode must simulate these without side effects, or those guide steps must be rewritten. | Clinic product + docs owner |
| B5 | **Context model is inconsistent / not yet decidable** | All 32 AVAILABLE rows use `perm:authenticated` + `scope: branch`, and seven guides' `start.openShortcut.requires` also says `perm:authenticated` — including login, signup, forgot/reset-password, pricing, legal and check-in. The harness always builds an authenticated branch user. An auto-signed-in `kfbUser` may be redirected away from `/login`, while a real anonymous visitor is a different context. Check-in's openShortcut says `flag:clinic.prearrival_checkin` but the matrix row has `featureGates: []`. The persona/context for each guide must be decided and the matrix/guides corrected before frames can honestly match delivery. | Docs/guide owner + product |
| B6 | **Arabic `imageRefs` do not match harness ids** | Every `ar` guide references `…web.ar.desktop`, but the harness emits `…web.ar.desktop-rtl` and G19 requires `desktop-rtl`. Unless the 17 ar refs are corrected (preferred, matches SPEC line 58) or an alias is designed, ar G07 can never pass from harness output. | Docs/guide owner |
| B7 | **External hosts and real brand content** | Any auth/API/CDN/font/analytics host outside `allowedHosts` is aborted and fails `noRequestErrors`; links/images to external hosts also fail the privacy scan unless allow-listed. Real pages likely contain marketing/support emails, phone numbers or `https://kiorly.com` links that the scanner rejects. A first run's `rejected.json` must enumerate hosts/findings; third-party analytics should be off in training mode rather than allow-listed. | Capture lane + product |
| B8 | **Evidence label vocabulary** | Manifest schema allows only `BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, UNVERIFIED, BLOCKED, NEEDS_FOUNDER, MACHINE_DRAFT, NEEDS_NATIVE_REVIEW` — there is no `VERIFIED_TEST`/`DEPLOYED_TEST`. The harness default is `LOCAL_VERIFIED`; `verifiedAt` is `fixture.fixedNow` date, not wall-clock. Use `LOCAL_VERIFIED` (or `FIXTURE_TESTED` for a pure training fixture) and record TEST provenance in this plan/PR; do not invent a label. | Coordinator decision |
| B9 | **Tooling not installed here** | See §2.3. A capture lane needs `@playwright/test@1.65.1` installed (browsers already cached, revision match to verify). This lane was not allowed to install. | Lead / capture lane |
| B10 | **Manifest alone does not make acceptance green** | After publishing 68 PASS frames: web G07/G08/G19 should clear; G02 and G24 stay FAIL while 604 rows remain `NOT_RUN`/`UNVERIFIED` with no `screenshotIds`; native 8 cells still fail G08/G04/G14/G02 (no guides/rows). Publishing does not update matrix rows. | Separate docs/matrix lane |

## 4. What the target frame set is

17 steps/locale × 4 locales = **68 web frames**, layout `desktop` only (`ar` → `desktop-rtl`). Nothing in the guides requests phone/tablet/text-200; G19 default requires only `desktop` (+RTL for ar). If the coordinator later passes `--required-layouts` with more layouts, frame count grows proportionally.

| Guide (`taskId`) | `startPath` (matrix deepLink) | Steps | Frames | Special context / actions |
|---|---|---|---:|---|
| `g.clinic.login.index` (`CLN.LOGIN:index`) | `/login` | s01 open sign-in page, s02 enter email+password & submit | 8 | Submitted credentials must be synthetic; page must render without an existing session |
| `g.clinic.signup.index` (`CLN.SIGNUP:index`) | `/signup` | s01 open sign-up, s02 fill clinic/account details & submit | 8 | Submit must not create a real account |
| `g.clinic.pricing.index` (`CLN.PRICING:index`) | `/pricing` | s01 open pricing, s02 compare plans / contact sales | 8 | "Contact sales" must not send anything |
| `g.clinic.switch.index` (`CLN.SWITCH:index`) | `/switch` | s01 open Switch, s02 follow migration steps | 8 | Needs a seeded clinic account in training fixture |
| `g.clinic.legal.index` (`CLN.LEGAL:index`) | `/legal` | s01 open Legal, s02 choose a section | 8 | Public-looking page but matrix says authenticated |
| `g.clinic.check-in.index` (`CLN.CHECK-IN:index`) | `/check-in` | s01 open check-in link, s02 confirm name/phone | 8 | Needs `flag:clinic.prearrival_checkin` + synthetic patient record; guide is patient-facing while matrix row is front-desk |
| `g.clinic.forgot-password.index` (`CLN.FORGOT-PASSWORD:index`) | `/sign-in` | s01 choose Forgot password, s02 enter email & send reset link, s03 open reset link & set password | 12 | No real email may be sent; reset-link state must be simulated |
| `g.clinic.reset-password.index` (`CLN.RESET-PASSWORD:index`) | `/reset` | s01 open reset link, s02 enter/confirm new password & submit | 8 | Emailed token state must be simulated |
| **Total** | | **17 steps** | **68** | |

File naming examples: `ss.clinic.forgot-password.index.s02.web.en.desktop` → `screenshots/en/forgot-password.index/s02.web.desktop.png`; Arabic desktop → `ss.clinic.login.index.s01.web.ar.desktop-rtl` → `screenshots/ar/login.index/s01.web.desktop-rtl.png`.

## 5. Inputs needed

### 5.1 Capture config (proposed: `platform/kfb-guides/capture/clinic/kfb.capture.json`; not created in this lane)

```json
{
  "product": "clinic",
  "bundleDir": "../../../../_docs/kfb-guides/bundles/clinic",
  "fixture": "fixtures/training-clinic.json",
  "scenarios": [
    "scenarios/login.json",
    "scenarios/signup.json",
    "scenarios/pricing.json",
    "scenarios/switch.json",
    "scenarios/legal.json",
    "scenarios/check-in.json",
    "scenarios/forgot-password.json",
    "scenarios/reset-password.json"
  ],
  "baseUrl": "https://clinics.test.kiorly.com",
  "build": {
    "appVersion": "1.0.0",
    "gitSha": "<40-hex Clinic commit deployed on TEST; must match kiorly-clinic, not this workspace repo>"
  },
  "sources": {},
  "sourceRoot": "../../../..",
  "allowedHosts": [
    "clinics.test.kiorly.com",
    "api.test.kiorly.com",
    "app.test.kiorly.com",
    "passport.test.kiorly.com"
  ],
  "deviceScaleFactor": 2,
  "evidenceLabel": "LOCAL_VERIFIED",
  "workDir": ".work",
  "hooks": { "resetPath": "/__kfb/reset" },
  "enabledDependencies": []
}
```

Notes:

- Paths resolve against the config file. `bundleDir` lands on `_docs/kfb-guides/bundles/clinic`; candidates go to `platform/kfb-guides/capture/clinic/.work/candidates/` (contains `manifest.json`, `rejected.json`, PNGs; keep out of git or clean before commit).
- `allowedHosts` is a **starting list**; trim/extend from the first run's blocked-host errors. Only first-party TEST hosts belong there; do not add analytics/marketing hosts just to silence failures. `clinics.test.kiorly.com` must be present or `assertAllowedHost` throws immediately.
- `sources: {}` is deliberate: `computeSourceHashes` **throws** on any missing source path (`drift.mjs:8-9`). Real Clinic source files are not in this worktree, so source tracking cannot be filled honestly here; with `{}` the `drift` command is vacuous and G20 must stay UNVERIFIED. Populate `sources.{ui,permission,workflow,translation}` only from a lane that has the Clinic repo and pass the same config to acceptance `--capture-config` for G20.
- `build.gitSha` must come from the deployed Clinic app commit (UNVERIFIED in this lane); `appVersion` must equal inventory `appVersion` (`1.0.0`) for G20's version check.
- `evidenceLabel`: see B8; `LOCAL_VERIFIED` is the harness default and a passing label. `verifiedAt` will equal the fixture `fixedNow` date, not today.
- `hooks.resetPath` is POSTed to `https://clinics.test.kiorly.com/__kfb/reset` before every locale×layout run (`harness.mjs:77`). The training build must expose it and reset the synthetic seed. If it cannot, remove the hook and set `"resetBefore": false` on every scenario — at the cost of state leaking between runs.

### 5.2 Training fixture (org / branch / user / records)

Proposed `platform/kfb-guides/capture/clinic/fixtures/training-clinic.json`, validated by `capture/schema/training-org.schema.json` + synthetic checks (`fixture.mjs:14-38`). Demo template: `capture/demo/fixtures/training-org.json`.

- `fixtureId: "fx.clinic-training.v1"`, `fixedNow` ISO instant (e.g. `2026-01-15T09:00:00Z`), `timezone` e.g. `Africa/Cairo`.
- `organisation`: `orgId` (`org-…`), name carrying **Demo/Test/Training**, `market: "EG"`, `plan` (any, rows use `*`), at least one branch `{branchId: "br-…", name, type: "clinic"}`.
- `users`: `userKey: "u-front-desk"` (pattern `u-[a-z0-9-]{2,40}`), displayName with Demo/Test/Training marker, email `@…invalid|example|test`, phone `+999 …`, `branchIds: ["br-…"]`; `permissions` must include `"authenticated"` (the matrix predicates are the literal atom `perm:authenticated`; confirmed in `delivery/filter.ts:28-37` and `capture/src/fixture.mjs:56-63`); add other real product permissions only if the matrix rows are changed to require them; `flags: ["clinic.prearrival_checkin"]` to satisfy the check-in guide's openShortcut; `entitlements`, `customOverrides`, `explicitDenials` as needed by the product role mapping. Keep `flags`/permissions truthful to the training role — do not grant everything just to pass.
- `records`: synthetic check-in/appointment record(s) with Demo marker labels (e.g. patient "Layla Demo") for the check-in steps; anything shown on screen must be synthetic.
- The **root permission registry file** (for G05 `--registry`) and the product's accept-email domain `.test` are not in this repo; confirm `authenticated` is a real permission key, or change the matrix predicates. `--registry` was not supplied here → G05 remains UNVERIFIED.

### 5.3 Scenarios (8 files, one per guide; authored after B2/B5 are settled)

Each follows `capture/schema/scenario.schema.json` and the demo `capture/demo/scenarios/reschedule.json`. Shape for `scenarios/login.json` (element ids are **illustrative** — they must be the actual `data-kfb-id` values the Clinic training build exposes):

```json
{
  "schemaVersion": 1,
  "scenarioId": "sc.clinic.login",
  "product": "clinic",
  "taskId": "CLN.LOGIN:index",
  "fixtureId": "fx.clinic-training.v1",
  "userKey": "u-front-desk",
  "device": "web",
  "locales": ["en", "ar", "fr", "es"],
  "layouts": ["desktop"],
  "startPath": "/login",
  "steps": [
    {
      "stepId": "s01",
      "sourceView": "LoginPage",
      "capture": {
        "targetElementId": "auth.sign-in-button",
        "annotations": [{ "n": 1, "elementId": "auth.sign-in-button", "caption": { "en": "Sign in button", "ar": "زر تسجيل الدخول", "fr": "Bouton Se connecter", "es": "Botón Iniciar sesión" } }],
        "altText": { "en": "Kiorly Clinic sign-in page with the Sign in button highlighted.", "ar": "صفحة تسجيل الدخول إلى Kiorly Clinic مع تمييز زر تسجيل الدخول.", "fr": "Page de connexion Kiorly Clinic avec le bouton Se connecter mis en évidence.", "es": "Página de inicio de sesión de Kiorly Clinic con el botón Iniciar sesión resaltado." },
        "expectedControls": ["auth.sign-in-button"],
        "allowedControls": ["auth.sign-in-button", "auth.email", "auth.password"]
      }
    },
    {
      "stepId": "s02",
      "sourceView": "LoginPage.Form",
      "actions": [{ "type": "fill", "target": "auth.email", "value": "front.desk@training.invalid" }, { "type": "fill", "target": "auth.password", "value": "<synthetic training-only value>" }],
      "capture": {
        "targetElementId": "auth.sign-in-button",
        "annotations": [{ "n": 1, "elementId": "auth.sign-in-button", "caption": { "en": "Sign in button", "ar": "زر تسجيل الدخول", "fr": "Bouton Se connecter", "es": "Botón Iniciar sesión" } }],
        "altText": { "en": "Sign-in form filled with the training account.", "ar": "نموذج تسجيل الدخول معبأ بحساب التدريب.", "fr": "Formulaire de connexion rempli avec le compte de formation.", "es": "Formulario de inicio de sesión relleno con la cuenta de entrenamiento." },
        "expectedControls": ["auth.sign-in-button"],
        "allowedControls": ["auth.sign-in-button", "auth.email", "auth.password"]
      }
    }
  ]
}
```

Constraints on scenarios:

- Every locale in the scenario must have alt text and every caption, or `localizedText` fails (`harness.mjs:149`).
- Annotations' `n` values must cover the guide's `calloutIds` (all current refs use `[1]`).
- `actions` may only click/fill/press/select/waitFor by `data-kfb-id` (`harness.mjs:95-98`). Values in scenarios are committed text → they must be synthetic and must not be real credentials. Prefer training mode that ignores a password entirely.
- `sourceView` is free text today; set it to the actual Clinic view/component name so drift hashes are meaningful once `sources` is populated.
- Any target/annotation outside the 1280×800 viewport fails `targetPresent`; scrolling is not supported by the harness (no scroll action).

### 5.4 Product-side changes (Clinic repo — the critical path)

1. **Training mode, test builds only:** read `kfbUser`, `kfbLocale`, `kfbNow` from the query string, resolve `kfbUser` to a seeded synthetic training session without real credentials, and guarantee the mode is impossible in production/pilot builds (build flag / env guard + test asserting it is off by default). `kfbLocale` must drive locale and `document.documentElement.lang/dir`.
2. **Synthetic training org seed + `POST /__kfb/reset`** on the TEST training build, producing only fictional data matching the fixture (Demo/Test/Training names, `.invalid/.example/.test` emails, `+999` phones) and clearing state between runs. Never touch the live pilot organisation or Dr Ahmed's data.
3. **Stable `data-kfb-id` hooks** on every target/annotation control for the 17 steps, plus exact-label/route confirmation for the 8 guides (MACHINE_DRAFT labels may not match the shipped UI; the 8 routes must be confirmed in `apps/web/src/app/router.tsx`).
4. **Side-effect-free training flows** for login submit, signup submit, password-reset send/open-link/new-password, contact sales and check-in; or rewrite those guide steps to states that can be shown without side effects.
5. **Locale/RTL availability** for `ar`, `fr`, `es` on the captured screens (UNVERIFIED whether the Clinic app ships fr/es at all).
6. **Context decision (B5):** decide for each guide whether the training build shows it anonymous, as front-desk staff, or as a patient; align matrix predicates/feature gates, guide `openShortcut.requires`, fixture user, and scenario `userKey`. Today all rows say `perm:authenticated` + branch, including sign-in and check-in.

### 5.5 Guide/bundle edits that belong to a docs lane, not the capture lane

- Fix the 17 Arabic `imageRefs` from `…web.ar.desktop` to `…web.ar.desktop-rtl` (then the manifest record ids match the harness and G19).
- Decide whether to record the captured rows in `matrix.json` (`lastVerifiedResult: PASS`, `screenshotIds`, evidence label) — required for G02/G24, not for G07/G08.
- Matrix `featureGates` vs guide `openShortcut.requires` mismatch for check-in (`flag:clinic.prearrival_checkin`), and the authenticated predicate on public pages (B5).

### 5.6 Approval and optional gate inputs

- **Approval reference:** `approve --all --approval-ref approval:<recorded-id>` needs a real recorded approval from the designated reviewer; the tool never invents sign-off (`cli.mjs:81-90`). Without it, frames stay in candidates and cannot be published → bundle G07/G08 stay red. A reviewer should also do the human frame-vs-step check (ACCEPTANCE.md "Not automated").
- **Optional:** `--registry` (G05), `--contexts` (G15), `--routes` (G21), `--capture-config` (G20, needs real Clinic `sources`). G16 remains reference-filter-only regardless.

## 6. Exact commands

Run from the workspace repo root (paths relative to it). **None of the product-dependent commands were run in this lane; they become runnable only after §5.1–§5.4 exist and Playwright is installed.**

### 6.1 Tooling (not run here; needs lead approval because disk is tight)

```bash
# installs only the npm packages pinned in package-lock.json; browsers are already cached
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-audit --no-fund
# only if the cached Chromium revision does not match @playwright/test 1.65.1 (would download; do not run if cache matches)
npx playwright install chromium
# smoke the harness demo (currently impossible: module missing)
cd platform/kfb-guides && npm test && cd ../..
```

If installing in this worktree is not allowed, run capture from a lane that already has `node_modules/@playwright/test` resolvable — never by pointing this worktree at another checkout's `node_modules`.

### 6.2 Seed, capture, inspect, approve, publish

```bash
CFG=platform/kfb-guides/capture/clinic/kfb.capture.json

# validate fixture + write seed.json (works without Playwright)
node platform/kfb-guides/capture/src/cli.mjs seed \
  --fixture platform/kfb-guides/capture/clinic/fixtures/training-clinic.json \
  --out platform/kfb-guides/capture/clinic/.work/seed

# all 8 scenarios into .work/candidates/ (images, manifest.json, rejected.json); exit 1 if any frame is rejected
node platform/kfb-guides/capture/src/cli.mjs capture --config "$CFG"
# first bring-up: one scenario at a time against a local/training server, e.g.
#   node platform/kfb-guides/capture/src/cli.mjs capture --config "$CFG" --scenario sc.clinic.login \
#     --base-url https://clinics.test.kiorly.com
# selective recapture after drift: add --stale

# inspect a frame (exit 1 unless every check passed and result is PASS)
node platform/kfb-guides/capture/src/cli.mjs inspect ss.clinic.login.index.s01.web.en.desktop --config "$CFG"
node platform/kfb-guides/capture/src/cli.mjs compare --config "$CFG"

# approval: only with a recorded reference from the reviewer (example id, not invented by tooling)
node platform/kfb-guides/capture/src/cli.mjs approve --all \
  --approval-ref approval:<recorded-approval-id> --config "$CFG"

# re-checks checksums + PNG privacy, copies approved frames into the bundle, validates manifest, snapshots history
node platform/kfb-guides/capture/src/cli.mjs publish --config "$CFG"

# only meaningful once sources point at the real Clinic repo
node platform/kfb-guides/capture/src/cli.mjs drift --config "$CFG"
```

Expected: `captured 68, rejected 0`; bundle gains `_docs/kfb-guides/bundles/clinic/screenshots/manifest.json` + 68 PNGs under `screenshots/<locale>/<task-slug>/`.

### 6.3 Acceptance verification

```bash
node platform/kfb-guides/acceptance/run.mjs \
  --bundle _docs/kfb-guides/bundles/clinic \
  --out /tmp/kfb-clinic-capture-accept
# optional full inputs once available:
#   --registry <registry.json> --routes <routes.json> --contexts <contexts.json>
#   --capture-config platform/kfb-guides/capture/clinic/kfb.capture.json
```

Expected after a clean publish (predictions, not yet observed): web cells (`en/ar/fr/es`) **G07 PASS** (17 images each, ids match after B6 fix), **G08 PASS** (68 PASS frames non-blank, 2560×1600 at dsf 2), **G19 PASS** (desktop / desktop-rtl), G09/G18 now evaluated over 68 real frames. Still red/unchanged: G02/G24 (matrix rows NOT_RUN), native cells G02/G04/G08/G14, UNVERIFIED G05/G15/G16/G20/G21 (G16 always), G12 stays honest MACHINE_DRAFT.

## 7. Rollback / safety of the publish step

- `publish` snapshots the previous manifest/images under `screenshots/.history/<stamp>`; `rollback --config "$CFG"` restores it (`cli.mjs:92-136`). First publish has an empty previous manifest.
- Capture runs against a training environment only. Do **not** point `baseUrl` at pilot/production, do not commit `.work/` candidates/seeds containing anything sensitive, and do not use real pilot accounts or data. The harness's privacy checks are text/DOM + PNG chunk scans, **not pixel OCR** (`capture/README.md:43`); a product that draws sensitive text into a canvas or image must expose it through the `data-kfb-qr` / `data-kfb-sensitive` DOM hooks — better, never render real/sensitive data in a training frame at all.
- No real email/account/message side effects are allowed; B4 must be resolved in the training build before `capture`.

## 8. Work breakdown and effort estimate

All numbers are **estimates**, not commitments; product-side scope is UNVERIFIED because the Clinic repo is not in this worktree.

| # | Workstream | Owner | Estimate (person-days) | Depends on |
|---|---|---|---:|---|
| 1 | Confirm Clinic training/seed/i18n baseline in Clinic repo; confirm 8 routes & shipped labels | Clinic product + docs | 0.5–1 | — |
| 2 | Training mode (`kfbUser`/`kfbLocale`/`kfbNow`, test-only guard), synthetic seed + `/__kfb/reset`, side-effect-free flows for 6 step types | Clinic product | 5–15 | 1 |
| 3 | `data-kfb-id` hooks + any missing locale/RTL | Clinic product | 2–4 | 1 |
| 4 | Bundle/docs corrections: 17 ar imageRefs, context/predicate decisions, exact-label/alt/caption translations | Docs/guide owner | 1–2 | 1 |
| 5 | Workspace capture lane: fixture, 8 scenarios, config, iterate rejects to 68/68 PASS, prove with acceptance | Capture lane | 1.5–3 | 2,3 |
| 6 | Tooling: install Playwright packages, verify cached Chromium revision, run demo smoke | Capture lane / lead | 0.25 | approval for disk/install |
| 7 | Human review + recorded approval, publish, acceptance re-run | Reviewer + lead | 0.5 | 5 |
| | **Total** | | **Estimate: ~3–5 working days if 1–3 are small (existing training/seed/i18n); 2–4 weeks if 2–3 are built from scratch** | |

Critical path: **Clinic training mode + hooks + synthetic seed** (items 2–3). Capture-lane authoring (item 5) can start in parallel using the schema/demo and finish only after hooks and context decisions land. If that product work is not funded now, G07/G08 should remain honestly FAIL: do not commit demo frames, generated placeholder PNGs, or manually renamed screenshots as Clinic evidence.

## 9. Recommendation

1. **Do not schedule a TEST capture run yet.** Record G07/G08 as blocked by product instrumentation, not by harness defects.
2. **Decide the product training build** (test-only `kfbUser/kfbLocale/kfbNow` + synthetic seed + reset hook) and the context model for public/auth/check-in guides (B5). This is the single decision that unlocks everything.
3. **In parallel, cheap docs fixes:** correct the 17 Arabic `imageRefs` to `desktop-rtl`; reconcile matrix predicates/feature gates with the guides.
4. **Only then** provision Playwright in a capture lane, author fixture + 8 scenarios, run §6.2–§6.3, obtain a recorded approval and publish.
5. If product work is deferred, the honest interim state is: harness BUILT/FIXTURE_TESTED on demo only; Clinic G07/G08 FAIL/blocked; no placeholder screenshots.

## 10. Evidence log (this lane)

| Step | Command (summarised) | Result |
|---|---|---|
| Worktree/branch | `git rev-parse --show-toplevel`, `git branch --show-current` | `…/_worktrees/kiorly-workspace/r2-3-capture`; `swarm/r2-3-capture`; clean at start |
| Files read | `capture/README.md`, `src/{cli,harness,fixture,manifest,drift,privacy}.mjs`, `schema/{scenario,training-org}.schema.json`, demo fixture/scenario/server, `delivery/{filter,predicate}.ts`, `acceptance/gates.mjs`, bundle guides/matrix | facts cited above |
| Tooling checks | `ls -d node_modules platform/kfb-guides/node_modules`; `npm root -g`; `npx --no-install playwright --version`; `ls ~/Library/Caches/ms-playwright` | absent; only corepack/npm; npx missing package; cached browsers listed |
| Harness probes | `seed` on demo fixture into `.kfb-probe/`; `capture` with demo config | seed OK `0e94adb4f90f`; capture exit 1 `Cannot find package '@playwright/test'` before browser launch |
| TEST probes | `curl -sS -o /dev/null -m 12 -w …` on `https://test.kiorly.com/login`, `https://clinics.test.kiorly.com/login`, `https://app.test.kiorly.com/login`, `https://test.kiorly.com/sign-in`; body title grep | all HTTP 200; `test.kiorly.com` = Arabic patient-web title; `clinics.test.kiorly.com` = `<title>Kiorly Clinic</title>`; SPA fallback makes 200 non-probative for deep routes |
| Bundle facts | node script over `bundles/clinic/{guides,matrix.json}` | 32 guides, 17 steps/locale, 68 unique imageRefs, ar refs all `desktop`; matrix 604 rows / 32 AVAILABLE / 572 PLANNED_PRIVATE / 604 NOT_RUN / 0 screenshotIds |
| Acceptance | `node platform/kfb-guides/acceptance/run.mjs --bundle _docs/kfb-guides/bundles/clinic --out .kfb-probe-acc` | exit 1; G07 web ×4 FAIL 17 problems each; G08 12/12 FAIL `no screenshots for this cell`; G19 web ×4 FAIL 17 problems each |
| Cleanup | temporary `.kfb-probe*` dirs removed | `git status` clean before this file was added |
| Not run | `npm ci`, `playwright install`, browser session, product build/deploy, publish | per assignment (read-only, disk tight, no long browser sessions) |
