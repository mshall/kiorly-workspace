# prm-validate (PRM v1 checker)

Design: Clinic `_docs/architecture-hardening/designs/PRODUCT_ONBOARDING_MANIFEST_DESIGN_2026-12-23.md` sections 4, 5 and 9.
Zero dependencies (Node 20+). The rules are hand-coded in `src/validate.mjs`; there is no JSON Schema runtime yet.

```
node tools/prm/bin/prm-validate.mjs --registry registry [--changed name-status.txt | --base origin/main]
npm test --prefix tools/prm        # or: node --test tools/prm/test/*.test.mjs
```
Checks: manifest rules (id prefix, flags default off, db/route/port/comms/auth shape, referenced files exist, no secret-shaped values, naming gate, status gating of consumers), registry-wide uniqueness, and the additive-only gate (PR diff may only ADD files under `registry/products/<one new id>/`).
Not included yet: generator determinism, compose/caddy/tofu dry runs, KVF conformance suite (they need the generators and the framework package, migrations M1 to M3).
Fixtures: `fixtures/registry/products/kiorly-synth` is a disposable synthetic product, no real product, no real data.
