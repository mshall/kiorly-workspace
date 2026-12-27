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

## Pair exemptions (optional, off by default)
Some duplication is intended: a TypeScript source and its JavaScript mirror that a parity test keeps in step, or two unrelated types that happen to have the same field list. The whole-file allowlist is too coarse for these (it hides every other duplicate in that file and counts against `allowlistMax`). A baseline can instead carry pair-level exemptions. A baseline without the keys below behaves exactly as before.

```json
{
  "version": 1,
  "caps": { "...": "unchanged" },
  "allowlist": [],
  "allowlistMax": 0,
  "exemptions": [
    { "a": "src/render/table.ts", "b": "web/render/table.mjs", "kind": "ts-js-mirror",
      "reason": "browser build mirrors the typed source", "parityTest": "test/render-parity.test.mjs" },
    { "a": "src/models/order-options.ts", "b": "src/models/report-options.ts", "kind": "type-shape",
      "reason": "unrelated option types with the same field list" }
  ],
  "exemptionsMax": 2
}
```

- `a` and `b` are repo-relative file paths (or `name:path` when several roots are scanned). An exemption covers that one pair. A group of duplicates disappears from the metrics only when every pair of files in it is exempt; a different pair that involves the same file is still counted.
- `kind: "ts-js-mirror"` applies to clone families, same-name exports and near-duplicate functions. It requires `parityTest`: a repo-relative path of an existing file that references both `a` and `b` (an import specifier resolved against the test folder, or the repo-relative path as a string). The check fails if it is missing, absent, outside the repo or names only one side.
- `kind: "type-shape"` applies to the near-duplicate-function metric only and requires that every declaration in the pair is type-only (`interface` or `type`). `parityTest` is optional; if given it must exist.
- Both kinds need a non-empty `reason`. Reasons and pairs are printed in the check output and CI log, so keep them generic when the log is public.
- Shrink-only: an exemption whose pair no longer duplicates is reported as stale and fails the check, so the list can only shrink. A duplicate pair entry also fails. The optional `exemptionsMax` is a ceiling on the list length that may only go down. Exemptions are not counted against `allowlistMax`, and `--update-caps` keeps them unchanged.
- The report (console, `dup-watch.json` under `exemptions`, `dup-watch.md`) lists every exemption with kind, reason, parity test and status (`active`, `stale`, `invalid`).
- An invalid exemption never hides anything: it fails the check and the pair stays counted.

## Excluding type-only declarations (optional, off by default)
`--exclude-type-only` (CLI flag) or `"excludeTypeOnly": true` (baseline) leaves type aliases and interfaces out of the near-duplicate-function metric. They are still counted by the same-name exports metric. In the composite action set the input `exclude-type-only: "true"`. Lower the caps with `--update-caps` after turning it on (the setting is written to the baseline). A `type-shape` exemption becomes stale once type-only declarations are excluded and must then be removed.

Tests: `node --test scripts/dup-watch.test.mjs` (offline, no dependencies).

## Cross-repo scan (platform watcher)
`node scripts/dup-watch.mjs scan --root name=path ... --out <dir> [--baseline-full <file>] [--write-baseline-full <file>]` scans several checkouts (cross-repo and intra-repo). The full baseline names paths, so it stays in `_private-findings/dup-watch/` and is never committed; a public repo only carries the counts file.
