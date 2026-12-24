# registry/ (Product Registration Manifests, PRM v1)

Data only. One folder per product: `registry/products/<id>/prm.json` plus the files it references (`events/*.schema.json`, `templates/*.json`, `ops/*.yml`).
`<id>` is the registry key, `kiorly-<slug>` (rules: `tools/prm/src/validate.mjs`; design: Clinic `_docs/architecture-hardening/designs/PRODUCT_ONBOARDING_MANIFEST_DESIGN_2026-12-23.md`; step-by-step: Clinic `_docs/architecture-hardening/AH-G1_NEW_PRODUCT_ONBOARDING_GUIDE_2026-12-24.md`).

## Adding a product (additive only)
1. Copy `tools/prm/fixtures/registry/products/kiorly-synth/` to `registry/products/<id>/` and edit it. Keep fixtures out of this folder.
2. `npm run prm:validate` (from the workspace root). It runs the same checks as CI.
3. Open a PR that ADDS files under exactly one new `registry/products/<id>/` and nothing else. The `prm-validate` workflow rejects edits to existing products, so a change to an existing product needs its own reviewed PR (CODEOWNERS applies to this folder).
4. Creating the GitHub repo, DNS, IdP clients and any deploy stay founder or owner gates; the manifest is a declaration, not an action.

## Rules
- No secrets, real data, account ids, IPs or addresses in a manifest (the validator rejects secret-shaped values).
- The folder holds no products yet. Existing products are backfilled by the M6 step (AH-G1 gap G-04), generated from compose, Caddy and tofu facts, not by hand.
- Status: BUILT (tooling), no product registered. Nothing here is DEPLOYED.
