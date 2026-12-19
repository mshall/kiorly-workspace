# Dedicated ELB, HTTPS on 443, host-based routing to one pool per service. WAF sits in FRONT of this (console or a later module). Skeleton, never applied.
data "huaweicloud_availability_zones" "this" {}

data "huaweicloud_elb_flavors" "l4" {
  type = "L4"
}
data "huaweicloud_elb_flavors" "l7" {
  type = "L7"
}

resource "huaweicloud_elb_loadbalancer" "this" {
  name              = "${var.name_prefix}-elb"
  vpc_id            = var.vpc_id
  ipv4_subnet_id    = var.subnet_id
  availability_zone = slice(sort(data.huaweicloud_availability_zones.this.names), 0, 2)
  l4_flavor_id      = try(data.huaweicloud_elb_flavors.l4.ids[0], null)
  l7_flavor_id      = try(data.huaweicloud_elb_flavors.l7.ids[0], null)
  ipv4_eip_id       = var.eip_id
  tags              = var.tags
}

resource "huaweicloud_elb_pool" "this" {
  for_each        = var.backends
  name            = "${var.name_prefix}-${each.key}"
  protocol        = "HTTP"
  lb_method       = "ROUND_ROBIN"
  loadbalancer_id = huaweicloud_elb_loadbalancer.this.id
}

resource "huaweicloud_elb_monitor" "this" {
  for_each    = var.backends
  pool_id     = huaweicloud_elb_pool.this[each.key].id
  protocol    = "HTTP"
  interval    = 10
  timeout     = 5
  max_retries = 3
  url_path    = each.value.health_path
}

resource "huaweicloud_elb_member" "this" {
  for_each = merge([
    for k, b in var.backends : { for a in b.addresses : "${k}-${a}" => { pool = k, address = a, port = b.port } }
  ]...)
  pool_id       = huaweicloud_elb_pool.this[each.value.pool].id
  address       = each.value.address
  protocol_port = each.value.port
  subnet_id     = var.subnet_id
}

locals {
  first_backend = sort(keys(var.backends))[0]
}

resource "huaweicloud_elb_listener" "https" {
  name               = "${var.name_prefix}-https"
  protocol           = "HTTPS"
  protocol_port      = 443
  loadbalancer_id    = huaweicloud_elb_loadbalancer.this.id
  default_pool_id    = huaweicloud_elb_pool.this[local.first_backend].id
  server_certificate = var.server_certificate_id
  tls_ciphers_policy = "tls-1-2-strict"
  forward_eip        = true
}

resource "huaweicloud_elb_l7policy" "host" {
  for_each         = var.backends
  name             = "${var.name_prefix}-${each.key}"
  listener_id      = huaweicloud_elb_listener.https.id
  action           = "REDIRECT_TO_POOL"
  redirect_pool_id = huaweicloud_elb_pool.this[each.key].id
  priority         = 10 + index(sort(keys(var.backends)), each.key)
}

resource "huaweicloud_elb_l7rule" "host" {
  for_each     = var.backends
  l7policy_id  = huaweicloud_elb_l7policy.host[each.key].id
  type         = "HOST_NAME"
  compare_type = "EQUAL_TO"
  value        = each.value.host_names[0]
}
