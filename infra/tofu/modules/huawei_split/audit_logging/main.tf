# CTS = who did what in the cloud account (audit). LTS = application logs. Skeleton, never applied.
resource "huaweicloud_cts_tracker" "system" {
  bucket_name = var.audit_bucket_name
  file_prefix = "${var.name_prefix}-cts"
  lts_enabled = true
}

resource "huaweicloud_lts_group" "this" {
  group_name  = "${var.name_prefix}-logs"
  ttl_in_days = var.retention_days
}

resource "huaweicloud_lts_stream" "this" {
  for_each    = toset(var.services)
  group_id    = huaweicloud_lts_group.this.id
  stream_name = "${var.name_prefix}-${each.value}"
}
