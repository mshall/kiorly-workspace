# Size guard for the host bootstrap (W555). EC2 user data is limited to 16384 bytes; a plain full `tofu plan` of envs/test failed with
# "expected length of user_data to be in the range (0 - 16384)" once the cloud-config grew past it. Plan-only, mocked provider: no credentials.
# The test renders the REAL cloud-init template with the REAL deploy/host files and the TEST database list.
mock_provider "aws" {
  mock_data "aws_caller_identity" {
    defaults = { account_id = "111111111111" }
  }
  mock_data "aws_ssm_parameter" {
    defaults = { value = "ami-00000000" }
  }
  mock_data "aws_ec2_managed_prefix_list" {
    defaults = { id = "pl-00000000" }
  }
  mock_data "aws_iam_policy_document" {
    defaults = { json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}" }
  }
}

variables {
  name_prefix        = "kx-test"
  env                = "test"
  region             = "eu-central-1"
  vpc_id             = "vpc-0"
  subnet_ids         = ["subnet-0"]
  deploy_bucket_name = "kx-test-deploy-example"
  backup_bucket_name = "kx-test-backups-example"
  secrets_prefix     = "/kx/test"
  registry_url       = "111111111111.dkr.ecr.eu-central-1.amazonaws.com"
  databases          = ["platform", "passport", "pharmacy", "lab", "radiology", "dental", "kiorly_provider"]
  host_files = merge(
    { for f in fileset("../../../deploy/host", "*") : f => file("../../../deploy/host/${f}") if f != "cloud-init.yaml.tftpl" && !endswith(f, ".md") },
    { for f in fileset("../../../deploy/env", "*.template") : f => file("../../../deploy/env/${f}") },
  )
}

run "user_data_stays_under_90_percent_of_the_ec2_limit" {
  command = plan
  assert {
    condition     = output.user_data_gz_bytes <= 14745 # 90% of 16384
    error_message = "gzipped cloud-init user data is over 90% of the 16384 byte EC2 limit: move large embedded files to the deploy bundle (S3 fetch) before it fails every full plan"
  }
  assert {
    condition     = output.user_data_gz_bytes > 1000
    error_message = "user data size is implausibly small: the guard is not measuring the real cloud-config"
  }
}

run "bootstrap_files_survive_the_plain_encoding_byte_for_byte" {
  command = plan
  assert {
    condition     = output.user_data_files_roundtrip_ok
    error_message = "a bootstrap file does not decode from the rendered cloud-config exactly as in deploy/host"
  }
}

run "guard_trips_on_an_oversize_file" {
  command = plan
  variables {
    # a poorly compressible 70 KB blob must push the document over 90% (negative control for the guard itself)
    host_files = merge(
      { for f in fileset("../../../deploy/host", "*") : f => file("../../../deploy/host/${f}") if f != "cloud-init.yaml.tftpl" && !endswith(f, ".md") },
      { for f in fileset("../../../deploy/env", "*.template") : f => file("../../../deploy/env/${f}") },
      { "kx-big.sh" = join("\n", [for i in range(1000) : "echo ${sha256("seed-${i}")}"]) }
    )
  }
  assert {
    condition     = output.user_data_gz_bytes > 14745
    error_message = "negative control: the oversize fixture did not exceed the 90% line, so the guard cannot be trusted"
  }
}
