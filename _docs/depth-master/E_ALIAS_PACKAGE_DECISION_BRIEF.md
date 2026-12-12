# Decision brief: @kiorly/* package aliases (12 Dec 2026)

Why no alias was created: a `@kiorly/contracts` name is only useful if consumers can resolve it. Today every consumer resolves `@kiorex/*` from a vendored tarball whose filename and lockfile entry carry the old name (`file:vendor/kiorex-contracts-1.84.0.tgz`). Publishing the same build under a second name therefore needs one of the choices below, and each also decides how the six consumers upgrade. That is a registry decision, so nothing was created.

| Option | What changes | Cost | Risk |
|---|---|---|---|
| A. Private registry (GitHub Packages) with both names published from one build | consumers pin `^major.minor`; lockfiles carry integrity; provenance attestation possible | package hosting cost (not estimated here), a read token for every consumer CI | registry outage blocks installs; Egypt-hosting stance on package traffic needs a statement |
| B. Keep vendored tarballs, rename files to `kiorly-*-x.y.z.tgz` and `package.json` names | no new infrastructure | every consumer PR rewrites imports and the lockfile together; vendor directories hold 10+ stale tarballs to clean first | large PRs, no ranges, manual bumps (what the manifest in this slice controls) |
| C. Dual-name tarball: one build with `name: @kiorly/x` and a thin `@kiorex/x` re-export package | consumers switch import path at their own pace | two artifacts per release to checksum | confusion if versions drift; needs A or B anyway to be delivered |

Recommendation: A for contracts, engines, pay-contract, erx-core, patient-identity (the five with six consumers), with C as the transition shape, and the compatibility manifest and gate from this slice as the control in the meantime. Needed from the founder: choose A, B or C, and confirm the hosting statement. After that the work is mechanical: one publish pipeline, then one import-rewrite PR per consumer, each lowering the ceilings in `platform/naming/ceilings.json`.
