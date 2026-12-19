output "database_private_ips" { value = module.databases.private_ips }
output "registry_url" { value = module.registry.registry_url }
output "secret_names" { value = module.secrets.secret_names }
output "elb_id" { value = module.elb.loadbalancer_id }
