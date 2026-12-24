// Publish-and-verify for public library release assets (AH-D3 ADR-214 option b). Pure functions plus an injectable runner.
// Dry-run is the default and never touches the network. No registry, no cloud, no cost, zero dependencies (Node 20+).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HEX64 = /^[0-9a-f]{64}$/;
const SHA40 = /^[0-9a-f]{40}$/;
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const REPO = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const FILE = /^[A-Za-z0-9._-]+\.tgz$/;
// P1 private packages never ship as public release assets (IP_PROTECTION D-N, ADR-214 section 5.2).
const PRIVATE_NAMES = [/erx-core/i];

export const sha256Buf = (buf) => createHash("sha256").update(buf).digest("hex");
export const releaseUrl = (repo, tag, file) => `https://github.com/${repo}/releases/download/${tag}/${file}`;
const err = (rule, message) => ({ rule, message });

/** Build the release plan and the files to write. Returns { plan, files, errors }; files = {name: Buffer|string}. */
export function planRelease({ repo, name, version, tag, sha, tarballName, tarball, existingTags = [], expect, dryRun = true }) {
  const errors = [];
  if (!REPO.test(repo ?? "")) errors.push(err("repo", `repo "${repo}" must be owner/name`));
  if (!SEMVER.test(version ?? "")) errors.push(err("version", `version "${version}" is not SemVer`));
  const wantTag = tag ?? `v${version}`;
  if (!new RegExp(`^([a-z0-9][a-z0-9-]*-)?v${(version ?? "").replace(/[.+]/g, "\\$&")}$`).test(wantTag)) {
    errors.push(err("tag", `tag "${wantTag}" must be v${version} or <package>-v${version}`));
  }
  if (!SHA40.test(sha ?? "")) errors.push(err("source", "source commit must be a 40-char lowercase sha"));
  if (!FILE.test(tarballName ?? "")) errors.push(err("file", `asset name "${tarballName}" must be a plain .tgz file name`));
  if (PRIVATE_NAMES.some((r) => r.test(`${name} ${tarballName}`))) errors.push(err("private-package", "P1 private packages are never published as public release assets"));
  if (!Buffer.isBuffer(tarball) || tarball.length < 20 || tarball[0] !== 0x1f || tarball[1] !== 0x8b) errors.push(err("tarball", "asset is not a gzip file (run npm pack first)"));
  if (existingTags.includes(wantTag)) errors.push(err("tag-exists", `tag "${wantTag}" already exists: stop, never re-publish (bump the version)`));
  const digest = Buffer.isBuffer(tarball) ? sha256Buf(tarball) : "";
  if (expect !== undefined && expect !== digest) errors.push(err("repro-mismatch", `built digest ${digest} differs from --expect ${expect}`));
  const sumsLine = `${digest}  ${tarballName}\n`;
  const plan = {
    schema: "artifact-release-plan/1",
    mode: dryRun ? "dry-run" : "execute",
    repo, name, tag: wantTag, source: sha,
    assets: [
      { name: tarballName, sha256: digest, size: Buffer.isBuffer(tarball) ? tarball.length : 0 },
      { name: `${tarballName}.sha256`, sha256: sha256Buf(Buffer.from(sumsLine)) },
      { name: "SHA256SUMS.txt", sha256: sha256Buf(Buffer.from(sumsLine)) },
    ],
    pin: { [name]: { version, url: releaseUrl(repo, wantTag, tarballName), sha256: digest, source: sha } },
    command: ["gh", "release", "create", wantTag, tarballName, `${tarballName}.sha256`, "SHA256SUMS.txt", "--repo", repo, "--target", sha, "--title", wantTag, "--notes", `Source ${sha}. Verify: sha256sum -c SHA256SUMS.txt`],
  };
  const files = { [`${tarballName}.sha256`]: sumsLine, "SHA256SUMS.txt": sumsLine };
  return { plan, files, errors };
}

/** Validate consumer pins (libs.lock.json "artifacts" section). Optionally check files in `dir` against them. */
export function verifyPins(artifacts, { dir } = {}) {
  const errors = [];
  if (!artifacts || typeof artifacts !== "object" || !Object.keys(artifacts).length) return [err("empty", "no artifact pins")];
  for (const [name, p] of Object.entries(artifacts)) {
    const at = (m) => `${name}: ${m}`;
    if (!SEMVER.test(p?.version ?? "")) errors.push(err("version", at(`version "${p?.version}" is not SemVer`)));
    if (!HEX64.test(p?.sha256 ?? "")) errors.push(err("digest-missing", at("sha256 must be 64 lowercase hex")));
    if (!SHA40.test(p?.source ?? "")) errors.push(err("source", at("source must be a 40-char commit")));
    const m = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/releases\/download\/([^/]+)\/([^/]+\.tgz)$/.exec(p?.url ?? "");
    if (!m) errors.push(err("url", at(`url "${p?.url}" is not a GitHub release-asset URL (latest/branch/redirect forms are mutable)`)));
    else {
      if (m[2] === "latest" || !m[2].endsWith(`v${p?.version}`)) errors.push(err("tag", at(`tag "${m[2]}" must end in v${p?.version}`)));
      if (PRIVATE_NAMES.some((r) => r.test(`${name} ${m[3]}`))) errors.push(err("private-package", at("private package on a public URL")));
      if (dir) {
        const f = join(dir, m[3]);
        if (!existsSync(f)) errors.push(err("file-missing", at(`${m[3]} not found in ${dir}`)));
        else if (HEX64.test(p?.sha256 ?? "") && sha256Buf(readFileSync(f)) !== p.sha256) errors.push(err("digest-mismatch", at(`${m[3]} does not match pinned sha256`)));
      }
    }
  }
  return errors;
}

/** Verify a downloaded release directory: SHA256SUMS.txt and every .sha256 match the real files, no entry missing or extra. */
export function verifyAssetDir(dir) {
  const errors = [];
  const sumsPath = join(dir, "SHA256SUMS.txt");
  if (!existsSync(sumsPath)) return [err("sums-missing", "SHA256SUMS.txt not found")];
  const listed = new Map();
  for (const line of readFileSync(sumsPath, "utf8").split("\n").filter(Boolean)) {
    const m = /^([0-9a-f]{64})  ([^\s/]+)$/.exec(line);
    if (!m) errors.push(err("sums-format", `bad line "${line}"`)); else listed.set(m[2], m[1]);
  }
  const tgz = readdirSync(dir).filter((f) => f.endsWith(".tgz") && statSync(join(dir, f)).isFile());
  for (const f of tgz) if (!listed.has(f)) errors.push(err("extra-asset", `${f} is not listed in SHA256SUMS.txt`));
  for (const [f, d] of listed) {
    const p = join(dir, f);
    if (!existsSync(p)) { errors.push(err("file-missing", `${f} listed but not present`)); continue; }
    if (sha256Buf(readFileSync(p)) !== d) errors.push(err("digest-mismatch", `${f} does not match SHA256SUMS.txt`));
    const side = join(dir, `${f}.sha256`);
    if (existsSync(side) && readFileSync(side, "utf8") !== `${d}  ${f}\n`) errors.push(err("sidecar-mismatch", `${f}.sha256 disagrees with SHA256SUMS.txt`));
  }
  return errors;
}

/**
 * Execute the release (only called with --execute). `run(argv)` returns { status, stdout }. Fails closed:
 * neither a release nor a tag may exist (gh release view, gh api git/ref/tags), the command runs once, never retried.
 */
export function executeRelease(plan, run) {
  const view = run(["gh", "release", "view", plan.tag, "--repo", plan.repo]);
  if (view.status === 0) return [err("tag-exists", `release ${plan.tag} already exists: stop`)];
  const ref = run(["gh", "api", `repos/${plan.repo}/git/ref/tags/${plan.tag}`]);
  if (ref.status === 0) return [err("tag-exists", `tag ${plan.tag} already exists without a release: stop`)];
  const res = run(plan.command);
  return res.status === 0 ? [] : [err("gh-failed", `gh release create exited ${res.status}`)];
}

export function writeOutputs(outDir, files, tarballName, tarball, plan) {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, tarballName), tarball);
  for (const [n, c] of Object.entries(files)) writeFileSync(join(outDir, n), c);
  writeFileSync(join(outDir, "release-plan.json"), JSON.stringify(plan, null, 2) + "\n");
}
