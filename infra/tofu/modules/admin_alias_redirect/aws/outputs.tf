output "alias_hosts" {
  description = "alias host => fixed destination"
  value       = local.alias_table
}
output "certificate_arn" { value = aws_acm_certificate.alias.arn }
output "certificate_names" { value = local.names_sorted }
output "distribution_id" { value = aws_cloudfront_distribution.alias.id }
output "distribution_domain" { value = aws_cloudfront_distribution.alias.domain_name }
