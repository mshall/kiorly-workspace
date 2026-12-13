# Remaining Kiorex aliases (inventory, 13 Dec 2026)

Light scan only. **Do not mass-rename.** Clinic [#181](https://github.com/mshall/kiorly-clinic/pull/181) already added dual-read in that product; other surfaces still carry living `kiorex` contracts.

Canonical migration plan (status in that file may lag Clinic #181): `platform/naming/name-map.json` and `_docs/depth-master/E_NAMING_MIGRATION.md`.

| Kind | Legacy | Target | Owner | Why it still exists | Retirement |
|---|---|---|---|---|---|
| Package | `@kiorex/contracts` | `@kiorly/contracts` | `kiorex-contracts` | Marketplace/verticals still vendor or import legacy; Clinic #181 consumes `@kiorly/*` tarballs | Dual-publish then per-repo bump (N01). No global replace. |
| Package | `@kiorex/engines` | `@kiorly/engines` | workspace `kiorex-engines` (`package.json` name still `@kiorex/engines` 0.25.0 locally) | Shared engine tarball name | N02 after registry/vendor decision |
| Package | `@kiorex/pay-contract` | `@kiorly/pay-contract` | `kiorex-pay-contract` | Pay orchestration contract | N03 |
| Package | `@kiorex/erx-core` | `@kiorly/erx-core` | `kiorex-erx-core` (private) | eRx core | N04 |
| Package | `@kiorex/patient-identity` | `@kiorly/patient-identity` | `kiorex-patient-identity` | Identity library | N05 |
| Package | `@kiorex/health-twin` | `@kiorly/health-twin` | `kiorex-health-twin` (private) | Twin; never vendor into public repos | N06 |
| Flag keys | `kiorex.<flag>` stored | `kiorly.<flag>` alias | contracts catalogue + each product gate | Stored org decisions stay on old keys; Clinic dual-reads `kiorly.*` → stored `kiorex.*` | N10 copy-not-move; watch `legacy_flag_used` |
| Env | `KIOREX_*` | `KIORLY_*` with fallback | each product config | Clinic #181 `KIORLY_*` then `KIOREX_*`. Other products mixed | N11; secrets/task defs GATED |
| HTTP headers | `X-Kiorex-*` / `x-kiorex-signature` | `X-Kiorly-*` | marketplace + callers | Clinic emits both Product-Key / Enrolment. Marketplace still documents dual `X-Kiorly-Market` vs legacy | N12; partner webhooks GATED |
| HTTP routes | `/kiorex/*` (Clinic connect, commission, billing) | dual-read `/kiorly/*` then retire | Clinic API | e2e still calls `/kiorex/connect`, `/kiorex/commission-statement` | Additive alias; never drop until readers move |
| Webhooks | `/api/v1/webhooks/kiorex/communications` | keep until hub contract bump | `@kiorex/engines` `comms-client.ts` | ADR-101 path | Versioned contract; partner notice |
| Bundle id | `com.kiorex.app` (patient) | new app id | mobile | Cannot rename in place | GATED (N13, founder/store) |
| GitHub / folders | `kiorex-platform`, `kiorex-account`, local `kiorex-v2/` | GitHub already `kiorly-*` for many remotes; folders lag | workspace | Tooling lists still use folder names | N40 coordinated pause |
| DNS | `kiorex.com` hosts | `kiorly.com` | DNS | Account smoke moved to `passport.test.kiorly.com` (`c0f37109`). Some docs still cite `passport.test.kiorex.com` | N31 GATED |
| Infra | `/kiorex/<env>/…`, `kiorex-*` resources | `/kiorly/…` | infra | SSM, queues, ECR | N30 GATED; no apply from V5 |
| DB | `kiorex.*` / `kiorex_` tables, CI DB `kiorex_platform_test` | additive only | each product | Persisted names | N20 CI-only; N21 GATED restore-drill |
| Brand copy | “Kiorex” in UI | “Kiorly” where the surface is a Kiorly product | per product | Marketplace patient brand remains Kiorex by product split | N50 per-surface PRs |

## What this inventory is not

- Not a rename PR.
- Not permission to drop dual-read.
- Not a claim that `@kiorly/*` exists in every consumer (Clinic #181 yes; name-map still **PLANNED** for publish-both).

Scan evidence: `platform/naming/name-map.json`, Clinic handoff 13 Dec naming merge, `e2e/test/22-standalone-connect.e2e.ts` `/kiorex/connect`, `platform/engines/comms-client.ts`. Counts in `E_NAMING_MIGRATION.md` are **12 Dec** and **UNVERIFIED** against today’s tips.
