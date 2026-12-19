output "private_ips" {
  description = "database key => private IPv4 (host only; build DATABASE_URL_<DB> from it on the host, never in state)"
  value       = { for k, i in huaweicloud_rds_instance.this : k => try(i.private_ips[0], null) }
}
output "instance_ids" { value = { for k, i in huaweicloud_rds_instance.this : k => i.id } }
output "security_group_id" { value = huaweicloud_networking_secgroup.db.id }
