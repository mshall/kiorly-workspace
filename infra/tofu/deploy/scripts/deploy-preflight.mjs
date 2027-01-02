#!/usr/bin/env node
// Deploy preflight for pinned images (Q-614, D-AG). Refuses to release a tagged bundle when any image the target release.env pins cannot be pulled from its build repository,
// BEFORE deploy.sh uploads it or promotes releases/previous to releases/current. The motivating incident (Q-448 F5): PLATFORM_SITES_TAG=3cb372dc-sites was still pinned in
// the host release.env after its build tag had expired from kx-test/platform (newest-15 retention); only the protected copy in kx-test/release remained, and the host
// `docker compose pull` failed. This preflight fails early and names the protected-copy restore: `ecr-protect.sh restore --manifest <release manifest>`.
//
// Read-only: it never writes a registry, an object or a tag. For the AWS provider it asks ECR describe-images (the release role already has ecr:DescribeImages) and reads
// at most the two release manifests from the deploy bucket; for another provider it uses the registry-neutral OCI probe (`docker buildx imagetools inspect`, as ecr-protect.sh).
// A tag that resolves to another digest than the release manifest recorded is refused too (the tag moved: a rollback would pull a different image than the release recorded).
// `KX_OFFLINE=1` skips the call in deploy.sh (no cloud contact; existing dry-run guards stay offline).
//
// Exit codes: 0 every pinned image resolves and matches the manifest, 67 refused (missing/moved/unverifiable or failure), 64 usage.
import { readFileSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { pinnedRefs, parseEnv, validateManifest } from './release-manifest.mjs';

export const EXIT_REFUSED = 67;
export const EXIT_USAGE = 64;
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const here = dirname(fileURLToPath(import.meta.url));

const firstLine = (s, max = 300) => String(s ?? '').split('\n').map((x) => x.trim()).find(Boolean)?.slice(0, max) ?? '';

// ECR describe-images result: only a sha256 digest is "present"; ImageNotFoundException is "missing"; everything else is an error (fail closed).
export function classifyAwsProbe({ ok, stdout = '', stderr = '' }) {
  const digest = String(stdout).trim();
  if (ok && DIGEST.test(digest)) return { state: 'present', digest };
  if (/ImageNotFoundException/.test(`${stderr}\n${stdout}`)) return { state: 'missing', detail: firstLine(stderr) || firstLine(stdout) };
  return { state: 'error', detail: firstLine(stderr) || (ok ? `unexpected digest output: ${firstLine(stdout)}` : 'aws ecr describe-images failed') };
}

// Registry-neutral OCI probe (docker buildx imagetools inspect, the same call ecr-protect.sh uses). Manifest-not-found is "missing"; auth/other errors are errors.
export function classifyBuildxProbe({ ok, stdout = '', stderr = '' }) {
  const digest = String(stdout).trim();
  if (ok && DIGEST.test(digest)) return { state: 'present', digest };
  if (/not found|MANIFEST_UNKNOWN|NAME_UNKNOWN|ImageNotFound|no such manifest/i.test(`${stderr}\n${stdout}`)) return { state: 'missing', detail: firstLine(stderr) || firstLine(stdout) };
  return { state: 'error', detail: firstLine(stderr) || (ok ? `unexpected digest output: ${firstLine(stdout)}` : 'registry probe failed') };
}

// Release manifests to read, in priority order: the manifest the target release itself wrote (rollback: the previous release; normal: the running release), then latest.json.
export function manifestKeysFor({ env, rollback = false, previousId = '', currentId = '' }) {
  if (!env) return [];
  const keys = [];
  const id = rollback ? previousId : currentId;
  if (id && id !== 'latest') keys.push(`releases/manifests/${env}/${id}.json`);
  keys.push(`releases/manifests/${env}/latest.json`);
  return keys;
}

export function manifestEntryFor(ref, candidates = []) {
  for (const c of candidates) {
    // Q-1117 M1 / Q-1118 M3: a candidate manifest is consulted ONLY for digest pins; a moved legacy build-tag pin must still be refused.
    if (c?.candidate && ref.kind !== 'digest') continue;
    const e = c?.manifest?.services?.[ref.service];
    if (!e) continue;
    // Q-1098: a protected pin is matched by manifest.protectedRef; a legacy build-tag pin by sourceRef.
    if (ref.kind === 'digest' ? e.protectedRef === ref.sourceRef : e.sourceRef === ref.sourceRef) return { key: c.key, entry: e };
  }
  return null;
}

// Pure report builder: refs (pinnedRefs), per-service probes ({state:'present'|'missing'|'error'}), readable manifest candidates, and the keys checked.
export function buildPreflightResult({ refs, probes, candidates = [], checkedKeys = [], bucket = '', env = '', rollback = false, provider = 'aws' }) {
  const uri = (key) => (provider === 'aws' && bucket ? `s3://${bucket}/${key}` : key);
  const failures = [];
  const restoreKeys = [];
  for (const ref of refs) {
    const probe = probes?.[ref.service] ?? { state: 'error', detail: 'no probe result' };
    const digestPin = ref.kind === 'digest';
    if (probe.state === 'present') {
      const found = manifestEntryFor(ref, candidates);
      if (digestPin && (!found || found.entry.digest !== ref.digest || probe.digest !== ref.digest)) {
        // a protected pin must resolve to its recorded digest and match the manifest protectedRef; never tolerated like a fresh build tag
        if (!found) failures.push({ kind: 'unrecorded', ref, probe, manifest: null });
        else failures.push({ kind: 'moved', ref, probe, manifest: found });
        continue; // a build-repository restore does not help a protected copy; no restoreKeys for digest pins
      }
      if (found && found.entry.digest !== probe.digest) {
        failures.push({ kind: 'moved', ref, probe, manifest: found });
        if (!restoreKeys.includes(found.key)) restoreKeys.push(found.key);
      }
      continue;
    }
    if (probe.state === 'missing') {
      const found = manifestEntryFor(ref, candidates);
      failures.push({ kind: 'missing', ref, probe, manifest: found });
      if (found && !digestPin && !restoreKeys.includes(found.key)) restoreKeys.push(found.key); // a build-tag restore does not help a digest pin, and no s3 cp of a local candidate path
      continue;
    }
    failures.push({ kind: 'error', ref, probe });
  }
  if (!failures.length) {
    const text = refs.length
      ? `preflight ok: ${refs.length} pinned image(s) resolve (${refs.map((r) => r.service).join(', ')})`
      : 'preflight ok: no pinned images in release.env';
    return { ok: true, exitCode: 0, text, failures };
  }
  const lines = [`PREFLIGHT REFUSED: ${failures.length} of ${refs.length} pinned image(s) are not releasable; nothing was uploaded or promoted.`];
  let unmatchedMissing = false;
  let probeError = false;
  const checked = checkedKeys.length ? checkedKeys.join(', ') : 'no manifest candidate';
  for (const f of failures) {
    const { ref, probe, manifest } = f;
    if (f.kind === 'unrecorded') {
      lines.push(`  FAIL ${ref.service}: protected pin ${ref.sourceRef} resolves in the release repository but no release manifest records its protectedRef (checked: ${checked}). Supply the candidate manifest (--candidate-manifest) or restore the release manifest before releasing.`);
      continue;
    }
    if (f.kind === 'missing') {
      lines.push(ref.kind === 'digest'
        ? `  FAIL ${ref.service}: protected pin ${ref.sourceRef} is MISSING from the release repository (ImageNotFoundException). The pinned digest cannot be pulled; restore the protected copy or re-release with protect on.`
        : `  FAIL ${ref.service}: ${ref.sourceRef} is MISSING from its build repository (ImageNotFoundException). A host pull would fail.`);
      if (manifest) {
        lines.push(`       manifest: ${uri(manifest.key)} records digest ${manifest.entry.digest} and protectedRef ${manifest.entry.protectedRef ?? '(unrecorded)'}`);
      } else if (provider === 'aws') {
        lines.push(`       no release manifest records this source reference (checked: ${checked}): the tag was never protected, or the push failed. Rebuild and push the tag, or release a tag that exists.`);
        unmatchedMissing = true;
      } else {
        lines.push(`       manifest lookup is not available for provider ${provider}: verify the protected copy in the release repository, restore it, or rebuild and push the tag.`);
        unmatchedMissing = true;
      }
    } else if (f.kind === 'moved') {
      lines.push(ref.kind === 'digest'
        ? `  FAIL ${ref.service}: protected pin ${ref.sourceRef} does not match the release manifest ${uri(manifest.key)} (recorded digest ${manifest.entry.digest}, protectedRef ${manifest.entry.protectedRef ?? '(unrecorded)'}; probed ${probe.digest}). The protected copy moved or disagrees; re-release with protect on.`
        : `  FAIL ${ref.service}: ${ref.sourceRef} resolves to ${probe.digest} but the release manifest ${uri(manifest.key)} records ${manifest.entry.digest} (the tag moved). A rollback would pull a different image than the release recorded.`);
    } else {
      probeError = true;
      lines.push(`  FAIL ${ref.service}: ${ref.sourceRef} could not be verified (fail closed): ${probe.detail}`);
    }
  }
  if (restoreKeys.length) {
    lines.push('', 'Restore the build reference from the protected copy, then re-run this command:');
    for (const key of restoreKeys) {
      lines.push(`  aws s3 cp ${uri(key)} /tmp/kx-release-manifest.json`);
      lines.push('  infra/tofu/deploy/scripts/ecr-protect.sh restore --manifest /tmp/kx-release-manifest.json');
    }
    lines.push('(ecr-protect.sh needs docker buildx and a registry login; see infra/tofu/docs/IMAGE_RETENTION_ROLLBACK.md)');
    lines.push(rollback ? `Then re-run: infra/tofu/deploy/scripts/deploy.sh ${env} --rollback` : 'Then re-run the deploy command.');
  }
  if (unmatchedMissing) {
    lines.push('', 'If the image was protected by an earlier release, restore it from the protected copy with:');
    lines.push('  infra/tofu/deploy/scripts/ecr-protect.sh restore --manifest <release-manifest.json>');
  }
  if (probeError) {
    lines.push('', 'The registry probe failed; fix the credentials/permissions or the registry endpoint and re-run. No release was uploaded or promoted.');
  }
  return { ok: false, exitCode: EXIT_REFUSED, text: lines.join('\n'), failures };
}

function defaultExec(cmd, args) {
  try {
    return { ok: true, stdout: execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000 }), stderr: '' };
  } catch (e) {
    const err = e && typeof e === 'object' ? e : {};
    const stderr = err.code === 'ENOENT' ? `${cmd}: command not found` : String(err.stderr ?? err.message ?? '');
    return { ok: false, stdout: String(err.stdout ?? ''), stderr };
  }
}

export function probeRef(ref, { provider = 'aws', region = 'eu-central-1', exec = defaultExec } = {}) {
  if (ref.kind === 'digest') {
    // Q-1098: a protected pin lives in the release repository and is addressed by digest, not by a build tag.
    if (provider === 'aws') {
      return classifyAwsProbe(exec('aws', ['ecr', 'describe-images', '--region', region, '--repository-name', ref.repository, '--image-ids', `imageDigest=${ref.digest}`, '--query', 'imageDetails[0].imageDigest', '--output', 'text']));
    }
    return classifyBuildxProbe(exec('docker', ['buildx', 'imagetools', 'inspect', ref.sourceRef, '--format', '{{.Manifest.Digest}}']));
  }
  if (provider === 'aws') {
    const colon = ref.sourceRef.lastIndexOf(':');
    const tag = ref.sourceRef.slice(colon + 1);
    const withHost = ref.sourceRef.slice(0, colon);
    const slash = withHost.indexOf('/');
    const repository = slash < 0 ? withHost : withHost.slice(slash + 1);
    return classifyAwsProbe(exec('aws', ['ecr', 'describe-images', '--region', region, '--repository-name', repository, '--image-ids', `imageTag=${tag}`, '--query', 'imageDetails[0].imageDigest', '--output', 'text']));
  }
  return classifyBuildxProbe(exec('docker', ['buildx', 'imagetools', 'inspect', ref.sourceRef, '--format', '{{.Manifest.Digest}}']));
}

function fetchManifests({ keys, provider, bucket, exec }) {
  const candidates = [];
  for (const key of keys) {
    if (provider !== 'aws' || !bucket) { candidates.push({ key, manifest: null }); continue; }
    const r = exec('aws', ['s3', 'cp', `s3://${bucket}/${key}`, '-', '--only-show-errors']);
    let manifest = null;
    if (r.ok) { try { manifest = JSON.parse(r.stdout); } catch { manifest = null; } }
    candidates.push({ key, manifest });
  }
  return candidates;
}

const val = (a, k) => { const i = a.indexOf(k); return i >= 0 && i + 1 < a.length ? a[i + 1] : undefined; };

async function main(argv) {
  const releaseEnvPath = val(argv, '--release-env');
  const composePath = val(argv, '--compose') || join(here, '../compose/docker-compose.yml');
  const env = val(argv, '--env');
  if (!releaseEnvPath || !env) {
    console.error('usage: deploy-preflight.mjs --release-env <file> --compose <file> --env <test|pilot|prod> [--registry R] [--bucket B] [--provider aws|huawei] [--rollback] [--previous-id ID] [--current-id ID] [--region R]');
    return EXIT_USAGE;
  }
  const releaseEnvText = readFileSync(releaseEnvPath, 'utf8');
  const composeText = readFileSync(composePath, 'utf8');
  const registry = val(argv, '--registry') || parseEnv(releaseEnvText).KX_REGISTRY || '';
  if (!registry) { console.error('FAIL deploy-preflight: no registry (pass --registry or set KX_REGISTRY in release.env)'); return EXIT_USAGE; }
  const provider = val(argv, '--provider') || 'aws';
  const region = val(argv, '--region') || process.env.AWS_REGION || 'eu-central-1';
  const bucket = val(argv, '--bucket') || '';
  const rollback = argv.includes('--rollback');
  const refs = pinnedRefs(releaseEnvText, composeText, registry);
  const exec = defaultExec;
  const probes = {};
  for (const ref of refs) probes[ref.service] = probeRef(ref, { provider, region, exec });
  const keys = manifestKeysFor({ env, rollback, previousId: val(argv, '--previous-id') || '', currentId: val(argv, '--current-id') || '' });
  const candidates = fetchManifests({ keys, provider, bucket, exec });
  // Q-1112/Q-1113 H2: the pre-deploy candidate manifest (written by the protect step) names the new pins; without it a NEW pin has no entry and is refused.
  const candPath = val(argv, '--candidate-manifest');
  if (candPath) {
    let candidate;
    try { candidate = JSON.parse(readFileSync(candPath, 'utf8')); }
    catch (e) { console.error(`FAIL deploy-preflight: candidate manifest ${candPath} is not readable JSON: ${e.message}`); return EXIT_USAGE; }
    const candErrors = validateManifest(candidate);
    if (candErrors.length) { console.error(`FAIL deploy-preflight: candidate manifest ${candPath} is invalid: ${candErrors.join('; ')}`); return EXIT_USAGE; }
    if (candidate.env !== env) { console.error(`FAIL deploy-preflight: candidate manifest env ${candidate.env} does not match --env ${env}`); return EXIT_USAGE; }
    candidates.unshift({ key: `candidate manifest (${candPath})`, manifest: candidate, candidate: true });
  }
  const result = buildPreflightResult({ refs, probes, candidates, checkedKeys: keys, bucket, env, rollback, provider });
  if (result.ok) console.log(result.text); else console.error(result.text);
  return result.exitCode;
}

// Q-1118 M1: compare real paths so a symlinked checkout path does not skip the CLI (it would exit 0 without running).
const isMain = (() => { try { return fileURLToPath(import.meta.url) === realpathSync(process.argv[1]); } catch { return false; } })();
if (isMain) main(process.argv.slice(2)).then((rc) => process.exit(rc), (e) => { console.error(`FAIL deploy-preflight: ${e.message}`); process.exit(1); });
