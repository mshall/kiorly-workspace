#!/usr/bin/env bash
# Classify the diff base..HEAD. Prints "<true|false> <reason>"; true = code (not docs-only). Fail-safe: any doubt prints true.
# Renames are split into delete + add (--no-renames) so the OLD path of a rename is checked too
# (a migration or generated file renamed into a docs path must not look docs-only).
set -uo pipefail
base="${1:-}"; regex="${2:-}"
files="$(git diff --name-only --no-renames "$base" HEAD 2>/dev/null)" || { echo "true diff failed"; exit 0; }
if [ -z "$files" ]; then echo "true empty diff"; exit 0; fi
other="$(printf '%s\n' "$files" | grep -Ev "$regex" || true)"
if [ -n "$other" ]; then echo "true $(printf '%s\n' "$other" | wc -l | tr -d ' ') non-doc file(s), e.g. $(printf '%s\n' "$other" | head -1)"; else echo "false $(printf '%s\n' "$files" | wc -l | tr -d ' ') doc-only file(s)"; fi
