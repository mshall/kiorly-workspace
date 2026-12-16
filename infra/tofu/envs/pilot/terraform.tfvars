# kx-pilot (identifier pilot). Same design as kx-test, larger scale, production-grade controls. REAL data.
# Founder decision 27 Nov 2026: pilot is its own stack (ADR-059 had pilot on the prod data plane; see README "Pilot and the ADR").
provider_name  = "aws"
aws_region     = "eu-central-1"
aws_account_id = "990597228737" # founder, 17 Dec 2026: build pilot on the current AWS account now; everything moves to Huawei Cloud later

enable_custom_domains = false
create_dns_zones      = true

services = {
  "kiorex.api"      = { type = "api" }
  "kiorex.webhooks" = { type = "api" }
  "kiorex.passport" = { type = "api" }
  # Kiorly hosts only: the legacy marketplace and admin hosts of kx-test are not created here.
  "kiorly.marketing"  = { type = "static", with_api = true, api_service = "kiorex.marketplace", rewrite = "spa-prerender" }
  "kiorly.business"   = { type = "static", with_api = false, rewrite = "directory" }
  "kiorly.admin"      = { type = "static", with_api = true, api_service = "kiorex.admin" }
  "kiorly.app"        = { type = "static", with_api = false, idp_proxy = true }
  "kiorly.pharmacies" = { type = "static", with_api = true, api_paths = ["/marketplace/*"] }
  "kiorly.labs"       = { type = "static", with_api = true, api_paths = ["/marketplace/*"] }
  "kiorly.radiology"  = { type = "api" }
  "kiorly.dental"     = { type = "api" }
}

# D-admin-single-origin, PREPARED ONLY: see envs/prod/terraform.tfvars. Not enabled for pilot.
admin_alias_redirect = {
  enabled = false
  aliases = { marketplace = "/marketplace", business = "/business" }
}

images    = ["platform", "passport", "pharmacy-api", "lab-api", "radiology-api", "radiology-web", "dental-api", "dental-web"]
databases = ["platform", "passport", "pharmacy", "lab", "radiology", "dental"]

compute = {
  instance_type  = "t4g.large" # 2 vCPU / 8 GB
  vcpus          = 2
  memory_gb      = 8
  arch           = "arm64"
  root_volume_gb = 40
  host_count     = 1
  deploy_mode    = "ssm"
}

database = {
  mode                    = "host"
  data_volume_gb          = 60
  snapshot_retention_days = 14
  backup_retention_days   = 60
}

edge = {
  price_class = "PriceClass_100"
  waf_enabled = true
  noindex     = true # noindex until general availability (PILOT_ENVIRONMENT_STRATEGY)
}

alert_emails       = ["admin@kiorex.com"] # role address, same as kx-test
monthly_budget_usd = 150
budget_scope       = "tag" # shared account: count only EnvTag=kx-pilot

github_repos = [
  "mshall/kiorex-platform",
  "mshall/kiorex-account",
  "mshall/kiorly-pharmacy",
  "mshall/kiorly-lab",
  "mshall/kiorly-radiology",
  "mshall/kiorly-dental",
]
create_github_oidc_provider = false # shared account: the provider already exists
clinic_distribution_id      = ""
