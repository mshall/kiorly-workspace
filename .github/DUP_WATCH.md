# dup-watch (duplicate-code gate)

Founder rule (20 Dec 2026): anything used in more than one place is written once in `kiorly-ui-components` (UI) or `kiorly-backend-components` (backend); contracts stay in `kiorly-contracts`. No copies, and no generated copies as a target state. `scripts/dup-watch.mjs` measures how far a tree is from that, offline and deterministically (no network, no secrets, no dependencies).

## What it detects
Clone families (windows of 10 significant lines, comments, blanks and imports ignored; exact and normalized copies are flagged inside families), same-name exports (identical vs diverged), near-duplicate functions (identifier and literal normalized), Prisma models with the same name or field set, repeated CSS custom properties, duplicated CI/workflow snippets, duplicated test helpers (family tag `test-helper`). Generated files are counted in a separate bucket and never ranked.

## Using it from a repo
1. Create the baseline once (counts only, no paths of other repos, no hashes): `node <path>/scripts/dup-watch.mjs check --name <repo> --update-caps` and commit `.dup-watch.baseline.json`.
2. Add the step (pin by commit SHA, as for the other CI library actions):

```yaml
      - uses: actions/checkout@v7
      - uses: mshall/kiorly-workspace/.github/actions/dup-watch@<sha>
        with:
          name: <repo>
          # optional: shared libraries checked out beside the repo; code copied from them counts as duplicated
          # reference: |
          #   ui=../kiorly-ui-components
```

The check exits non-zero only when a class of redundant lines rises more than `threshold` (default 40) above its cap, or a count metric rises more than `count-threshold` (default 2), or the allowlist grew or holds an entry that matches no file.

## Ratchet rules
- Caps only go down: `--update-caps` refuses to raise a cap unless `--allow-raise` is passed with a reviewed reason.
- The allowlist (`{path, reason}` entries) must shrink: `allowlistMax` can only go down, and an entry that matches no file fails the check.
- Fix a duplicate by moving the code to the owner repo and importing it, not by raising a cap.

## Cross-repo scan (platform watcher)
`node scripts/dup-watch.mjs scan --root name=path ... --out <dir> [--baseline-full <file>] [--write-baseline-full <file>]` scans several checkouts (cross-repo and intra-repo). The full baseline names paths, so it stays in `_private-findings/dup-watch/` and is never committed; a public repo only carries the counts file.
