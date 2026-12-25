resource "aws_secretsmanager_secret" "this" {
  for_each                = toset([for n in var.names : n if !contains(var.adopted_names, n)])
  name                    = "${var.secrets_prefix}/${each.value}"
  description             = "${var.name_prefix} ${each.value} (values set outside OpenTofu)"
  kms_key_id              = var.kms_key_id
  recovery_window_in_days = var.recovery_window_days
  tags                    = var.tags
}

# A container that already existed before OpenTofu managed it (created by a scoped agent role with its own description and tags, values never in state).
# It is adopted by an `import` block: the name, the existence and the destroy protection are managed here; description, tags and the recovery window stay as
# created (the apply role has no secret write rights, and there is no secret_version resource: no value is ever read or written by OpenTofu).
resource "aws_secretsmanager_secret" "adopted" {
  for_each                = toset([for n in var.names : n if contains(var.adopted_names, n)])
  name                    = "${var.secrets_prefix}/${each.value}"
  description             = "${var.name_prefix} ${each.value} (values set outside OpenTofu)"
  kms_key_id              = var.kms_key_id
  recovery_window_in_days = var.recovery_window_days
  tags                    = var.tags
  lifecycle {
    prevent_destroy = true
    ignore_changes  = [description, tags, tags_all, kms_key_id, recovery_window_in_days, force_overwrite_replica_secret]
  }
}

resource "aws_secretsmanager_secret_version" "edge" {
  count         = var.set_edge_secret ? 1 : 0
  secret_id     = aws_secretsmanager_secret.this["edge"].id
  secret_string = jsonencode({ origin_secret = var.edge_secret_value })
}
