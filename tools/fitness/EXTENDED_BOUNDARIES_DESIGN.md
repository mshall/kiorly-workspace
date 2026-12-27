# Extended architecture fitness rules F-14..F-18: design and blind-spot evidence

Evidence labels: `MEASURED` (ran here and observed), `CODE-READ` (read from named source), `PROPOSAL` (rule/adoption design), `UNVERIFIED` (not run here). Date: 2026-12-27. Author: `kimi` (Kimi agent). Assignment: coordinator STEER addendum `20261226T2342Z` in `mshall/kiorly-clinic` `_docs/agent-mailbox` (to `kimi, deepseek, all`): extended architecture fitness rules design and negative fixtures for (1) handle-based and aliased data access, (2) injected foreign-owner handles, (3) hidden scheduler and module registration, (4) duplicate writers, (5) runtime dependency cycles, against existing R1–R7 scanners; **baseline counts stay, no allowlist inflation**.

Scope and non-goals (`CODE-READ` assignment):
- Delivered here: pure evaluators, registry rows `F-14`..`F-18` in `mode: "shadow"` with `baseline.value: null`, negative (`bad`) and positive (`good`) fixtures, unit and CLI tests, and this design document.
- NOT done here (on purpose): no consumer CI wiring, no consumer baseline measurement claimed, no baseline count lowered or raised, no allowlist or exception list added to any rule, no change to F-01..F-13 semantics or baselines, no enforce flip, no flag, migration, gate or deploy.
- Runtime of a consumer rule on a full production checkout is **UNVERIFIED** here: rule measurements below are on synthetic fixtures/probes and local scanners.

## 1. Existing R1–R7 blind spots and what F-14..F-18 close

What existing scanners cover (`CODE-READ` on workspace `origin/main` and provider-services `handle-reads-guard.mjs` at commit `cce5b38709f4a645ce142e17c126679609455ec5`):
- Workspace `tools/fitness/boundary-r1-r6.mjs` (R1–R6): R1 cross-zone import (`from`/`import` literal strings via regex `IMPORT`), R2 cross-owner table access, R3 shared imports zone module, R4 shared touches zone-owned table, R5 contested table without declared owner, R6 module without zone. Its access regex only matches `(?:prisma|tx|db|client|trx).<delegate>.<op>` on dot syntax, its `IMPORT` regex does not match `require('...')` calls, and `violations` treats reads and writes together (`access` has no read/write split). R5 skips any model already present in `ownership` or `decisions` (`declared` boolean).
- Workspace `tools/fitness/boundary-checks.mjs` F-11 (`checkOwnerWrites`, complements R1–R6 for writes): regex `WRITE` only `(?:prisma|tx|db|client|this.prisma|this.db).<delegate>.<writeOp>(` on dot syntax. It takes ONE scalar `data.service`, deduplicates `found` to ONE path per model (`if (!found.has(model)) ...`), honours `data.exceptions` (`owner`/`reason`/`removal` required) and flags stale exceptions. Because it models one service's undeclared exceptions, it cannot express cross-zone duplicate writers inside one scan and only reports the first file per model.
- Provider-services `scripts/handle-reads-guard.mjs` (R7 handle ratchet): pure `scanText` function. `HANDLE_DECL` regex only binds variable names annotated directly `: MarketplaceOwnedReads|Access` (or `Pick<...>`), and `TOKEN` only matches `MARKETPLACE_OWNED_READS|ACCESS` outside import lines. R7 therefore watches ONE direction (Marketplace handles in another service), counts handle escape through a non-declared alias mostly as `*bare*` with delegate `*`, carries an `EXEMPT` bridge path by design and a shrink-only baseline ratchet.

Measured blind-spot probes (`MEASURED` by running the named pure functions on identical strings in this environment; committed tests in `extended-boundaries.test.mjs` assert the workspace-local comparisons so they run without cross-repo dependencies):

| Probe (identical source text) | Existing scanner result (`MEASURED`) | New rule result (`MEASURED`) |
|---|---|---|
| Handle-only foreign read (`this.h.labOrder.findMany(...)` on typed handle, F-14 fixture `m/typed-foreign.ts`) | R1–R6 `scanSources` `access.length = 0`, `violations(...).length = 0` (handles not `prisma`/`tx`/`db`/`client`/`trx`) | F-14 violations >= 1 (committed test asserts) |
| R7 probe `import { MarketplaceOwnedReads as MR } from 'x'` with `h: MR` calling `h.labOrder.findMany` | R7 `scanText` sites = **0** (`MR` alias not matched by `HANDLE_DECL`); R1–R6 `access` = 0 | F-14 violations = **1** |
| R7 probe `const { findMany } = h.labOrder; return findMany({})` on typed `h: MarketplaceOwnedReads` | R7 `scanText` sites = **0** (`h.labOrder` matches `headed` regex so `bare = all - decl - headed = 0`; `findMany` not in handles set) | F-14 violations = **3** |
| R7 probe `const b = h; return b.labOrder.findMany({})` on typed `h` | R7 `scanText` sites = **1**, kind `bare` with delegate `*` (escape seen; `labOrder` delegate not attributed) | F-14 violations = **2** |
| Reverse handle direction: `ProviderOwnedReads` handle in a `MARKETPLACE` file | R7 `scanText` sites = **0** (`HANDLE_DECL`/`TOKEN` only match `Marketplace*`/`MARKETPLACE_OWNED_*`) | F-14 violations >= 1 |
| F-17 fixture 4 blind-spot files: `p['invoice'].update` on prisma alias, `this.h.invoice.create`, destructured `invoice.delete`, dynamic `prisma[modelKey].upsert` | F-11 `checkOwnerWrites` violations = **0** | F-17 violations >= 4 (committed test asserts) |
| Duplicate-writer pair: two zones (`MARKETPLACE`, `PROVIDER` via `classification`) both writing `SharedLedger` whose `ownership` is `'SHARED'` | R5 `violations(...)` count for rule `R5` = **0** (`ownership[model]` present makes `declared` true); F-11 takes scalar `service` so cannot model two zones in one run and dedupes `found` per model | F-17 emits exactly 1 `duplicate writer on SharedLedger` violation and 0 cross-owner violations (`sharedOwners` topology) |
| Cycle pair via `require`: `x/x.ts` `require('../y/y')` and `y/y.ts` `require('../x/x')` | R1–R6 `scanSources` `importEdges` = **0**, `R1` violations = **0** (`IMPORT` regex misses `require`) | F-18 reports 1 `runtime import cycle: x/x.ts -> y/y.ts` |
| `lib.mjs` `no-cycle` baseline evaluator | Takes pre-built `data.edges` and honours `data.allowed` list of node lists (explicit allowlist input) | F-18 derives graph from file text and **ignores `data.allowed` / `params.allowed`** (test passes both and cycle still fails) |

Fixture counts and scale (`MEASURED` via `lib.mjs` `EVALUATORS` and `validate.mjs`): every F-14..F-18 `bad/case.json` produces > 0 violations and `good/case.json` produces **0**; `node tools/fitness/validate.mjs` -> `fitness-registry: OK`. Scale check (`MEASURED`, single local sample n=1 on 2,000 synthetic files per rule): F-14 34 ms, F-15 19 ms, F-16 18 ms, F-17 41 ms, F-18 21 ms — far inside the 60 s `budgetSeconds` cap; one local sample, not a distribution.

## 2. Rule contracts, inputs and failure semantics

All five evaluators live in `tools/fitness/extended-boundaries.mjs` (pure JavaScript ESM, **no external dependencies and no `typescript` compiler import**, matching `lib.mjs` and `boundary-checks.mjs` conventions). Each is exported individually and in `EXTENDED_CHECKS` and wired additively into `lib.mjs` `EVALUATORS` under its `rule.kind`.

Common conventions:
- Signature `(data, params)` where `data.files` is `{ relative/posix/path.ts: sourceText }`. Fixtures embed `zone`, `classification` or `ownership` directly inside `case.json` so `validateRegistry` evaluates them offline with only `f.rule.params`.
- Zone resolution (`zoneResolver`): `data.zone` string (single-zone run) OR `data.classification` (or `params.classification`) via `makeZoneOf` from `./boundary-r1-r6.mjs` (reused, not reimplemented). Module name = segment after `/src/` when path contains `/src/`, else first segment; single-segment root files resolve to `UNCLASSIFIED`. Missing zone/classification config fails closed with a violation string in F-14, F-15 and F-17. A file in an `UNCLASSIFIED` module returns an explicit unclassified-module violation rather than being silently skipped.
- File skips: `*.spec.*`, `*.test.*` and `*.d.*` skipped by F-14, F-15, F-16 and F-17 (spec-file write skip asserted in F-17). F-18 uses exactly the `files` map passed in without implicit test-file filtering (documented behaviour).
- Lexing: dependency-free `tokenize` skips line/block comments, string contents (emits `str` tokens with value for literal keys) and regex bodies; template literals emit string chunks plus tokenized `${ ... }` expressions so handle references inside template interpolations are tracked. Strings and comments containing `require(`, `setInterval(`, `prisma.invoice.create` or `import './x'` do NOT trigger violations (unit-tested).

### F-14 `foreign-handle-access` (`checkForeignHandleAccess`)
- Built-in handle tables via `handleTables` merged additively with `params.handleTypes` and `params.handleTokens` into **null-prototype** objects with `Object.hasOwn` lookups (so `__proto__`/`constructor` never read off `Object.prototype`):
  - `handleTypes`: `MarketplaceOwnedReads`/`MarketplaceOwnedAccess`/`MarketplaceOwnedHandle` -> `MARKETPLACE`; `ProviderOwnedReads`/`ProviderOwnedAccess`/`ProviderOwnedHandle` -> `PROVIDER`.
  - `handleTokens`: `MARKETPLACE_OWNED_READS`/`_ACCESS`/`_HANDLE` and `PROVIDER_OWNED_READS`/`_ACCESS`/`_HANDLE` -> respective zones.
- Per-file binding resolution (`analyzeHandles`):
  - import named aliases (`import { ProviderOwnedReads as POR }`) and local `const` identifier aliases (`buildConstAliases`, fixpoint, skipping member/call RHS so only plain identifier aliases map);
  - `@Inject(TOKEN)` parameters/properties (token owner from `handleTokens` via alias-resolved identifier) and `const h = target.get(TOKEN)` / `get(TOKEN)` (bounded parentheses argument scan);
  - type annotations `h: Type` on parameters, fields and local declarations: registers `h`, and registers `this.h` for `this.h: T` or parameter-property modifiers (`private`/`public`/`protected`/`readonly`), so a plain local `const h: T` does not invent an unrelated `this.h` binding;
  - up to 6 fixpoint passes for `const b = h` (handle alias), `const d = h.del` (delegate binding), `const f = h.del.op` (method binding), `const { del: local } = h` (delegate destructure) and `const { op } = h.del` (method destructure).
- Violations when resolved binding owner zone != file zone:
  - member chain `<h>.<member>` -> one violation per chain root (deduped by key);
  - bracket `<h>[...]` -> literal string bracket vs dynamic/computed bracket violation message labels which (any bracket access on a foreign handle flagged);
  - bare handle value position (return, call argument, store, template interpolation) -> escape violation. Declaration LHS (`const h =`), `.name` property positions, `@` decorator prefix, and `h:` type-annotation positions are excluded from escape counting;
  - foreign delegate binding (`.member` or `[` bracket use, or bare escape) and foreign method alias use -> violations.

### F-15 `foreign-owner-handle-injection` (`checkForeignHandleInjection`)
- Flags three forms where resolved owner zone != file zone (same null-prototype `Object.hasOwn` tables):
  1. `@Inject(TOKEN)` decorator argument identifiers resolved through `buildConstAliases` (handles import alias and plain `const T = TOKEN` identifier alias; member chains like `ns.TOKEN` handled conservatively for single identifiers, complex dynamic expressions not guessed);
  2. provider object key `provide` preceded by `{` or `,` with `:` value: identifier/alias token OR string literal matching `handleTokens` (strings `'constructor'`/`'__proto__'` safe non-matches, unit-tested);
  3. `constructor(...)` depth-0 parameter `: Type` annotation where `Type` (via named import alias) is in `handleTypes` and foreign. Non-constructor function parameters with such a type annotation are NOT flagged (unit-tested).
- `params.handleTokens`/`params.handleTypes` additively extend defaults. Registry F-15 `params.handleTokens` adds one example custom token `PLATFORM_SECRET_HANDLE: 'PLATFORM'` exercised by the bad fixture (`PLATFORM` != file zone `MARKETPLACE`).

### F-16 `undeclared-scheduler-or-module` (`checkUndeclaredSchedulerOrModule`)
- `params.schedulerAllowedFiles` and `params.bootstrapAllowedFiles` must BOTH be arrays (exact paths as in `data.files`); otherwise returns a fail-closed violation (CLI exit 2). These lists are **entrypoint declarations** (where schedulers/bootstrap legitimately live by architecture), not debt exemptions: outside them schedulers/bootstraps are forbidden entirely.
- Scheduler findings outside `schedulerAllowedFiles`: `@Cron`/`@Interval` named imports from `@nestjs/schedule` incl. `as` aliases and namespace `@ns.Cron`/`@ns.Interval`, `addCronJob`/`addInterval` after `.` followed by `(`, `ScheduleModule.forRoot` (incl. `ScheduleModule as SM` alias) and `setInterval` identifier followed by `(` (excluding `function setInterval` declarations).
- `clearInterval` rule: ANY file containing `setInterval(` without identifier `clearInterval` anywhere in the same file fails **even inside `schedulerAllowedFiles`** (unit-tested both ways). File-scope presence heuristic (not timer-handle identity proof).
- Bootstrap findings outside `bootstrapAllowedFiles`: `NestFactory.create` and `NestFactory.createApplicationContext` on `NestFactory` and named-import aliases (`NestFactory as NF`).
- Strings/comments with these words do NOT flag (unit-tested). Registry fixture params list `jobs/approved.ts` and `boot/main.ts` solely to demonstrate allowed-with-clearInterval passing vs allowed-without-clearInterval failing on the fixture.

### F-17 `cross-owner-or-duplicate-writer` (`checkCrossOwnerOrDuplicateWriter`)
- Requires non-empty `data.ownership` (`{ Model: OWNER }` or `data.decisions` `{ Model: { owner } }`) and zone/classification config, else fail-closed violation. Delegate mapping lower-cases first character (`invoice` -> `Invoice`) or matches exact model key.
- Model write ops: `create`, `createMany`, `createManyAndReturn`, `update`, `updateMany`, `upsert`, `delete`, `deleteMany`.
- Paths covered:
  - Prisma-like roots (`prisma`, `tx`, `db`, `client`, `trx` and `this.<prismaVar>`), local identifiers typed `PrismaService`/`PrismaClient`, and simple `const` aliases of roots (`const p = this.prisma`): dot `<root>.model.<op>(`, literal bracket `<root>['model'].<op>(`, and computed/non-literal `<root>[k].<op>(` -> dynamic-model write violation (fail closed, never silently skipped);
  - Handles (`handles`) `<handle>.<model>.<op>(` and handle literal bracket, plus handle delegate aliases (`const { invoice } = h; invoice.delete(...)`).
- Topology params: `params.replicatedOwners` default `['ALL']` exempt from cross-owner and duplicate-writer checks. `params.sharedOwners` default `['ALL', 'SHARED']` are exempt from cross-owner violation but tracked for multi-zone duplicate writers when not in `replicatedOwners` (so `SharedLedger` shared model written by two zones yields ONE duplicate-writer violation, not two cross-owner violations). These params describe model topology only; `data.exceptions` and `params.exceptions` are **never read** (unit-tested). Non-shared, non-replicated model cross-owner condition is `owner !== fileZone` (writing file's zone vs model owner zone), and handle messages also state handle zone for context.
- Duplicate writers: distinct non-`UNCLASSIFIED` writing zones per non-replicated model across non-spec files; more than one distinct zone -> one `duplicate writer on <Model>` violation with sorted zones. Multiple files in the SAME zone writing one model are not flagged.

### F-18 `runtime-import-cycles` (`checkRuntimeImportCycles`)
- Nodes = `data.files` keys (posix, leading `./` stripped). Edges from runtime syntax via tokens:
  - `import ... from 'spec'`, bare side-effect `import 'spec'`, `export { ... } from 'spec'`, `export * from 'spec'` (`export * as ns from` included) and `require('spec')`.
  - Type-only excluded: `import type`/`export type` statements (incl. `export type * from`) and pure `{ ... }` named lists where every item is `type X`. Mixed `{ type A, b }` and default-plus-type-named `import D, { type A }` ARE runtime edges (unit-tested).
  - Dynamic `import(...)` excluded **by design** (lazy import is a standard intentional cycle-breaking boundary). Non-literal `require`/`import()` create no static edge (limitation stated).
- Specifier resolution: relative `./`/`../` normalized against importer directory; bare specifiers via optional `params.aliases` prefix map (`{ "@app/": "src/" }`, first matching prefix). Candidate extensions `''`, `.ts`/`.tsx`/`.mts`/`.cts`/`.js`/`.jsx`/`.mjs`/`.cjs` and `/index.*` equivalents, plus extension-stripped fallback. Unmapped bare package specifiers outside `data.files` resolve to `null` and add no node/edge.
- Iterative Tarjan SCC (explicit work stack — no recursion limit overflow on deep graphs). SCC size > 1 -> one violation string with sorted member names (`F-18: runtime import cycle: a -> b -> ...`); 1-node self-edge -> `F-18: runtime self-import cycle: <node>`. Sorted deterministic output.
- **No allowlist:** `data.allowed` and `params.allowed` never read (test passes matching `allowed` in both and cycle still fails). Empty `files` fails closed.

## 3. Negative and positive fixture catalog (`fixtures/F-NN/{bad,good}/case.json`)

Counts `MEASURED` by running `EVALUATORS[kind](data, rule.params ?? {})` from `lib.mjs` on each committed fixture (`MEASURED` in this session — exact integers below filled from run output):

| Rule | `bad/case.json` contents | `good/case.json` contents |
|---|---|---|
| F-14 | 5 files: import-aliased `POR` foreign handle call; `const b = h` alias + computed `b[key]` bracket; destructured delegate `l`; method destructure `findMany`; `@Inject(PROVIDER_OWNED_READS)` handle | 3 files: same-zone typed handle with alias & destructure; same-zone `@Inject` token handle; plain `OrderRepository` (not handle type) + handle-type string + `import type` |
| F-15 | 5 files: `@Inject` import-aliased token; `{ provide: PROVIDER_OWNED_READS, useClass }`; ctor foreign handle type; string token `{ provide: 'PROVIDER_OWNED_READS' }`; custom `PLATFORM_SECRET_HANDLE` | 4 files: same-zone `@Inject` + type; same-zone provider; plain function param typed foreign handle (non-constructor); string tokens `'constructor'`/`'__proto__'` |
| F-16 | 8 files: `@Cron`, `@Interval`, aliased `@Cron as Tick`, `SchedulerRegistry` `addCronJob`/`addInterval`, `ScheduleModule.forRoot`, `setInterval` outside allowed, `setInterval` in allowed file without `clearInterval`, `NestFactory.create` + `createApplicationContext` outside allowed | 3 files: `setInterval` + `clearInterval` in allowed file; `NestFactory.create` in allowed file; strings/comments containing spellings |
| F-17 | 6 files: `this.prisma` alias + bracket cross write; handle cross write; delegate destructure cross write; dynamic `prisma[modelKey]` write; plus `m` and `p` files both writing `SharedLedger` (`SHARED` owner) | 3 files: same-zone prisma + handle writes + replicated `ALL` in `m`; `PROVIDER` writing own `Invoice` in `p`; `.spec.ts` cross write skipped |
| F-18 | 2-node relative cycle over directory/index paths with decoy `data.allowed` array; `export *` + `require` cycle; self-import | 7 entries / 5 modules incl. DAG, type-only back-edges, dynamic `import()` lazy back-edge, explicit `.ts` extension import |

Exact `bad` / `good` violation counts: F-14 **9 / 0**, F-15 **5 / 0**, F-16 **11 / 0**, F-17 **5 / 0**, F-18 **3 / 0** (verified by `lib.mjs` `EVALUATORS` and `validate.mjs`; every `bad` > 0 and `good` = 0).

## 4. Registry, shadow and no-allowlist policy

- F-14..F-18 appended to `tools/fitness/registry.json` (`json.dumps(..., indent=2, ensure_ascii=False) + '\n'` round-trip preserved). F-01..F-13 objects unchanged in order and content; `validate.test.mjs` expected id list extended to F-18 and title updated (plus its additive import of the extended test file, below).
- Every F-14..F-18 row has `mode: "shadow"`, `baseline: { "value": null, "reason": "..." }` (`validateRegistry` requires a non-empty `reason` for null baselines), `budgetSeconds: 60` (`BUDGET_SECONDS`), `owner: "unassigned (propose at enforce time)"`. Unit test asserts shadow mode, null baseline with reason, and budget <= 60 for all five.
- **Baselines untouched:** no file under `tools/fitness/baselines/` added, edited or deleted; F-03/F-10..F-12 baselines unchanged.
- **No allowlist inflation:** F-14, F-15, F-17 and F-18 accept NO `allowed`/exception file or model list. F-16's `schedulerAllowedFiles` and `bootstrapAllowedFiles` are mandatory entrypoint file declarations (empty arrays permitted -> allow none); F-17's `replicatedOwners`/`sharedOwners` are model-ownership topology sets, not model exception records.

## 5. CLI and CI test execution

CLI: `node tools/fitness/extended-boundaries.mjs F-14|F-15|F-16|F-17|F-18 <checkout> [--zone Z] [--classification f.json] [--ownership f.json] [--params f.json] [--enforce] [--json]`:
- Reuses `loadFiles` from `./boundary-checks.mjs`. `--params` JSON is shallow-merged over registry `rule.params`.
- Exit codes: `0` shadow on completed scan (prints violations without failing), `1` with `--enforce` when violations > 0 (or budget > 60 s exceeded), `2` on unknown rule id/flag, missing flag value, unreadable root or JSON args, OR top-level fail-closed rule errors (empty `files` scan, missing zone/classification or ownership map, missing F-16 param arrays — matched explicitly in `main`). Per-file `unclassified module` findings are ordinary violations (shadow 0 / `--enforce` 1), not CLI usage errors.
- `--json` prints `{ id, status, value, seconds, overBudget, offenders }`; CLI test asserts deterministic `offenders` across two runs.

CI test execution WITHOUT editing any workflow file:
- `.github/workflows/ci-library-selftest.yml` triggers on `tools/fitness/**` (`on.pull_request.paths` line 15) and its `selftest` job runs `node tools/fitness/validate.mjs` plus an EXPLICIT file list `node --test tools/fitness/validate.test.mjs tools/fitness/f03-deep-imports.test.mjs tools/fitness/boundary-checks.test.mjs tools/fitness/boundary-r1-r6.test.mjs tools/fitness/prisma-pin.test.mjs` (`CODE-READ` line 48). The workflow's `selftest` job name is `selftest` (job id `selftest`).
- Editing line 48 to list a new test file would edit a workflow file. Clinic `scripts/claims-check.sh .github/workflows/ci-library-selftest.yml` reported an `OVERLAP`/`STALE` notice against `Claude W187`'s broad `.github/workflows` claim (`MEASURED` during this task), so we left that workflow file **untouched** and claimed no workflow paths.
- Instead `tools/fitness/validate.test.mjs` (already in our clean claim and already in CI's explicit `node --test` list) statically imports `./extended-boundaries.test.mjs` once. CI's existing `node --test` process therefore executes all our extended unit and CLI tests. All extended tests are pure in-memory or use self-contained `os.tmpdir()` temp directories removed in `finally`, so being imported AND globbed locally is idempotent.

Tests `MEASURED` in this worktree (branch rebased on workspace `origin/main` before editing):
- `node tools/fitness/validate.mjs` -> `fitness-registry: OK` (exit 0).
- Exact CI test command from line 48 (`node --test` on the five listed files, which runs our imported suite inside `validate.test.mjs`): **87 tests, 87 pass, 0 fail** (baseline 75 + our 12 extended test blocks = 87). `node --test tools/fitness/validate.test.mjs` alone reports **37 pass / 0 fail** (25 + 12).
- Glob `node --test tools/fitness/*.test.mjs`: **99 tests, 99 pass, 0 fail** (87 + our 12 run once more as their own matched glob file; tests are idempotent).
- Other workspace suites (`cd platform && npm test` and `platform/test/fitness.test.ts`): attempted and **UNVERIFIED** due to environment layout, NOT due to this change: `platform/test/fitness.test.ts` resolves nested product checkout modules inside `WORKSPACE` (e.g. a radiology vertical-framework path under the worktree) and failed `ERR_MODULE_NOT_FOUND`; `engine-architecture.test.ts` failed because `tools/ts-api` has no `node_modules` installed here; `platform/package.json` `test` script references sibling `../kiorly-commerce-kernel/test/*.test.ts` absent next to this worktree. No fake sibling directories, symlinks or dependency installs were created to fake a pass. CI jobs with full layout run those suites.

## 6. Adoption path (`PROPOSAL` — coordinator decision required, never self-enforced)

1. Merge this PR in shadow only after independent review (author is Kimi/Moonshot; request Claude-family or DeepSeek reviewer(s) per coordinator's risk assignment — non-self review. No workflow file is changed so the workflow risk-3 two-reviewer gate is not triggered by this PR).
2. Per consumer repo run the rules in shadow on a consumer checkout with its real `module-zones.json`/classification, ownership map and explicit entrypoint file lists for F-16. Record counts and false-positive triage with file:line evidence — never add file allowlists to lower counts.
3. Any consumer wiring into CI comes in its own claim-checked small PR (workflow edit requires risk-3 two-reviewer record bound to exact SHA and coordinator approval). Rules stay `shadow` until measured baselines are recorded in shadow AND coordinator explicitly approves `enforce` for a named consumer/rule. Moving to `enforce` must NOT introduce file allowlists — fix code or stay in shadow while triaging. F-18 has no `allowed` input by design.

## 7. Known limitations (stated honestly)

- Token-level dataflow is intra-file and pattern-based, not whole-program type-checker dataflow: handles returned from non-trivial wrapper functions (`const q = factory(p)`) or handle objects exported/imported from another module are NOT tracked across the boundary unless re-annotated/injected in that file (caller bare-handle escape at `useHandle(h)` IS caught at the passing site). Also `const p = obj.a.b` nested-property roots beyond one `.` hop and `const T = NS.TOKEN` dotted token aliases are conservative (direct identifiers covered). Inter-procedural handle-return tracking would need an AST/type-checker backend in a separate proposal.
- Dynamic `require(expr)` / non-literal `import(expr)` create no F-18 static edges (standard static limit; loader-route tripwire handled separately in Marketplace H0c guard).
- F-18 bare package self-imports (`import ... from '@pkg/...'`) need `params.aliases` prefix mapping to `src` paths to be included in the graph; only relative and mapped prefixes resolve.
- F-17 analyses model delegates and handles; raw SQL table names inside SQL strings (`UPDATE x SET ...` in `$queryRawUnsafe('...')`) are NOT parsed into `data.ownership` models (`WRITE_OPS_MODEL` covers model delegate verbs only). Bracket dynamic model key on a client root IS flagged fail-closed. Raw-SQL table-write analysis is out of scope here.
- F-14 flags ANY bracket access on a foreign handle (including literal `h['x']`), deliberately stricter than dot-only checks so computed delegate access cannot slip; same-zone local handles never trigger it.
- F-16 `clearInterval` check is file-level presence, not timer-handle pairing proof, and decorator alias resolution covers named imports from `@nestjs/schedule` (`@ns.Cron` namespace too); a decorator re-exported through a local barrel under a different name is not resolved cross-file.
