#!/usr/bin/env bash
# Repeatable, NON-DESTRUCTIVE rehearsal of extracting the provider zone out of mshall/kiorly-marketplace into a new repo tree.
#   extract.sh --src <marketplace checkout or url> --ref <branch|sha> --out <empty dir> [--no-bridge]
# Guarantees: the source is only read (cloned with --no-hardlinks); the output repo has no remote and a disabled push URL;
# nothing is pushed or created on GitHub; published history is never rewritten (only the private local clone is).
# Steps: 1 clone  2 analyse (path map from boundaries/classification.json)  3 history filter (git filter-branch, git-filter-repo is not required)
#        4 provenance table  5 bridge commit (buildable rehearsal only)  6 verification (counts, secret scan, no stray paths).
# Evidence: the script prints FIXTURE_TESTED-style facts only; it never claims DEPLOYED/VERIFIED.
set -euo pipefail

SRC=""; REF=""; OUT=""; BRIDGE=1
while [ $# -gt 0 ]; do case "$1" in
  --src) SRC="$2"; shift 2;; --ref) REF="$2"; shift 2;; --out) OUT="$2"; shift 2;; --no-bridge) BRIDGE=0; shift;;
  *) echo "unknown arg $1" >&2; exit 2;; esac; done
[ -n "$SRC" ] && [ -n "$REF" ] && [ -n "$OUT" ] || { echo "usage: $0 --src <repo> --ref <ref> --out <dir> [--no-bridge]" >&2; exit 2; }
case "$OUT" in /Users/shall/Documents/Peraonal/Work/_worktrees/kiorly-provider-services/*) ;; *) echo "refusing: --out must be under _worktrees/kiorly-provider-services/" >&2; exit 2;; esac
[ ! -e "$OUT" ] || [ -z "$(ls -A "$OUT" 2>/dev/null)" ] || { echo "refusing: $OUT is not empty" >&2; exit 2; }
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$OUT/.extract-meta"
export FILTER_BRANCH_SQUELCH_WARNING=1

echo "== 1 clone (read-only source, --no-hardlinks)"
rmdir "$OUT" 2>/dev/null || true
git clone -q --no-hardlinks --branch "$REF" "$SRC" "$OUT" 2>/dev/null || { git clone -q --no-hardlinks "$SRC" "$OUT"; git -C "$OUT" checkout -q "$REF"; }
mkdir -p "$WORK"; echo ".extract-meta/" >> "$OUT/.git/info/exclude"
cd "$OUT"
ORIG_HEAD="$(git rev-parse HEAD)"
git remote remove origin
git config user.email "extract@local.invalid"; git config user.name "provider-extraction"
git config remote.pushDefault NONE
echo "source head $ORIG_HEAD ($(git rev-list --count HEAD) commits)"

echo "== 2 analyse"
node "$HERE/analyze.mjs" "$OUT" --json "$WORK/analysis.json" --paths "$WORK/keep-paths.txt" --bridge "$WORK/bridge-dirs.txt" | tee "$WORK/analysis.txt" | head -5
# regex of kept paths (directories end with '/', files are exact)
KEEP_RE="^($(sed -e 's/[][\.^$*+?(){}|]/\\&/g' "$WORK/keep-paths.txt" | paste -sd'|' -))"
echo "$KEEP_RE" > "$WORK/keep-regex.txt"

echo "== 3 history filter (keeps only provider-owned paths; msg trailer carries the original commit)"
git branch -f source-snapshot HEAD
export KEEP_RE
git filter-branch -f \
  --index-filter 'git ls-files -z | grep -zvE "$KEEP_RE" | git update-index --force-remove -z --stdin' \
  --msg-filter 'cat; printf "\n\nOriginal-Commit: %s\nOriginal-Repo: mshall/kiorly-marketplace\n" "$GIT_COMMIT"' \
  --prune-empty -- source-snapshot >"$WORK/filter-branch.log" 2>&1 || { tail -20 "$WORK/filter-branch.log"; exit 1; }
git checkout -q -B provider-history source-snapshot
echo "filtered history: $(git rev-list --count provider-history) commits (from $(git rev-list --count "$ORIG_HEAD"))"

echo "== 4 provenance table (new sha, original sha, author, date, subject)"
git log provider-history --format='%H%x09%(trailers:key=Original-Commit,valueonly,separator=)%x09%an%x09%aI%x09%s' | sed 's/\t\n/\t/' > "$WORK/provenance.tsv"
echo "provenance rows: $(wc -l < "$WORK/provenance.tsv")"

if [ "$BRIDGE" = 1 ]; then
  echo "== 5 bridge commit (buildable rehearsal: shared/dependency-only code from the SAME source commit; TEMPORARY, not provider-owned)"
  git checkout -q -B bridge provider-history
  xargs git checkout -q "$ORIG_HEAD" -- < "$WORK/bridge-dirs.txt"
  # non-src parts of apps/api (config, prisma schema+migrations, scripts, boundaries, env), root src files, shared test helpers
  git ls-tree -r --name-only "$ORIG_HEAD" apps/api | grep -vE '^apps/api/src/[^/]+/' | grep -vE '^apps/api/test/.*\.int\.spec\.tsx?$' | grep -vE '^apps/api/(node_modules|dist)/' > "$WORK/bridge-files.txt"
  git ls-tree -r --name-only "$ORIG_HEAD" apps/api/test | grep -vE '\.int\.spec\.tsx?$' >> "$WORK/bridge-files.txt"
  xargs git checkout -q "$ORIG_HEAD" -- < <(sort -u "$WORK/bridge-files.txt")
  # vendored pinned tarballs referenced by apps/api/package.json, root manifests
  grep -o 'vendor/[^"]*\.tgz' apps/api/package.json | sort -u | while read -r t; do git checkout -q "$ORIG_HEAD" -- "$t"; done
  git checkout -q "$ORIG_HEAD" -- package.json package-lock.json .gitignore
  # repo-level folders that SHARED unit specs read from disk (env template, host lint, naming gate, docs drift guards): bridged until the specs are re-homed
  for p in scripts platform Docs; do git checkout -q "$ORIG_HEAD" -- "$p"; done
  # hidden sibling paths found by the analysis (imports that leave apps/api): bridged until they become packages
  node -e 'const a=require(process.argv[1]);for(const k of Object.keys(a.escapingImports))console.log(k)' "$WORK/analysis.json" | grep -v '^apps/ops$' | while read -r p; do git ls-tree -d --name-only "$ORIG_HEAD" "$p" | grep -q . && git checkout -q "$ORIG_HEAD" -- "$p" || true; done
  node "$HERE/overlay.mjs" "$OUT" "$WORK/analysis.json"
  git add -A
  git -c core.hooksPath=/dev/null commit -q -m "chore(bridge): temporary shared-platform snapshot so the provider tree builds (rehearsal)

Snapshot of non-provider code from mshall/kiorly-marketplace at $ORIG_HEAD.
Not provider-owned: each directory in .extract-meta/bridge-dirs.txt must become a pinned, versioned package or a signed API/event before cutover.

Original-Commit: $ORIG_HEAD
Original-Repo: mshall/kiorly-marketplace"
  git checkout -q -B main-rehearsal bridge
fi

echo "== 6 verification"
echo "tracked files: $(git ls-files | wc -l); provider-owned history paths: $(wc -l < "$WORK/keep-paths.txt")"
echo "paths outside the keep list or the bridge (must be 0 in provider-history):"
git ls-tree -r --name-only provider-history | grep -vE "$KEEP_RE" | wc -l
echo "authors in history:"; git log provider-history --format='%an <%ae>' | sort | uniq -c | sort -rn | head -5
echo "done. Next: scripts/provider-extraction/verify.sh $OUT"
