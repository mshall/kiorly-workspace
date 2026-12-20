# SP-4 — host / URL dependency classification (read-only, 20 Dec 2026)

Lane DS-2 (DeepSeek). Read-only discovery; no code change in this pass.
Question (coordinator 20261220T0800Z): classify each `*.kiorly.com` literal and configured host as **config**, **Control Center dependency**, or **marketplace dependency**; change only the third kind, behind the signed port.

Mains read (origin/main, 11:50Z): dental 603eae0 · radiology 023679d · pharmacy 882ad47 · lab 25f941b · account 1b8f890 · contracts 760a048 · clinic 5bac9914.

## 1. Literal `https?://*.kiorly.com` in runtime source (`*.ts`/`*.tsx`, excluding spec/test/e2e/fixtures)
| Repo | runtime hits | where | class |
|---|---|---|---|
| Dental | 0 | — | config (test-only) |
| Radiology | 0 | — | config (test-only) |
| Pharmacy | 0 | — | config (test-only) |
| Lab | 0 | — | config (test-only) |
| Account | 1 | `packages/idp-provider/src/adapters/keycloak.ts:18` — JSDoc example `https://account.eg.kiorly.com/realms/...` | config/doc (not a default) |
| Contracts | 5 | `src/generated/events.ts` — example URLs in generated event examples | config/doc (not defaults) |
| Clinic | — | `apps/api/src/config/host-config.ts:40` `fhirNamespaceBase: "https://kiorly.com/fhir"` (namespace URI) | config |

No hard-coded marketplace / Control Center runtime URL default exists in the scanned product repos.

## 2. Env-configured URLs — call-graph classification
| Repo | Env var (default) | Read at → call | Talks to | Class | Note |
|---|---|---|---|---|---|
| Dental | `KIORLY_BASE_URL` / `KIORLY_API_URL` (fallback `http://localhost:4000`) | `kiorly-connect.ts:74` `marketplaceHost()` → `:182` intake POST | Marketplace | **marketplace dependency** | optional connect intake; already behind the `marketplace-circuit` breaker (svc-lkg-flags #46); candidate for the signed port |
| Dental | `KIORLY_CONTROL_PLANE_URL` (+ `KIORLY_FLAGS_PRODUCT_KEY/SECRET`) | `flag-snapshot-cache.ts:48` flag snapshot poll | Control Center | **Control Center dependency** | LKG flag cache (svc-lkg-flags #46); unset ⇒ off |
| Dental | `DATABASE_URL`, `KD_DATABASE_URL`, `E2E_ADMIN_URL` | DB / tests | own | config | — |
| Radiology | `KIORLY_BASE_URL` / `KIORLY_API_URL` | `kiorly-connect.ts:85` `marketplaceHost()` → `:205` intake POST | Marketplace | **marketplace dependency** | behind `marketplace-circuit` (#41); candidate for the signed port |
| Radiology | `KIORLY_CONTROL_PLANE_URL` (+ flags key/secret) | `flag-snapshot-cache.ts:48` | Control Center | **Control Center dependency** | LKG cache (#41); unset ⇒ off |
| Radiology | `RM_DATABASE_URL`, `PUBLIC_API_BASE_URL`, `PORT`, `E2E_ADMIN_URL` | own | own | config | — |
| Pharmacy | `KIORLY_BASE_URL` / `KIORLY_API_URL` | `modules/marketplace/kiorly-connect.core.ts:29` `marketplaceHost()` → `kiorly-connect.service.ts:110,136` intake | Marketplace | **marketplace dependency** | candidate for the signed port |
| Pharmacy | `KIORLY_REFERENCE_FEED_URL` | `modules/catalogue/reference/reference-sync.ts:17-19` catalogue reference sync ("platform origin") | platform reference feed | **platform dependency — owner confirm**: marketplace-hosted or shared catalogue? UNVERIFIED | read-only; do not move until classified |
| Pharmacy | `ERX_LEDGER_URL` | `modules/dispensing/entitlement/entitlement.gate.ts:26-43` signed REST ledger ("Platform hosts the issuer-of-record ledger") | platform ledger | **platform dependency — UNVERIFIED** whether marketplace-hosted | local closed-network ledger when unset |
| Pharmacy | `KIORLY_PRODUCT_KEY`, `KIORLY_PRODUCT_SECRET` (credentials only) · `PHARMACY_API_ORIGIN`, `SIGNIN_BASE_URL` | own | own | config | — |
| Lab | `KIORLY_BASE_URL` / `KIORLY_API_URL` | `integration/kiorly-connect.core.ts:29` `marketplaceHost()` → `kiorly-connect.service.ts:117,142` intake | Marketplace | **marketplace dependency** | candidate for the signed port |
| Lab | `KIORLY_REFERENCE_FEED_URL` | `modules/catalogue/reference/reference-sync.ts:17-19` | platform reference feed | **platform dependency — UNVERIFIED** | — |
| Lab | `KIORLY_PRODUCT_KEY/SECRET` · `LAB_API_ORIGIN`, `SIGNIN_BASE_URL`, `LAB_WEB_PORT`, `VERIFY_E2E_DATABASE_URL` | own / tests | own | config | — |
| Account | `VITE_PASSPORT_ISSUER`, `KX_HOME_ORIGIN`, `KX_PATIENT_URL`, `KX_PRODUCT_URL_*`, `PASSPORT_ISSUER`, `IDENTITY_HOST`, `KX_PASSPORT_HOST`, `KX_SCIM_DOCS_URL` | own IdP / product links / SCIM docs | own account / links | **config** | no marketplace dependency found |
| Contracts | — | generated examples only | — | config | — |

## 3. Conclusion & next step
- **No literal default** reaches Marketplace or Control Center (section 1).
- **Marketplace dependencies (env-configured, synchronous, optional):** the connect/intake flows in Dental, Radiology, Pharmacy and Lab via `KIORLY_BASE_URL`/`KIORLY_API_URL` → `marketplaceHost()`. Dental and Radiology are already behind the circuit breaker (#46/#41). The move behind the signed port (stage 4 signed-HTTP transport, branch `agent/stage4-clients`) is the only code change this classification licenses; it touches product-repo callers that are not in my claim rows → needs the coordinator's owner assignment before any edit (no code changed here).
- **Control Center dependency:** `KIORLY_CONTROL_PLANE_URL` flag snapshot (Dental, Radiology; LKG cache). Not a marketplace dependency — leave as is.
- **Unverified, needs owner confirmation:** pharmacy `KIORLY_REFERENCE_FEED_URL`, `ERX_LEDGER_URL`; lab `KIORLY_REFERENCE_FEED_URL` (platform-hosted catalogue/ledger — marketplace or a shared platform service?).
- Account: no marketplace dependency → config only (consistent with the SP-6 N/A finding).
