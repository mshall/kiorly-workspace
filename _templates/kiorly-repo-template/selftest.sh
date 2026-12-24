#!/usr/bin/env bash
# Template self-test (AH-G1 G-07): bootstrap into a temp dir, then prove the skeleton is a runnable repo.
# Offline except `npm ci` on a lockfile with no dependencies. Never creates a GitHub repo, never pushes.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
t="$tmp/kiorly-selftest-demo"
sha="0123456789abcdef0123456789abcdef01234567"

bash "$here/bootstrap.sh" "$t" "$sha" >/dev/null
for f in .nvmrc package.json package-lock.json src/server.mjs test/health.test.mjs Dockerfile libs.lock.json flags/catalogue.json ops/alerts.yml ops/slos.yml CODEOWNERS _docs/RUNBOOK.md .github/workflows/ci.yml; do
  [ -f "$t/$f" ] || { echo "FAIL missing $f" >&2; exit 1; }
done
if grep -rn "__ID__\|__SLUG__\|__SNAKE__" "$t" >/dev/null; then echo "FAIL unreplaced placeholder" >&2; exit 1; fi
if grep -rn "KIORLY_CI_SHA" "$t/.github" >/dev/null; then echo "FAIL CI pin not replaced" >&2; exit 1; fi
grep -q "\"name\": \"kiorly-selftest-demo\"" "$t/package.json" || { echo "FAIL package name" >&2; exit 1; }

( cd "$t" && npm ci --silent && npm run --silent lint && npm run --silent typecheck >/dev/null && npm test --silent >/dev/null && npm run --silent build >/dev/null )
echo "ok: npm ci, lint, typecheck, test, build"

CATALOGUE="$t/flags/catalogue.json" node "$root/.github/actions/flags-default-enabled/check.mjs"
grep -q 'selftest_demo.enabled' "$t/flags/catalogue.json" || { echo "FAIL flag key not snake_case of the id" >&2; exit 1; }
python3 -c "import yaml,sys; [yaml.safe_load(open(sys.argv[1]+'/ops/'+f)) for f in ('alerts.yml','slos.yml')]" "$t"
node -e 'JSON.parse(require("fs").readFileSync(process.argv[1]+"/libs.lock.json","utf8"))' "$t"

# An invalid id is rejected and an existing file is never overwritten.
if bash "$here/bootstrap.sh" "$tmp/x" "$sha" --id Bad_Id >/dev/null 2>&1; then echo "FAIL invalid id accepted" >&2; exit 1; fi
echo "custom" > "$t/CODEOWNERS"
bash "$here/bootstrap.sh" "$t" "$sha" >/dev/null
[ "$(cat "$t/CODEOWNERS")" = "custom" ] || { echo "FAIL overwrote an existing file" >&2; exit 1; }
# A directory that is not kiorly-<slug> and no --id: skeleton skipped, old behaviour kept.
bash "$here/bootstrap.sh" "$tmp/plain" "$sha" >/dev/null
[ ! -e "$tmp/plain/package.json" ] || { echo "FAIL skeleton copied without an id" >&2; exit 1; }
echo "template selftest: OK"
