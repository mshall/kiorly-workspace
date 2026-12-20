variable "name_prefix" { type = string }
variable "tags" {
  type    = map(string)
  default = {}
}
variable "audit_bucket_name" {
  type        = string
  description = "OBS bucket (created by the stack, private, KMS) where CTS writes audit traces."
}
variable "services" {
  type        = list(string)
  description = "Log stream per service: marketplace, provider, platform, passport, pay, messaging-hub, pharmacy, lab, dental, radiology, clinic, edge ..."
}
variable "retention_days" {
  type        = number
  default     = 90
  description = "LTS retention. Healthcare logs must carry no PHI; keep short and decide the legal retention with counsel."
}
