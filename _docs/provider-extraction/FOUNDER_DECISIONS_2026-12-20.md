# provider-services extraction — founder decisions (20 Dec 2026) — DS-5d refresh

Supersedes the private-repository assumptions in the V20 extraction rehearsal (workspace #393: `_docs/provider-extraction/RUNBOOK.md`,
`REHEARSAL_RESULTS.md`, `PATH_MAP.generated.md`). Where #393 says "private repo" / private-repo plan limits, this note wins.

## Decisions
1. **The repository is PUBLIC.** `mshall/kiorly-provider-services` stays public (it is empty until the snapshot).
   `gh repo create ... --private` and every "private repo / never made public" statement in #393 are superseded.
2. **Kiorly names only.** No legacy word anywhere — identifiers, env, DB name/role, PSP values, flag keys, cloud names in the TEST account.
   Legacy aliases are removed immediately (not after a window); the rename train lands before the snapshot.
3. **One clean snapshot commit with a NEW history.** The provider code enters as a single snapshot commit; no old git history is copied.
4. **gitleaks clean gate.** `.gitleaks.toml` (path allowlist limited to test fixtures + generated inventories) + `.github/workflows/gitleaks.yml`
   (gitleaks 8.30.1, checksum-verified, `gitleaks dir` + `gitleaks git`, redacted SARIF, fails on findings). The snapshot must be gitleaks-clean
   (dir and git) before it is pushed; narrow the allowlist by rewriting fixture strings to obviously-fake patterns.
5. **No shared-code snapshot.** Only provider-owned code is extracted; shared code stays shared (pinned vendor tarballs as already recorded in #393).
6. **No findings / secrets in the repository.** Security findings go to the private findings location and mailbox; nothing exploit-level in public files.
7. Naming ceiling 602 is not raised; the rename lowers the count. Any new flag defaults ENABLED. V21 work stays queued until separation acceptance.

## Evidence so far
- DS-4a first push approved by the founder (20 Dec): `kiorly-provider-services` main = **2821151** — 4 files only (`.gitleaks.toml`, `.github/workflows/gitleaks.yml`,
  `docs/gitleaks-triage.md`, `README.md`); gitleaks workflow ran: **success** (dir + git, 0 findings).
- DS-5b raw R1–R6 on marketplace `4e207ce9`: R1 2, R2 2, R3 0, R4 0, R5 0, R6 0 — the 4 remaining inflight entries are being cleared by `agent/inflight-zero`.

## Preconditions before the founder is asked for the snapshot go (from 1345Z)
rename merged (no legacy word) · gitleaks clean on the snapshot · freeze guard · 24 h notice to all agents · rehearsal on a fresh branch.
The PREP_REPORT counts (coordinator's private file) are still to be supplied; this file records decisions only and invents no counts.
