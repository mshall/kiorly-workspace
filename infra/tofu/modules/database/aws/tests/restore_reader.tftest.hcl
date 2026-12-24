# Plan-only tests with a mocked provider: no credentials, no cloud calls.
mock_provider "aws" {
  mock_resource "aws_iam_role" {
    defaults = { arn = "arn:aws:iam::111111111111:role/mock" }
  }
  mock_data "aws_iam_policy_document" {
    defaults = { json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}" }
  }
}

variables {
  name_prefix            = "kx-t"
  env                    = "test"
  region                 = "eu-central-1"
  vpc_id                 = "vpc-0"
  host_security_group_id = "sg-0"
  host_role_name         = "kx-t-host"
  primary_instance_id    = "i-0"
  availability_zone      = "eu-central-1a"
  databases              = ["platform"]
  backup_bucket_name     = "kx-t-backups"
  secrets_prefix         = "/kx/t"
}

run "default_creates_no_restore_role" {
  command = plan
  assert {
    condition     = length(aws_iam_role.restore_reader) == 0 && length(aws_iam_role_policy.restore_reader) == 0
    error_message = "restore reader must be off unless principals are named"
  }
}

run "named_principal_creates_one_scoped_role" {
  command = plan
  variables {
    restore_reader_principal_arns = ["arn:aws:iam::111111111111:role/example-launcher"]
  }
  assert {
    condition     = length(aws_iam_role.restore_reader) == 1 && aws_iam_role.restore_reader[0].max_session_duration == 3600
    error_message = "one role, one hour sessions"
  }
  assert {
    condition     = aws_iam_role.restore_reader[0].name == "kx-t-backup-restore-read"
    error_message = "role name"
  }
}
