// Q-370 per-service env guard (offline, static, NAMES ONLY; never reads a rendered env file or a secret value).
//
// Contract for the future per-service env rendering (design: _docs/service-separation/Q370_PER_SERVICE_ENV_RENDERING_DESIGN_2026-12-28.md):
//   - every compose service belongs to one owner (manifest.serviceOwners);
//   - every env_file a service loads belongs to the SAME owner (manifest.envFiles[path].owner);
//   - a file's declared secret-bearing names (manifest.envFiles[path].secretNames) may only contain names whose
//     allowedIn list (manifest.secretNames[name].allowedIn) includes the service owner, or shared/allowlisted names.
// Today platform-marketplace and platform-provider load /opt/kx/env/platform.env (owner platform): both the file-level
// check and the name-level check fail until the build PR switches them to their own rendered files.
// This module is test support only; it changes no deploy or render behaviour.

// Same conservative secret-name test as scripts/separation/foreign-secret-audit.mjs (kiorly-clinic, AH-C2 A2).
const SECRET_NAME = /(PASSWORD|PASSWD|SECRET|TOKEN|PEPPER|PRIVATE_KEY|API_KEY|(^|_)KEY$|CREDENTIAL|DATABASE_URL|DB_URL|HMAC|SIGNING|ENCRYPTION)/i;
const NOT_SECRET_SUFFIX = /(_TTL|_SECONDS|_MS|_ENABLED|_MODE|_REQUIRED|_PATH|_FILE|_LENGTH|_HEADER|_NAME|_TAG|_HASH)$/i;
export const secretLike = (name) => SECRET_NAME.test(name) && !NOT_SECRET_SUFFIX.test(name);

const unquote = (s) => {
  const t = s.trim();
  return t.length >= 2 && ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) ? t.slice(1, -1) : t;
};
const stripComment = (s) => s.replace(/\s+#.*$/, '');

/**
 * Minimal reader for the compose subset this repository uses: for every service under `services:` it returns the
 * env_file entries as `{ service: [envFile, ...] }`. Supports `env_file: [/path, ...]` and the block list form
 * (`- /path`, `- path: /path` with nested `required:`). It does not merge overrides (the guard test asserts the
 * pilot/prod overrides add no env_file entries and runs the guard on the TEST override, whose only env_file is the
 * documented Q-794 platform-control-plane -> /opt/kx/env/platform.env pair, owner platform).
 */
export function parseComposeServiceEnvFiles(text) {
  const out = {};
  let inServices = false;
  let service = null;
  let inBlock = false;
  for (const raw of String(text).replace(/\r\n?/g, '\n').split('\n')) {
    if (/^\S/.test(raw)) {
      inServices = /^services:\s*(#.*)?$/.test(raw);
      service = null;
      inBlock = false;
      continue;
    }
    if (!inServices) continue;
    const svc = /^  ([A-Za-z0-9][A-Za-z0-9_-]*):/.exec(raw);
    if (svc) {
      service = svc[1];
      if (!(service in out)) out[service] = [];
      inBlock = false;
      continue;
    }
    if (!service) continue;
    const prop = /^    ([A-Za-z0-9_-]+):(.*)$/.exec(raw);
    if (prop) {
      inBlock = false;
      if (prop[1] !== 'env_file') continue;
      const val = stripComment(prop[2]).trim();
      if (val.startsWith('[')) {
        const inner = val.replace(/^\[/, '').replace(/\]\s*$/, '');
        for (const part of inner.split(',')) {
          const p = unquote(part.trim());
          if (p) out[service].push(p);
        }
      } else if (val === '') {
        inBlock = true;
      }
      continue;
    }
    if (!inBlock) continue;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (trimmed.startsWith('- ')) {
      const item = trimmed.slice(2).trim();
      const pm = /^path:\s*(.+)$/.exec(item);
      const p = unquote(stripComment(pm ? pm[1] : item));
      if (p && !p.startsWith('{')) out[service].push(p);
      continue;
    }
    if (/^(required|path):/.test(trimmed)) continue; // nested properties of the previous list item
    inBlock = false;
  }
  return out;
}

/**
 * Runs the guard on a compose text and an owner-map manifest. Returns `{ violations, serviceEnvFiles }`.
 * Violation codes: UNLISTED_SERVICE, UNLISTED_ENV_FILE, FOREIGN_ENV_FILE (an env file owned by another service that
 * does not list this service as a documented shared reader), UNKNOWN_FOREIGN_ENV_NAMES,
 * UNCLASSIFIED_SECRET_NAME, FOREIGN_SECRET_NAME.
 */
export function checkPerServiceEnv({ composeText, manifest }) {
  const serviceEnvFiles = parseComposeServiceEnvFiles(composeText);
  const violations = [];
  for (const [service, files] of Object.entries(serviceEnvFiles)) {
    const serviceOwner = manifest.serviceOwners?.[service];
    if (!serviceOwner) {
      violations.push({ code: 'UNLISTED_SERVICE', service, files: [...files] });
      continue;
    }
    for (const file of files) {
      const entry = manifest.envFiles?.[file];
      if (!entry) {
        violations.push({ code: 'UNLISTED_ENV_FILE', service, serviceOwner, file });
        continue;
      }
      const fileOwner = entry.owner;
      // A file owned by another service is still foreign; a documented shared reader (`readers` on the env-file entry) is allowed.
      // Q-1062 (H1 batch): platform-provider now reads its own provider-sites.env instead of the sites-owned sites.env, so no shipped
      // service relies on a shared reader any more.
      const sharedReader = Array.isArray(entry.readers) && entry.readers.includes(serviceOwner);
      const foreignFile = fileOwner !== serviceOwner && !sharedReader;
      if (foreignFile) violations.push({ code: 'FOREIGN_ENV_FILE', service, serviceOwner, file, fileOwner });
      const names = entry.secretNames;
      if (!Array.isArray(names)) {
        // Fail closed: a foreign env file whose name list is unknown cannot be cleared by this guard.
        if (foreignFile) violations.push({ code: 'UNKNOWN_FOREIGN_ENV_NAMES', service, serviceOwner, file, fileOwner });
        continue;
      }
      for (const name of names) {
        if (!secretLike(name)) continue;
        const ownerEntry = manifest.secretNames?.[name];
        if (!ownerEntry || !Array.isArray(ownerEntry.allowedIn)) {
          violations.push({ code: 'UNCLASSIFIED_SECRET_NAME', service, serviceOwner, file, fileOwner, name });
          continue;
        }
        if (!ownerEntry.allowedIn.includes(serviceOwner)) {
          violations.push({ code: 'FOREIGN_SECRET_NAME', service, serviceOwner, file, fileOwner, name, nameOwner: ownerEntry.owner });
        }
      }
    }
  }
  return { violations, serviceEnvFiles };
}

/** Human-readable, names-only rendering of violations (no values can appear: the input carries names only). */
export function formatViolations(violations) {
  return violations
    .map((v) => {
      switch (v.code) {
        case 'FOREIGN_ENV_FILE': return `FOREIGN_ENV_FILE ${v.service} (owner ${v.serviceOwner}) loads ${v.file} owned by ${v.fileOwner}`;
        case 'UNKNOWN_FOREIGN_ENV_NAMES': return `UNKNOWN_FOREIGN_ENV_NAMES ${v.service} loads ${v.file} owned by ${v.fileOwner} and no names list is declared`;
        case 'FOREIGN_SECRET_NAME': return `FOREIGN_SECRET_NAME ${v.service} (owner ${v.serviceOwner}) env ${v.file} contains ${v.name} owned by ${v.nameOwner}`;
        case 'UNCLASSIFIED_SECRET_NAME': return `UNCLASSIFIED_SECRET_NAME ${v.service} env ${v.file} contains ${v.name} which is missing from the owner map`;
        case 'UNLISTED_ENV_FILE': return `UNLISTED_ENV_FILE ${v.service} loads ${v.file} which is not in the owner map`;
        case 'UNLISTED_SERVICE': return `UNLISTED_SERVICE ${v.service} is not in the owner map`;
        default: return `${v.code} ${v.service} ${v.file ?? ''}`;
      }
    })
    .join('\n');
}
