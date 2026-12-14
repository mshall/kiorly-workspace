# V4 Product integration — ground truth (13 Dec 2026)

Evidence labels only. Code wins over this file. AI excluded from scope.

## Release tips (fetched this session)

| Product | Path / remote | Branch observed | SHA | Notes |
|---|---|---|---|---|
| Clinic | `kiorly-clinics-management` → `mshall/kiorly-clinic` | `main` | `cc82064d` (behind origin 1) | Live Deploy via main without `[skip ci]` |
| Workspace | `kiorex-v2` → `mshall/kiorly-workspace` | `main` | local behind; origin tip captured in worktree `dc2a061` | Registries / docs |
| Marketplace | `kiorex-v2/kiorex-platform` → `mshall/kiorly-marketplace` | WIP `surgical-v2/provider-registry` (gone upstream); **origin/main** `97b78dc0` | Do not disturb surgical WIP; use worktrees |
| Account / Business site | `kiorex-v2/kiorex-account` → `mshall/kiorly-account` | local `main` lagging; **origin/main** `f327b45` | Business site = `apps/kiorly-site` |
| Pharmacy | `kiorex-v2/kiorly-pharmacy` | `main` | `1ed748d` (behind) | |
| Lab | `kiorex-v2/kiorly-lab` | `main` | `4f1a730` (behind) | |
| Dental | `kiorex-v2/kiorly-dental` | `main` | `d4f2948` (behind) | |
| Radiology | `kiorex-v2/kiorly-radiology` | `main` | `a5cf010` (behind) | |
| Staff app | `kiorex-v2/kiorly` | `main` | `137e021` (behind) | |
| Nursing | — | — | — | **Edition of Clinic** (`Organization.edition`), not a repo |

## Deployed public TEST (crawled)

| Surface | URL | Observation | Level |
|---|---|---|---|
| Patient AR | https://test.kiorly.com/ar | Closed-market copy: «كيورلي غير متاحة في مصر بعد»; browse OK, booking paused | L6 content |
| Business AR | https://business.test.kiorly.com/ar/ | Hero «أدِر منشأتك الطبية من مكان واحد»; six sector preview; test banner | L6 content |
| Business try | https://business.test.kiorly.com/ar/try/ | Six simulations; clinic capacity 7→6, queue #3, paid 500 / split 300+200 fixtures | L6 simulation |
| Clinic try receipt (before fix) | same | After «اعرض الإيصال» only «انتهيت. هذه الخطوة التالية» + demo link; no receipt document | **broken** → fixed in PR |

## Work in flight this engagement

| Change | Repo | Branch / PR | Status |
|---|---|---|---|
| Guided clinic receipt + CTAs (T25) | `kiorly-account` | `depth/v4-try-receipt` / [PR #58](https://github.com/mshall/kiorly-account/pull/58) | FIXTURE_TESTED 24/24 vitest; not yet on business.test |
| Hero → `/try/` tour CTA | same PR follow-up | — | in progress |
| Connected booking J01 first slice | Clinic + Marketplace worktrees | agent | in progress |
| Capability matrix | this folder | `depth/v4-matrix` | scaffold |

## Authority / gates (unchanged)

- No production GO. Gate D (payments) OPEN. Acquisition / messaging / eRx legal flags OFF.
- No real charge, prescription, live patient messaging, or legal text publication from this prompt.
- Egypt first; SA/AE identity adapters remain scaffolds (do not claim verified).

## Follow-up from discovery agents (13 Dec afternoon)

### Connected booking ([booking path](116d79f6-36e0-4072-80ce-1245721812ac))
- Path wired: marketplace `POST /bookings` → Clinic `POST /marketplace/v1/holds|bookings`; SoT `Appointment.externalReference`.
- Reception: `/appointments` (and confirm queue on `/front-desk/board` if auto-confirm off).
- Clinic PR: https://github.com/mshall/kiorly-clinic/pull/182 — reception list assert after reload (L3 staff-API).
- Residual: no Playwright reception UI; soft hold-table assert in `03-booking-golden`.

### Pin high-water (Clinic canonical)
Clinic contracts **1.87** / engines **0.25** / pay **1.3** / pid **0.3.2**. Marketplace and verticals lag — deliberate bump waves needed (T14).

### UX owners ([map](3eab8d19-0008-4d4b-bc5a-4ad1b4c4691c))
- `/try/`, pricing, migration, legal → `kiorly-account` / `kiorly-site`
- Patient home / search / OTP → `kiorly-marketplace`
