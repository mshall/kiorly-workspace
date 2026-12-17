# Depth Master: shared brief for every slice agent (12 Dec 2026)

Source of truth: the founder's prompt at "/Users/shall/Library/Mobile Documents/com~apple~CloudDocs/Documents/Me/Personal/Work/Kiorly/Prompt/Kiorly_Depth_Master_Implementation_Prompt-12-12-2026.md" (read it fully first; your slice names the sections).

Rules (standing, from the founder and AGENTS.md):
- Repos live under /Users/shall/Documents/Peraonal/Work/kiorex-v2/<repo> (marketplace = kiorex-platform, GitHub mshall/kiorly-marketplace; clinic = clinics-management, mshall/kiorly-clinic; others by folder). Never edit those checkouts directly: create your own git worktree under /Users/shall/Documents/Peraonal/Work/kx-depth/<slice>-<repo> from origin/main (git fetch first). Borrow node_modules by symlink from a sibling worktree that has them (e.g. kx-etrust-wp6-platform/node_modules), run `prisma generate` with a DATABASE_URL if needed.
- No production action, no real charge, no real prescription, no live patient messaging, synthetic data only, providers stay mock/sandbox. No deploy by hand; pushes to main trigger existing workflows to kx-test only. Clinic deploy is manual `workflow_dispatch` only since Clinic PR #286: a push to main does NOT deploy, `[skip ci]` is not a deploy guard, and there is no isolated TEST Clinic (a dispatch targets the live pilot); for Clinic push both main and kiorex, and prefer not touching Clinic unless your slice needs it.
- Small reviewable PRs, additive migrations, fetch and rebase before pushing, never force-push, never push after an unchecked rebase. Run the repo's CI steps locally before pushing; merge your own PR when CI is green (gh pr merge --squash). Public repos (workspace, kiorly-dental, clinics-management): no vendor assets, no security findings, no template source.
- Evidence labels only: BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, DEPLOYED_TEST, UNVERIFIED, BLOCKED. Never claim a test passed if skipped. Do not invent metrics, partners, approvals, prices, commission, legal text.
- Brand: Kiorly / Kiorly for Business only; Kiorex retired. Arabic first, Egyptian-friendly patient copy, plain professional Arabic for business; English equally functional.
- Record every requirement you touch as a row in /Users/shall/Documents/Peraonal/Work/kiorex-v2 workspace file _docs/depth-master/matrix/<slice>.md (ID like 05.03, repo, code ref, status verified/partial/missing/broken/gated/blocked/deferred/n-a, change, test, result, evidence, residual risk). Put it in your PR to the workspace repo (mshall/kiorly-workspace), docs only.
- Do not ask the founder anything. If blocked by credentials or environment, record it and continue independent work. Final report to the coordinator (Arabic not needed): PR links, counts per status, commands run with observed results, what remains and what only a human can unblock. Keep it under 400 words.
- Commit trailer: Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>. PR bodies end with: 🤖 Generated with [Claude Code](https://claude.com/claude-code)

---
## V3 ADDENDUM (12 Dec 2026, founder attached part-3 prompt; it supersedes earlier prompts)
Read in full: "/Users/shall/Library/Mobile Documents/com~apple~CloudDocs/Documents/Me/Personal/Work/Kiorly/Prompt/Kiorly_Depth_Master_Implementation_Prompt-12-12-2026-part-3.md"
- AI IS EXCLUDED: do not design, build, procure, budget, integrate, evaluate or plan for it. Use explicit rules, SQL, approved templates, search indexes, scheduled jobs and accountable humans. Nothing may depend on AI.
- STANDING FOUNDER RULE: never write the word "kiorex"; use "kiorly". No new exceptions. Slice E runs the global rename; coordinate with it.
- New test IDs T17-T24 (cross-sector selection, notification withdrawal, demo-to-lead delivery, status freshness + guest support, six guided tasks, daily close reconciliation, reversible migration, ROI arithmetic). Existing matrices keep working; add rows for the V3 IDs under your slice file.
- Still no production release, real charge, real prescription, live messaging, legal acceptance or public activation. kx-test via existing Actions only. Merge on green; if the classifier denies a merge or an action, STOP and report, never try another route.
- Final reports go via SendMessage to main, under 200 words, once.
