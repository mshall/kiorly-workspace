# tools/artifacts (AH-V4 / AH-D3): immutable artifact manifest

Builds and verifies `artifact-manifest.json`: one record per build that ties source sha, lockfile hash, base image digests, built image digests (`repo@sha256:...`), SBOM and provenance references, build time and the producing workflow run id. No network, no registry calls, no cloud, no cost. Zero dependencies (Node 20+).

```
node tools/artifacts/bin/artifact-manifest.mjs generate build-output.json --out artifact-manifest.json
node tools/artifacts/bin/artifact-manifest.mjs verify artifact-manifest.json [--deploy-refs refs.txt]
node --test tools/artifacts/test/*.test.mjs
```
- Contract: `schema/artifact-manifest.schema.json` (`artifact-manifest/1`); `src/schema-validate.mjs` runs the schema subset it uses.
- `generate` takes a local build output description (see `fixtures/build-output.json`), hashes the lockfile itself, derives digests from the references, and refuses to write a manifest that fails verification.
- `verify` fails when: a required digest, SBOM, provenance, lockfile hash or run id is missing; any image or base reference is not `repo@sha256:<64 hex>` (mutable tag); a reference digest differs from the digest field; with `--deploy-refs`, a reference to deploy is a mutable tag or is not an image in the manifest. `tag` is informational only.
- Fixtures are synthetic (`*.invalid` hosts, fake digests). The `.sbom`/`.provenance` entries are references to attestations (for example buildx `sbom: true`, `provenance: mode=min`); this tool does not fetch or check them.

## How a deploy would consume it later (not wired, no deploy script changed)
1. Build job (once per sha): build and push the image, read the pushed digest, write the build output description, run `generate`, upload the manifest (job artifact within the run, later an S3 `releases/<sha>/` object).
2. Release job: download the manifest for the sha, run `verify` (fail closed), then pass `images[].reference` to the release script instead of `<sha8>` tags. This needs an additive `digests` input in `kx-test-release.yml` (owned elsewhere, see AH-V4 action 4); `tags` keeps working during migration.
3. Promotion to another environment reuses the same manifest and digest; retagging is metadata only, no rebuild.
4. Rollback = deploy the previous manifest's references.

## Release-asset publish and verify (AH-D3)
See `PUBLISH.md`: `bin/artifact-publish.mjs` (dry-run by default) and `templates/library-release.yml`.
