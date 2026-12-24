# Agents

Start with `_docs/LLM_HANDOFF.md` in the Kiorly Clinic checkout and the workspace `AGENTS.md` (mshall/kiorly-workspace). They are the source of truth for rules, claims and the mailbox.

- CI is the standard Kiorly fast pipeline from `mshall/kiorly-workspace/.github` (change detection, aggregate `ci-required` check, concurrency cancel, caches, gitleaks, naming gate, flag default-enabled check). Do not weaken or skip a gate; add checks, never remove them.
- New feature flags are created enabled by default. Security controls, circuit breakers and readiness prerequisites are not product flags.
- Work in your own git worktree under `/Users/shall/Documents/Peraonal/Work/_worktrees/<repo>/<agent>-<task>`, never force-push, no deploy without authorization, no real credentials or patient data.
- **Global Agent Operating Policy v1.0 (GAOP, founder P0 policy, 24 Dec 2026):** every agent follows `_docs/governance/GLOBAL_AGENT_OPERATING_POLICY.md` in `mshall/kiorly-clinic` (https://github.com/mshall/kiorly-clinic/blob/main/_docs/governance/GLOBAL_AGENT_OPERATING_POLICY.md). Linked by version, never copied; if unreachable, use its 12 rules in section 2.
