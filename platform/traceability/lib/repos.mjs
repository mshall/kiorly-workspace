// Repo roots for the traceability audit. Paths are relative to the workspace (kiorex-v2) except CLINIC_MAIN,
// which is the live Clinic checkout (branch main) that sits next to the workspace; resolved via env or the sibling dir.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const WORKSPACE = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
/** Where the sibling product checkouts live; defaults to the workspace itself. Set TRACE_REPOS_ROOT when running from a git worktree of the workspace (the product repos are nested checkouts that a worktree does not contain). */
export const REPOS_ROOT = process.env.TRACE_REPOS_ROOT ? resolve(process.env.TRACE_REPOS_ROOT) : WORKSPACE;
const clinicMainCandidates = [process.env.KIORLY_CLINIC_MAIN, join(REPOS_ROOT, "..", "kiorly-clinics-management")].filter(Boolean);
export const CLINIC_MAIN = clinicMainCandidates.find((p) => existsSync(join(p, "apps/api/src"))) ?? null;

/** id -> { path, role, product } ; product keys: C Clinic, P Pharmacy, L Lab, R Radiology, D Dental, KX Kiorex, PP Passport, PKG shared package */
export const SNAP = process.env.TRACE_SNAPSHOT || null; // directory written by snapshot.mjs (remote-tip exports); null = read working checkouts
const base = (id, p) => (SNAP ? join(SNAP, id) : p);
export const SNAPSHOT_MANIFEST = SNAP && existsSync(join(SNAP, "snapshot-manifest.json")) ? JSON.parse(readFileSync(join(SNAP, "snapshot-manifest.json"), "utf8")) : null;
export const CONTRACTS_DIR = base("kiorex-contracts", join(REPOS_ROOT, "kiorex-contracts"));
export const REPOS_RAW = [
  { id: "kiorly-clinic", path: CLINIC_MAIN, product: "C", branchHint: "main", required: false },
  { id: "kiorex-platform", path: join(REPOS_ROOT, "kiorex-platform"), product: "KX" },
  { id: "kiorly-pharmacy", path: join(REPOS_ROOT, "kiorly-pharmacy"), product: "P" },
  { id: "kiorly-lab", path: join(REPOS_ROOT, "kiorly-lab"), product: "L" },
  { id: "kiorly-radiology", path: join(REPOS_ROOT, "kiorly-radiology"), product: "R" },
  { id: "kiorly-dental", path: join(REPOS_ROOT, "kiorly-dental"), product: "D" }, // own repository since 4 Dec 2026 (ADR-107)
  { id: "kiorex-account", path: join(REPOS_ROOT, "kiorex-account"), product: "PP" },
  { id: "kiorex-erx-core", path: join(REPOS_ROOT, "kiorex-erx-core"), product: "PKG" },
  { id: "kiorex-patient-identity", path: join(REPOS_ROOT, "kiorex-patient-identity"), product: "PKG" },
  { id: "kiorex-pay-contract", path: join(REPOS_ROOT, "kiorex-pay-contract"), product: "PKG" },
  { id: "kiorly-staff-app", path: join(REPOS_ROOT, "kiorly"), product: "STAFF" },
  { id: "workspace-engines", path: join(WORKSPACE, "platform/engines"), product: "PKG" },
];
export const REPOS = REPOS_RAW.map((r) => ({ ...r, path: r.id === "workspace-engines" ? (SNAP ? join(SNAP, "workspace-root/platform/engines") : r.path) : r.id === "kiorly-clinic" ? (SNAP ? join(SNAP, "kiorly-clinic") : r.path) : base(r.id, r.path) })).filter((r) => r.path && existsSync(r.path));

export const SKIP_DIRS = new Set(["node_modules", "dist", "dist-reg", "dist-pack", "generated", "vendor", ".git", ".next", "build", "coverage", "_legacy", "migrations", "playwright-report", ".turbo", "ios", "android", "test-results", "dist-types"]);
export const skipDir = (name) => SKIP_DIRS.has(name) || name.startsWith("dist") || name === ".claude" || name === "_wt";
export const SRC_EXT = /\.(ts|tsx|mjs|cjs|js)$/;

/** Source files under dir (skipDir folders, SRC_EXT, no .d.ts, smaller than maxBytes). Shared by the scan-* scripts. */
export function* walkSource(dir, maxBytes) {
  for (const name of readdirSync(dir)) {
    if (skipDir(name)) continue;
    const p = join(dir, name);
    let st; try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) yield* walkSource(p, maxBytes);
    else if (SRC_EXT.test(name) && !name.endsWith(".d.ts") && st.size < maxBytes) yield p;
  }
}
export const isTestFile = (rel) => /(^|\/)(test|tests|__tests__|e2e|testkit|fixtures)\//.test(rel) || /\.(test|spec|node\.test|unit\.spec|e2e-spec)\.(ts|tsx|mjs|cjs|js)$/.test(rel) || /(^|\/)(th-test-kit|test-kit|helpers)\.ts$/.test(rel);
