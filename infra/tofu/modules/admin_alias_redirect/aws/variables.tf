variable "name_prefix" { type = string }
variable "tags" {
  type    = map(string)
  default = {}
}
variable "canonical_fqdn" {
  type        = string
  description = "The canonical admin host (registry service kiorly.admin), e.g. admin.test.kiorly.com. Every alias answers 302 to this origin and nowhere else."
}
variable "zone_id" {
  type        = string
  description = "Route 53 zone of the environment (the one that holds the canonical host)."
}
variable "aliases" {
  type        = map(string)
  description = "Alias label => entry path on the canonical origin, e.g. { marketplace = \"/marketplace\", business = \"/business\" }. The alias host is <label>.<canonical_fqdn>."
  validation {
    condition     = length(var.aliases) > 0 && alltrue([for k, v in var.aliases : can(regex("^[a-z][a-z0-9-]{0,30}$", k)) && can(regex("^/[a-z][a-z0-9-]*$", v))])
    error_message = "Alias labels are lower-case DNS labels and entry paths are a single lower-case path segment such as /business."
  }
}
variable "price_class" {
  type    = string
  default = "PriceClass_100"
}
variable "web_acl_arn" {
  type    = string
  default = null
}
