output "log_group_id" { value = huaweicloud_lts_group.this.id }
output "stream_ids" { value = { for k, s in huaweicloud_lts_stream.this : k => s.id } }
