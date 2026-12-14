# V5 programme — ground truth (13 Dec 2026, ~22:05 Asia/Dubai)

Evidence labels only. Code and GitHub win over this file. **AI product features are out of this programme.** This session did **not** enable flags and does **not** claim `PRODUCTION_QUALIFIED`.

Fetched with `gh api repos/mshall/<repo>/commits/main` and `gh run list` on this machine. Local checkouts may lag.

## Merged `main` tips (this session)

| Product | GitHub repo | SHA (full) | Commit date (UTC) | Tip CI / Deploy (this session) |
|---|---|---|---|---|
| Account / Passport / Business site | `mshall/kiorly-account` | `c0f3710965a17d3e067b681bdb4b811f48029716` | 2026-12-13T17:41:07Z | `ci` `49141993686` **SUCCESS**. Deploy to kx-test `49142886643` **SUCCESS** → tip **`DEPLOYED_TEST`** for this SHA. Later Deploy `49143763731` **skipped**. |
| Marketplace | `mshall/kiorly-marketplace` | `82ee2fae7357289f9ce615a295698c884493a01f` | 2026-12-13T18:04:49Z | Tip `ci` `49144496643` **queued**. Tip Deploy `49144502017` **pending**. **Not** tip-`DEPLOYED_TEST`. Last Deploy **SUCCESS** in the list: `49140931321` on `1d499a82c68a4b09504b5b621886ad94fb0d7d34` (V4 T01 launch-notify), not this tip. |
| Clinic (+ Nurse edition) | `mshall/kiorly-clinic` | `f389a26ad1b00b2104825e9fc60b05479cf8d783` | 2026-12-13T17:46:57Z | Naming merge `#181` with `[skip ci]`. **No** Deploy to AWS run for this SHA. Do **not** invent `DEPLOYED_TEST`. Last listed Deploy **SUCCESS**: `48993614923` on `9a13c26f` (12 Dec). |
| Workspace | `mshall/kiorly-workspace` | `1ef964e93387e34ab1ec507f4af01532d1caeecc` (this branch rebased here; earlier fetch was `5953933d` naming docs) | 2026-12-13 | Docs (`[skip ci]`). Includes Control Center matrix refresh 30. No product deploy. |

## Other product tips (fetched, not re-tested)

| Product | Repo | SHA (12 chars) | Date (UTC) | Evidence |
|---|---|---|---|---|
| Pharmacy | `mshall/kiorly-pharmacy` | `f0efbc5bd1ca` | 2026-12-13T00:55:09Z | **BUILT** (naming #25). Deploy this session: **UNVERIFIED**. |
| Lab | `mshall/kiorly-lab` | `ea6e4db16da4` | 2026-12-13T00:55:13Z | **BUILT** (naming #19). Deploy this session: **UNVERIFIED**. |
| Dental | `mshall/kiorly-dental` | `883654a06e16` | 2026-12-12T23:34:18Z | **BUILT**. Deploy this session: **UNVERIFIED**. |
| Radiology | `mshall/kiorly-radiology` | `bc8be62ef6bc` | 2026-12-12T22:56:15Z | **BUILT**. Deploy this session: **UNVERIFIED**. |
| Staff app | `mshall/kiorly` | `fe85a00d65ce` | 2026-12-12T18:36:51Z | **BUILT** (naming #14). Store / device: **UNVERIFIED**. |
| Nursing | — | — | — | Edition of Clinic (`Organization.edition`), not a repo. |

## HTTP crawl this session (unauthenticated)

| URL | HTTP | What this proves | What this does **not** prove |
|---|---|---|---|
| https://business.test.kiorly.com/ar/ | 200 | Host answers; hero copy includes «أدِر منشأتك الطبية من مكان واحد» | Interactive tour, money split, signed-in flows |
| https://business.test.kiorly.com/ar/try/ | 200 | Shell loads (SPA). Do **not** treat hashed JS as money fixtures | 500 / 300+200 split, six-sector isolation, receipt |
| https://test.kiorly.com/ar | 200 | Patient home HTML 200 | Closed-market copy, booking, OTP |
| https://passport.test.kiorly.com/ | 302 | Host responds (redirect) | Keycloak vs Cognito, MFA, identity verify |

## Open identity work (not merged)

- Passport Keycloak TEST (not prod): `mshall/kiorly-account` [#64](https://github.com/mshall/kiorly-account/pull/64) `cursor/passport-keycloak-selfhost-1a69` **OPEN**. Branch SHA `70fffea654277306db34b6396e61805c49cc43f7`. **Not** on `main`. **Not** `DEPLOYED_TEST`. Founder: **leave UNMERGED** (no cutover).
- Quote-only pricing: [#65](https://github.com/mshall/kiorly-account/pull/65) `depth/v5-quote-only` `7d168a8` **OPEN** (Playwright retries via `describe.configure`).
- Identity verify (not Keycloak): [#66](https://github.com/mshall/kiorly-account/pull/66) `depth/v5-identity-verify` `b459c88` **OPEN**. **K01–K20** mapped in `config/identity-k-suite.json` → **UNVERIFIED** for AWS TEST (local fixtures only). Merge only when all CI jobs SUCCESS.

## Open V5 product depth (not merged, flags OFF)

| Repo | PR | Branch head | CI (this session) |
|---|---|---|---|
| `kiorly-pharmacy` | [#26](https://github.com/mshall/kiorly-pharmacy/pull/26) | `4271d97` | re-run after M1 fix (was arch-fitness fail) |
| `kiorly-lab` | [#20](https://github.com/mshall/kiorly-lab/pull/20) | `a6aa08e` | **SUCCESS** |
| `kiorly-radiology` | [#23](https://github.com/mshall/kiorly-radiology/pull/23) | `016a5bb` | **SUCCESS** |
| `kiorly-dental` | [#26](https://github.com/mshall/kiorly-dental/pull/26) | `50f96c2` | **SUCCESS** |
| `kiorly-marketplace` | [#210](https://github.com/mshall/kiorly-marketplace/pull/210) | `850ae11` | queued |
| `kiorly-clinic` | [#183–#186](https://github.com/mshall/kiorly-clinic/pulls?q=is%3Aopen+head%3Adepth%2Fv5) | various | not re-polled this refresh |

## Control Center

Authoritative matrix: `_docs/control-center/CLOSURE_MATRIX.md` (parallel programme). This V5 folder **does not rewrite** that matrix. Marketplace tip here (`82ee2fae`) is **newer** than refresh-29 tip `7ec582ab`; refresh-29 `DEPLOYED_TEST` claims are **not** restated as V5 results.

## Authority / gates (unchanged)

- Gate D (payments) **OPEN**. Acquisition / messaging / eRx legal flags **OFF**.
- Egypt first. SA identity adapters **deny** for this programme. AE cell **disabled**.
- No production GO. No `SIGNED_IN_VERIFIED`. No `PRODUCTION_QUALIFIED`.
