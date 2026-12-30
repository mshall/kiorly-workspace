# kx-test (identifier test). REAL data at small scale: the real clinic organisation on the existing AWS Clinic plus tagged dummy data.
# Real-data hygiene applies even here: encrypted volumes, private database, daily dump and snapshots, no public database port.
# No secret values in this file. Hosts come from the registry; none is typed here.
provider_name = "aws"
aws_region    = "eu-central-1"

enable_custom_domains = true # phase 2: NS delegation verified 27 Nov 2026 (test.kiorex.com and test.kiorly.com)
create_dns_zones      = true

services = {
  "kiorex.api"         = { type = "api" }
  "kiorex.webhooks"    = { type = "api" }
  "kiorex.passport"    = { type = "api" }
  "kiorex.marketplace" = { type = "static", with_api = true, redirect_to_service = "kiorly.marketing" } # the patient web calls /api/* on its own origin (apps/web has no API base URL setting)
  "kiorex.admin"       = { type = "static", with_api = true, redirect_to_service = "kiorly.admin" }     # LEGACY marketplace admin host (D-admin-single-origin): page visits answer a temporary 302 to the canonical admin origin; /api, assets and /.well-known are served as before; Passport callbacks stay registered until the canonical origin is verified
  "kiorly.pharmacies"  = { type = "static", with_api = true, api_paths = ["/marketplace/*"] }           # signed Kiorex partner API (outside /api/v1 by contract)
  "kiorly.labs"        = { type = "static", with_api = true, api_paths = ["/marketplace/*"] }
  "kiorly.marketing"   = { type = "static", with_api = true, api_service = "kiorex.marketplace", rewrite = "spa-prerender" } # test.kiorly.com is the PATIENT site (11 Dec 2026): the same build as kiorex.marketplace, SPA + /api/* to the platform. Business moved to business.test
  "kiorly.business"    = { type = "static", with_api = false, rewrite = "directory" }                                        # Landing V3: the same site on business.test.kiorly.com
  "kiorly.admin"       = { type = "static", with_api = true, api_service = "kiorex.admin" }                                  # CANONICAL admin origin (admin.test.kiorly.com): one Control Center build, three workspace entry routes /global /marketplace /business; /api/* to the platform API
  "kiorly.app"         = { type = "static", with_api = false, idp_proxy = true }                                             # apps/kiorly-home (ADR-038): SPA fallback to /index.html for /signin and /signin/<product>; /idp/* proxied to Passport (workspaces call has no CORS); product APIs directly (CORS)
  # 3 Dec 2026 (founder approval): Radiology and Dental on kx-test. Type api: the web container serves /app/ and proxies its own API, so every path
  # goes to the origin. Covered by the existing *.test.kiorly.com certificate; no S3 site bucket. The Orthanc image archive stays off.
  "kiorly.radiology" = { type = "api" }
  "kiorly.dental"    = { type = "api" }
  "kiorly.sites"     = { type = "api" } # APPLIED 25 Dec 2026 (S10; distribution E4GM2GKS3SOMY, DNS A/AAAA sites-origin + 5xx alarm + CI invalidation + report-only CSP; workspace state serial 83; validated 29 Dec 2026 Q-448). Origin host of the provider-site edge (sites-origin.test.kiorly.com); existing *.test.kiorly.com certificate; no S3 bucket; Caddy route stays off until KX_SITES_ROUTE=on (founder gate)
}

# R1 (Control Center recovery): api.test.kiorly.com is the canonical API host; same backend as kiorex.api (X-Kx-Service stays kiorex.api).
# The legacy API host stays as a temporary compatibility host on its existing distribution.
# Legacy hosts are decommissioned on TEST (20 Dec 2026): the ids stay only as backend ids and the X-Kx-Service header values. Their old distributions are unmanaged shells (deleted later).
retired_services = ["kiorex.api", "kiorex.webhooks", "kiorex.marketplace", "kiorex.admin"]

extra_ci_site_buckets = ["kx-test-site-kiorex-marketplace-990597228737", "kx-test-site-kiorex-admin-990597228737", "kx-test-site-kiorly-marketplace-990597228737"] # unmanaged buckets the deploy workflow still syncs to (marketplace PR #450 moves it to the Kiorly one); delete the two old entries with the buckets

api_host_aliases = { "kiorly.api" = "kiorex.api", "kiorly.widget" = "kiorex.api", "kiorly.webhooks" = "kiorex.webhooks" } # one backend (the platform API); kiorly.widget is the booking widget host book.test.kiorly.com, needs the WIDGET_HOST release

# D-admin-single-origin: marketplace.admin.test.kiorly.com and business.admin.test.kiorly.com answer 302 to the fixed entry routes on admin.test.kiorly.com (one edge function, no app).
admin_alias_redirect = {
  enabled = true
  aliases = { marketplace = "/marketplace", business = "/business" }
}

# W210 (24 Dec 2026): "provider" is a repository of its own for the independent Provider service image (tags <sha>-provider-svc, <sha>-provider-migrate). Until now it shared
# "platform", whose "keep the newest 15" rule expired the pinned Provider tag one day after the release (kx-test deploy run 51566733893). ECR cannot protect a sparse
# release tag inside a busy repository (tag pattern lists are ANDed, there is no negation, and a count rule counts images kept by an earlier rule again; MEASURED with
# start-lifecycle-policy-preview), so the release images get their own repository and their own, longer retention. The images, workflows and compose file move in follow-up PRs.
images                   = ["platform", "passport", "pharmacy-api", "lab-api", "radiology-api", "radiology-web", "dental-api", "dental-web", "provider"]
retention_count_by_image = { provider = 30 }
databases                = ["platform", "passport", "pharmacy", "lab", "radiology", "dental", "kiorly_provider"]
# AH-C2 N2 (W553): the Provider's own database. Its secret bag /kx/test/kiorly_provider was created before OpenTofu knew it (W545, flag-snapshot credentials; the database password
# key lives in the postgres bag, W536); import.tf adopts it. The running host does not change (user_data is in ignore_changes).
adopted_secret_names = ["kiorly_provider"]

compute = {
  instance_type  = "t4g.medium" # 2 vCPU / 4 GB Graviton. t4g.small (2 GB) works only with swap; see README sizing.
  vcpus          = 2
  memory_gb      = 4
  arch           = "arm64"
  root_volume_gb = 50
  host_count     = 1
  deploy_mode    = "ssm"
}

database = {
  mode                    = "host" # PostgreSQL in a container on the host, data on its own encrypted volume, never publicly reachable
  data_volume_gb          = 20
  snapshot_retention_days = 7
  backup_retention_days   = 30
}

edge = {
  price_class = "PriceClass_100"
  waf_enabled = false
  noindex     = true
}

alert_emails       = ["admin@kiorly.com"] # role address (Google Group), not personal; budget and alarm notifications
monthly_budget_usd = 60
budget_scope       = "tag" # needs the EnvTag cost allocation tag activated once in Billing (founder step), else use "account"

github_repos = [
  "mshall/kiorex-platform",
  "mshall/kiorex-account",
  "mshall/kiorly-pharmacy",
  "mshall/kiorly-lab",
]
extra_oidc_subjects = [
  "repo:mshall/kiorly-provider-services:ref:refs/heads/main",
  "repo:mshall@2468189/kiorly-provider-services@1503511827:ref:refs/heads/main",
  # kiorly-provider-sites deploys the snapshot server image to TEST from main only (W496; same pattern as the provider repo)
  "repo:mshall/kiorly-provider-sites:ref:refs/heads/main",
  "repo:mshall@2468189/kiorly-provider-sites@1509242042:ref:refs/heads/main",
]
create_github_oidc_provider = false # the account already has token.actions.githubusercontent.com (used by the Clinic); it is only referenced

# READ-ONLY reference to the live Clinic. Never managed, imported or modified here; the Clinic has its own CDK stack.
clinic_distribution_id  = "E1DE0H2K3M17YL"
clinic_apprunner_domain = "qdmz9f29cb.eu-central-1.awsapprunner.com" # technical name of the live Clinic App Runner service (origin of /api and /marketplace for the new Clinic host)

# Clinic API egress (28 Nov 2026): NAT instance (t4g.nano, Elastic IP, recovery alarms, about 7 USD per month) instead of the managed NAT gateway
# (about 36 USD). Rollback to the gateway: clinic_egress_gateway_enabled = true, clinic_egress_route_via = "gateway", apply, then
# clinic_egress_instance_enabled = false. See infra/tofu/docs/DEPLOY_LOG_kx-test_clinic_access.md.
clinic_egress_instance_enabled = true
clinic_egress_route_via        = "instance"
clinic_egress_gateway_enabled  = false
