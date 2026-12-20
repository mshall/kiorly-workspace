# Approved breaking changes

The contract compatibility gate (`platform/test/contracts-compat.test.ts`) compares `kiorex-contracts` at HEAD with the previous release tag and fails on any break.
A deliberate major break passes only through an explicit, reviewed record here — never by weakening the gate or by aliases.

A record is `contracts-<package version>.json` (e.g. `contracts-2.0.0.json`) and must contain:
- `package`, `version`, `from` (the previous-release tag the gate compares against, e.g. `v1.24.0`), `approvedBy`, `reason`, `sources`;
- `renames`: the old → new mapping (from the library CHANGELOG for that major version);
- `breaks.openapi` / `breaks.events`: the exact gate messages approved for this version pair.

The gate accepts only exact entries from the record for the current package version and the same `from` tag; any other break fails, and a record entry that no longer occurs fails as stale.
After a major line lands, the next comparison baseline is the new major tag (the record covers the one-time break from the previous line only).
