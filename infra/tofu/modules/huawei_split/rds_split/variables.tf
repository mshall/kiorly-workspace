variable "name_prefix" { type = string }
variable "tags" {
  type    = map(string)
  default = {}
}
variable "vpc_id" { type = string }
variable "subnet_id" {
  type        = string
  description = "Isolated (private) subnet for all three instances. No EIP is ever attached."
}
variable "kms_key_id" {
  type        = string
  description = "KMS key id for volume encryption (create it in the stack; one key per environment)."
}
variable "client_security_group_ids" {
  type        = list(string)
  description = "Security groups of the application hosts allowed to reach PostgreSQL (5432 only)."
}
variable "instances" {
  description = <<-EOT
    The three databases of the separated platform (design: Docs/DATA_SEPARATION_PLAN.md in the marketplace repo):
    marketplace (DATABASE_URL_MARKETPLACE), provider (DATABASE_URL_PROVIDER), platform (DATABASE_URL_PLATFORM).
    One RDS instance per database so each can be restored, resized and failed over alone (ESTIMATE: shared instance is cheaper but breaks independent restore).
    flavor is a placeholder: pick it from the Huawei console for the verified region. password_secret_name is a CSMS secret the founder creates (never in state).
  EOT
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
  validation {
    condition     = alltrue([for k in keys(var.instances) : contains(["marketplace", "provider", "platform"], k)])
    error_message = "instance keys must be marketplace, provider or platform."
  }
}
variable "engine_version" {
  type    = string
  default = "16"
}
