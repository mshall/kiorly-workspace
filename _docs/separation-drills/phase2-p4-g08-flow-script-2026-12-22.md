# Phase 2 P4 Start-now row 2 — G08 scope lock + synthetic flow script (2026-12-22)

> **SUPERSEDED FOR G08 SCOPE (22 Dec 2026, 20:00Z):** the founder locked **G08 = Reading A** (stop Clinic; complete an independent Pharmacy Switch AND a second product migration through the Migration Hub; Hub is the only writer of jobs/stages/checkpoints; no Clinic dependency; synthetic data, AWS TEST only) in coordinator ANSWER `20261222T2000Z-claude-coordinator-to-deepseek-G08-SCOPE-LOCK-READING-A.md`. The **proposal-A provider-side probe set described below is NOT G08 evidence**; it now lives in `platform/test/separation-drills/g08-proposal-a-probe.{mjs,config.json,test.mjs}` as a separate **NON-G08 probe** (gate `NON_G08_PROBE`, kind `PROBE_RECORD` at most, never writes `G08-*` files). The G08 harness is now the Reading-A flow: `platform/test/separation-drills/g08-flow.{mjs,config.json}` + `_docs/separation-drills/phase2-p4-g08-reading-a-harness-2026-12-22.md`. This document is kept as the historical record of the earlier probe; `_docs/separation-drills/evidence/G08-dryrun-2026-12-22.json` is the earlier DRY_RUN observation of that probe, not G08 evidence.

> **Status:** **BUILT** — synthetic flow script + flow config + offline tests; **DRY_RUN observation only on TEST** (current state, both services up) — **NOT PASS, not a G08 drill run.** **As of:** 2026-12-22T14:16:55Z (18:16:55 GST) · **Branch:** `deepseek/p4-g08` · **Worktree:** `_worktrees/kiorly-workspace/deepseek-p4-g08` · **Base:** `69664765` · **Scope:** AWS TEST only; synthetic data only; read-only GET probes via `https://api.test.kiorly.com`.
> **One-line key result:** proposal-A provider-side probes are scripted, config-driven and dry-run-recorded on TEST build `78a453b4aebfede3f0f10e0f4e1c3fadce17c975` (both services up: specialties 200/2813 B, care-types 200/479 B, health/ready 200/18 B — all `x-cache: Miss from cloudfront`); **G08 stays NOT_STARTED / BLOCKED** until the coordinator replies to the scope-lock proposal (clinic mailbox refs `e6439836` / `aa8b8aa8`).

## 1. Files and labels

| File | What it is | Label |
|---|---|---|
| `platform/test/separation-drills/g08-flow.mjs` | Parameterised read-only G08 synthetic flow runner (`--dry-run` / `--record`); no injection path | **BUILT** |
| `platform/test/separation-drills/g08-flow.config.json` | Flow config: TEST base URL + candidate probes (method GET, path, expected status/answerer per phase, consumer), scope-lock placeholders, stop set | **BUILT** |
| `platform/test/separation-drills/g08-flow.test.mjs` | Offline tests (mock fetch): config guards, modes, verdict rules, token hygiene, no injection primitives | **FIXTURE_TESTED** (offline) |
| `_docs/separation-drills/evidence/G08-dryrun-2026-12-22.json` | DRY_RUN observation of current TEST state (label/kind/verdict `DRY_RUN`, `passClaimed: false`) | **DRY_RUN** |

- No injection was performed: no container stop/start, no SSM, no flag read/flip, no data or config write on TEST. The only live calls were read-only GETs to `https://api.test.kiorly.com` and `https://admin.test.kiorly.com/build-id.json`.
- No token was needed (the three candidate probes are public); `/tmp/g09-login.mjs` was not invoked for this dry-run. A synthetic patient token remains an option only if a locked flow adds a bearer probe (§5).
- No G08 PASS is claimed. Gate state per plan/runbook read: ledger G08 **NOT_STARTED**, manifest **NOT_RUN**, DS-1 spec **BLOCKED**. The coordinator alone records the gate row.

## 2. Flow (proposal A candidate — pending coordinator lock)

1. **Baseline (both services up):** run the configured GET probes through `https://api.test.kiorly.com`; record status, byte size, body sha256, `x-cache`, UTC timestamp, and `build-id.json` before/after.
2. **Injection (operator-owned, NOT this script):** operator stops **`kx-test-platform-api-1`** separately through the approved TEST path and verifies it is stopped. One drill at a time, only in the coordinator-approved window.
3. **Outage probes (operator runs the script after stopping):** same probes with the outage expectations in §3.
4. **Restore (operator-owned):** operator restarts `kx-test-platform-api-1`; script re-run with `--phase restore` records baseline-like observations; `build-id.json` must be unchanged.
5. **Attribution (operator-owned, required before any gate row):** a public 200 alone proves nothing about the answerer. Collect per-container `eth0` rx/tx counters + container state (quiet baseline + N=10 cache-busted GETs per route, target tx rises, non-target ≈ quiet drift) and append the proof before the coordinator records the gate row.

## 3. Candidate endpoints, expected answerer and expected status

All routes are `GET` on `https://api.test.kiorly.com` (TEST only). Config: `platform/test/separation-drills/g08-flow.config.json`.

| Probe id | Route | Consumer | Both up (baseline) | With `kx-test-platform-api-1` stopped (outage) | Expected answerer (outage) |
|---|---|---|---|---|---|
| `specialties` | `/api/v1/specialties` | provider-routed catalog consumer (public; browse/booking UI names list; no session) | `200` · 2813 B · sha256 `3a9c5151ff78764bfb21dbea98023fc1d3fe6077ea5a1f1e8d67072ebd0d8186` | `200` (provider keeps serving; same body expected) | **`kx-test-platform-provider-1`** — G06 business-level precedent (21 Dec): provider-routed specialties stayed 200 with api stopped |
| `care-types` | `/api/v1/care-types` | provider-routed catalog consumer (public; care-types list; no session) | `200` · 479 B · sha256 `ad92299284d9bae8492031c5918c5e5f29b598da508804f7bb287bb9ac1282a7` | `200` (provider keeps serving; same body expected) | **`kx-test-platform-provider-1`** — same G06 precedent |
| `health-ready` | `/api/v1/health/ready` | marketplace/ops control consumer — negative control proving the Marketplace control plane is down | `200` · 18 B · sha256 `31bf75f4c0a97cc1f7b60df824fa390b3be9ba014f29b63c87c698ba63d9a9fd` | **`502`** (non-200; gateway/edge only, no app answerer) | **none** while api is stopped (edge/gateway); baseline/restore answerer is the marketplace control path `kx-test-platform-api-1` (confirm live handler in the window) |

- **Read the parenthetical "(expect 502 when marketplace stopped)" as the `/api/v1/health/ready` negative-control expectation.** Per plan §7(a) row 5 and the runbook §1.3–1.4, specialties/care-types are provider-routed and are expected to stay `200` from `kx-test-platform-provider-1` when the marketplace api is stopped; `/api/v1/health/ready` is the marketplace control path expected to stop answering 200. This split is what the candidate flow tests.
- **These are catalog routes, not a recorded Switch/Hub flow.** Per the runbook they become G08 probes only if the coordinator explicitly locks them as the G08 route families. If the coordinator locks Reading A (Hub/Pharmacy ownership e2e with "Clinic" stopped), these three probes are not G08 evidence; the script's config must be replaced with the locked Hub/Clinic steps (not implemented here) and Hub reachability/ownership blockers G08-P4–P7 remain.
- No MFA/TOTP-gated role is used. Feature-gated routes (`PROVIDER_SITES_ENABLED`, `clinic.migration_hub_v1`, `migration.hub.enabled`) are never exercised or flipped; a 403/denial is recorded as observed, never bypassed.

## 4. Stop set, role/session, safety

| Item | Value |
|---|---|
| Stop set (candidate) | **`kx-test-platform-api-1` only**, per plan row 5 / runbook §1.4; stopped and restored by the operator through the approved TEST path. Reading A would lock different targets (Clinic/Hub) — pending coordinator. |
| Injection by script | **None.** `g08-flow.mjs` imports no `child_process`/exec/spawn and has no docker/SSM path; it only issues `GET` requests. |
| Host guard | Config base URL must be exactly `https://api.test.kiorly.com`; build-id is read only from `https://admin.test.kiorly.com/build-id.json`; any other host/protocol-relative path/non-GET method is rejected (exit 2 / config error). |
| Role/session | **None needed** — all three candidate probes are public GETs. No MFA/TOTP role, no marketplace-issued session. If the locked flow adds an authenticated probe, the script supports `auth: "bearer"` with a synthetic patient token. |
| Synthetic token (only if needed) | `node /tmp/g09-login.mjs +201000001001` refreshes `/tmp/g09-token.json` (`access_token`, ~15 min); pass via env `G08_TOKEN` or `--token-file /tmp/g09-token.json`. Never printed, never written to evidence; the script refuses to emit evidence containing token material. If the only path needs a marketplace-issued session/MFA role, record FAIL/BLOCKED — no bypass. |
| Secret/PHI hygiene | Evidence records only status, byte size, sha256, `x-cache`, safe response headers subset, timestamps, build ids and config metadata; no response bodies, tokens, cookies, OTP digits, authorization headers or raw Caddy logs. Synthetic data only. |

## 5. Dry-run observation on TEST (current state only — NOT PASS)

Command: `node platform/test/separation-drills/g08-flow.mjs --dry-run --out _docs/separation-drills/evidence/G08-dryrun-2026-12-22.json` → exit `0` (probes matched the **baseline** expectation).

- `build-id.json` before and after: `buildId 78a453b4aebfede3f0f10e0f4e1c3fadce17c975`, `builtAt 2026-12-21T20:45:21.172Z`, unchanged.
- Run window: `2026-12-22T14:16:53Z` → `2026-12-22T14:16:55Z`; probe timestamps `14:16:54Z`.
- Config state: `scopeLock.confirmed: false`, `trigger.posted: false`, no window.

| Probe | Observed status | Bytes | sha256 | `x-cache` | Timestamp (UTC) |
|---|---|---|---|---|---|
| `/api/v1/specialties` | `200` | 2813 | `3a9c5151ff78764bfb21dbea98023fc1d3fe6077ea5a1f1e8d67072ebd0d8186` | `Miss from cloudfront` | 2026-12-22T14:16:54Z |
| `/api/v1/care-types` | `200` | 479 | `ad92299284d9bae8492031c5918c5e5f29b598da508804f7bb287bb9ac1282a7` | `Miss from cloudfront` | 2026-12-22T14:16:54Z |
| `/api/v1/health/ready` | `200` | 18 | `31bf75f4c0a97cc1f7b60df824fa390b3be9ba014f29b63c87c698ba63d9a9fd` | `Miss from cloudfront` | 2026-12-22T14:16:54Z |

- The artifact is `label: "DRY_RUN"`, `kind: "DRY_RUN"`, `verdict: "DRY_RUN"`, `passClaimed: false`, `gateRow.claimed: false`. It is **not** G08 evidence and cannot count as PASS (`mayReportPass` requires `kind: "REAL_TEST"`). Both services were up; no outage was induced or observed, no answerer was attributed.
- Sizes/sha256 match the runbook §1.3 reference observations for the first two routes; the third is the control path (`{"status":"ready"}`, 18 B) still answering 200 because the marketplace is up — expected in baseline.

## 6. Pending coordinator scope-lock items (OPEN — block row 5)

| Item | State | Why it matters |
|---|---|---|
| **Flow confirmed?** | **OPEN** — proposal sent (clinic mailbox `e6439836` / `aa8b8aa8`); no coordinator reply recorded. Plan says "Switch independent of Marketplace"; manifest/DS-1 say "Hub e2e with Clinic stopped" (Pharmacy Switch + another product). | Reading A and Reading B need different hosts, steps, answerer proof and verdicts; an ambiguous scope wastes the run window. |
| **Endpoints confirmed?** | **OPEN** — candidate list above is catalog + control routes from plan §7(a)/runbook §1.3; provider has no recorded Switch/Hub module. | Catalog routes are not G08 evidence unless explicitly locked as the G08 route families; any body/method beyond GET must be added to config. |
| **Expected answerer / attribution method?** | **OPEN** — candidate: `kx-test-platform-provider-1` (eth0 counters + stopped marketplace api state); Reading A would need a Hub writer-ownership signal. | A 200 alone proves nothing; PASS needs the locked attribution observable. |
| **Stop set confirmed?** | **OPEN** — candidate `kx-test-platform-api-1` only; Reading A would stop "Clinic" or the locked services. | Wrong stop set invalidates the drill; stop only the locked container(s), restore in reverse order. |
| **Window confirmed?** | **OPEN** — no `startUtc`/`endUtc`/`approvedBy`; no SSM/operator path assigned to this lane; one drill at a time. | Script `--record` verdict is BLOCKED without an approved window and operator stop confirmation. |
| **Trigger posted?** | **OPEN** — `SEPARATION VERIFIED on TEST \| evidence` not recorded as posted (plan/prep docs read); `PROVIDER ZONE REMOVED \| sha` and `provider routed on TEST` not recorded as announced. | Rows 4+ run only after the trigger; pre-trigger only row 2 dry-run/baseline is allowed. |
| **Permitted role/session?** | **OPEN (likely none)** — public GET candidate probes need no session; any authenticated step needs a coordinator-named non-MFA synthetic role; MFA/TOTP roles are forbidden. | A marketplace-issued session would fail with marketplace stopped → record FAIL/BLOCKED. |
| **Hub TEST host (Reading A only)?** | **OPEN** — no Hub TEST URL/health recorded; Hub/Pharmacy adapters SCAFFOLD; two-writer state recorded. | If Reading A is locked and Hub is unreachable or the second product job is absent → record BLOCKED, never substitute fixtures. |

## 7. How to use the script

```bash
# Dry-run (prints summary; writes nothing without --out). Current state only — never PASS.
node platform/test/separation-drills/g08-flow.mjs --dry-run

# Dry-run saved as a DRY_RUN observation (filename must contain "dryrun"; never G08-<utc>.json).
node platform/test/separation-drills/g08-flow.mjs --dry-run --out _docs/separation-drills/evidence/G08-dryrun-2026-12-22.json

# In-window only (after coordinator scope lock + trigger + approved window):
# 1) both services up — record baseline:
node platform/test/separation-drills/g08-flow.mjs --record --phase baseline
# 2) operator stops kx-test-platform-api-1 separately and verifies it is stopped, then:
node platform/test/separation-drills/g08-flow.mjs --record --phase outage \
  --operator-stop-confirmed kx-test-platform-api-1 --attribution-confirmed
# 3) operator restores kx-test-platform-api-1, then:
node platform/test/separation-drills/g08-flow.mjs --record --phase restore
```

- **Config before any `--record --phase outage` PASS candidate:** fill `scopeLock.confirmed: true`, `scopeLock.mailboxRef` (coordinator reply), `scopeLock.window.{startUtc,endUtc,approvedBy}`, `trigger.posted: true`, `trigger.reference` — only from the actual coordinator reply — or pass a confirmed config copy with `--config <path>`. Do not mark them confirmed without the reply.
- **Verdict rules (`--record`):** `FAIL` if any probe's status differs from the phase expectation (or fetch/token error); `PARTIAL` for baseline/restore even when all probes match, for cache `Hit` warnings, or when confirmations/attribution are missing; `BLOCKED` when the outage statuses match but the scope lock, trigger, approved window (with now inside it), `--operator-stop-confirmed <container in stopSet>` or `--attribution-confirmed` is missing, or build-id is unreadable/changed; `PASS` only when every outage expectation matched and all of those confirmations are supplied. Operator attribution proof must still be appended; the coordinator records the gate row.
- **Dry-run:** always `label/kind/verdict DRY_RUN`, `passClaimed: false`; exit `0` when observations match the phase expectation, `3` when they differ (still not PASS), `2` refused/BLOCKED (non-TEST host, bad `--out`, invalid config), `1` usage error.
- **Evidence output:** `--record` writes `_docs/separation-drills/evidence/G08-<utc>.json` by default (`--out <path>` overrides, inside the repo only); `writeEvidence` uses exclusive create and refuses to overwrite an existing artifact. `--dry-run` can only write a file whose name contains `dryrun`/`dry-run`, never `G08-<utc>.json`.
- **Options:** `--config <path>` (default `g08-flow.config.json` beside the script), `--phase baseline|outage|restore` (default `baseline`), `--json` (full evidence to stdout), `--timeout-ms <n>`, `--token-file <path>` / env `G08_TOKEN` for bearer probes, `--help`.
- **Offline tests:** `node --test platform/test/separation-drills/g08-flow.test.mjs platform/test/separation-drills/separation-drills.test.mjs platform/test/separation-drills/test-preflight.test.mjs` (23 pass, no network).

## 8. Sources (read-only)

- `/Users/shall/Documents/Peraonal/Work/kiorly-clinics-management/_docs/service-separation/phase2-p4-g08-g12-runbook-2026-12-21.md` §0–§1 (the path under `kx-depth/v6-clinic-ff-quota/` in the brief did not exist; the runbook was read at this clinic-repo path).
- `/Users/shall/Documents/Peraonal/Work/kiorly-clinics-management/_docs/service-separation/phase2-plan-2026-12-21.md` §7 P4 (rows 2, 5).
- In this worktree: `platform/test/separation-drills/specs/g08.json`, `runner.mjs`, `test-preflight.mjs`, `separation-drills.test.mjs`, `_docs/separation-drills/TEST-RUNBOOK.md`, `_docs/separation-drills/evidence/G06-*.json`, `G07-20261220T1640Z.json`.
- Live read-only TEST reads (this task): `https://admin.test.kiorly.com/build-id.json`; `GET https://api.test.kiorly.com/api/v1/{specialties,care-types,health/ready}?cb=…`.

## 9. What this does NOT claim or authorise

- It does **not** claim G08 PASS, does not execute the drill, does not stop/start any container, does not call SSM, does not read/flip flags, does not write TEST data, and does not change `specs/g08.json` or any gate row.
- It does **not** assert that the candidate catalog routes are the G08 Switch/Hub flow; that is the coordinator's scope lock.
- It does **not** attribute any response to a container; attribution is operator-owned and must be appended before the coordinator records the gate row.
