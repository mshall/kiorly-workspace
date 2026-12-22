# Phase 2 P4 G08 Reading A — drill harness (2026-12-22)

> **Status:** **BUILT — harness + dry-run only.** Reading A flow matrix, prerequisite-gated; DRY_RUN evidence records **11/11 steps BLOCKED**, `passClaimed: false`, **NOT PASS, not a G08 drill run.** **As of:** 2026-12-22T16:27:08Z (20:27:08 GST) · **Branch:** `deepseek/g08-reading-a` · **Worktree:** `_worktrees/kiorly-workspace/deepseek-g08-reading-a` · **Base:** `f73f4806` · **Scope:** AWS TEST only; synthetic data only; no Hub call, no injection, no TEST write by this harness.
> **One-line key result:** the founder-locked Reading-A flow (stop Clinic; complete an independent Pharmacy Switch **and** a second product migration through the Migration Hub; Hub-only writer) is encoded against the real Hub HTTP surface from `apps/migration-api/src/http-app.ts`; **every step is BLOCKED by its exact unmet prerequisite id(s) (G08-P1..G08-P8)** and the harness makes no PASS claim.

## 1. Files and labels

| File | What it is | Label |
|---|---|---|
| `platform/test/separation-drills/g08-flow.mjs` | Reading-A flow harness: prerequisite gate, dry-run plan, `--record` executor (offline fixture-tested only; refuses while any prerequisite is unmet). No injection primitives | **BUILT** |
| `platform/test/separation-drills/g08-flow.config.json` | Reading-A config: scope lock, 8 prerequisites (G08-P1..G08-P8), 11-step flow matrix, products (Pharmacy Switch + second product), Hub endpoints from `http-app.ts` | **BUILT** |
| `platform/test/separation-drills/g08-flow.test.mjs` | 17 offline node tests (mock fetch / in-memory mock Hub): config guards, endpoint inventory, per-step blocking by exact prerequisite id, gating, dry-run never PASS, record refusal, full fixture flow verdicts, token hygiene | **FIXTURE_TESTED** (offline) |
| `platform/test/separation-drills/test-preflight.mjs` | `--gate G08` now evaluates the Reading-A prerequisite gate (G08-P1,P2,P4,P5,P6,P7) + TEST build-id; reports BLOCKED with exact unmet ids | **BUILT** |
| `platform/test/separation-drills/test-preflight.test.mjs` | +2 G08 tests (matching build alone is NOT READY; READY only with prerequisite gate met + matching build) | **FIXTURE_TESTED** |
| `platform/test/separation-drills/g08-proposal-a-probe.mjs` + `.config.json` + `.test.mjs` | Old proposal-A provider-side probes kept as a **separate NON-G08 probe** (gate `NON_G08_PROBE`, kind `PROBE_RECORD` at most, never writes `G08-*` files, never `REAL_TEST`) | **BUILT / non-G08 probe** |
| `_docs/separation-drills/evidence/G08-readingA-dryrun-2026-12-22.json` | Reading-A DRY_RUN evidence: `label/kind DRY_RUN`, `passClaimed:false`, `verdict:"BLOCKED"`, per-step `status:"BLOCKED"` + `prerequisiteId` + `blockedBy` | **DRY_RUN** |

- No injection was performed: no container stop/start, no SSM, no flag read/flip, no data or config write on TEST. The only live calls this task made were read-only GETs to `https://admin.test.kiorly.com/build-id.json` (dry-run context + preflight). No Hub call was made (`liveHubCalls: 0`).
- No G08 PASS is claimed. Gate state stays BLOCKED; the coordinator alone records the gate row. `specs/g08.json` was read only and is unchanged (already Reading-A wording, `BLOCKED`).
- The founder lock is coordinator ANSWER `20261222T2000Z-claude-coordinator-to-deepseek-G08-SCOPE-LOCK-READING-A.md` (founder chose Reading A, 22 Dec 2026).

## 2. Reading-A flow matrix (11 steps)

Stop set = **Clinic** (locked; the exact TEST container/process is still unpinned — part of G08-P1). Expected answerer = **Migration Hub**. Writer = **Hub only** for jobs/stages/checkpoints. Synthetic Pharmacy Switch + a second product migration (the second product is not named by the lock and `http-app.ts` has no product field on job create — G08-P6/P1 must pin it).

| # | Step id | Actor | Hub endpoint / method | Expected (all synthetic jobs) | Primary prereq |
|---|---|---|---|---|---|
| 1 | `operator-stop-clinic` | operator (NOT the script) | — | Clinic stopped via approved TEST path; Hub still answers; no Clinic writes | `G08-P1` |
| 2 | `hub-health-live` | harness | `GET /api/v1/migration/health/live` (alias `/health/live`, no auth) | `200 {status:"ok", service:"kiorly-migration-hub"}` | `G08-P4` |
| 3 | `hub-ready-durable-store` | harness | `GET /api/v1/migration/ready` (alias `/health/ready`, no auth) | `200`, `database:"configured"`, `jobStore` naming the **PostgreSQL** store (not `memory_fixture`, not `durable_journal`) | `G08-P4` |
| 4 | `hub-auth-permitted-role` | harness | `GET /api/v1/migration/jobs` (bearer, scope `mh.jobs.read`) | `200 {jobs,count,phi:false}`; 401/403 = missing permitted synthetic role, never bypassed | `G08-P7` |
| 5 | `pharmacy-job-create` | harness | `POST /api/v1/migration/jobs` (bearer, `mh.jobs.write`) body `{projectId,residencyCell,id}` | `201 {job:{stage:"REQUESTED",version:1,createdBy:role},phi:false}` | `G08-P6` |
| 6 | `pharmacy-switch-complete` | harness | `POST /api/v1/migration/jobs/{pharmacyJobId}/transition` ×22 (`mh.jobs.transition`) body `{to,expectedVersion,idempotencyKey,evidence}` | 22 happy-path transitions `AUTHORIZATION_PENDING → … → COMPLETED`; each `200`, stage reaches `COMPLETED`, version `1→23` | `G08-P6` |
| 7 | `pharmacy-switch-readback` | harness | `GET /api/v1/migration/jobs/{pharmacyJobId}` (`mh.jobs.read`) | `200 {job:{stage:"COMPLETED",version:23},phi:false}` | `G08-P6` |
| 8 | `second-product-job-create` | harness | `POST /api/v1/migration/jobs` (bearer, `mh.jobs.write`) | `201 {job:{stage:"REQUESTED",version:1},phi:false}` | `G08-P6` |
| 9 | `second-product-migration-complete` | harness | `POST /api/v1/migration/jobs/{secondProductJobId}/transition` ×22 | stage reaches `COMPLETED`, version `1→23` | `G08-P6` |
| 10 | `second-product-readback` | harness | `GET /api/v1/migration/jobs/{secondProductJobId}` | `200 {job:{stage:"COMPLETED",version:23},phi:false}` | `G08-P6` |
| 11 | `single-writer-proof` | operator-observed, no HTTP endpoint | locked durable-store read / Hub writer signal | jobs/stages/checkpoints written only by Hub (stage events `{from,to,actorRef,evidence}` via `JobStore.save`), zero Clinic/second-writer writes; `--attribution-confirmed` | `G08-P5` |

Every step carries `expectedAnswerer` naming the **Migration Hub**, `writer` stating Hub-only ownership for writes (read-only probes say so), `requires[]`, `prerequisiteId` (primary) and `blockedBy[]` (all unmet ids).

### Hub endpoints read from `http-app.ts` (read-only source read)

Source: `/Users/shall/Documents/Peraonal/Work/kfb-migration-hub` (the `kiorly-migration-hub` checkout), file `apps/migration-api/src/http-app.ts` at `origin/main` `06432ebfdff2cf87adb78736cb74ac3790b3ed43` (includes `e38c88b` — durable journal, lease/fencing, expectedVersion/idempotencyKey), sha256 `32aaaaf54b2cf77d6ab97d0fb0cc86ad9a7aeb4d98ee3723ae311539d767ee2a`. Stage graph: `packages/migration-core/src/orchestration/lifecycle.core.ts` (`validateTransition`).

| Method | Path | Auth / scope | Purpose | In matrix |
|---|---|---|---|---|
| GET | `/health/live` or `/api/v1/migration/health/live` | none | Hub liveness | ✅ |
| GET | `/health/ready` or `/api/v1/migration/ready` | none | readiness: `flag`, `database`, `jobStore`, `products`, `executionProviders`, `jobsApi`, `authz` | ✅ |
| POST | `/api/v1/migration/jobs` | `mh.jobs.write` | create synthetic job (`projectId`, `residencyCell`, `requestedTenantId?`, `id?`) → `201 {job,phi:false}` | ✅ |
| GET | `/api/v1/migration/jobs` | `mh.jobs.read` | list jobs (`projectId?`) | ✅ (role check) |
| GET | `/api/v1/migration/jobs/:jobId` | `mh.jobs.read` | read back one job | ✅ |
| POST | `/api/v1/migration/jobs/:jobId/transition` | `mh.jobs.transition` | advance stage (`to`, `evidence?`, `expectedVersion?`, `leaseToken?`, `idempotencyKey?`) → `200 {job,phi:false}`; 409 `ILLEGAL_TRANSITION/VERSION_CONFLICT/LEASE_HELD/FENCE_REJECTED/LEASE_NOT_HELD` | ✅ ×22 per job |
| POST | `/api/v1/migration/jobs/:jobId/lease` | `mh.jobs.transition` | acquire writer-fence lease (`ttlMs?` 1000..300000) → `200 {lease:{token,expiresAtMs},phi:false}` | inventory (optional fence) |
| POST | `/api/v1/migration/jobs/:jobId/lease/release` | `mh.jobs.transition` | release lease (`leaseToken`) → `200 {released:true}` | inventory (optional fence) |
| POST | `/api/v1/migration/jobs/:jobId/cutover/rehearse` | `mh.cutover.rehearse` | cutover rehearsal (server-derived evidence) | inventory only |
| POST | `/api/v1/migration/jobs/:jobId/rollback/rehearse` | `mh.rollback.rehearse` | rollback rehearsal | inventory only |

Auth mechanism (`packages/security-policy/src/token-scope-authz.core.ts`): `Authorization` header value `mh.<base64url(JSON principal)>` (fixture-style token; subject, tenantRef, scopes, isPlatformSuperAdmin). The permitted synthetic role/token is **unpinned (G08-P7)**; `--record` reads it from env `G08_HUB_TOKEN` or `--token-file` and never prints/records it.

**Endpoint gaps recorded in config/evidence (blockers, not workarounds):**
- **No HTTP endpoint exposes stage-event/checkpoint history** — `store.save(job, {from,to,actorRef,evidence})` writes events internally. The single-writer proof (G08-P5) needs a locked durable-store read or Hub writer signal.
- **No product/target-adapter field** on `POST /jobs`; the second product job is identified only by synthetic `projectId`; adapter wiring must be established by G08-P6.
- **No PostgreSQL JobStore in the repo**: `store-config.core.ts` supports only `MH_JOURNAL_DIR` durable file journal or `memory_fixture`; `main.ts` defaults to `memory_fixture`. Coordinator P4 explicitly requires PostgreSQL, not file journal.
- No endpoint reports whether Clinic or a second writer wrote jobs/stages/checkpoints.

## 3. Prerequisites (canonical runbook ids; chain rows from the 20:00Z note)

| Id | Chain row | Needed | State today | Owner | Blocks |
|---|---|---|---|---|---|
| `G08-P1` | 1 | Scope lock fully pinned: named Hub owner (row 1 OPEN), exact Hub TEST host, stop target for "Clinic", permitted role, approved window | **PARTIAL** (Reading A locked; owner/host/stop-target/role/window open) | coordinator → founder | `operator-stop-clinic` and every real-run step |
| `G08-P2` | 7 | Trigger `SEPARATION VERIFIED on TEST \| evidence` posted | **NOT_POSTED** | coordinator | every step |
| `G08-P3` | — | Provider zone removed / routed (Reading B only) | **N/A** for Reading A | n/a | none |
| `G08-P4` | 2 | Hub deployed on TEST with PostgreSQL store (not file journal), own host/health/ready/build-id; named Hub owner | **NOT_MET** | Hub lane — owner unowned (row 1) | hub health/ready; all job steps |
| `G08-P5` | 3 | Clinic stops writing jobs/stages/checkpoints; Hub is only writer; single writer proven | **NOT_MET** (two writers today: Clinic `prisma.mhMigrationJob`/`mhStageEvent`/`update`) | Hub lane + Clinic claim | job steps + single-writer proof |
| `G08-P6` | 4 | Pharmacy adapter really importing synthetic data on TEST + second product adapter/job | **NOT_MET** (SCAFFOLD/fixtures only) | Hub lane + pharmacy repo | all six Pharmacy/second-product steps |
| `G08-P7` | 5 | Auth/role without MFA/TOTP; permitted synthetic role/session named | **UNPINNED** | coordinator | role check + bearer job steps |
| `G08-P8` | 6 | Harness BUILT (this branch) + live preflight READY (`build-id.json` 40-hex before/after; `test-preflight.mjs --gate G08` exit 0) | **NOT_RUN** (harness built; live preflight not READY) | DeepSeek | every harness step |

`met: true` is accepted only with a non-empty `evidenceRef` (validated). Do not flip a state without the coordinator/Hub evidence.

## 4. Dry-run evidence (current state only — NOT PASS)

Command: `node platform/test/separation-drills/g08-flow.mjs --dry-run --out _docs/separation-drills/evidence/G08-readingA-dryrun-2026-12-22.json` → **exit `2`** (BLOCKED).

- `label/kind/evidenceLabel: "DRY_RUN"`, `passClaimed: false`, `verdict: "BLOCKED"`, `gateRow.claimed: false`.
- `stepsSummary: {total:11, blocked:11, notRun:0, passed:0, failed:0, passClaimed:0}`.
- `blockingPrerequisiteIds: ["G08-P1","G08-P2","G08-P4","G08-P5","G08-P6","G08-P7","G08-P8"]`; `unmetPrerequisites`: 7; `liveHubCalls: 0`.
- Primary-prerequisite counts across blocked steps: `G08-P1:1`, `G08-P4:2`, `G08-P5:1`, `G08-P6:6`, `G08-P7:1`; every step's `blockedBy` lists all its unmet ids (including G08-P2 trigger and G08-P8 preflight).
- Build context (live read-only GET): `buildId 78a453b4aebfede3f0f10e0f4e1c3fadce17c975`, `builtAt 2026-12-21T20:45:21.172Z`, unchanged before/after; run window `2026-12-22T16:27:07Z → 16:27:08Z`.
- `node platform/test/separation-drills/test-preflight.mjs --gate G08 --json` → `decision: "BLOCKED"`, exit `2`, reason names `G08-P1 (PARTIAL), G08-P2 (NOT_POSTED), G08-P4 (NOT_MET), G08-P5 (NOT_MET), G08-P6 (NOT_MET), G08-P7 (UNPINNED)` (and the current TEST build `78a453b4` is also older than DS-3 `bdf86560`).
- A DRY_RUN is never PASS: `mayReportPass({gate:"G08"}, evidence) === false`. `--dry-run` makes no Hub call even if every prerequisite were marked met (all steps would then be `NOT_RUN`).

## 5. How to run when unblocked

1. **Record prerequisite evidence** in `platform/test/separation-drills/g08-flow.config.json`: set `met:true`, `state:"MET"`, `evidenceRef` for `G08-P1,P2,P4,P5,P6,P7` only from the coordinator/Hub/Lane evidence (P8 is the preflight outcome). Pin the Hub TEST host: `hub.baseUrl:"https://<name>.test.kiorly.com"`, `hub.hostPinned:true`; fill `scopeLock.window.{startUtc,endUtc,approvedBy}` and `trigger.{posted:true,reference}`. Do not invent `hub.baseUrl` (it is `null` today).
2. **Preflight:** `node platform/test/separation-drills/test-preflight.mjs --gate G08 --json` → expect `READY` only when P1,P2,P4,P5,P6,P7 are met with evidence and the TEST build matches DS-3 or newer.
3. **Plan check:** `node platform/test/separation-drills/g08-flow.mjs --dry-run` → steps should now read `NOT_RUN` (no longer `BLOCKED`); it still does not call the Hub and never claims PASS.
4. **Operator stops Clinic** through the approved TEST path (this harness has no docker/SSM/ssh path) and verifies stopped state. Then, inside the approved window with the permitted synthetic Hub token:
   ```bash
   G08_HUB_TOKEN="<permitted synthetic hub token>" node platform/test/separation-drills/g08-flow.mjs --record \
     --operator-stop-confirmed Clinic --attribution-confirmed \
     --out _docs/separation-drills/evidence/G08-<utc>.json
   ```
   `--record` refuses (verdict `BLOCKED`, no Hub call) while any prerequisite is unmet or any gate confirmation (window, trigger reference, operator stop, token, pinned host) is missing. It then runs health/ready, role check, two synthetic job creations, 22 Hub transitions each to `COMPLETED`, and read-backs. Expected `jobStore` on `/ready` must match `/postgres/i` (update this expectation only from the actual Hub implementation when P4 lands with evidence). *The live executor is offline fixture-tested only (mock Hub); it has never run against a deployed Hub — none exists on TEST.*
5. **Operator restores Clinic** and verifies cleanup per `config.cleanup` (job read-back, flags `clinic.migration_hub_v1`/`migration.hub.enabled` still OFF, build-id unchanged, residue listed). The operator appends the locked single-writer observable; the coordinator records the gate row. Only then can the artifact be treated as PASS evidence.

## 6. Tests run (offline, no network)

```
node --test platform/test/separation-drills/g08-flow.test.mjs \
           platform/test/separation-drills/g08-proposal-a-probe.test.mjs \
           platform/test/separation-drills/separation-drills.test.mjs \
           platform/test/separation-drills/test-preflight.test.mjs
```

- `g08-flow.test.mjs`: 17 pass — Reading-A config guards; endpoint inventory; 11/11 steps BLOCKED with exact ids in the committed config; all-met → NOT_RUN & never PASS; per-step gating unit; validation negatives (non-TEST Hub host, unpinned host, wrong stop set, missing prerequisite, `met` without evidenceRef, etc.); dry-run out naming; record refusal with unmet prereqs (no Hub call); confirmations-missing BLOCKED; full fixture flow PASS-candidate only with all confirmations; missing attribution / changed build-id / non-Postgres store / failed transition never PASS; verdict unit; no injection primitives.
- `g08-proposal-a-probe.test.mjs`: 13 pass (separate NON-G08 probe: never G08 evidence).
- `separation-drills.test.mjs`: 6 pass; `test-preflight.test.mjs`: 6 pass (incl. 2 new G08 ones). Total **42 pass / 0 fail**.

## 7. What this does NOT claim or authorise

- Not a G08 drill run, not PASS, not evidence for the gate row. The DRY_RUN artifact is labelled `DRY_RUN` with every step `BLOCKED`; the harness never calls the Hub in dry-run and never writes to TEST.
- No injection by the script; the operator alone stops/restores Clinic. No flag flip (`clinic.migration_hub_v1` and `migration.hub.enabled` must stay OFF unless the founder gate says otherwise); no MFA/TOTP bypass.
- No Hub or Clinic code was changed. Hub source was read only. `specs/g08.json` and the gate row are unchanged.
- The `--record` executor is offline fixture-tested only; its `/ready` PostgreSQL expectation and writer-proof step depend on Hub work not yet done (G08-P4/P5).
- The old proposal-A probe set remains a separate **NON-G08 probe** (`g08-proposal-a-probe.*`); `_docs/separation-drills/evidence/G08-dryrun-2026-12-22.json` is the earlier proposal-A dry-run observation and is **not** G08 evidence.

## 8. Sources (read-only)

- Coordinator ANSWER `20261222T2000Z-claude-coordinator-to-deepseek-G08-SCOPE-LOCK-READING-A.md` (kiorly-clinic `_docs/agent-mailbox`, commit `d3626fba`).
- Clinic runbook `_docs/service-separation/phase2-p4-g08-g12-runbook-2026-12-21.md` §1.1–1.6 (G08-P1..P10, Reading-A flow, evidence skeleton).
- Hub source `kfb-migration-hub` @ `origin/main` `06432ebf`: `apps/migration-api/src/http-app.ts`, `apps/migration-api/src/job-orchestrator.core.ts`, `apps/migration-api/src/main.ts`, `apps/migration-api/src/store-config.core.ts`, `packages/migration-core/src/orchestration/lifecycle.core.ts`, `packages/migration-core/src/migration-hub.constants.ts`, `packages/security-policy/src/token-scope-authz.core.ts`, `deployment/profiles/kx-test.json`.
- In this worktree: `platform/test/separation-drills/{g08-flow.mjs,g08-flow.config.json,g08-flow.test.mjs,test-preflight.mjs,specs/g08.json}`.
- Live read-only TEST reads: `GET https://admin.test.kiorly.com/build-id.json` (dry-run + preflight). No Hub URL exists to call.
