// Validator for platform/registry/private-evidence.json: internal documents held outside the repository. Only id, former path and sha256 are recorded.
// A reference to a public file must still exist; a private reference must carry a well-formed sha256 and location "private-findings".
import { existsSync } from "node:fs";
import { join } from "node:path";

export function validatePrivateEvidence(manifest, root) {
  const errors = [];
  const ids = new Set();
  const paths = new Set();
  if (!manifest || manifest.schema !== 1 || !Array.isArray(manifest.entries)) return ["manifest must be {schema:1, entries:[]}"];
  for (const e of manifest.entries) {
    const tag = `${e?.id ?? "?"}`;
    if (!/^PE-\d{2,}$/.test(e?.id ?? "")) errors.push(`${tag}: malformed id`);
    if (ids.has(e?.id)) errors.push(`${tag}: duplicate id`);
    ids.add(e?.id);
    if (e?.location !== "private-findings") errors.push(`${tag}: location must be "private-findings"`);
    if (!/^[0-9a-f]{64}$/.test(e?.sha256 ?? "")) errors.push(`${tag}: sha256 must be 64 lowercase hex characters`);
    if (typeof e?.path !== "string" || !/^_docs\/[\w./-]+$/.test(e.path) || e.path.includes("..")) errors.push(`${tag}: path must be a repository-relative _docs path`);
    else {
      if (paths.has(e.path)) errors.push(`${tag}: duplicate path`);
      paths.add(e.path);
      if (root && existsSync(join(root, e.path))) errors.push(`${tag}: ${e.path} exists in the tree; a private reference must not shadow a public file`);
    }
  }
  return errors;
}

// Every full _docs/... path named in the given text must exist in the tree, or be a private-evidence entry.
export function unresolvedDocReferences(text, manifest, root) {
  const priv = new Set(manifest.entries.map((e) => e.path));
  const out = [];
  for (const m of text.matchAll(/_docs\/[\w./-]+\.(?:md|json|yaml)/g)) if (!priv.has(m[0]) && !existsSync(join(root, m[0]))) out.push(m[0]);
  return [...new Set(out)];
}
