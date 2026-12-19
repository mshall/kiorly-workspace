variable "name_prefix" { type = string }
variable "tags" {
  type    = map(string)
  default = {}
}
variable "vpc_id" { type = string }
variable "subnet_id" {
  type        = string
  description = "Subnet of the load balancer and of the backends (IPv4 subnet id, not the network id)."
}
variable "backends" {
  description = "service id => backend pool. host_names are the registry hosts routed to this pool; addresses are private IPs of the app hosts."
  type = map(object({
    host_names  = list(string)
    port        = number
    addresses   = list(string)
    health_path = optional(string, "/api/v1/health/ready")
  }))
}
variable "server_certificate_id" {
  type        = string
  description = "ELB/SCM certificate id uploaded by the founder (private key never in repo or state)."
}
variable "eip_id" {
  type        = string
  default     = null
  description = "Existing EIP id for the public ELB (null = private only, e.g. behind WAF)."
}
