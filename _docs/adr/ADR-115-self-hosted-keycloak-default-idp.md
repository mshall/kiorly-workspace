# ADR-115: Self-hosted Keycloak is the default IdP

**Status: Accepted (founder, 13 Dec 2026).** Supersedes the Cognito-as-default recommendation in Passport `Docs/IDP_SCORECARD.md` §4 and the prior AWS-region assumption that Egypt production identity would live in Cognito `eu-central-1`.

## Context

Kiorly Passport is the branded identity product. Amazon Cognito was the documented default for new deployments. The founder selected **self-hosted Keycloak** as the default issuer. Hosted TEST stays on the existing AWS test account; Egypt production identity must run in Huawei AF-Cairo (`af-north-1`) with no AWS fallback. Cognito remains a bounded bridge for existing cohorts. Clinical and business authorization stay in Kiorly products.

## Decision

1. Default IdP for **new** installs: Keycloak operated by Kiorly (not Cognito, not Auth0).
2. Placement registry (environment first, then market) is independently allowlisted. Headers and lone env vars cannot override it.
3. Hosted TEST including `test.kiorly.com` / `business.test.kiorly.com`: AWS account `990597228737`, `eu-central-1`. No Huawei TEST.
4. Production EG: Huawei `af-north-1`, gated promote. Production AE: AWS `me-central-1` overlay disabled. Production SA/other: deny until in-country choice.
5. Passport owns branding, client policy, account mapping, self-service. Keycloak issues tokens. Kiorly owns seats, clinical auth, money, consent.
6. Pin recorded in `kiorly-account/identity/keycloak/PIN.json` (26.8.2 as of 13 Dec 2026).
7. Do not delete Cognito pools; do not send new traffic to retired `*.kiorex.com` identity hosts.

## Alternatives

Cognito (previous default), Auth0, Zitadel — rejected as default by founder instruction 13 Dec 2026.

## Consequences

- New Egypt production must authenticate without Cognito/Lambda/AWS IAM for sign-in.
- AWS TEST Keycloak is infrastructure-on-AWS, not Cognito.
- Huawei apply and production DNS remain founder-gated.
- ADR-012/013 clinical-claim and OIDC contract obligations remain in force.
