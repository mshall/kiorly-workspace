# Review-10 Findings Register — Control Center (15 Dec 2026)

**Authority:** Independent Review 10 Master Directive (R10-01..R10-28).  
**Tip baseline (revalidated):** Marketplace **`c292678e` tip-`DEPLOYED_TEST`** (CI [`49410389428`](https://github.com/mshall/kiorly-marketplace/actions/runs/49410389428) SUCCESS + Deploy [`49415588772`](https://github.com/mshall/kiorly-marketplace/actions/runs/49415588772) SUCCESS); Account **`e03235c8` tip-`DEPLOYED_TEST`**; Workspace tip **`149d15a3`**.  
**Rules:** evidence labels only; Cognito default; Keycloak cutover OFF; no invented PASS; **not** 9.9.  
**Canonical acceptance:** [`CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml`](./CANONICAL_ACCEPTANCE_MANIFEST_R10_2026-12-15.yaml) (150 cases). Drifted fixture claims preserved as `REG-*`.

| ID | Finding (short) | Priority | Status | Tip evidence / residual |
|---|---|---|---|---|
| R10-01 | Subscription intelligence uses onboarding proxies, not billing SoR | P0 | IN_PROGRESS | MP [#279](https://github.com/mshall/kiorly-marketplace/pull/279) OPEN — `subscriptionStatus` vs readiness; CI pending. |
| R10-02 | `loginOpts()` hardcodes null / unavailable | P0 | IN_PROGRESS | MP [#281](https://github.com/mshall/kiorly-marketplace/pull/281) OPEN — `ActivitySignalPort` → ACTIVITY_UNKNOWN; live Passport = FA-18. |
| R10-03 | CMS resource ABAC incomplete | P0 | IN_PROGRESS | MP [#280](https://github.com/mshall/kiorly-marketplace/pull/280) OPEN — CMS scope ABAC; CI pending. |
| R10-04 | Commercial flat-role `comCapabilities` | P0 | IN_PROGRESS | Same [#280](https://github.com/mshall/kiorly-marketplace/pull/280) — COM resource ABAC. |
| R10-05 | Bulk owner assignment accepts arbitrary `ownerSub` | P0 | IN_PROGRESS | MP [#282](https://github.com/mshall/kiorly-marketplace/pull/282) OPEN — CS `packageAssignOwner`. |
| R10-06 | `EXPORT_SELECTION` bypasses secure export | P0 | IN_PROGRESS | Same [#282](https://github.com/mshall/kiorly-marketplace/pull/282); residual: dedicated `provider_registry` export domain. |
| R10-07 | Acceptance definition drift | P0 | IN_PROGRESS | Workspace [#189](https://github.com/mshall/kiorly-workspace/pull/189) — definitions restored; CI green; execution still NOT_STARTED. |
| R10-08 | Visual page builder incomplete | P0 | OPEN | Constrained block validation only on tip #273 lineage. |
| R10-09 | Digital asset management incomplete | P0 | OPEN | Metadata validate only; no durable DAM. |
| R10-10 | Public CMS publish + rollback hosted proof | P0 | OPEN | CMS-AT06–08 `UNVERIFIED`; FA-16 flag enable. |
| R10-11 | Package lifecycle across six verticals | P0 | OPEN | Catalogue panels ≠ lifecycle. |
| R10-12 | Pricing/discount lifecycle depth | P0 | OPEN | Offers/proposals reuse; full lifecycle residual. |
| R10-13 | Price-to-checkout consistency | P0 | OPEN | Synthetic E2E residual. |
| R10-14 | Trial/subscription lifecycle via domain commands | P0 | OPEN | Not Control Center-only simulation. |
| R10-15 | Dental commercial admin API connectivity | P0 | IN_PROGRESS | MP [#283](https://github.com/mshall/kiorly-marketplace/pull/283) + Dental [#33](https://github.com/mshall/kiorly-dental/pull/33) OPEN (stack on #278); FA-11 amounts remain founder. |
| R10-16 | Provider registry in-memory portfolio pagination | P0 | IN_PROGRESS | Incremental in [#279](https://github.com/mshall/kiorly-marketplace/pull/279) (`ORG_INDEX_PAGE`); enriched-filter residual. |
| R10-17 | Provider acquisition CRM write lifecycle | P0 | OPEN | Prospect ≠ registered provider residual. |
| R10-18 | Provider 360 operational workflows depth | P0 | OPEN | Tabs/summary on tip; action depth residual. |
| R10-19 | Configurable activity policies | P0 | OPEN | Hard thresholds / CS thresholds only. |
| R10-20 | Automated provider follow-up workflows | P0 | OPEN | Not qualified. |
| R10-21 | Recovery readiness probes are config-shaped | P0 | OPEN | Account tip `e03235c8` #82 packaging; real probes residual. |
| R10-22 | Multi-provider hosted qualification | P0 | OPEN | Cognito default; Keycloak cutover OFF; K-suite hosted UNVERIFIED. |
| R10-23 | Privileged MFA + legacy role retirement | P0 | OPEN | FA-03/FA-19; `LEGACY_BROAD` not flipped. |
| R10-24 | Universal ABAC call-site completion | P0 | OPEN | Partial; #280 advances CMS/COM; other call sites residual. |
| R10-25 | Runtime flag defaults vs evidence (COM default ON) | P0 | IN_PROGRESS | MP [#278](https://github.com/mshall/kiorly-marketplace/pull/278) OPEN — COM default OFF when env absent. |
| R10-26 | Original 104 acceptance cases restore + execute | P0 | IN_PROGRESS | Definitions in #189; execution NOT_STARTED. |
| R10-27 | Authenticated UI/UX / performance / reliability | P0 | OPEN | Not signed-in qualified. |
| R10-28 | Latest qualified AWS deployment verification | P0 | PARTIAL | Tip Deploy SUCCESS recorded for MP/Account; signed-in smoke residual; R10 PRs not yet tip-Deployed. |

## Explicit non-claims

- No module score **9.9**.
- No hosted A–Z / IDP / K / CMS-AT06–08 / COM / PROV **PASS**.
- No live Keycloak cutover, Gate D, live Pay/messaging, or invented Egypt PlanPrice amounts.
- OPEN PRs are **not** tip-`DEPLOYED_TEST` until merge + Deploy SUCCESS.
