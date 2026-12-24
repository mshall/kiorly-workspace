# ---------------------------------------------------------------- backup restore reader (optional, off by default)
# The host role can write the backup bucket but deliberately cannot read it (a compromised host must not be able to read or exfiltrate
# older dumps). A restore drill therefore needs a SEPARATE read path. This role is that path: read-only on dumps/<env>/*, assumable only
# by the principals the operator names, with MFA required by default and a one-hour session. It can mint presigned URLs for the host
# (the existing drill pattern) or be used from a scratch machine. It has no write, no delete and no other bucket.
# Empty `restore_reader_principal_arns` (the default) creates nothing.
locals {
  restore_reader_enabled = length(var.restore_reader_principal_arns) > 0
}

data "aws_iam_policy_document" "restore_reader_trust" {
  count = local.restore_reader_enabled ? 1 : 0
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "AWS"
      identifiers = var.restore_reader_principal_arns
    }
    dynamic "condition" {
      for_each = var.restore_reader_require_mfa ? [1] : []
      content {
        test     = "Bool"
        variable = "aws:MultiFactorAuthPresent"
        values   = ["true"]
      }
    }
  }
}

data "aws_iam_policy_document" "restore_reader_read" {
  count = local.restore_reader_enabled ? 1 : 0
  statement {
    sid       = "ReadDumpsOfThisEnvironment"
    actions   = ["s3:GetObject", "s3:GetObjectVersion"]
    resources = ["${aws_s3_bucket.backup.arn}/dumps/${var.env}/*"]
  }
  statement {
    sid       = "ListDumpsOfThisEnvironment"
    actions   = ["s3:ListBucket", "s3:ListBucketVersions"]
    resources = [aws_s3_bucket.backup.arn]
    condition {
      test     = "StringLike"
      variable = "s3:prefix"
      values   = ["dumps/${var.env}/*", "dumps/${var.env}/"]
    }
  }
}

resource "aws_iam_role" "restore_reader" {
  count                = local.restore_reader_enabled ? 1 : 0
  name                 = "${var.name_prefix}-backup-restore-read"
  description          = "Read-only access to this environment's database dumps for restore drills. Not used by any workload."
  assume_role_policy   = data.aws_iam_policy_document.restore_reader_trust[0].json
  max_session_duration = 3600
  tags                 = var.tags
}

resource "aws_iam_role_policy" "restore_reader" {
  count  = local.restore_reader_enabled ? 1 : 0
  name   = "backup-restore-read"
  role   = aws_iam_role.restore_reader[0].id
  policy = data.aws_iam_policy_document.restore_reader_read[0].json
}
