#!/usr/bin/env bash
# Clean-checkout verification of an extracted tree (output of extract.sh). Usage: verify.sh <extract-dir> <marketplace-source-checkout> <log-dir>
# Clean means: fresh `git clone --no-hardlinks` of the extracted repo's main-rehearsal branch into a new directory (no node_modules, no build folders carried over),
# lockfile pruned to the workspaces present, `npm ci` from the lock (pinned), then typecheck, unit tests, build, cross-repo check, export scan.
set -uo pipefail
EXTRACT="$1"; MKT="$2"; LOGS="$3"; mkdir -p "$LOGS"
HERE="$(cd "$(dirname "$0")" && pwd)"
CLEAN="${EXTRACT}-clean"; [ ! -e "$CLEAN" ] || { echo "refusing: $CLEAN exists" >&2; exit 2; }
git clone -q --no-hardlinks --branch main-rehearsal "$EXTRACT" "$CLEAN"
cd "$CLEAN"
rc=0; step() { local n="$1"; shift; if "$@" > "$LOGS/$n.log" 2>&1; then echo "PASS $n"; else echo "FAIL $n (see $LOGS/$n.log)"; rc=1; fi; }
step lock-prune npm install --package-lock-only --ignore-scripts --no-audit --no-fund
step npm-ci npm ci --ignore-scripts --no-audit --no-fund
( cd apps/api && step typecheck npm run typecheck )
( cd apps/api && step unit npm run test:unit )
( cd apps/api && step build npm run build )
node "$HERE/analyze.mjs" "$MKT" --manifest "$LOGS/manifest.json" > /dev/null
# post-cutover marketplace simulation: source tree minus the provider-owned directories (read-only git archive, scratch dir)
rm -rf "$LOGS/mkt-after"; mkdir -p "$LOGS/mkt-after"; git -C "$MKT" archive HEAD apps/api/src | tar -x -C "$LOGS/mkt-after"
for d in $(node -e "console.log(require('$LOGS/manifest.json').providerModules.join(' '))"); do rm -rf "$LOGS/mkt-after/apps/api/src/$d"; done
node "$HERE/cross-repo-check.mjs" --self-test > "$LOGS/xrepo-selftest.log" 2>&1 && echo "PASS xrepo-selftest" || { echo "FAIL xrepo-selftest"; rc=1; }
node "$HERE/cross-repo-check.mjs" --marketplace "$LOGS/mkt-after" --provider "$CLEAN" --manifest "$LOGS/manifest.json" --limit 100000 > "$LOGS/xrepo.out" 2>&1; echo "xrepo (expected non-zero until ports replace imports): $(head -1 "$LOGS/xrepo.out")"
node "$HERE/scan-export.mjs" "$EXTRACT" --refs provider-history --keep-regex-file "$EXTRACT/.extract-meta/keep-regex.txt" > "$LOGS/scan-provider-history.json" 2>&1; echo "scan provider-history: $(tr -d '\n ' < "$LOGS/scan-provider-history.json" | cut -c1-300)"
echo "node_modules outside the clean clone's own: $(git ls-files | grep -c node_modules) tracked (must be 0)"
exit $rc
