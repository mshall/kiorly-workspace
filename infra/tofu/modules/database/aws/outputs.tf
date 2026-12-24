output "mode" { value = var.mode }
output "db_host" { value = var.mode == "host" ? "postgres" : aws_db_instance.this[0].address }
output "db_port" { value = 5432 }
output "backup_bucket" { value = aws_s3_bucket.backup.bucket }
output "backup_bucket_arn" { value = aws_s3_bucket.backup.arn }
output "data_volume_id" { value = var.mode == "host" ? aws_ebs_volume.data[0].id : null }
output "master_secret_arn" {
  value = var.mode == "managed" ? aws_db_instance.this[0].master_user_secret[0].secret_arn : null
}
output "restore_reader_role_arn" {
  value       = local.restore_reader_enabled ? aws_iam_role.restore_reader[0].arn : null
  description = "Read-only backup restore role (null when restore_reader_principal_arns is empty)."
}
