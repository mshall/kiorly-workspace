// Regenerates examples/demo-bundle from the test fixtures: node examples/build-demo-bundle.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inventory, matrix, guide, manifest, GUIDE } from "../test/fixtures.mjs";
const root = join(dirname(fileURLToPath(import.meta.url)), "demo-bundle");
mkdirSync(join(root, "guides"), { recursive: true }); mkdirSync(join(root, "screenshots"), { recursive: true });
const w = (p, o) => writeFileSync(join(root, p), JSON.stringify(o, null, 2) + "\n");
w("inventory.json", inventory()); w("matrix.json", matrix()); w("screenshots/manifest.json", manifest());
for (const l of ["en", "ar"]) w(`guides/${GUIDE}.${l}.json`, guide(l));
