locals {
  all_secrets = merge(aws_secretsmanager_secret.this, aws_secretsmanager_secret.adopted)
}
output "secret_names" { value = { for k, v in local.all_secrets : k => v.name } }
output "secret_arns" { value = { for k, v in local.all_secrets : k => v.arn } }
output "prefix" { value = var.secrets_prefix }
