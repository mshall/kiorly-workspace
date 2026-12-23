#!/usr/bin/env bash
# Usage: bootstrap.sh <target-dir> [workspace-sha]
# Copies this template into a NEW (already created, already cloned) Kiorly repo and pins the CI library to a commit.
# It never creates a GitHub repository and never pushes. Review the diff, open a PR.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
target="${1:?target directory}"
sha="${2:-$(git ls-remote https://github.com/mshall/kiorly-workspace.git refs/heads/main | cut -f1)}"
[ -n "$sha" ] || { echo "could not resolve a workspace sha" >&2; exit 1; }
mkdir -p "$target"
cp -R "$here/.github" "$here/AGENTS.md" "$here/.gitleaks.toml" "$here/.kiorly-naming-ceiling.json" "$here/.dup-watch.baseline.json" "$here/.kiorly-ci-baseline.json" "$target/"
mkdir -p "$target/scripts/ci" && cp "$here/scripts/ci/README.md" "$target/scripts/ci/README.md"
for f in ci security-scan; do sed -i.bak "s/KIORLY_CI_SHA/${sha}/g" "$target/.github/workflows/$f.yml" && rm "$target/.github/workflows/$f.yml.bak"; done
# Self-check against the mandatory baseline (ci-template/BASELINE.md). Run-evidence rules are UNVERIFIED until the first CI runs.
if [ -f "$here/../../tools/ci-baseline/check.mjs" ]; then node "$here/../../tools/ci-baseline/check.mjs" "$target" --repo "$(basename "$target")" || true; fi
echo "Pinned CI library to ${sha}. Add .nvmrc, package-lock.json and npm scripts, then open a PR."
