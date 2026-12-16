# Redirect-only alias hosts of the single admin origin. See ../README.md.
locals {
  canonical_origin = "https://${var.canonical_fqdn}"
  alias_fqdns      = { for label, path in var.aliases : label => "${label}.${var.canonical_fqdn}" }
  alias_table      = { for label, path in var.aliases : local.alias_fqdns[label] => "${local.canonical_origin}${path}" }
  names_sorted     = sort(values(local.alias_fqdns))
}

# CloudFront only accepts certificates from us-east-1. Explicit subject names: the environment wildcard does not reach two labels below it.
resource "aws_acm_certificate" "alias" {
  provider                  = aws.us_east_1
  domain_name               = local.names_sorted[0]
  subject_alternative_names = slice(local.names_sorted, 1, length(local.names_sorted))
  validation_method         = "DNS"
  tags                      = merge(var.tags, { Name = "${var.name_prefix}-admin-alias" })
  lifecycle { create_before_destroy = true }
}

resource "aws_route53_record" "validation" {
  for_each        = { for o in aws_acm_certificate.alias.domain_validation_options : o.domain_name => { name = o.resource_record_name, type = o.resource_record_type, value = o.resource_record_value } }
  zone_id         = var.zone_id
  name            = each.value.name
  type            = each.value.type
  records         = [each.value.value]
  ttl             = 60
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "alias" {
  provider                = aws.us_east_1
  certificate_arn         = aws_acm_certificate.alias.arn
  validation_record_fqdns = [for r in aws_route53_record.validation : r.fqdn]
}

resource "aws_cloudfront_function" "alias" {
  name    = "${var.name_prefix}-admin-alias-redirect"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = replace(replace(file("${path.module}/alias-redirect.js"), "__ALIAS_TABLE__", jsonencode(local.alias_table)), "__CANONICAL_ORIGIN__", local.canonical_origin)
}

resource "aws_cloudfront_distribution" "alias" {
  enabled         = true
  is_ipv6_enabled = true
  comment         = "${var.name_prefix} admin alias redirects (302 to ${var.canonical_fqdn})"
  price_class     = var.price_class
  http_version    = "http2and3"
  aliases         = local.names_sorted
  web_acl_id      = var.web_acl_arn

  # Required by CloudFront, never contacted: the viewer-request function answers every request.
  origin {
    origin_id   = "canonical"
    domain_name = var.canonical_fqdn
    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    target_origin_id           = "canonical"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"] # so the function (not CloudFront) answers a non-GET with 405
    cached_methods             = ["GET", "HEAD"]
    cache_policy_id            = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad" # AWS managed CachingDisabled
    response_headers_policy_id = "67f7725c-6f97-4210-82d7-5512b31e9d03" # AWS managed SecurityHeadersPolicy (HSTS, nosniff, frame options, referrer policy)
    compress                   = false
    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.alias.arn
    }
  }

  restrictions {
    geo_restriction { restriction_type = "none" }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.alias.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  tags = merge(var.tags, { Name = "${var.name_prefix}-admin-alias" })
}

resource "aws_route53_record" "alias" {
  for_each = { for pair in setproduct(keys(local.alias_fqdns), ["A", "AAAA"]) : "${pair[0]}/${pair[1]}" => { fqdn = local.alias_fqdns[pair[0]], type = pair[1] } }
  zone_id  = var.zone_id
  name     = each.value.fqdn
  type     = each.value.type
  alias {
    name                   = aws_cloudfront_distribution.alias.domain_name
    zone_id                = aws_cloudfront_distribution.alias.hosted_zone_id
    evaluate_target_health = false
  }
}
