# prm-validate (PRM v1 checker)

Design: Clinic `_docs/architecture-hardening/designs/PRODUCT_ONBOARDING_MANIFEST_DESIGN_2026-12-23.md` sections 4, 5 and 9.
Zero dependencies (Node 20+). The rules are hand-coded in `src/validate.mjs`; there is no JSON Schema runtime yet.

```
node tools/prm/bin/prm-validate.mjs --registry registry [--changed name-status.txt | --base origin/main]
npm test --prefix tools/prm        # or: node --test tools/prm/test/*.test.mjs
```
From the workspace root: `npm run prm:validate` (registry in `registry/`; add `-- --base origin/main` for the PR diff gate) and `npm run prm:test`. No `npm install` is needed for these scripts.
Exit codes: 0 OK, 1 rule failures, 2 usage or environment problem (no products found unless `--allow-empty`, git diff unreadable).
Where things live: validator `tools/prm/src/validate.mjs`, CLI `tools/prm/bin/prm-validate.mjs`, disposable fixture `tools/prm/fixtures/`, per-product manifests `registry/products/<id>/prm.json` (the folder is created by the registry-home PR, AH-G1 G-03), repo skeleton `_templates/kiorly-repo-template/`. Use `git -C <checkout> fetch origin` and a worktree under `_worktrees/kiorly-workspace/<agent>-<task>` instead of the main checkout.
Checks: manifest rules (id prefix, flags default off, db/route/port/comms/auth shape, referenced files (events, templates, `ops/*.yml`) exist, no secret-shaped values, naming gate, status gating of consumers), registry-wide uniqueness, and the additive-only gate (PR diff may only ADD files under `registry/products/<one new id>/`, and that folder must not exist at the base).
Optional `ports` (PRM v1.1, additive minor, schema id stays `prm/1`): `ports.pay` = Pay handles the product's caller may use (`payOrder`, `payReads`); `ports.messaging` = comms template paths that must also be in `comms.templates`. Absent = unchanged behaviour. The generator that turns it into port-grant rows is `tools/product-port-grants.mjs` in backend-components (AH-G1 G-11).
Optional `deploy.stateless` (PRM v1.2, additive minor, schema id stays `prm/1`): `true` makes `deploy.db` optional for a product with no database of its own (checked as before when present). Absent or `false` = unchanged, `deploy.db` stays required. A product without a database still claims its `deploy.port`, `serviceId` and route like any other.
Not included yet: generator determinism, compose/caddy/tofu dry runs, KVF conformance suite (they need the generators and the framework package, migrations M1 to M3).
Fixtures: `fixtures/registry/products/kiorly-synth` is a disposable synthetic product, no real product, no real data.
