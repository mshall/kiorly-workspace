// Canonical (current) repository directory names for the compatibility gate, with the retired names as a read-only fallback for checkouts
// made before the rename. The gate resolves a repository through here so a rename can never make it silently find nothing: callers that need
// a repository must treat `null` as a failure (see test/contracts-compat.test.ts), never as "skip".
import { existsSync } from "node:fs";
import { join } from "node:path";

/** key -> [canonical directory, ...legacy directories]. Legacy names are accepted only so older local checkouts keep working. */
export const REPOS = {
  contracts: ["kiorly-contracts", "kiorex-contracts"],
  patientIdentity: ["kiorly-patient-identity", "kiorex-patient-identity"],
  erxCore: ["kiorly-erx-core", "kiorex-erx-core"],
  payContract: ["kiorly-pay-contract", "kiorex-pay-contract"],
  marketplace: ["kiorly-marketplace", "kiorex-platform"],
  account: ["kiorly-account", "kiorex-account"],
  businessMobile: ["kiorly-business-mobile", "kiorly"],
  clinic: ["kiorly-clinic", "clinics-management", "kiorly-clinics-management"],
  pharmacy: ["kiorly-pharmacy"],
  lab: ["kiorly-lab"],
  radiology: ["kiorly-radiology"],
  dental: ["kiorly-dental"],
};

/** First existing checkout for `key` under `root` ({ name, dir }), or null. A checkout is a directory containing package.json or .git. */
export function findRepo(root, key) {
  for (const name of REPOS[key] ?? []) {
    const dir = join(root, name);
    if (existsSync(join(dir, "package.json")) || existsSync(join(dir, ".git"))) return { name, dir };
  }
  return null;
}
