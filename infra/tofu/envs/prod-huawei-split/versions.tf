terraform {
  required_version = ">= 1.10.0"
  required_providers {
    huaweicloud = {
      source  = "huaweicloud/huaweicloud"
      version = "~> 1.70"
    }
  }
  # Partial backend, same pattern as the other roots. DECISION FOR THE FOUNDER (residency): state holds the CDN origin secret and resource ids.
  # Keep it in an Egypt-resident OBS bucket (S3 API, no lock file: apply from one place only) or in the existing AWS state bucket (locked, but outside Egypt).
  backend "s3" {}
}
