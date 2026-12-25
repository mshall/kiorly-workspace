variable "provider_name" {
  type        = string
  description = "Cloud this environment runs on: aws | huawei. The ONLY switch; every capability module has the same interface on both."
  validation {
    condition     = contains(["aws", "huawei"], var.provider_name)
    error_message = "provider_name must be aws or huawei."
  }
}
variable "env_id" {
  type        = string
  description = "Registry environment id: test | pilot | prod (dev and staging are reserved names, not provisioned)."
  validation {
    condition     = contains(["test", "pilot", "prod"], var.env_id)
    error_message = "Only test, pilot and prod are provisioned (ADR-059)."
  }
}
variable "registry_file" {
  type        = string
  description = "Path to _docs/registry/service-url-registry.yaml (the single source of truth for hosts)."
}
variable "region" {
  type        = string
  description = "Cloud region of the data plane (AWS region or Huawei region id). Verify Egypt residency yourself for Huawei."
}
variable "tags" {
  type    = map(string)
  default = {}
}

# ---- what is deployed ---------------------------------------------------------------------------------------------------------------
variable "services" {
  type = map(object({
    type                = string                     # api = gateway/idp behind the CDN, routed by header; static = web bundle in object storage
    with_api            = optional(bool, true)       # static only: also proxy same-origin /api/* to the host
    api_paths           = optional(list(string), []) # static with_api only: extra path patterns routed to the host besides /api/* (e.g. /marketplace/* for the signed partner API)
    api_service         = optional(string, "")       # static with_api only: X-Kx-Service value the origin routes on; empty = the service id itself (set it when the host serves another service's app, e.g. kiorly.admin -> kiorex.admin)
    redirect_to_service = optional(string, "")       # page visits answer 302 to that service (a retired host); /api, assets and /.well-known are served as before
    rewrite             = optional(string, "spa")    # spa = any path without a dot serves /index.html; spa-prerender = the same, plus a language shell per URL (/ar, /en, ?lang=) for link previews; directory = /x/ and /x serve /x/index.html (multi-page sites) and missing pages answer /404.html
    idp_proxy           = optional(bool, false)      # static only (AWS): same-origin /idp/* is sent to the Passport origin with the /idp prefix removed (Kiorly Home: the Passport workspaces call has no CORS)
    indexable           = optional(bool, false)      # static only (AWS): this host MAY be indexed by search engines (public marketing site). Everything else always sends X-Robots-Tag noindex, even in production. Only effective when edge.noindex is false (the environment is a launch environment)
  }))
  description = "Registry service ids this environment deploys. Hostnames come from the registry, never from here."
  validation {
    condition     = alltrue([for s in values(var.services) : contains(["api", "static"], s.type)])
    error_message = "service type must be api or static."
  }
}
variable "images" {
  type        = list(string)
  description = "Container image names to create repositories for (built from each product repo's Dockerfile)."
}
variable "retention_count_by_image" {
  type        = map(number)
  default     = {}
  description = "Per-repository override of the registry retention count (AWS only), see modules/container_registry/aws. Default {} = unchanged."
}
variable "databases" {
  type        = list(string)
  description = "One database (and one secret bag) per product: platform, passport, pharmacy, lab."
}
variable "adopted_secret_names" {
  type        = list(string)
  default     = []
  description = "Subset of databases whose secret bag already exists (created outside OpenTofu) and is adopted by an import block, AWS only. Default [] = unchanged."
}

# ---- custom domains -----------------------------------------------------------------------------------------------------------------
variable "enable_custom_domains" {
  type        = bool
  default     = false
  description = "false: run on default CDN host names (no certificates, no DNS records). true: certificates + DNS records + CDN aliases from the registry. Needs the registrar NS delegation first."
}
variable "create_dns_zones" {
  type        = bool
  default     = true
  description = "Create the hosted zones so the founder can read the NS values early. Costs about USD 0.50 per zone per month."
}

# ---- sizing -------------------------------------------------------------------------------------------------------------------------
variable "compute" {
  type = object({
    instance_type  = optional(string, "t4g.medium")
    vcpus          = optional(number, 2)
    memory_gb      = optional(number, 4)
    arch           = optional(string, "arm64")
    root_volume_gb = optional(number, 30)
    host_count     = optional(number, 1)
    key_pair       = optional(string, "")
    deploy_mode    = optional(string, "ssm")
  })
  default = {}
}
variable "database" {
  type = object({
    mode                    = optional(string, "host")
    data_volume_gb          = optional(number, 20)
    snapshot_retention_days = optional(number, 7)
    backup_retention_days   = optional(number, 30)
    managed_instance_class  = optional(string, "db.t4g.micro")
    managed_storage_gb      = optional(number, 20)
    managed_multi_az        = optional(bool, false)
    managed_backup_days     = optional(number, 7)
    managed_password_secret = optional(string, "")
    engine_version          = optional(string, "16")
  })
  default = {}
}
variable "network" {
  type = object({
    vpc_cidr = optional(string, "10.40.0.0/16")
  })
  default = {}
}
variable "edge" {
  type = object({
    price_class    = optional(string, "PriceClass_100")
    waf_enabled    = optional(bool, false)
    waf_rate_limit = optional(number, 1000)
    noindex        = optional(bool, true)
  })
  default = {}
}
variable "origin_allow_cidrs" {
  type        = list(string)
  default     = []
  description = "Huawei (and any cidrs mode): sources allowed to reach the origin port. Ignored on AWS (CloudFront prefix list)."
}

# ---- operations ---------------------------------------------------------------------------------------------------------------------
variable "alert_emails" {
  type        = list(string)
  default     = []
  description = "Budget and alarm recipients. Empty list = no subscriptions (budget and alarms are skipped when empty)."
}
variable "monthly_budget_usd" {
  type    = number
  default = 60
}
variable "budget_scope" {
  type    = string
  default = "tag"
}
variable "github_repos" {
  type        = list(string)
  default     = []
  description = "owner/name of the product repos allowed to deploy this environment through GitHub OIDC (AWS)."
}
variable "extra_oidc_subjects" {
  type        = list(string)
  default     = []
  description = "Additional OIDC subject patterns (full token sub values) allowed to assume the CI role, appended after the per-repo environment subjects. Mirrors grants already live (e.g. a repo that deploys from ref main)."
}
variable "create_github_oidc_provider" {
  type    = bool
  default = false
}
variable "admin_alias_redirect" {
  type = object({
    enabled = optional(bool, false)
    aliases = optional(map(string), { marketplace = "/marketplace", business = "/business" })
  })
  default     = {}
  description = "D-admin-single-origin: redirect-only alias hosts <label>.<canonical admin host> answering 302 to the fixed entry route on the canonical admin origin (registry service kiorly.admin). OFF by default; AWS only; needs enable_custom_domains and the kiorly.admin service."
}
variable "clinic_distribution_id" {
  type        = string
  default     = ""
  description = "READ-ONLY reference to the live Clinic CloudFront distribution (managed by its own CDK stack). Used only by a data source; never imported, modified or destroyed."
}

# ---- eRx signing key (ADR-066, backlog P1-6). OFF by default: nothing is created until a human sets enabled = true in an env and applies. One key per market and environment.
variable "erx_signing" {
  type = object({
    enabled                    = bool
    market                     = optional(string, "EG")
    account_id                 = optional(string, "")
    signer_principal_arns      = optional(list(string), [])
    signer_agency_ids          = optional(list(string), [])
    break_glass_principal_arns = optional(list(string), [])
  })
  default     = { enabled = false }
  description = "The asymmetric key that signs electronic prescriptions. A paid resource: creating it is a human step. AWS uses signer_principal_arns and account_id, Huawei uses signer_agency_ids."
}

# ---- managed DICOM archive object storage (ADR-105); off unless the environment opts in --------------------------------------------
variable "enable_imaging_archive" {
  type        = bool
  default     = false
  description = "true creates the private, KMS-encrypted, versioned imaging bucket (S3 or OBS) the Orthanc archive writes to, and gives the host role access."
}
variable "imaging_archive" {
  type = object({
    infrequent_after_days = optional(number, 90)
    archive_after_days    = optional(number) # AWS default 365 (Glacier Instant Retrieval), Huawei default 0 (COLD needs a restore)
    expire_after_days     = optional(number) # null = never deleted by lifecycle (set only from the market's legal retention period)
    huawei_kms_key_id     = optional(string, "")
  })
  default = {}
}
variable "api_host_aliases" {
  type        = map(string)
  default     = {}
  description = "Additional canonical API hosts: registry service id (host generated from the registry) => backend API service id whose X-Kx-Service the origin sees. Each gets its own CDN distribution (one certificate per distribution) plus A/AAAA alias records, and the backend service must be in services with type api. AWS only; needs enable_custom_domains."
  validation {
    condition     = alltrue([for k, v in var.api_host_aliases : !contains(keys(var.services), k) && contains(keys(var.services), v)])
    error_message = "api_host_aliases keys must not be deployed services and every value must be a deployed api service."
  }
}

variable "directory_rewrite_file" {
  type    = string
  default = ""
}
variable "spa_rewrite_file" {
  type    = string
  default = ""
}

variable "retired_services" {
  type        = list(string)
  default     = []
  description = "Services whose legacy host is decommissioned: still valid as backend ids (api_host_aliases values, api_service header), but no distribution, DNS record or bucket is managed for them."
}

variable "extra_ci_site_buckets" {
  type        = list(string)
  default     = []
  description = "Site buckets outside this stack that the CI role may still sync to (for example the retired site buckets until the deploy workflow stops using them, and the Kiorly marketplace bucket)."
}

variable "restore_reader_enabled" {
  type        = bool
  default     = false
  description = "Create the optional read-only backup restore role (D-AF design, TEST only; default false = nothing is created)."
}
variable "restore_reader_principal_arns" {
  type        = list(string)
  default     = []
  description = "The ONE principal allowed to assume the restore role (empty by default; pass at plan time, never committed)."
}
