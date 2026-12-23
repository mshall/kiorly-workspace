#!/usr/bin/env bash
# Fixture test for classify.sh. Run: bash .github/actions/changes/test-classify.sh
set -uo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; RE='(^|/)[^/]+\.md$|^docs?/|^_docs/'
d="$(mktemp -d)"; cd "$d"; git init -q; git config user.email t@t; git config user.name t
mkdir -p prisma/migrations/x docs; echo "create table a;" > prisma/migrations/x/migration.sql; echo hi > docs/a.md; git add .; git commit -qm base
base="$(git rev-parse HEAD)"; fail=0
check() { got="$(bash "$here/classify.sh" "$1" "$RE" | cut -d' ' -f1)"; if [ "$got" = "$2" ]; then echo "ok   $3"; else echo "FAIL $3 (got $got, want $2)"; fail=1; fi; }
echo more >> docs/a.md; git commit -qam docs; check "$base" false "pure docs edit is docs-only"
git reset -q --hard "$base"; git mv prisma/migrations/x/migration.sql docs/x.md; git commit -qm rename
check "$base" true "rename migration.sql -> docs/x.md is NOT docs-only"
git reset -q --hard "$base"; check "$base" true "empty diff is fail-safe (code)"
check "0000000000000000000000000000000000000001" true "failing git command is fail-safe (code)"
exit $fail
