# Phase 2 post-merge verification kit — provider zone removed (2026-12-22)

> **Status:** BUILT (scripts/docs, offline tests) — read-only; **trigger `PROVIDER ZONE REMOVED | <sha>` NOT posted at build time** (dry-run is BLOCKED, never PASS) · **Scope:** `platform/test/separation-drills/postmerge-verify.*` + `_docs/separation-drills/` · **As of:** 2026-12-22T22:22 GST (18:22Z)

**One-line result:** the read-only post-merge kit is built and tested (34 offline tests pass; dry-run BLOCKED on the missing trigger); after the coordinator posts `PROVIDER ZONE REMOVED | <sha>` it recomputes X1/X3/X5, the registry 0-PROVIDER-modules check, the routing attribution proof and the TEST matrix in minutes, and claims PASS only from real observations.

---

## 1. State verified at build time (read-only)

| Item | Observed | Source |
|---|---|---|
| Workspace base | `cac2fa45` (merge of PR #482 Q3b drills) | `git log -1` in this worktree |
| Marketplace PR #465 (`agent/psvc-stage4-delete`) | **OPEN, draft**, head `7f073ed290b7bba53a0144def6bdf8c52db8dd9b`, base `78a453b4aebfede3f0f10e0f4e1c3fadce17c975`, `mergedAt: null`, updated `2026-12-22T17:01:17Z` | `gh pr view 465 --repo mshall/kiorly-marketplace` |
| Live TEST build | `78a453b4aebfede3f0f10e0f4e1c3fadce17c975`, `builtAt` `2026-12-21T20:45:21.172Z` | `GET https://admin.test.kiorly.com/build-id.json` at 18:18Z — **pre-merge build** |
| Provider main reference | `addcd9cbf6ebf03da33d23e04b2dba11c6f2c9e7` (p5 refresh); archived from provider worktree for the static re-check below | clinic p5 refresh + read-only `git archive` |
| Coordinator trigger | `PROVIDER ZONE REMOVED` **not posted** (`trigger.posted: false`, reference/shas null in the committed config) | committed `postmerge-verify.config.json` |
| p5 refresh baseline (16:10Z) | marketplace `b409e0c2` + provider `addcd9c`: **4 violations = X1 1 + X3 0 + X5 3**; 55/55 old rows gone; registry `filesScanned` 1597 | clinic `_docs/service-separation/phase2-p5-refresh-2026-12-22.md` §1–§4 |
| Real-snapshot re-check while building this kit | archived `7f073ed2:apps/api/src` + `7f073ed2:apps/api/boundaries` and `addcd9c:apps/api/src`, manifest at `cac2fa45`: **4 violations = X1 1 + X5 3**, scanned 1087 / 457 / 443; registry checks PASS (`filesScanned` 1598) | kit's own `evaluateCrossRepo` / `evaluateRegistry` on `/tmp` snapshots (read-only; not committed) |

> **Note:** the PR #465 head moved `b409e0c2` → `7f073ed2` at 17:01Z while the p5 refresh was written. The violation counts are unchanged; the only coverage delta observed is `filesScanned` 1597 → 1598. The config therefore asserts `filesScanned >= 1597` and exact matches for every other coverage number.

---

## 2. What was delivered

| File | Purpose |
|---|---|
| `platform/test/separation-drills/postmerge-verify.mjs` | Config-driven read-only orchestrator. Default `--dry-run`; `--record` runs static checks on the supplied checkouts and validates operator-collected REAL_TEST observations; never calls the network, SSM, docker or any TEST write. |
| `platform/test/separation-drills/postmerge-verify.config.json` | Trigger template (`posted: false`), expected X1/X3/X5 + registry + routing + TEST matrix values, acceptance margins, pre-merge reference and residuals. |
| `platform/test/separation-drills/postmerge-verify.test.mjs` | 34 offline tests on fixture checkouts/registry/observations (no network, no TEST, no writes to repo data). |
| `_docs/separation-drills/expected/postmerge-observations.template.json` | Operator template for observations. Marked `kind: OBSERVATION_TEMPLATE`, `mockOnly: true` — **rejected by the kit until filled with real readings**. |
| `_docs/separation-drills/evidence/postmerge-dryrun-2026-12-22.json` | Dry-run artifact: label `DRY_RUN`, verdict `BLOCKED`, `passClaimed: false` — not evidence of any pass. |
| `_docs/separation-drills/phase2-postmerge-verification-kit-2026-12-22.md` | This document. |

### Modes, gates and exit codes

```
# default = dry-run: evaluates trigger state + prints expected tables; no git/fs/network read; never PASS
node platform/test/separation-drills/postmerge-verify.mjs
node platform/test/separation-drills/postmerge-verify.mjs --dry-run --json

# record: read-only static checks + validation of real TEST observations
node platform/test/separation-drills/postmerge-verify.mjs --record \
  --marketplace <checkout at announced merged sha> --provider <provider checkout> \
  --observations <real-observations.json> \
  --trigger-ref "mailbox:<ref>" --marketplace-sha <merged sha> --provider-sha <provider sha>
```

| Mode | Exit 0 | Exit 3 | Exit 2 | Exit 1 |
|---|---|---|---|---|
| `--dry-run` (default) | never | trigger posted → `NOT_RUN` | trigger not posted / config error → `BLOCKED` (or `ConfigError`) | usage error |
| `--record` | `PASS` candidate (`passClaimed: true`) | `FAIL` | `BLOCKED` / refused | usage error |

`--trigger-ref`, `--marketplace-sha`, `--provider-sha` are record-only conveniences that set the trigger for that run without editing the committed config (the announcement text `PROVIDER ZONE REMOVED` is fixed and never overridable). Without them, `trigger.posted: true` + reference + shas must be in the config. `--expect <prefix>` overrides the expected TEST build prefix (default: `trigger.marketplaceSha`). `--out` writes JSON only inside the repo: dry-run basename must contain `dryrun`; record defaults to `_docs/separation-drills/evidence/postmerge-<utc>.json`; existing files are never overwritten.

---

## 3. (a) X1/X3/X5 recompute — expected post-merge outputs

### 3.1 Pre-merge reference (p5 refresh, 16:10Z; reproduced by the kit at `7f073ed2` + `addcd9c`)

| Measure | `b409e0c2` + `addcd9c` (p5 refresh) | `7f073ed2` + `addcd9c` (kit re-check) |
|---|---:|---:|
| scanned: marketplaceFiles / providerFiles / providerOwnedFilesJudged | 1087 / 457 / 443 | 1087 / 457 / 443 |
| **violations** | **4** | **4** |
| by rule X1 / X3 / X5 (X2, X4) | **1 / 0 / 3** (0, 0) | **1 / 0 / 3** (0, 0) |
| 55 old outside-provider-dir rows remaining | 0 / 55 (all 55 vanished, verified in p5 refresh §4) | none of the 55 appear among the 4 findings (residuals only); the kit sets `oldRowsRemaining: 0` only when violations is 0 and `null` otherwise |
| manifest (workspace `cac2fa45`) | providerModules 36, marketplaceModules 39, sharedModules 43, providerTables 97, marketplaceTables 301, bridgeDirs 19, bridgeTables 0, floor 857 / 335 | same |

The 4 residuals are **not** in the 55-row split set:

| # | Rule | Finding (verbatim shape) | Cause | Path to zero |
|---|---|---|---|---|
| 1 | X1 | `provider module kiorly exists in NEITHER repo (lost source, would read as zero violations)` | `kiorly` was renamed **kiorly-link** and moved into the shared package (`kiorly-backend-components` commit `2bf7432`, `src/kiorly-link/…`); marketplace imports `@kiorly/platform/kiorly-link/kiorly-public`. The workspace manifest still lists `kiorly` in `providerModules` (36 incl. `kiorly`). | Drop `kiorly` from `scripts/provider-extraction/new-repo/extraction-manifest.json` `providerModules` (workspace change; not done by this kit). |
| 2–4 | X5 ×3 | `apps/api/src/partner-onboarding/partner-onboarding.service.ts touches marketplace-owned table partnerIntakeNonce` | provider-side residual after the split (provider `e7d9bfb` lines 98, 204, 205) | provider lane `ab6e41e2`: switch the 3 accesses to the marketplace-owned port/API (provider change; not done by this kit). |

### 3.2 Expected post-merge (the config's asserted values)

| Check | Expected |
|---|---|
| violations | **0** |
| byRule | **X1 0, X2 0, X3 0, X4 0, X5 0** |
| scanned floors (from manifest.floor) | marketplaceFiles **≥ 857**, providerFiles **≥ 335** |
| reference scanned magnitudes at the head | ~1087 marketplace / ~457 provider / ~443 provider-owned judged (recorded, not asserted beyond floors) |
| old 55 rows remaining | **0 / 55** (derived: violations 0 ⇒ X3 0 and X5 0) |
| exit code of `cross-repo-check.mjs` | 0 (`violations: 0`) |

> **Warning:** at the current workspace manifest (`cac2fa45`) and provider `addcd9c`, the scan returns **4**, not 0. The kit therefore fails `cross-repo-scan` with those four findings until the manifest `kiorly` entry is dropped and the provider `partnerIntakeNonce` accesses are fixed. It never relaxes X1/X3/X5 to make the count pass.

Expected first JSON line (`cross-repo-check.mjs --json`-less stdout is one JSON line then findings):

```json
{"scanned":{"marketplaceFiles":1087,"providerFiles":457,"providerOwnedFilesJudged":443},"violations":0,"byRule":{}}
```

Reproduce manually (read-only):

```bash
node scripts/provider-extraction/cross-repo-check.mjs \
  --marketplace <marketplace checkout at merged sha> \
  --provider <provider checkout> \
  --manifest scripts/provider-extraction/new-repo/extraction-manifest.json \
  --limit 5000
```

The kit runs the same `check()` in-process and records `scanned`, `violations`, `byRule`, `findings` (first 50), `oldRowsRemaining` (0 only when violations is 0), and manifest counts including `includesKiorlyInProviderModules` (false expected after the manifest fix).

---

## 4. (b) Registry check — 0 PROVIDER modules + coverage numbers

The kit reads the committed boundary files from the supplied marketplace checkout (`apps/api/boundaries/…`); nothing is regenerated or written.

### 4.1 `apps/api/boundaries/classification.json`

| Measure | Expected at merge head |
|---|---:|
| modules total | **87** |
| MARKETPLACE | **41** |
| SHARED | **46** |
| **PROVIDER** | **0** |
| UNCLASSIFIED | **0** |
| `apps/api/src` directories | **59** (= MARKETPLACE 41 + SHARED 18; from p5 refresh §2) |
| provider-zone dirs present in `apps/api/src` (intersection with manifest `providerModules`) | **[]** |
| package dirs (`dirsInPackage`) | 48 |

`classification.json` keeps 4 `prefixRules` (`provider-site-`, `provider-` → PROVIDER; `patient-`, `passport-v` → MARKETPLACE) as guard rules; they are not modules and do not count toward the 87. A `provider-*` directory reappearing in `apps/api/src` makes the kit fail (it is in the manifest's `providerModules`) and would fail the canonical gate with `PROVIDER_IN_MARKETPLACE`.

### 4.2 `apps/api/boundaries/ownership-registry.json` (coverage)

| Coverage field | Value (`b409e0c2`) | Value (`7f073ed2`) | Kit assertion |
|---|---:|---:|---|
| dirsTotal | 89 | 89 | = 89 |
| dirsInMarketplaceSrc | 59 | 59 | = 59 |
| dirsInPackage | 48 | 48 | = 48 |
| dirsExplicitlyClassified | 89 | 89 | = 89 |
| sharedDirs | 48 | 48 | = 48 |
| sharedDirsWithClass | 48 | 48 | = 48 |
| moduleRoots | 102 | 102 | = 102 |
| moduleRootsOwned | 102 | 102 | = 102 |
| filesScanned | 1597 | 1598 | **≥ 1597** (reference 1597–1598) |
| modelsMapped | 590 | 590 | = 590 |
| crossZoneBridges | 0 | 0 | = 0 |

| Registry structure | Expected |
|---|---:|
| entries | 89 = MARKETPLACE 41 + SHARED 48 + **PROVIDER 0** |
| entries targeting `kiorly-provider-services` | 0 |
| bridges | 0 |
| exclusions | 0 |
| generated `module-zones.json` roots | 102 = MARKETPLACE 57 + SHARED 45 + **PROVIDER 0** |

Canonical marketplace gate (run inside the marketplace checkout's `apps/api`, read-only `--check`):

```bash
cd apps/api && node scripts/ownership-registry.mjs --check
# expected stdout:
# ownership-registry coverage: {"dirsTotal":89,...,"filesScanned":1597/1598,...,"crossZoneBridges":0}
# ownership-registry: OK    (exit 0; any finding exits 1)
```

The kit's independent check returns `registry-classification: PASS` and `registry-ownership: PASS` on the `7f073ed2` snapshot (observed `filesScanned` 1598), and `FAIL` on any PROVIDER module/entry, coverage mismatch, or provider directory reappearing in `apps/api/src`.

---

## 5. (c) Routing attribution proof

### 5.1 Method (read-only; operator-collected via the approved TEST SSM path)

- Host: AWS account `990597228737`, `eu-central-1`, SSM instance `i-0823d9ef0bcda4a52`; probe origin `https://api.test.kiorly.com` (cache-busted `?cb=<unique>` GETs).
- Containers of record: provider **`kx-test-platform-provider-1`** (listener :4020) and marketplace/platform-api **`kx-test-platform-api-1`** (listener :4000). Caddy is `kx-test-caddy-1`.
- Counters: `docker exec <container> cat /proc/net/dev` → read **`eth0` rx_bytes / tx_bytes only** (exclude `lo`; container healthchecks call 127.0.0.1 and never touch eth0). Snapshot before → 10 GETs → snapshot after; sample a quiet baseline (and quiet gaps) to measure background drift. `docker exec` itself adds no container traffic.
- Cache: every request must carry **`x-cache: Miss from cloudfront`** (a `Hit` never reaches the origin and cannot be attributed). `x-cache` values are recorded per request.
- **`X-Kx-Service` is NOT a response header or proof.** It is a request-side match hint in the live Caddy `handle @provider_split` rule (path list + `X-Kx-Service` regex matching `specialties` and `care-types`). `lb_policy first` tries `platform-provider:4020` then falls back to `platform-api:4000` within `lb_try_duration 2s` — and both upstreams return byte-identical 200 bodies for specialties/care-types, so a public 200 proves nothing.
- No request access log exists: container stdout only has Nest `RouterExplorer` route lines printed once at boot; Caddy logs startup/errors only (`admin off`, no `log` directive). `docker logs | grep -c` is not request evidence.
- Secret hygiene: never paste raw Caddy error lines (they embed `X-Origin-Secret`); never record tokens/Authorization headers; do not run host `tcpdump` (AppArmor orphan caveat in the attribution investigation). No injection: this kit stops/starts nothing and flips no flags.

### 5.2 Route families → expected answerer (configured in `postmerge-verify.config.json`)

| Family | Example path (`https://api.test.kiorly.com`) | Expected answerer → container | Expected status | Required for PASS? | Note |
|---|---|---|---|---|---|
| `provider-catalogue` | `/api/v1/specialties` | provider → `kx-test-platform-provider-1` | 200 | **yes** (N=10 burst) | reference 2813 B, sha256 `3a9c5151…d0d8186` |
| `provider-care-types` | `/api/v1/care-types` | provider → `kx-test-platform-provider-1` | 200 | **yes** (N=10 burst) | reference 479 B, sha256 `ad922992…1282a7` |
| `control-health-ready` | `/api/v1/health/ready` | marketplace → `kx-test-platform-api-1` | 200 | **yes** (N=10 burst) | control path validates the counter method; reference 18 B `{"status":"ready"}` |
| `provider-slots` | `/api/v1/providers/cmwz8mp23000943l885zkhuqr/slots?typeId=cmwz8motm000343l8hkjeqsnp` | provider → `kx-test-platform-provider-1` | 200 | optional | synthetic ids; exercise only while the fixture exists |
| `provider-sites-robots` | `/api/v1/public/provider-sites/robots.txt` | provider → `kx-test-platform-provider-1` | 403 `FEATURE_DISABLED` | no | **BLOCKED (flag `PROVIDER_SITES_ENABLED`)** — founder-gated, never enable, never count as PASS |
| `bookings-clinic-link` | `/api/v1/bookings` | marketplace → `kx-test-platform-api-1` (writes → provider via port) | 200/201 | no | DEFERRED: needs synthetic session; later stage, not read-only kit |
| `widget` | widget endpoints | provider → `kx-test-platform-provider-1` | per locked flow | no | DEFERRED; pass when answered by provider |
| `onboarding` | provider applications / onboarding | provider → `kx-test-platform-provider-1` | per locked flow | no | DEFERRED; synthetic only |

### 5.3 Reference magnitudes (2026-12-21T16:50:29Z→16:50:51Z, `attribution-20261221T165029Z.json`)

| Route (10 unique `?cb=` GETs) | Responses | Provider eth0 Δ rx / tx (B) | API eth0 Δ rx / tx (B) | Observed answerer |
|---|---|---|---:|---:|---|
| `/api/v1/specialties` | 10× 200, 2813 B, Miss | **+6,595 / +34,230** | +74 / **+0** | `kx-test-platform-provider-1` |
| `/api/v1/care-types` | 10× 200, 479 B, Miss | **+230,079 / +26,176** | +0 / **+0** | `kx-test-platform-provider-1` |
| `/api/v1/health/ready` (control) | 10× 200, 18 B, Miss | +66 / +132 | **+7,851 / +7,710** | `kx-test-platform-api-1` |

Quiet baseline (6 s, 0 requests): provider +66 / +203, api +1,886 / +2,618 — background drift exists; ~3,423 B/req (specialties tx) and ~771 B/req (health tx). Earlier 16:05Z run: care-types provider tx +25,691; control api tx +7,710. These are reference magnitudes, not permanent thresholds.

### 5.4 Acceptance rules enforced by the kit (configured acceptance margins)

For every **required** family the operator supplies one burst of exactly **N=10** requests with `{status, xCache, bytes}` per request plus before/after eth0 counters for both containers and a quiet-baseline block. The kit derives the answerer itself (`observedAnswerer`), never trusts an operator label:

| Rule | Value / condition |
|---|---|
| request count | exactly `requestsPerBurst` = 10 |
| per-request status | equals the family's `expectedStatus` (200 for all three required families) |
| per-request cache | every request `xCache` equals **`Miss from cloudfront`** (case-insensitive) |
| per-request bytes | positive integer |
| target tx delta | ≥ N × `minTargetTxBytesPerRequest` (10 × 300 = **3,000 B**) |
| target vs non-target | target tx delta > non-target tx delta |
| non-target tx allowance | ≤ max(`otherTxMaxBytesPerRequest` × N = **500 B**, quiet-baseline non-target tx drift rate × burst seconds × `quietBaselineDriftMargin` 2.0) |
| target above its own drift | target tx delta ≥ quiet-baseline target tx drift rate × burst seconds × 2.0 |
| quiet baseline | required (`requireQuietBaseline: true`): before/after counters for both containers over an increasing positive window |

Any counter/status/cache mismatch or ambiguity → **FAIL** (never PASS on a public 200 or noisy counters; repeat the burst). Missing burst or missing quiet baseline → **BLOCKED**/not PASS. The coordinator may lock a stricter acceptance margin before the run.

Observation shape (see `_docs/separation-drills/expected/postmerge-observations.template.json` for the full template):

```json
{
  "kind": "REAL_TEST",
  "mockOnly": false,
  "environment": "AWS TEST",
  "collectedAt": "2026-12-22T23:25:00Z",
  "collector": "operator + SSM command ids",
  "buildIdBefore": "<40-hex>", "buildIdAfter": "<40-hex>", "builtAt": "<from build-id.json>",
  "health": { "api-health-ready": { "status": 200 }, "pharmacies-health-ready": { "status": 200 } },
  "smoke": { "smoke-specialties": { "status": 200 }, "smoke-care-types": { "status": 200 }, "smoke-health-ready": { "status": 200 } },
  "routing": {
    "method": "eth0-rx-tx-differential",
    "interface": "eth0",
    "quietBaseline": { "window": { "fromUtc": "…", "toUtc": "…" }, "before": { "kx-test-platform-provider-1": { "rxBytes": 0, "txBytes": 0 }, "kx-test-platform-api-1": { "rxBytes": 0, "txBytes": 0 } }, "after": { "…": { "rxBytes": 0, "txBytes": 0 } } },
    "bursts": [
      { "family": "provider-catalogue", "route": "/api/v1/specialties",
        "requests": [ { "index": 1, "status": 200, "xCache": "Miss from cloudfront", "bytes": 2813 } ],
        "window": { "fromUtc": "…", "toUtc": "…" },
        "counters": { "before": { "kx-test-platform-provider-1": { "rxBytes": 0, "txBytes": 0 }, "kx-test-platform-api-1": { "rxBytes": 0, "txBytes": 0 } }, "after": { "…": { "rxBytes": 0, "txBytes": 0 } } } }
    ]
  }
}
```

(10 request entries per required family; the snippet shows one.)

Counter collection sketch (read-only; run through the approved SSM `AWS-RunShellScript` path):

```sh
P=kx-test-platform-provider-1; A=kx-test-platform-api-1
snap() { for c in "$P" "$A"; do printf '%s ' "$c"; docker exec "$c" awk '/eth0:/{sub(/^[^:]*:/,""); print $1, $9}' /proc/net/dev; done; }
snap; sleep 5; snap                       # quiet baseline (measures background drift)
# 10 × GET https://api.test.kiorly.com/api/v1/specialties?cb=<unique> recording status, size_download, x-cache
snap;                                     # after burst
```

---

## 6. (d) TEST verification matrix

### 6.1 Build-id (read-only; live read authoritative)

| Field | Expected |
|---|---|
| URL | `https://admin.test.kiorly.com/build-id.json` (AWS TEST only) |
| buildId | **40-hex** commit, unchanged **before and after** the run |
| prefix | must start with the announced merged marketplace sha (`trigger.marketplaceSha`), or `--expect <prefix>` / `expected.testMatrix.buildId.expectedPrefix` |
| builtAt | recorded (ISO string) |
| at build time (pre-merge) | `buildId` `78a453b4aebfede3f0f10e0f4e1c3fadce17c975`, `builtAt` `2026-12-21T20:45:21.172Z` — **not** the post-merge build; do not reuse these numbers after the merge |

### 6.2 Health matrix (all expected 200)

| Probe id | Product | URL | Expected |
|---|---|---|---:|
| `api-health-ready` | clinic/marketplace | `https://api.test.kiorly.com/api/v1/health/ready` | 200 |
| `pharmacies-health-ready` | pharmacy | `https://pharmacies.test.kiorly.com/api/v1/health/ready` | 200 |
| `labs-health-ready` | lab | `https://labs.test.kiorly.com/api/v1/health/ready` | 200 |
| `dental-healthz` | dental | `https://dental.test.kiorly.com/healthz` | 200 |
| `radiology-healthz` | radiology | `https://radiology.test.kiorly.com/healthz` | 200 |
| `passport-openid-configuration` | passport | `https://passport.test.kiorly.com/.well-known/openid-configuration` | 200 |

### 6.3 Routed read-only smoke matrix (all expected 200; status only — answerer is proven in §5)

| Probe id | URL | Expected | Expected answerer (attribution family) |
|---|---|---|---:|---|
| `smoke-specialties` | `https://api.test.kiorly.com/api/v1/specialties` | 200 | provider (`provider-catalogue`) |
| `smoke-care-types` | `https://api.test.kiorly.com/api/v1/care-types` | 200 | provider (`provider-care-types`) |
| `smoke-health-ready` | `https://api.test.kiorly.com/api/v1/health/ready` | 200 | marketplace (`control-health-ready`) |

Optional/read-only extras (not required for PASS): `GET /api/v1/specialties?market=EG` 200 (same 2,813 B reference), `GET /api/v1/providers/{id}/slots?typeId=…` 200 (synthetic ids), `GET /api/v1/public/provider-sites/robots.txt` → **403 `FEATURE_DISABLED` = BLOCKED (flag `PROVIDER_SITES_ENABLED`), never PASS**. Writes (`POST /api/v1/bookings`, widget/onboarding flows needing sessions or flags) are later-stage, not part of this read-only kit; any flags-off feature is recorded BLOCKED (flag), not PASS. Flags must remain unchanged; synthetic data only; never real data.

---

## 7. How the kit decides (honesty rules)

`--record` refuses immediately (`BLOCKED`, no git/filesystem read) unless `evaluateTrigger()` is met: announcement contains `PROVIDER ZONE REMOVED`, `posted === true`, non-empty `reference`, 7–40-hex `marketplaceSha` (optional `providerSha`). A dry-run never probes and never claims PASS.

| # | Check | PASS condition | Failure status |
|---|---|---|---|
| 1 | `trigger` | posted with reference + hex sha | BLOCKED |
| 2 | `marketplace-checkout` | `git rev-parse HEAD` equals `trigger.marketplaceSha` (announced merged sha) | BLOCKED if missing/not git; FAIL on mismatch (descendant noted) |
| 3 | `provider-checkout` | git HEAD recorded; equals `trigger.providerSha` when announced | BLOCKED if missing; FAIL on mismatch |
| 4 | `cross-repo-scan` | violations 0, X1–X5 all 0, scanned ≥ floors | FAIL |
| 5 | `registry-classification` | 87 modules (41 MARKETPLACE / 46 SHARED / 0 PROVIDER / 0 UNCLASSIFIED), 59 src dirs, no provider dir | FAIL |
| 6 | `registry-ownership` | coverage table §4.2, entries 89 with 0 PROVIDER, 0 provider-target, 0 bridges/exclusions, module-zones 102/0 PROVIDER | FAIL |
| 7 | `test-build-id` | 40-hex, unchanged before/after, matches expected prefix | FAIL on mismatch; BLOCKED if observations missing |
| 8 | `health-matrix` | all 6 statuses expected | FAIL mismatch; BLOCKED if probe missing |
| 9 | `smoke-matrix` | all 3 statuses expected | FAIL mismatch; BLOCKED if probe missing |
| 10 | `routing-attribution` | all 3 required bursts satisfy §5.4 | FAIL mismatch/noise; BLOCKED if burst/quiet baseline missing |

Verdict aggregation in `--record`: any `FAIL` → `FAIL`; else any `BLOCKED` → `BLOCKED`; else `PASS` (`kind: REAL_TEST`, `passClaimed: true` — a **candidate** for the coordinator; the coordinator alone records gate rows). Observations must be `kind: REAL_TEST`, `mockOnly: false`, `environment: AWS TEST`, with an ISO `collectedAt`; `MOCK`, `mockOnly: true`, wrong environment, template files, or missing observations can never PASS (`kind: REAL_TEST_NOT_PASS`). The script never injects, never calls SSM/docker/network, never modifies flags or TEST state.

---

## 8. Post-merge runbook (target: minutes after `PROVIDER ZONE REMOVED | <sha>`)

```bash
# 0. Trigger check: read the coordinator announcement; only proceed if it says PROVIDER ZONE REMOVED | <merged marketplace sha> with a reference.
# 1. Run the committed dry-run (read-only, no network): expect BLOCKED until the trigger is recorded.
node platform/test/separation-drills/postmerge-verify.mjs

# 2. Checkouts matching the announced shas (read-only):
#    marketplace: fresh worktree/checkout at <merged sha>; provider: main under test (addcd9c or newer).
# 3. Confirm the workspace manifest is updated (drop `kiorly` from providerModules) and provider merged the partnerIntakeNonce fix;
#    otherwise step 6 will FAIL cross-repo-scan with the exact residuals — report them, do not relax expectations.

# 4. Collect the read-only TEST observations (template: _docs/separation-drills/expected/postmerge-observations.template.json):
#    - build-id before/after: curl -fsS https://admin.test.kiorly.com/build-id.json
#    - health matrix §6.2 (curl -s -o /dev/null -w '%{http_code}' <url>) and smoke §6.3
#    - routing bursts §5: quiet baseline + 10 cache-busted GETs + eth0 counters per family (SSM; lo excluded)
#    Save as e.g. /tmp/postmerge-observations-<utc>.json with kind REAL_TEST, mockOnly false, environment "AWS TEST".

# 5. Record (read-only static checks + observation validation):
node platform/test/separation-drills/postmerge-verify.mjs --record \
  --marketplace <marketplace-checkout> --provider <provider-checkout> \
  --observations /tmp/postmerge-observations-<utc>.json \
  --trigger-ref "mailbox:<announcement ref>" \
  --marketplace-sha <merged sha> --provider-sha <provider sha> \
  --out _docs/separation-drills/evidence/postmerge-<utc>.json

# 6. Expected: exit 0, verdict PASS, passClaimed true, checksSummary {passed:10, failed:0, blocked:0, notRun:0}.
#    Evidence label: record PASS candidate from REAL_TEST observations. Commit the evidence JSON; the coordinator records the row.
```

Expected stdout shape for a clean run: `POSTMERGE-VERIFY — label RECORD · kind REAL_TEST · verdict PASS`, ten `PASS` lines, the expected tables in §3–§6, and `evidence: _docs/separation-drills/evidence/postmerge-<utc>.json`.

---

## 9. Verification run while building (offline / read-only)

| Command | Result |
|---|---|
| `node --test platform/test/separation-drills/postmerge-verify.test.mjs` | **34/34 pass** (fixture checkouts, fake git, 34 offline tests: trigger gating, dry-run never PASS, record refusal without trigger/observations, full PASS path, attribution swap/ambiguity/cache-Hit/short-burst/quiet-baseline failures, build-id/health/smoke negatives, X3 + kiorly X1 residual, registry PROVIDER module/coverage negatives, output path guards, CLI default dry-run exit 2, template rejected) |
| `node platform/test/separation-drills/postmerge-verify.mjs` (bare) | `DRY_RUN · verdict BLOCKED · passClaimed=false`, exit 2; no git/network/fs read |
| `node platform/test/separation-drills/postmerge-verify.mjs --dry-run --out _docs/separation-drills/evidence/postmerge-dryrun-2026-12-22.json` | writes the DRY_RUN artifact (label `DRY_RUN`, verdict `BLOCKED`, `passClaimed: false`); never PASS |
| Kit static checks on read-only snapshots `7f073ed2` (marketplace) + `addcd9c` (provider) + workspace manifest `cac2fa45` | `cross-repo-scan` FAIL with exactly **4** violations (X1 1 `kiorly`; X5 3 `partnerIntakeNonce`), scanned 1087/457/443 — matches p5 refresh; registry classification PASS (0 PROVIDER, 87 modules, 59 src dirs), ownership PASS (`filesScanned` 1598); no TEST write |
| Other separation-drill tests (`runner`, `separation-drills.test.mjs`, q3b) | untouched; additive files only |

---

## 10. Blockers / open items

| # | Item | Owner / next |
|---|---|---|
| 1 | **Trigger not posted** — `PROVIDER ZONE REMOVED | <sha>` absent; PR #465 is still OPEN/draft (not merged) | coordinator; after merge post the sha and run §8 |
| 2 | **Manifest still lists `kiorly`** (36 providerModules at `cac2fa45`) → X1 1 persists until dropped | workspace/manifest owner; kit will FAIL cross-repo-scan until then |
| 3 | **Provider X5 residual** `partnerIntakeNonce` ×3 in `partner-onboarding.service.ts` (provider `e7d9bfb`) → X5 3 persists until fixed | provider lane `ab6e41e2` |
| 4 | **TEST build `78a453b4…` is pre-merge** — the post-merge build must be deployed and its 40-hex buildId must start with the announced merged marketplace sha | coordinator/deploy lane |
| 5 | Observations (eth0 counters, build-id, health, smoke) are operator-collected over the approved SSM/curl path; kit never collects or injects | operator + DeepSeek runner |
| 6 | `provider-sites` robots 403 `FEATURE_DISABLED`, bookings/CLINIC_LINK, widget/onboarding are flagged/deferred — recorded BLOCKED/not-exercised, never PASS; no flags changed | coordinator/gated flows |

**Evidence labels:** kit files are **BUILT** (scripts/docs, offline tests). The static re-check on archived snapshots is read-only analysis (no gate/deploy claim). Nothing here is a PASS of the post-merge verification — that requires the post-merge observations and `--record` exit 0.
