# tools/ts-api

Dev-only. Installs the TypeScript 6 JS compiler API next to the workspace tooling that still needs it, because `typescript@7` has no JS API.

- Install: `cd tools/ts-api && npm ci --ignore-scripts` (CI: `architecture.yml`, step "TypeScript 6 compiler API").
- Consumers: `platform/testkit/arch-fitness.ts` (rule D1, via `loadTs`), `platform/traceability/scan-inbound.mjs`.
- `loadTs` tries this directory first, then the product repos, and skips any `typescript` that lacks `ScriptTarget` (TypeScript 7).
- Remove this folder once the consumers use a TS 7 API (or tsgo) and rule D1 is ported.
