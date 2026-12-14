# Control Center — Capability implementation matrix

Status column uses programme labels: PLANNED, BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, DEPLOYED_TEST, UNVERIFIED, BLOCKED.  
Classification: REUSE | ENHANCE | CONSOLIDATE | REFACTOR | BUILD | MIGRATE | DEPRECATE | BLOCKED.

| Capability | Current | Repo / module | Class | Target | Priority | Acceptance | Tests | Status |
|---|---|---|---|---|---|---|---|---|
| Unified admin SPA | ops on 2 hosts | marketplace/apps/ops | ENHANCE | Control Center shell + workspaces | P0 | Switcher; nav scoped | ops unit + control-center-ao e2e | BUILT / FIXTURE_TESTED |
| Product scopes on roles | productScope | internal-roles.ts | REFACTOR | global/marketplace/business | P0 | Every role has scope; matrix drift test | control-center-workspaces.unit | BUILT / FIXTURE_TESTED |
| marketplace_super_admin | present | auth | BUILD | Marketplace top role | P0 | 403 on Business routes | workspace deny + A–O harness | BUILT / FIXTURE_TESTED |
| business_super_admin | present | auth | BUILD | Business top role | P0 | 403 on Marketplace routes | workspace deny + A–O harness | BUILT / FIXTURE_TESTED |
| platform_owner break-glass | seeded | auth + Passport | MIGRATE | MFA, audited, rare | P0 | step-up; audit; compat alias | seats + MFA policy | BUILT / FIXTURE_TESTED |
| Route workspace tags | catalogue | control-center-workspaces | BUILD | All nav paths tagged | P0 | Untagged path fails test | catalogue test | BUILT / FIXTURE_TESTED |
| API workspace deny | wired | jwt-auth.guard | ENHANCE | FORBIDDEN_WORKSPACE + kill switch | P0 | Cross-workspace 403; FEATURE_DISABLED | unit + A–O | BUILT / FIXTURE_TESTED |
| Pay Control Center | built | pay-control | REUSE | Global Money | P0 | Unchanged parity | existing PCC tests | REUSE |
| Flags / gates | built | control-plane | ENHANCE | Flag console ownership (Business vs Marketplace) | P0 | FORBIDDEN_CONSOLE_SCOPE; list filter | flag-console.unit + control-plane.int | BUILT / FIXTURE_TESTED |
| Approvals inbox | RoleHome only | ops + internal-dashboards | BUILD | Aggregate pending counts | P0 | No invented metrics | unit + ops page | BUILT |
| Effective permissions | me roles | admin/internal/me | ENHANCE | workspaces + flagConsole | P0 | Inspectable in ops | me payload | BUILT |
| Admin search | support-lookup | ops | ENHANCE | Wrapper + masked lookup | P0 | No PHI identifiers | ops page | BUILT |
| Favorites | none | ops sessionStorage | BUILD | Command palette favorites | P1 | Session-scoped | favorites.ts | BUILT |
| Insurance CC | scaffold OFF | insurance | ENHANCE | Global module | P1 | Flag still OFF until counsel | unit | PARTIAL |
| Org / provider registry | identity modules | organization-registry | ENHANCE | Canonical registry UX | P0 | No auto-merge on name/phone | existing + add | PARTIAL |
| Provider onboarding | E09 + Connect | engines + products | REUSE | Business workspace queues | P0 | Modes A–D preserved | existing | REUSE |
| Marketplace bookings ops | /bookings | ops + API | REUSE | Marketplace workspace | P0 | Domain invariants held | existing | REUSE |
| Subscription / plans | kiorly-plans | API + ops | REUSE | Business commercial | P0 | Maker-checker; versioned | existing | REUSE |
| Commissions | marketplace + ledger | commissions | REUSE | Split workspace money | P0 | Draft vs publish | existing | REUSE |
| Messaging Hub admin | comms | API + ops | REUSE | Global / Ops | P0 | No PHI in templates | existing | REUSE |
| Executive dashboard | /executive | ops | ENHANCE | Aggregates only; no PHI | P0 | Aggregates only; no fabricated GMV | control-center-ao e2e | BUILT / FIXTURE_TESTED |
| Support ticketing | support-lookup only | ops + Prisma | BUILD | Masked tickets + audit | P1 | No PHI; ref optional | control-center-p12.unit | BUILT / FIXTURE_TESTED |
| JIT elevation | none | jwt-auth + Prisma | BUILD | Time-boxed role grants | P1 | Step-up; no self-grant | control-center-p12.unit | BUILT / FIXTURE_TESTED |
| Country ABAC | market packs | control-center-p12 | ENHANCE | EG pilot scopes | P2 shell | Cross-country deny | control-center-p12.unit | BUILT / FIXTURE_TESTED |
| CMS hub | SEO + plans pages | ops | CONSOLIDATE | One content entry | P1 | Links existing modules | ops page | BUILT |
| Commercial simulate | none | ops + API | BUILD | Dry-run SIMULATED only | P2 | No money writes | control-center-p12.unit | BUILT / FIXTURE_TESTED |
| Privileged MFA pool | step-up exists | account + auth | ENHANCE | Staff pool verified | P0 | MFA required for owners | BLOCKED if infra missing | UNVERIFIED |
| Live Pay / PSP | Gate D OPEN | pay | BLOCKED | Sandbox then prod | — | Founder + counsel | — | BLOCKED |
| AI admin features | removed / excluded | — | DEPRECATE path | Out of scope | — | No new AI | — | N/A |
| Legacy dual Super Admin apps | never existed | — | — | Keep one app | — | — | — | N/A |
| Legacy unscoped day-to-day SA | migration-preview | auth + ops | DEPRECATE | Migrate accounts | P0→P1 | Mapping dry-run | migration-preview API | BUILT / FIXTURE_TESTED (dry-run) |

## Dependencies

- Passport admin clients and MFA pool (account repo) for full PAM.
- Vertical products remain SoR for clinical state.
- Workspace docs + marketplace code must stay in sync (handoff §12).
