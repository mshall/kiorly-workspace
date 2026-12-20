# dup-watch baseline summary (counts only)

Measured 20 Dec 2026 by `scripts/dup-watch.mjs scan` over the `origin/main` snapshots of 19 Kiorly repos available locally (read-only `git archive`, no fetch, so a snapshot may lag the remote by a few commits). Detail with paths is kept privately and is not committed. Unit: redundant lines = duplicated significant lines (comments, blanks and imports excluded) minus the largest copy, that is what a single shared copy would remove.

| Class | Clone families | Redundant lines | Repos involved |
|---|---|---|---|
| Backend (incl. scripts and test helpers) | 256 | 15,527 | 10 |
| UI | 151 | 18,149 | 8 |
| CI and workflow snippets | 6 | 1,741 | 9 |
| Prisma | 1 | 301 | 2 |

Other measurements: 333 of 414 families span more than one repo; 1,392 export names appear in more than one file (480 with an identical body); 786 near-duplicate function groups; 83 Prisma model names appear in more than one schema (19 with an identical field set); 4,139 repeated CSS custom-property pairs; generated files are counted separately (21 redundant lines).

Limits: line-window clones are exact after whitespace and comment normalization; near-duplicate functions use an identifier and literal normalized hash; Prisma model comparison uses field name and type sets; vendor, originals, migrations, build output and lockfiles are excluded; files over 400 KB are skipped (Prisma schemas up to 6 MB are read).

The recurring watcher compares each day with the private full baseline and reports new or removed duplicates; this file is refreshed only when the counts drop.
