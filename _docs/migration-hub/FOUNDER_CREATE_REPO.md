# Founder action: create `mshall/kiorly-migration-hub`

Cloud agents authenticate as a GitHub App integration that **cannot** `createRepository` (`Resource not accessible by integration` / secondary rate limit). Everything else (push, PR, CI) works once the empty repo exists.

## One-shot (GitHub UI or your laptop)

```bash
# On a machine authenticated as mshall (not the Cursor integration):
gh repo create mshall/kiorly-migration-hub \
  --private \
  --description "Kiorly Universal Migration Platform — independent shared service" \
  --disable-wiki \
  --disable-issues=false

# Then reply in the agent thread: "repo created" (or @ the agent).
# Agent will: git remote add origin && git push -u origin main && open CI.
```

## Bootstrap without waiting for agent VM clone

A Wave 0 source archive is attached next to this file:

- `_docs/migration-hub/kiorly-migration-hub-wave0.tar.gz` (local scaffold tip at archive time)

```bash
mkdir -p /tmp/mh && tar -xzf kiorly-migration-hub-wave0.tar.gz -C /tmp/mh
cd /tmp/mh
git init
git add -A && git commit -m "chore: import Wave 0 Migration Hub scaffold"
git branch -M main
git remote add origin git@github.com:mshall/kiorly-migration-hub.git
git push -u origin main
```

Canonical ownership: **ADR-211** (Clinic ADR-210 ownership superseded). Clinic Nest module remains a temporary façade.
