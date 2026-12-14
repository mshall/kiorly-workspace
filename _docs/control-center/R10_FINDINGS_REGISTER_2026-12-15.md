# Review-10 Findings Register — Control Center (15 Dec 2026)

**Authority:** Independent Review 10 Master Directive (R10-01..R10-28).  
**Tip baseline (revalidated):** Marketplace **`c292678e` tip-`DEPLOYED_TEST`** (CI [`49410389428`](https://github.com/mshall/kiorly-marketplace/actions/runs/49410389428) SUCCESS + Deploy [`49415588772`](https://github.com/mshall/kiorly-marketplace/actions/runs/49415588772) SUCCESS); Account **`e03235c8` tip-`DEPLOYED_TEST`**; Workspace tip **`149d15a3`**.  
**Rules:** evidence labels only; Cognito default; Keycloak cutover OFF; no invented PASS; **not** 9.9.  
**Canonical acceptance:** [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) (150 cases). Drifted fixture claims preserved as `REG-*`.

| ID | Finding (short) | Priority | Status | Tip evidence / residual |
|---|---|---|---|---|
| R10-01 | Subscription intelligence uses onboarding `subscriptionReady`/`payReady`, not billing SoR | P0 | OPEN | Code: `commercialStatusOf` in `control-center-provider-360.ts` on tip `c292678e`. Worker in flight. |
| R10-02 | `loginOpts()` hardcodes null / unavailable | P0 | OPEN | Code: `control-center-provider-360.service.ts` tip `c292678e`. FA-18 for live Passport signal. Worker in flight. |
| R10-03 | CMS resource ABAC incomplete (surface ≠ country/resource) | P0 | OPEN | `opsSummary` surface-scoped on tip; country/resource ABAC residual. Worker in flight. |
| R10-04 | Commercial flat-role `comCapabilities(u.roles)` | P0 | OPEN | `control-center-commercial-management*.ts` tip. Worker in flight. |
| R10-05 | Bulk owner assignment accepts arbitrary `ownerSub` via direct DB | P0 | OPEN | `bulk` ASSIGN_OWNER path tip. Worker in flight. |
| R10-06 | `EXPORT_SELECTION` returns rows inline (bypass secure export) | P0 | OPEN | Provider 360 bulk export tip. Worker in flight. |
| R10-07 | Acceptance definition drift (COM/PROV/CMS AT titles) | P0 | IN_PROGRESS | Manifest + register restore this PR; regressions → `REG-*`. |
| R10-08 | Visual page builder incomplete | P0 | OPEN | Constrained block validation only on tip #273 lineage. |
| R10-09 | Digital asset management incomplete | P0 | OPEN | Metadata validate only; no durable DAM. |
| R10-10 | Public CMS publish + rollback hosted proof | P0 | OPEN | CMS-AT06–08 `UNVERIFIED`; FA-16 flag enable. |
| R10-11 | Package lifecycle across six verticals | P0 | OPEN | Catalogue panels ≠ lifecycle. |
| R10-12 | Pricing/discount lifecycle depth | P0 | OPEN | Offers/proposals reuse; full lifecycle residual. |
| R10-13 | Price-to-checkout consistency | P0 | OPEN | Synthetic E2E residual. |
| R10-14 | Trial/subscription lifecycle via domain commands | P0 | OPEN | Not Control Center-only simulation. |
| R10-15 | Dental commercial admin API connectivity | P0 | OPEN | SoR read `#272` tip; admin URL config present; full connect residual. |
| R10-16 | Provider registry in-memory portfolio pagination | P0 | OPEN | `list()` maps all facts then paginates. Worker with R10-01. |
| R10-17 | Provider acquisition CRM write lifecycle | P0 | OPEN | Prospect ≠ registered provider residual. |
| R10-18 | Provider 360 operational workflows depth | P0 | OPEN | Tabs/summary on tip; action depth residual. |
| R10-19 | Configurable activity policies | P0 | OPEN | Hard thresholds / CS thresholds only. |
| R10-20 | Automated provider follow-up workflows | P0 | OPEN | Not qualified. |
| R10-21 | Recovery readiness probes are config-shaped | P0 | OPEN | Account tip `e03235c8` #82 packaging; real probes residual. |
| R10-22 | Multi-provider hosted qualification | P0 | OPEN | Cognito default; Keycloak cutover OFF; K-suite hosted UNVERIFIED. |
| R10-23 | Privileged MFA + legacy role retirement | P0 | OPEN | FA-03/FA-19; `LEGACY_BROAD` not flipped. |
| R10-24 | Universal ABAC call-site completion | P0 | OPEN | Partial; CMS/COM/PROV residuals. |
| R10-25 | Runtime flag defaults vs evidence (COM default ON) | P0 | IN_PROGRESS | `commercialManagementEnabled` defaults ON when env absent. Worker in flight. |
| R10-26 | Original 104 acceptance cases restore + execute | P0 | IN_PROGRESS | Definitions restored in manifest; execution NOT_STARTED. |
| R10-27 | Authenticated UI/UX / performance / reliability | P0 | OPEN | Not signed-in qualified. |
| R10-28 | Latest qualified AWS deployment verification | P0 | PARTIAL | Tip Deploy SUCCESS recorded for MP/Account; signed-in smoke residual. |

## Explicit non-claims

- No module score **9.9**.
- No hosted A–Z / IDP / K / CMS-AT06–08 / COM / PROV **PASS**.
- No live Keycloak cutover, Gate D, live Pay/messaging, or invented Egypt PlanPrice amounts.
