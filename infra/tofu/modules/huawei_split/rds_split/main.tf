# PLAN-ONLY SKELETON. Validated with `tofu validate`, never applied. No real ids. Verify every flavor and the extension list in the console.
# Required PostgreSQL extensions on every instance that holds raw-SQL objects: pg_trgm and btree_gist (docs say supported; confirm with
#   SELECT name FROM pg_available_extensions;   on the real instance BEFORE the bootstrap rehearsal). Extension creation is done by
#   scripts/data-split.mjs bootstrap, not by OpenTofu.
data "huaweicloud_availability_zones" "this" {}

locals {
  azs = sort(data.huaweicloud_availability_zones.this.names)
}

resource "huaweicloud_networking_secgroup" "db" {
  name                 = "${var.name_prefix}-db"
  description          = "PostgreSQL from application hosts only"
  delete_default_rules = true
}

resource "huaweicloud_networking_secgroup_rule" "from_clients" {
  for_each          = toset(var.client_security_group_ids)
  security_group_id = huaweicloud_networking_secgroup.db.id
  direction         = "ingress"
  ethertype         = "IPv4"
  protocol          = "tcp"
  port_range_min    = 5432
  port_range_max    = 5432
  remote_group_id   = each.value
}

resource "huaweicloud_rds_instance" "this" {
  for_each            = var.instances
  name                = "${var.name_prefix}-pg-${each.key}"
  flavor              = each.value.flavor
  availability_zone   = each.value.ha ? [local.azs[0], local.azs[1]] : [local.azs[0]]
  ha_replication_mode = each.value.ha ? each.value.ha_replication_mode : null
  vpc_id              = var.vpc_id
  subnet_id           = var.subnet_id
  security_group_id   = huaweicloud_networking_secgroup.db.id
  ssl_enable          = true
  secret_name         = each.value.password_secret_name
  tde_enabled         = false # PostgreSQL TDE is not offered; volumes are KMS-encrypted
  tags                = merge(var.tags, { Database = upper(each.key) })

  db {
    type    = "PostgreSQL"
    version = var.engine_version
  }
  volume {
    type               = "CLOUDSSD"
    size               = each.value.storage_gb
    disk_encryption_id = var.kms_key_id
  }
  backup_strategy {
    start_time = "01:00-02:00"
    keep_days  = each.value.backup_keep_days
  }
  lifecycle {
    prevent_destroy = true
  }
}

# Optional read replica (design: READ_REPLICA mode tables are event-fed inside each database, so a replica is for reporting and failover only).
resource "huaweicloud_rds_read_replica_instance" "this" {
  for_each            = { for k, v in var.instances : k => v if v.read_replica }
  name                = "${var.name_prefix}-pg-${each.key}-ro"
  flavor              = each.value.replica_flavor != "" ? each.value.replica_flavor : each.value.flavor
  primary_instance_id = huaweicloud_rds_instance.this[each.key].id
  availability_zone   = local.azs[length(local.azs) > 1 ? 1 : 0]
  security_group_id   = huaweicloud_networking_secgroup.db.id
  tags                = merge(var.tags, { Database = upper(each.key), Role = "replica" })
  volume {
    type = "CLOUDSSD"
  }
}
