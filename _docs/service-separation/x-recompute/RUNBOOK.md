# X1/X3/X5 before/after recompute runbook (V20.1 s03)

## Before (done 2026-12-21)
Marketplace 47c38c44 + provider 9d8d8451: 1959 = X1 31 / X3 1036 / X5 892. Report: x-x1-x3-x5-2026-12-21.json (classified A–J, merged #446/#447). Scan denominator 1533 marketplace / 464 provider / 391 provider-owned judged; registry 121 dirs / 134 module roots / 1946 files / 590 models / 17 bridges.

## After (run when coordinator posts `PROVIDER ZONE REMOVED | <sha>`)
```
# 1. fresh worktree from the announced marketplace sha
git -C /Users/shall/Documents/Peraonal/Work/kiorly-marketplace fetch origin
git -C ... worktree add /Users/shall/Documents/Peraonal/Work/_worktrees/kiorly-marketplace/deepseek-x15-after -b deepseek/x15-after <sha>
cd <worktree> && npm ci --ignore-scripts && node scripts/bootstrap.mjs
# 2. full cross-repo check (no output cap)
cd /Users/shall/Documents/Peraonal/Work/kx-depth/v6-workspace
node scripts/provider-extraction/cross-repo-check.mjs --marketplace <worktree> --provider /tmp/provider-main \
  --manifest scripts/provider-extraction/new-repo/extraction-manifest.json --limit 5000 > /tmp/x-after.out
# 3. summarise: line 1 JSON = scanned/violations/byRule; remaining lines = findings
```
Publish: before/after counts with the same denominator layout (scan + registry), bucket by rule / first dir / A–J class, list remaining outside-provider-dirs findings. Evidence label only (VERIFIED_TEST / MERGED etc.), never overclaim.
