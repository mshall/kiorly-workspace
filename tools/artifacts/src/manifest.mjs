// Generator and verifier for artifact-manifest.json. Pure functions, no network, no registry, no cloud.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateSchema } from "./schema-validate.mjs";

const here = dirname(fileURLToPath(import.meta.url));
export const SCHEMA = JSON.parse(readFileSync(join(here, "..", "schema", "artifact-manifest.schema.json"), "utf8"));
const DIGEST_REF = /^[^\s@]+@(sha256:[0-9a-f]{64})$/;

export const sha256File = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

/**
 * Build a manifest from a local build output description (JSON written by the build job):
 * { source:{repo, sha, lockfile|lockfileHash, libsLock?|libsLockHash?}, workflow:{name, runId, runAttempt?}, builtAt?,
 *   baseImages:[{reference}], images:[{name, reference, tag?, platform?, sbom:{reference,digest}, provenance:{...}}], bundles? }
 * `baseDir` resolves lockfile paths. A digest is taken from the reference when not given; mismatches fail verification later.
 */
export function generateManifest(desc, { baseDir = ".", now = () => new Date() } = {}) {
  const hashOf = (hashField, pathField) => desc.source?.[hashField] ?? (desc.source?.[pathField] ? sha256File(resolve(baseDir, desc.source[pathField])) : undefined);
  const digestOf = (ref) => DIGEST_REF.exec(ref ?? "")?.[1];
  const source = { repo: desc.source?.repo, sha: desc.source?.sha, lockfileHash: hashOf("lockfileHash", "lockfile") };
  const libs = hashOf("libsLockHash", "libsLock");
  if (libs) source.libsLockHash = libs;
  return {
    schema: "artifact-manifest/1",
    source,
    build: {
      time: desc.builtAt ?? now().toISOString().replace(/\.\d{3}Z$/, "Z"),
      workflow: { name: desc.workflow?.name, runId: String(desc.workflow?.runId ?? ""), ...(desc.workflow?.runAttempt ? { runAttempt: desc.workflow.runAttempt } : {}) },
    },
    baseImages: (desc.baseImages ?? []).map((b) => ({ reference: b.reference, digest: b.digest ?? digestOf(b.reference) })),
    images: (desc.images ?? []).map((i) => ({
      name: i.name, reference: i.reference, digest: i.digest ?? digestOf(i.reference),
      ...(i.tag ? { tag: i.tag } : {}), ...(i.platform ? { platform: i.platform } : {}),
      sbom: i.sbom, provenance: i.provenance,
    })),
    ...(desc.bundles?.length ? { bundles: desc.bundles } : {}),
  };
}

/** Verify a manifest. Returns [{rule, path, message}]. `deployRefs` = references a deploy intends to use. */
export function verifyManifest(manifest, { deployRefs } = {}) {
  const errs = validateSchema(SCHEMA, manifest).map((e) => ({ rule: "schema", ...e }));
  const checkRef = (ref, digest, path) => {
    const m = DIGEST_REF.exec(ref ?? "");
    if (!m) errs.push({ rule: "mutable-reference", path, message: `"${ref}" is not repo@sha256:<64 hex> (mutable tag or no digest)` });
    else if (digest && m[1] !== digest) errs.push({ rule: "digest-mismatch", path, message: `reference digest ${m[1]} differs from digest field ${digest}` });
  };
  (manifest?.baseImages ?? []).forEach((b, i) => checkRef(b?.reference, b?.digest, `$.baseImages[${i}]`));
  (manifest?.images ?? []).forEach((img, i) => checkRef(img?.reference, img?.digest, `$.images[${i}]`));
  if (deployRefs) {
    const allowed = new Set((manifest?.images ?? []).map((i) => i?.reference));
    deployRefs.forEach((r, i) => {
      if (!DIGEST_REF.test(r)) errs.push({ rule: "mutable-reference", path: `deployRefs[${i}]`, message: `deploy reference "${r}" is a mutable tag or has no digest` });
      else if (!allowed.has(r)) errs.push({ rule: "unknown-reference", path: `deployRefs[${i}]`, message: `"${r}" is not an image in this manifest` });
    });
  }
  return errs;
}
