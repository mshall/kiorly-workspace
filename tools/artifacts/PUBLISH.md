# Publish and verify a public library as a release asset (AH-D3, ADR-214 option b)

First implementation slice of the PROPOSED decision `_docs/architecture-hardening/AH-D3_ARTIFACT_REGISTRY_DECISION_2026-12-24.md` (Clinic repo), phases P2 and P3 for **public (P3) libraries**. Zero spend: GitHub Free, public repo, anonymous download, no registry. Evidence: FIXTURE_TESTED (unit and CLI tests, dry-run only). No release was created anywhere by this work.

## What it does
| Step | Command | Network | Result |
|---|---|---|---|
| 1 plan (dry-run, default) | `node tools/artifacts/bin/artifact-publish.mjs plan --tarball x.tgz --repo owner/name --name pkg --version 1.2.3 --sha <40hex> --out dir` | none | writes the tarball copy, `<file>.sha256`, `SHA256SUMS.txt`, `release-plan.json` (tag, digests, the exact `gh release create` command, the consumer pin) |
| 2 verify the release dir | `... verify-assets dir` | none | fails on tamper, extra asset, missing sums, sidecar that disagrees |
| 3 verify consumer pins | `... verify-pins libs.lock.json [--dir dir]` | none | fails on missing digest, mutable URL (`latest`, branch), wrong tag, non-commit source, private package name, digest mismatch against downloaded files |
| 4 execute | add `--execute` to step 1 | `gh` only | refused outside GitHub Actions (override `KIORLY_PUBLISH_ALLOW_LOCAL=1` is for the owner, not agents); refuses when a release or tag exists; one `gh release create`, never retried |

Plan refuses: existing tag (`--existing-tags file`), tag not `v<version>` or `<package>-v<version>`, non-SemVer, non-gzip, `--expect <sha256>` mismatch (reproducibility proof, D-F section 4), and any `erx-core` name (P1 private, never a public asset).

## Consumer pin (additive section of `libs.lock.json`, shape from ADR-214 section 5.1)
`"artifacts": { "<name>": { "version": "2.0.1", "url": "https://github.com/<owner>/<repo>/releases/download/<tag>/<file>.tgz", "sha256": "<64 hex>", "source": "<40-char commit>" } }`. `release-plan.json` `.pin` is exactly that entry. The fetch tool (backend-components `tools/`, ADR phase P3) is NOT part of this slice; `verify-pins --dir` is the verification core it will reuse.

## Workflow template
`tools/artifacts/templates/library-release.yml`: copy to the library repo as `.github/workflows/release.yml`. Candidate first library: `kiorly-ui-components` (already writes `SHA256SUMS.txt`). Not installed anywhere yet; adoption is a small PR in that repo (owner action). Properties (asserted by a test): `workflow_dispatch` with `dry_run` default `true`; plan job has `contents: read` only; the `publish` job runs only when `dry_run == false` and on `refs/heads/main`, needs the `release` Environment (reviewer gate, owner creates it), is the only job with `contents: write`, attests provenance (free on public repos), re-checks the digest with `--expect`; the workspace tool is fetched at a pinned commit (`WORKSPACE_SHA`), no `@main`, no secrets, `npm ci` only.

## Rollback
Nothing is published by default. A bad release is deprecated by a release edit and a new version; never deleted or re-pushed (policy section 9). Consumers re-pin the previous version and sha256.

## Open items (UNVERIFIED)
- Tag rulesets and "immutable releases" on this plan: owner or founder setting.
- First real run of the template in a library repo, and `gh attestation verify` of its output.
- Fork-PR anonymous asset fetch (documented GitHub behaviour, not exercised).
