variable "huawei_region" {
  type        = string
  default     = "REPLACE_AFTER_REGION_VERIFICATION"
  description = "Huawei region id of the Egypt (Cairo) region. Founder verifies id, quotas, flavors and residency. No default that works, on purpose."
}
variable "env_tag" {
  type    = string
  default = "kx-pro"
}
variable "tags" {
  type    = map(string)
  default = {}
}
variable "vpc_cidr" {
  type    = string
  default = "10.60.0.0/16"
}
variable "hosts" {
  description = "Application host groups (ECS, docker compose). One group per failure domain of the separated platform."
  type = map(object({
    vcpus          = number
    memory_gb      = number
    root_volume_gb = optional(number, 60)
    host_count     = optional(number, 1)
    arch           = optional(string, "arm64")
  }))
}
variable "databases" {
  description = "RDS instances, see modules/huawei_split/rds_split. Flavors are placeholders."
  type = map(object({
    flavor               = string
    storage_gb           = number
    ha                   = optional(bool, true)
    ha_replication_mode  = optional(string, "semisync")
    backup_keep_days     = optional(number, 14)
    password_secret_name = string
    read_replica         = optional(bool, false)
    replica_flavor       = optional(string, "")
  }))
}
variable "images" {
  type        = list(string)
  description = "SWR repositories (one image per deployable)."
}
variable "secret_names" {
  type        = list(string)
  description = "CSMS secret containers (values set by the founder, never here)."
}
variable "log_services" {
  type = list(string)
}
variable "backends" {
  description = "ELB pools: service => hosts, port and the host group that serves it."
  type = map(object({
    host_names  = list(string)
    port        = number
    host_group  = string
    health_path = optional(string, "/api/v1/health/ready")
  }))
}
variable "elb_certificate_id" {
  type        = string
  default     = "REPLACE_WITH_UPLOADED_CERTIFICATE_ID"
  description = "Certificate id uploaded by the founder in the console; the private key never touches the repo or the state."
}
variable "alert_emails" {
  type    = list(string)
  default = []
}
variable "origin_allow_cidrs" {
  type        = list(string)
  default     = []
  description = "Extra CIDRs allowed to reach the host origin port (the ELB subnet CIDR). Empty keeps the port closed."
}
