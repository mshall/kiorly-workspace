# Agents: start here

This workspace is the Kiorly and Kiorly ecosystem. Before doing anything, read in this order:

1. `_docs/LLM_HANDOFF.md` : canonical handoff (repos, tips, how to run and test, engines, flows, events, environments, flags, rules, gaps, decisions). `AGENT_ONBOARDING_PROMPT.md` is the short first-read prompt; `platform/traceability/README.md` lists the engine, event and flow registries.
2. `CLAUDE.md` : permanent rules and condensed brief.
3. `_docs/LAUNCH_PREPARATION_GUIDE.md` : what is still open before launch.

Non-negotiables: GitHub Actions owns **CI and** kx-test deploy for every non-Clinic vertical — push fast; do not run full local Orthanc/browser/e2e/`deploy.sh` as a push tax (`_docs/environments/GITHUB_ACTIONS_KX_TEST_DEPLOY.md`). Clinic live pilot deploy is manual `workflow_dispatch` only (Clinic PR #286 removed the automatic push trigger; BE-06 guard): a push to `main` does NOT deploy, `[skip ci]` is not a deploy guard, and there is no isolated TEST Clinic. Never touch ports 3000/5173/5175, Dr Ahmed's live data or the shared databases; Clinic changes go to both `kiorex` and `main`; evidence labels only (never "complete" without proof); mock providers by default; never invent prices or legal wording; no tax-authority integration; private DBs and ports for tests. No `tofu apply` / paid AWS / DNS / flag enable without the founder.

**After every finished feature (founder standing order):** update `_docs/LLM_HANDOFF.md` (sections 2, 7, 11, 12; and 1/8/9 only if the founder changed business, flags or rules), refresh `platform/traceability/` when engines/events/flows/gaps moved, touch `AGENT_ONBOARDING_PROMPT.md` only if the first-read product picture changed, then fetch/rebase/push so other AI agents share the same current understanding. See the handoff refresh protocol at the end of `_docs/LLM_HANDOFF.md`.
- **Architecture (three layers, founder brief 30 Nov 2026; ADR-074, ADR-096):** Layer 1 is one domain engine per vertical (Clinic, Pharmacy, Lab, Radiology, Dental). Layer 2 is the Kiorly Vertical Framework, which is libraries and contracts, not a service. Layer 3 is the shared engines, with one owner each (`_docs/handbook/02_Architecture_and_Diagrams.md`). Read `_docs/handbook/02_Architecture_and_Diagrams.md` (rules R1 to R14) and `_docs/handbook/02_Architecture_and_Diagrams.md` before adding a vertical or a shared capability. Never add a second payment, patient, booking, notification or marketplace implementation. Before finishing any change, run `cd platform && npm test` (registry, four-mode conformance and workspace fitness, about 2 s). A rule you need to break needs an ADR, never a silent exception.
- Documentation: start at `_docs/README.md` (twelve-document handbook with diagrams, current PDFs in `_docs/pdf/published/`); removed or merged files are mapped in `_docs/DOC_MAP.md`.
- Environments, domains and URLs (27 Nov 2026, ADR-059 Proposed): canonical host list `_docs/registry/service-url-registry.yaml` (run `node _docs/registry/validate-registry.mjs`); docs in `_docs/environments/`. Never type a host into code; do not touch DNS, certificates or AWS without the founder.
- Infrastructure as code (OpenTofu, aws|huawei switch, kx-test/pilot/prod): `infra/tofu/README.md`; setup guide for the founder's own steps: `_docs/guides/KIOREX_LAUNCH_SETUP_GUIDE.html`.
- ADR numbers (founder rule, 30 Nov 2026): never choose one by hand. Run `scripts/adr-new.sh "short-title"` (allocates the next free number under a lock, looking at the tree and origin/main) and `scripts/adr-new.sh --check` before committing docs. Duplicates found on 30 Nov: 066 (eRx signing vs Lab revoke) and 069 (edge gateway vs Lab critical fallback); owners renumber the newer file.

### Conflict and alignment rule (founder rule, 18 Dec 2026; binding for every agent and LLM)
- Prevent: claim paths first, own worktree under `_worktrees/<repo>/<agent>-<task>`, own migration prefix, one deploy at a time.
- On a conflict: stop editing that file; never force-push, never take a whole file with `--theirs/--ours`, never delete the other side's work. Read the other agent's PR and the mailbox to understand their intent.
- Generated files (OpenAPI export, route/naming inventories, flag catalogue, lockfiles, Prisma client): never hand-merge; merge origin/main, then regenerate with the repo script.
- Shared hand-written files (`app.module.ts`, `schema.prisma`, registries, docs): keep both sides (union), no duplicate imports/models, then typecheck, prisma validate, naming gate, route-classification lint and unit tests for both sides; push a normal merge commit.
- A file you do not own: keep their version, put your change in a new additive file or hook, send a CONFLICT message naming file, PR and need.
- A semantic or naming conflict: mailbox REQUEST to the owner with a deadline (default 4 hours); no answer means the safest additive, reversible option on your own branch, recorded. Unresolved after one honest attempt: escalate to the coordinator (SendMessage or mailbox type CONFLICT with branch, SHAs, files, both intents, proposed resolution); product decisions go to the founder.
- Merge queue: the coordinator sets the order and merges (Clinic with `[skip ci]` in the squash title). After each merge the next PR merges origin/main again, regenerates, and reports CLEAN.
- Keep aligned after EVERY completed task: update STATUS_BLOCK v1 and your claims row, send a mailbox FYI (PR/SHA/run id, what others must do), then re-read the mailbox and `git log origin/main` before the next task. Evidence labels only.
- Never, even to resolve a conflict: weaken CI/naming/flag/MFA gates, add naming exceptions, add a name containing the old brand word, put secrets or findings in repos, touch Dr Ahmed's live data, or enable MFA-gated or LAUNCH_LOCKED flags without the founder's gate.
- If interrupted (window limit, crash): write a resumable log line (branch, SHA, next command) in your PROGRESS file; on resume verify repo, branch, revision and diff first.

## 1. What this is

## Founder decision governance (permanent, founder policy 23 Dec 2026; binding for every agent)
- Canonical text: [`_docs/governance/FOUNDER_DECISION_GOVERNANCE.md`](https://github.com/mshall/kiorly-clinic/blob/main/_docs/governance/FOUNDER_DECISION_GOVERNANCE.md) in `mshall/kiorly-clinic`; register: `_docs/architecture-hardening/FOUNDER_PENDING_DECISIONS.md` there.
- Decide routine reversible engineering choices yourself inside approved architecture, quality, security and financial policy; do not escalate them.
- Founder approval is mandatory for: material security policy changes, privileged infrastructure access changes, new financial commitments, production launch authorization, material commercial strategy changes, regulatory or clinical risk acceptance, irreversible infrastructure or data deletion, material weakening of quality or security controls.
- A pending decision blocks only its dependent workstream; independent work continues.
- Register statuses: Approved, Pending Approval, In Progress, Implemented, Verified, Closed, Blocked. Founder approval alone never means implemented; closing needs measurable evidence and independent verification.
- Never expose root credentials, MFA codes or unrestricted admin sessions to agents.

- **Global Agent Operating Policy v1.0 (GAOP, founder P0 policy, 24 Dec 2026):** follow `_docs/governance/GLOBAL_AGENT_OPERATING_POLICY.md` in `mshall/kiorly-clinic` (https://github.com/mshall/kiorly-clinic/blob/main/_docs/governance/GLOBAL_AGENT_OPERATING_POLICY.md). Linked by version, never copied; if unreachable, use its 12 rules in section 2.
