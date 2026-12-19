# Credentials come from the environment only: HW_ACCESS_KEY / HW_SECRET_KEY (human, local plan) or short-lived credentials from the CI OIDC exchange
# (docs/huawei-readiness/05). Never from files. This root has NO aws provider: it can only ever create Huawei resources.
provider "huaweicloud" {
  region             = var.huawei_region
  skip_check_upgrade = true
}
