# Plan-only tests with a mocked provider: no credentials, no cloud calls. They pin the D-AF policy design offline.
mock_provider "aws" {
  mock_resource "aws_iam_role" {
    defaults = { arn = "arn:aws:iam::111111111111:role/mock" }
  }
  mock_resource "aws_iam_policy" {
    defaults = { arn = "arn:aws:iam::111111111111:policy/mock" }
  }
  mock_data "aws_caller_identity" {
    defaults = { account_id = "111111111111" }
  }
  mock_data "aws_iam_policy_document" {
    defaults = { json = "{\"Version\":\"2012-10-17\",\"Statement\":[]}" }
  }
}

variables {
  name_prefix            = "kx-test"
  env                    = "test"
  region                 = "eu-central-1"
  vpc_id                 = "vpc-0"
  host_security_group_id = "sg-0"
  host_role_name         = "kx-test-host"
  primary_instance_id    = "i-0"
  availability_zone      = "eu-central-1a"
  databases              = ["platform"]
  backup_bucket_name     = "kx-test-backups-example"
  secrets_prefix         = "/kx/test"
}

run "default_creates_nothing" {
  command = plan
  assert {
    condition = (length(aws_iam_role.restore_reader) == 0 && length(aws_iam_policy.restore_reader) == 0
    && length(aws_iam_policy.restore_reader_boundary) == 0 && length(aws_iam_role_policy_attachment.restore_reader) == 0)
    error_message = "restore reader must be off by default"
  }
}

run "principals_without_enable_create_nothing" {
  command = plan
  variables {
    restore_reader_principal_arns = ["arn:aws:iam::111111111111:user/example-operator"]
  }
  assert {
    condition     = length(aws_iam_role.restore_reader) == 0
    error_message = "naming a principal alone must not create the role"
  }
}

run "enabled_without_principal_is_rejected" {
  command = plan
  variables {
    restore_reader_enabled = true
  }
  expect_failures = [aws_iam_role.restore_reader]
}

run "two_principals_are_rejected" {
  command = plan
  variables {
    restore_reader_enabled        = true
    restore_reader_principal_arns = ["arn:aws:iam::111111111111:user/a", "arn:aws:iam::111111111111:user/b"]
  }
  expect_failures = [var.restore_reader_principal_arns]
}

run "non_test_environment_is_rejected" {
  command = plan
  variables {
    env                           = "pilot"
    restore_reader_enabled        = true
    restore_reader_principal_arns = ["arn:aws:iam::111111111111:user/example-operator"]
  }
  expect_failures = [aws_iam_role.restore_reader]
}

run "enabled_creates_one_scoped_role" {
  command = plan
  variables {
    restore_reader_enabled        = true
    restore_reader_principal_arns = ["arn:aws:iam::111111111111:user/example-operator"]
  }

  assert {
    condition     = length(aws_iam_role.restore_reader) == 1 && aws_iam_role.restore_reader[0].max_session_duration == 3600
    error_message = "one role, one hour sessions"
  }
  assert {
    condition     = aws_iam_role.restore_reader[0].name == "kx-test-backup-restore-read"
    error_message = "role name"
  }
  assert {
    condition     = aws_iam_role.restore_reader[0].permissions_boundary == "arn:aws:iam::111111111111:policy/mock"
    error_message = "the role must carry the permission boundary"
  }

  # ---- trust: one principal, fresh MFA (< 900 s), session name pattern
  assert {
    condition = (jsondecode(aws_iam_role.restore_reader[0].assume_role_policy).Statement[0].Principal.AWS == ["arn:aws:iam::111111111111:user/example-operator"]
      && jsondecode(aws_iam_role.restore_reader[0].assume_role_policy).Statement[0].Condition.Bool["aws:MultiFactorAuthPresent"] == "true"
      && jsondecode(aws_iam_role.restore_reader[0].assume_role_policy).Statement[0].Condition.NumericLessThan["aws:MultiFactorAuthAge"] == "900"
    && jsondecode(aws_iam_role.restore_reader[0].assume_role_policy).Statement[0].Condition.StringLike["sts:RoleSessionName"] == "kx-restore-*")
    error_message = "trust must name one principal and require MFA younger than 900 s and a kx-restore-* session name"
  }

  # ---- permissions: allows are exactly read of dumps/test/* and prefix-restricted listing
  assert {
    condition = (jsondecode(aws_iam_policy.restore_reader[0].policy).Statement[0].Action == ["s3:GetObject", "s3:GetObjectVersion"]
      && jsondecode(aws_iam_policy.restore_reader[0].policy).Statement[0].Resource == "arn:aws:s3:::kx-test-backups-example/dumps/test/*"
      && jsondecode(aws_iam_policy.restore_reader[0].policy).Statement[1].Resource == "arn:aws:s3:::kx-test-backups-example"
    && jsondecode(aws_iam_policy.restore_reader[0].policy).Statement[1].Condition.StringLike["s3:prefix"] == ["dumps/test/*", "dumps/test/"])
    error_message = "read must be limited to dumps/test/* and listing to that prefix"
  }
  assert {
    condition     = length([for s in jsondecode(aws_iam_policy.restore_reader[0].policy).Statement : s if s.Effect == "Allow"]) == 3
    error_message = "exactly three allow statements (read, list, whoami); no KMS statement while the bucket is SSE-S3"
  }
  assert {
    condition     = !strcontains(aws_iam_policy.restore_reader[0].policy, "kms:") && !strcontains(aws_iam_policy.restore_reader[0].policy, "s3:Get*") && !strcontains(aws_iam_policy.restore_reader[0].policy, "\"Action\":\"*\",\"Effect\":\"Allow\"")
    error_message = "no KMS statement and no wildcard allow"
  }

  assert {
    condition     = length(aws_iam_policy.restore_reader[0].policy) < 6144 && length(aws_iam_policy.restore_reader_boundary[0].policy) < 6144
    error_message = "managed policies must stay under the 6144 character IAM limit"
  }

  # ---- explicit denies
  assert {
    condition = length([for s in jsondecode(aws_iam_policy.restore_reader[0].policy).Statement : s.Sid if s.Effect == "Deny"]) == 10 && alltrue([
      for sid in ["DenyAnythingExceptDumpReads", "DenyS3OutsideTestDumpPrefix", "DenyObjectReadOutsideTestDumpPrefix", "DenyListOutsideTestDumpPrefix", "DenyListWithoutPrefix", "DenyWritesAnywhere", "DenyProductionLikeBuckets", "DenyOtherAccountsS3", "DenyOtherRegions", "DenyPlainHttp"] :
      contains([for s in jsondecode(aws_iam_policy.restore_reader[0].policy).Statement : s.Sid], sid)
    ])
    error_message = "the explicit deny set of the D-AF design must be present"
  }
  assert {
    condition = (strcontains(aws_iam_policy.restore_reader[0].policy, "s3:Put*") && strcontains(aws_iam_policy.restore_reader[0].policy, "s3:Delete*")
      && strcontains(aws_iam_policy.restore_reader[0].policy, "s3:Restore*") && strcontains(aws_iam_policy.restore_reader[0].policy, "s3:Replicate*")
    && strcontains(aws_iam_policy.restore_reader[0].policy, "s3:BypassGovernanceRetention"))
    error_message = "every write family must be denied"
  }
  assert {
    condition = (strcontains(aws_iam_policy.restore_reader[0].policy, "arn:aws:s3:::*prod*") && strcontains(aws_iam_policy.restore_reader[0].policy, "arn:aws:s3:::*live*")
    && strcontains(aws_iam_policy.restore_reader[0].policy, "arn:aws:s3:::*pilot*"))
    error_message = "production-like buckets must be denied"
  }
  assert {
    condition     = jsondecode(aws_iam_policy.restore_reader[0].policy).Statement[10].Condition.StringNotEquals["aws:ResourceAccount"] == "111111111111"
    error_message = "other accounts must be denied (account pin)"
  }

  # ---- boundary: same reads, everything else and writes denied
  assert {
    condition = (length([for s in jsondecode(aws_iam_policy.restore_reader_boundary[0].policy).Statement : s if s.Effect == "Allow"]) == 3
      && contains([for s in jsondecode(aws_iam_policy.restore_reader_boundary[0].policy).Statement : s.Sid], "DenyEverythingElse")
    && contains([for s in jsondecode(aws_iam_policy.restore_reader_boundary[0].policy).Statement : s.Sid], "DenyWritesAnywhere"))
    error_message = "boundary must allow only the same reads and deny everything else"
  }
}
