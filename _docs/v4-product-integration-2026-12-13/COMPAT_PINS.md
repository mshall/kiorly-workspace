# T14 — Consumer pin compatibility matrix (13 Dec 2026)

**Evidence:** `BUILT` — static read of `package.json` / vendored `vendor/*.tgz` at worktree HEADs (see SHAs below). Runtime integration and deployed cells are **UNVERIFIED**. No version bumps in this slice.

**Tooling:** `node platform/compat/package-matrix.mjs` with sibling checkouts symlinked under `/tmp/kx-pin-matrix` (marketplace, clinic, pharmacy, lab, radiology, dental + `W1-kiorex-contracts` as contracts source).

## Source high-water (canonical publish)

| Package | Source repo / path | Published name | HEAD version |
|---|---|---|---|
| Contracts | `W1-kiorex-contracts` | `@kiorly/contracts` | **1.88.0** |
| Engines | `V4-workspace/kiorex-engines` | `@kiorly/engines` | **0.26.0** (marketplace/dental); workspace folder still **0.25.0** — align workspace copy separately |
| Pay contract | — | `@kiorex/pay-contract` | not checked out at source (see gaps) |
| Patient identity | — | `@kiorex/patient-identity` | not checked out at source |
| eRx core | — | `@kiorex/erx-core` | not checked out at source |

## API consumer pins (apps/api or dental-api)

| Consumer | Scope | contracts | engines | pay-contract | patient-identity | erx-core |
|---|---|---:|---:|---:|---:|---:|
| Marketplace (`kiorex-platform`) | `@kiorly/*` | 1.88.0 | 0.26.0 | 1.4.0 | 0.5.0 | 0.6.0 |
| Clinic (`clinics-management`) | `@kiorex/*` | 1.87.0 | 0.25.0 | 1.3.0 | 0.3.2 | 0.5.0 |
| Pharmacy | `@kiorex/*` | 1.84.0 | 0.25.0 | 1.2.0 | 0.3.2 | 0.4.0 |
| Lab | `@kiorex/*` | 1.84.0 | 0.25.0 | 1.3.0 | 0.3.2 | — |
| Radiology | `@kiorex/*` | 1.84.0 | 0.25.0 | 1.3.0 | 0.3.2 | — |
| Dental (`kiorly-dental`) | `@kiorly/*` | 1.88.0 | 0.26.0 | 1.4.0 | 0.5.0 | 0.6.0 |

**Namespace split:** Marketplace and Dental ship **`@kiorly/*`** tarballs; Clinic and the three historical verticals still pin **`@kiorex/*`** names on disk (same vendor tarballs, re-packed or legacy scope). Cross-product event/OpenAPI compatibility is evaluated on **`@kiorex/contracts`** in `platform/test/consumer-compat.test.ts` until all consumers rename.

## Machine summary (`package-matrix`)

- **Behind contracts source (1.88.0):** Clinic 1.87.0; pharmacy / lab / radiology 1.84.0.
- **Behind engines (0.26.0 on marketplace):** Clinic + pharmacy + lab + radiology on 0.25.0.
- **Lockfile:** Clinic `apps/api` reports `INTEGRITY_MISMATCH` on `kiorex-contracts-1.87.0.tgz` — refresh lock or re-vendor before the next bump wave.
- **Same version, different bytes:** `@kiorex/pay-contract@1.3.0` tarball differs between Clinic and Lab/Radiology — verify provenance; do not assume bit-identical vendor files.
- **Vertical-framework / commerce-kernel:** additional drift (Clinic VF 1.10.0 vs dental 1.15.0 vs radiology source 1.14.6); out of T14 core five but blocks joint deploy hygiene.

## Decision criteria (no bump in this slice)

1. **Within POLICY window** (`platform/compat/release-manifest.mjs`): same major; contracts ≤6 minors behind source; engines ≤4; pay/pid ≤2. All checked consumers are **IN_WINDOW** on major; minors behind are **report-only** until a joint event or OpenAPI break is proven.
2. **Breaking contract diff:** run `consumer-compat` / `contract-diff` before any wave that moves Clinic past marketplace or merges `@kiorly` rename — **not run to green on this laptop** (missing full sibling checkout tree in one root).
3. **Rename wave:** When Clinic adopts `@kiorly/contracts@1.88+`, pharmacy/lab/rad must move in the **same** release train or marketplace↔vertical booking paths risk schema skew (V4 J01 blocked anyway).
4. **Do not deploy** a consumer whose lockfile integrity fails (Clinic row).

## Recommended bump waves (documentation only)

| Wave | Target | Consumers | Gate |
|---|---|---|---|
| W1 | contracts 1.88 + engines 0.26 | Clinic | `consumer-compat` + clinic `test:integration`; fix vendor integrity |
| W2 | contracts 1.88 + pay 1.4 | pharmacy, lab, radiology | vertical integration smoke; pay-contract byte audit |
| W3 | `@kiorex` → `@kiorly` import scope | all six | coordinated PRs; OpenAPI codegen refresh |

## Worktree SHAs (discovery session)

| Repo | Worktree | Branch tip (short) |
|---|---|---|
| Marketplace | `V4-marketplace-notify` | `depth/v4-launch-notify` (from `#191` / patient-availability) |
| Clinic | `V4-clinic` | `main` family |
| Pharmacy | `K2-kiorly-pharmacy` | `main` |
| Lab | `K2-kiorly-lab` | `main` |
| Radiology | `K2-kiorly-radiology` | `main` |
| Dental | `P1-dental` | `main` |
| Contracts source | `W1-kiorex-contracts` | — |

## Residual risks

- **Scope rename incomplete** — dual `@kiorex` / `@kiorly` breaks naive “one version everywhere” assumptions.
- **Clinic lock integrity** — CI may pass with cache; vendor tarball mismatch is a supply-chain footgun.
- **Pay 1.3.0 bytes** — two different tarballs same semver across repos.
- **Engines workspace 0.25.0** vs consumer 0.26.0 — fitness tests in `kiorex-workspace` may not match marketplace until workspace folder bumped.