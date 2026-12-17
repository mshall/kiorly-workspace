# kfb-guides

Shared spec and tooling for the Kiorly for Business visual guides programme (KFB_VISUAL_GUIDES). Specification: `_docs/kfb-guides/SPEC.md` (read first), delivery contract `_docs/kfb-guides/DELIVERY.md`, editorial rules `_docs/kfb-guides/EDITORIAL.md`, acceptance `_docs/kfb-guides/ACCEPTANCE.md`, alignment with the internal Help Center `_docs/kfb-guides/ALIGNMENT.md`.

| Path | What |
|---|---|
| `schema/` | JSON Schemas: matrix row, guide article, screenshot manifest, product inventory, coverage report, shared definitions |
| `src/` | validator (`cli.mjs`), JSON Schema subset engine, bundle loader, coverage report |
| `delivery/` | TypeScript types, predicate language, reference authorization filter with tests |
| `capture/` | Playwright harness, fixtures, privacy scan, drift, commands, native runner skeleton, demo page |
| `glossary/` | four-language glossary and search aliases |
| `acceptance/` | gates G01 to G24 and runner |
| `examples/demo-bundle/` | a valid fictional bundle |
| `products.json` | products and the surfaces they ship |

Commands: `npm test`, `node src/cli.mjs bundle <dir>`, `node acceptance/run.mjs --bundle <dir> --out <dir> [--strict]`, `node capture/src/cli.mjs <command>`. Node 24 or later (type stripping), no runtime dependencies; capture needs `@playwright/test`.
