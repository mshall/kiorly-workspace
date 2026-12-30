# PRODUCTION on Huawei Cloud Egypt: SKELETON. Plan-only. Nothing here is applied until the founder says go (deploy hold, 19 Dec 2026).
# Shape: two application groups (marketplace, provider) plus a platform group, three RDS PostgreSQL instances, ELB with host routing, KMS, CSMS, SWR, CTS/LTS.
# Reuses the existing Huawei capability modules unchanged (network, secrets, container_registry, compute_host, monitoring_alarms).
locals {
  prefix        = var.env_tag
  sec_pfx       = "/kx/prod"
  all_tags      = merge(var.tags, { EnvTag = var.env_tag, ManagedBy = "opentofu" })
  deploy_bucket = "${local.prefix}-deploy"
  backup_bucket = "${local.prefix}-backups"
  # Q-533: include the names-only per-service env allowlists (deploy/env/*.template) with the host files.
  host_files = merge(
    {
      for f in fileset("${path.module}/../../deploy/host", "*") : f => file("${path.module}/../../deploy/host/${f}")
      if f != "cloud-init.yaml.tftpl" && !endswith(f, ".md")
    },
    { for f in fileset("${path.module}/../../deploy/env", "*.template") : f => file("${path.module}/../../deploy/env/${f}") },
  )
}

module "network" {
  source                 = "../../modules/network/huawei"
  name_prefix            = local.prefix
  tags                   = local.all_tags
  vpc_cidr               = var.vpc_cidr
  az_count               = 2
  create_private_subnets = true
  region                 = var.huawei_region
}

resource "huaweicloud_kms_key" "env" {
  key_alias        = "${local.prefix}-env"
  key_description  = "Encrypts ${local.prefix} secrets, volumes, buckets"
  rotation_enabled = true
  pending_days     = "30"
  tags             = local.all_tags
}

module "registry" {
  source             = "../../modules/container_registry/huawei"
  name_prefix        = local.prefix
  tags               = local.all_tags
  env                = "prod"
  region             = var.huawei_region
  images             = var.images
  deploy_bucket_name = local.deploy_bucket
}

module "secrets" {
  source          = "../../modules/secrets/huawei"
  name_prefix     = local.prefix
  tags            = local.all_tags
  secrets_prefix  = local.sec_pfx
  names           = var.secret_names
  kms_key_id      = huaweicloud_kms_key.env.id
  set_edge_secret = false
}

module "host" {
  for_each           = var.hosts
  source             = "../../modules/compute_host/huawei"
  name_prefix        = "${local.prefix}-${each.key}"
  tags               = merge(local.all_tags, { HostGroup = each.key })
  env                = "prod"
  region             = var.huawei_region
  vpc_id             = module.network.vpc_id
  subnet_ids         = module.network.public_subnet_ids
  host_count         = each.value.host_count
  arch               = each.value.arch
  instance_type      = ""
  vcpus              = each.value.vcpus
  memory_gb          = each.value.memory_gb
  root_volume_gb     = each.value.root_volume_gb
  kms_key_id         = huaweicloud_kms_key.env.id
  cdn_ingress        = "cidrs"
  origin_allow_cidrs = var.origin_allow_cidrs
  deploy_mode        = "poll"
  deploy_bucket_name = "${local.deploy_bucket}-${each.key}"
  backup_bucket_name = local.backup_bucket
  secrets_prefix     = local.sec_pfx
  registry_url       = module.registry.registry_url
  databases          = []
  database_mode      = "managed"
  host_files         = local.host_files
  origin_port        = 80
}

module "databases" {
  source                    = "../../modules/huawei_split/rds_split"
  name_prefix               = local.prefix
  tags                      = local.all_tags
  vpc_id                    = module.network.vpc_id
  subnet_id                 = module.network.private_subnet_ids[0]
  kms_key_id                = huaweicloud_kms_key.env.id
  client_security_group_ids = [for k, h in module.host : h.security_group_id]
  instances                 = var.databases
}

module "elb" {
  source                = "../../modules/huawei_split/elb_edge"
  name_prefix           = local.prefix
  tags                  = local.all_tags
  vpc_id                = module.network.vpc_id
  subnet_id             = module.network.public_subnet_ids[0]
  server_certificate_id = var.elb_certificate_id
  backends = {
    for k, b in var.backends : k => {
      host_names  = b.host_names
      port        = b.port
      health_path = b.health_path
      addresses   = module.host[b.host_group].private_ips
    }
  }
}

module "logging" {
  source            = "../../modules/huawei_split/audit_logging"
  name_prefix       = local.prefix
  tags              = local.all_tags
  audit_bucket_name = "${local.prefix}-audit"
  services          = var.log_services
}

module "alarms" {
  source       = "../../modules/monitoring_alarms/huawei"
  name_prefix  = local.prefix
  tags         = local.all_tags
  env          = "prod"
  region       = var.huawei_region
  emails       = var.alert_emails
  instance_ids = flatten([for k, h in module.host : h.instance_ids])
}
