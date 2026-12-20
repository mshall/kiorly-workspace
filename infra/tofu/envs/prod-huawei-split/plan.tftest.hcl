# Dry plan with a MOCK provider: proves wiring and variable types without any Huawei credential or API call. FIXTURE only.
mock_provider "huaweicloud" {
  mock_resource "huaweicloud_compute_instance" {
    defaults = { access_ip_v4 = "10.60.0.5" }
  }
  mock_resource "huaweicloud_rds_instance" {
    defaults = { private_ips = ["10.60.128.5"] }
  }
  mock_data "huaweicloud_availability_zones" {
    defaults = { names = ["zone-a", "zone-b", "zone-c"] }
  }
  mock_data "huaweicloud_compute_flavors" {
    defaults = { ids = ["mock.flavor"] }
  }
  mock_data "huaweicloud_images_images" {
    defaults = { images = [{ id = "mock-image", protected = false, __support_agent_list = "", active_at = "", architecture = "", backup_id = "", container_format = "", created_at = "", data_origin = "", description = "", disk_format = "", enterprise_project_id = "", file = "", image_type = "", name = "", os = "", os_version = "", owner = "", schema = "", status = "", updated_at = "", visibility = "", max_ram_mb = 0, min_disk_gb = 0, min_ram_mb = 0, size_bytes = 0 }] }
  }
  mock_data "huaweicloud_elb_flavors" {
    defaults = { ids = ["flavor-1"] }
  }
}

run "wiring" {
  command = plan
  variables {
    huawei_region = "mock-region"
    hosts = {
      platform    = { vcpus = 4, memory_gb = 16 }
      marketplace = { vcpus = 4, memory_gb = 8 }
      provider    = { vcpus = 4, memory_gb = 8 }
    }
    databases = {
      marketplace = { flavor = "mock.flavor", storage_gb = 100, password_secret_name = "m" }
      provider    = { flavor = "mock.flavor", storage_gb = 100, password_secret_name = "p" }
      platform    = { flavor = "mock.flavor", storage_gb = 100, password_secret_name = "x" }
    }
    images       = ["platform"]
    secret_names = ["platform", "edge"]
    log_services = ["platform"]
    backends     = { marketplace = { host_names = ["api.example.test"], port = 4010, host_group = "marketplace" } }
  }
  assert {
    condition     = length(module.databases.instance_ids) == 3
    error_message = "three databases expected"
  }
}
