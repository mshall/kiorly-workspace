# Agents

Start with `_docs/LLM_HANDOFF.md` in the Kiorly Clinic checkout and the workspace `AGENTS.md` (mshall/kiorly-workspace). They are the source of truth for rules, claims and the mailbox.

- CI is the standard Kiorly fast pipeline from `mshall/kiorly-workspace/.github` (change detection, aggregate `ci-required` check, concurrency cancel, caches, gitleaks, naming gate, flag default-enabled check). Do not weaken or skip a gate; add checks, never remove them.
- New feature flags are created enabled by default. Security controls, circuit breakers and readiness prerequisites are not product flags.
- Work in your own git worktree under `/Users/shall/Documents/Peraonal/Work/_worktrees/<repo>/<agent>-<task>`, never force-push, no deploy without authorization, no real credentials or patient data.
