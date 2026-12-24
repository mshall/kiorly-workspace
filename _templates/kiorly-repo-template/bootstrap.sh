#!/usr/bin/env bash
# Usage: bootstrap.sh <target-dir> [workspace-sha] [--id kiorly-<slug>]
# --id (default: the basename of <target-dir> when it looks like kiorly-<slug>) also copies the runnable skeleton (skeleton/): .nvmrc, package.json and lock,
# health route and test, Dockerfile, libs.lock.json, flags/catalogue.json, ops/alerts.yml and slos.yml, CODEOWNERS, _docs/RUNBOOK.md. Existing files are never overwritten.
# Copies this template into a NEW (already created, already cloned) Kiorly repo and pins the CI library to a commit.
# It never creates a GitHub repository and never pushes. Review the diff, open a PR.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
id=""; pos=()
while [ $# -gt 0 ]; do case "$1" in --id) id="${2:?--id needs a value}"; shift 2;; *) pos+=("$1"); shift;; esac; done
target="${pos[0]:?target directory}"
if [ -z "$id" ]; then b="$(basename "$target")"; case "$b" in kiorly-*) id="$b";; esac; fi
if [ -n "$id" ] && ! printf '%s' "$id" | grep -Eq '^kiorly-[a-z][a-z0-9-]{1,30}$'; then echo "invalid --id '$id' (expected kiorly-<slug>, same rule as PRM v1)" >&2; exit 1; fi
sha="${pos[1]:-$(git ls-remote https://github.com/mshall/kiorly-workspace.git refs/heads/main | cut -f1)}"
[ -n "$sha" ] || { echo "could not resolve a workspace sha" >&2; exit 1; }
mkdir -p "$target"
cp -R "$here/.github" "$here/AGENTS.md" "$here/.gitleaks.toml" "$here/.kiorly-naming-ceiling.json" "$here/.dup-watch.baseline.json" "$here/.kiorly-ci-baseline.json" "$target/"
mkdir -p "$target/scripts/ci" && cp "$here/scripts/ci/README.md" "$target/scripts/ci/README.md"
for f in ci security-scan; do sed -i.bak "s/KIORLY_CI_SHA/${sha}/g" "$target/.github/workflows/$f.yml" && rm "$target/.github/workflows/$f.yml.bak"; done
if [ -n "$id" ]; then
  slug="${id#kiorly-}"; snake="${slug//-/_}"
  (cd "$here/skeleton" && find . -type f) | while IFS= read -r f; do
    dest="$target/${f#./}"
    if [ -e "$dest" ]; then echo "skeleton: keeping existing ${f#./}"; continue; fi
    mkdir -p "$(dirname "$dest")" && sed -e "s/__ID__/${id}/g" -e "s/__SLUG__/${slug}/g" -e "s/__SNAKE__/${snake}/g" "$here/skeleton/$f" > "$dest"
  done
else
  echo "No product id given and the directory name is not kiorly-<slug>: skeleton not copied (pass --id kiorly-<slug>)."
fi
# Self-check against the mandatory baseline (ci-template/BASELINE.md). Run-evidence rules are UNVERIFIED until the first CI runs.
if [ -f "$here/../../tools/ci-baseline/check.mjs" ]; then node "$here/../../tools/ci-baseline/check.mjs" "$target" --repo "$(basename "$target")" || true; fi
if [ -n "$id" ]; then echo "Pinned CI library to ${sha}. Skeleton for ${id} copied (.nvmrc, package.json, lockfile, scripts included): open a PR."
else echo "Pinned CI library to ${sha}. Add .nvmrc, package-lock.json and npm scripts, then open a PR."; fi
