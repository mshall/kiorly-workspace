# ---------------------------------------------------------------- backup restore reader (optional, DISABLED by default; D-AF design)
# The host role can write the backup bucket but deliberately cannot read it (a compromised host must not read older dumps). A restore drill
# therefore needs a SEPARATE read path: this role. Design source: the founder-approved D-AF restore-role design (private review, W324).
#
#   enabled      only when `restore_reader_enabled = true` (default false: count 0, nothing created). The founder may instead create the same
#                role by CLI (same names); then leave this disabled, or enable it with one principal and `tofu import` the four objects.
#   who          exactly ONE named principal (`restore_reader_principal_arns`, empty by default, never committed), fresh MFA (age < 900 s),
#                session name `kx-restore-*` (CloudTrail attribution). No opt-out of MFA.
#   what         read of `dumps/<env>/*` objects, list only with that prefix. No write, no delete, no other bucket, no KMS statement while the
#                bucket is SSE-S3 (a customer key is a later, separate change: see RUNBOOK). Explicit denies back every "no" above, a permission
#                boundary caps the role, sessions last at most one hour.
#   TEST only    the role refuses `env != "test"` (a precondition): production-like backups are out of scope for this design.
locals {
  restore_reader_enabled   = var.restore_reader_enabled
  restore_reader_role_name = "${var.name_prefix}-backup-restore-read"
  restore_reader_bucket    = "arn:aws:s3:::${var.backup_bucket_name}"
  restore_reader_objects   = "arn:aws:s3:::${var.backup_bucket_name}/dumps/${var.env}/*"
  restore_reader_prefixes  = ["dumps/${var.env}/*", "dumps/${var.env}/"]
  restore_reader_regions   = distinct([var.region, "us-east-1"])
  restore_reader_account   = local.restore_reader_enabled ? data.aws_caller_identity.restore_reader[0].account_id : ""

  # the only actions the role may ever use
  restore_reader_allowed_actions = ["s3:GetObject", "s3:GetObjectVersion", "s3:ListBucket", "s3:ListBucketVersions", "sts:GetCallerIdentity"]

  restore_reader_allow = [
    {
      Sid      = "ReadTestDumpPrefixOnly"
      Effect   = "Allow"
      Action   = ["s3:GetObject", "s3:GetObjectVersion"]
      Resource = local.restore_reader_objects
    },
    {
      Sid       = "ListTestDumpPrefixOnly"
      Effect    = "Allow"
      Action    = ["s3:ListBucket", "s3:ListBucketVersions"]
      Resource  = local.restore_reader_bucket
      Condition = { StringLike = { "s3:prefix" = local.restore_reader_prefixes } }
    },
    {
      Sid      = "WhoAmI"
      Effect   = "Allow"
      Action   = "sts:GetCallerIdentity"
      Resource = "*"
    },
  ]

  restore_reader_deny = [
    {
      Sid       = "DenyAnythingExceptDumpReads"
      Effect    = "Deny"
      NotAction = local.restore_reader_allowed_actions
      Resource  = "*"
    },
    {
      Sid         = "DenyS3OutsideTestDumpPrefix"
      Effect      = "Deny"
      Action      = "s3:*"
      NotResource = [local.restore_reader_bucket, local.restore_reader_objects]
    },
    {
      Sid         = "DenyObjectReadOutsideTestDumpPrefix"
      Effect      = "Deny"
      Action      = ["s3:GetObject", "s3:GetObjectVersion", "s3:GetObjectTagging", "s3:GetObjectAcl"]
      NotResource = local.restore_reader_objects
    },
    {
      Sid       = "DenyListOutsideTestDumpPrefix"
      Effect    = "Deny"
      Action    = ["s3:ListBucket", "s3:ListBucketVersions"]
      Resource  = local.restore_reader_bucket
      Condition = { StringNotLike = { "s3:prefix" = local.restore_reader_prefixes } }
    },
    {
      Sid       = "DenyListWithoutPrefix"
      Effect    = "Deny"
      Action    = ["s3:ListBucket", "s3:ListBucketVersions"]
      Resource  = local.restore_reader_bucket
      Condition = { Null = { "s3:prefix" = "true" } }
    },
    {
      Sid      = "DenyWritesAnywhere"
      Effect   = "Deny"
      Action   = ["s3:Put*", "s3:Delete*", "s3:Restore*", "s3:Replicate*", "s3:Abort*", "s3:Create*", "s3:Update*", "s3:BypassGovernanceRetention"]
      Resource = "*"
    },
    {
      Sid    = "DenyProductionLikeBuckets"
      Effect = "Deny"
      Action = "s3:*"
      Resource = [
        "arn:aws:s3:::*prod*", "arn:aws:s3:::*live*", "arn:aws:s3:::*pilot*",
        "arn:aws:s3:::*prod*/*", "arn:aws:s3:::*live*/*", "arn:aws:s3:::*pilot*/*",
      ]
    },
    {
      Sid      = "DenyOtherAccountsS3"
      Effect   = "Deny"
      Action   = "s3:*"
      Resource = "*"
      Condition = {
        Null            = { "aws:ResourceAccount" = "false" }
        StringNotEquals = { "aws:ResourceAccount" = local.restore_reader_account }
      }
    },
    {
      Sid       = "DenyOtherRegions"
      Effect    = "Deny"
      Action    = "*"
      Resource  = "*"
      Condition = { StringNotEquals = { "aws:RequestedRegion" = local.restore_reader_regions } }
    },
    {
      Sid       = "DenyPlainHttp"
      Effect    = "Deny"
      Action    = "*"
      Resource  = "*"
      Condition = { Bool = { "aws:SecureTransport" = "false" } }
    },
  ]

  restore_reader_permissions_policy = jsonencode({
    Version   = "2012-10-17"
    Statement = concat(local.restore_reader_allow, local.restore_reader_deny)
  })

  # the boundary caps whatever is ever attached: same read actions, everything else and every write denied
  restore_reader_boundary_policy = jsonencode({
    Version = "2012-10-17"
    Statement = concat(
      local.restore_reader_allow,
      [
        {
          Sid       = "DenyEverythingElse"
          Effect    = "Deny"
          NotAction = local.restore_reader_allowed_actions
          Resource  = "*"
        },
        {
          Sid      = "DenyWritesAnywhere"
          Effect   = "Deny"
          Action   = ["s3:Put*", "s3:Delete*"]
          Resource = "*"
        },
        {
          Sid         = "DenyS3OutsideTestDumpPrefix"
          Effect      = "Deny"
          Action      = "s3:*"
          NotResource = [local.restore_reader_bucket, local.restore_reader_objects]
        },
      ]
    )
  })

  restore_reader_trust_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "OneNamedHumanFreshMfa"
      Effect    = "Allow"
      Principal = { AWS = var.restore_reader_principal_arns }
      Action    = "sts:AssumeRole"
      Condition = {
        Bool            = { "aws:MultiFactorAuthPresent" = "true" }
        NumericLessThan = { "aws:MultiFactorAuthAge" = "900" }
        StringLike      = { "sts:RoleSessionName" = "kx-restore-*" }
      }
    }]
  })
}

data "aws_caller_identity" "restore_reader" {
  count = local.restore_reader_enabled ? 1 : 0
}

resource "aws_iam_policy" "restore_reader_boundary" {
  count       = local.restore_reader_enabled ? 1 : 0
  name        = "${local.restore_reader_role_name}-boundary"
  description = "Permission boundary of the backup restore reader: read of this environment's dump prefix only."
  policy      = local.restore_reader_boundary_policy
  tags        = var.tags
}

resource "aws_iam_policy" "restore_reader" {
  count       = local.restore_reader_enabled ? 1 : 0
  name        = "${local.restore_reader_role_name}-perms"
  description = "Read-only access to this environment's database dumps for restore drills, with explicit denies."
  policy      = local.restore_reader_permissions_policy
  tags        = var.tags
}

resource "aws_iam_role" "restore_reader" {
  count                = local.restore_reader_enabled ? 1 : 0
  name                 = local.restore_reader_role_name
  description          = "Read-only TEST dumps for restore drills, MFA, 1h. Not used by any workload."
  assume_role_policy   = local.restore_reader_trust_policy
  max_session_duration = 3600
  permissions_boundary = aws_iam_policy.restore_reader_boundary[0].arn
  tags                 = var.tags

  lifecycle {
    precondition {
      condition     = var.env == "test"
      error_message = "The restore reader is designed for the TEST environment only (D-AF); production-like backups are out of scope."
    }
    precondition {
      condition     = length(var.restore_reader_principal_arns) == 1
      error_message = "Enabling the restore reader needs exactly one principal in restore_reader_principal_arns (never committed; pass at plan time)."
    }
  }
}

resource "aws_iam_role_policy_attachment" "restore_reader" {
  count      = local.restore_reader_enabled ? 1 : 0
  role       = aws_iam_role.restore_reader[0].name
  policy_arn = aws_iam_policy.restore_reader[0].arn
}
