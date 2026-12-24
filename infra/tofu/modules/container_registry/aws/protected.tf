# Protected release repository (W277, D-AG image retention and rollback safety). Additive: one repository, one lifecycle policy, one extra inline policy on the existing CI role.
# Design and why a tag scheme inside the build repositories cannot work: docs/IMAGE_RETENTION_ROLLBACK.md. Nothing here changes an existing repository or rule.
# NOT applied by agents (the runbook says apply is a short-lived admin session by the founder, as for the D-T retention change).
variable "create_release_repository" {
  type        = bool
  default     = true
  description = "Create <name_prefix>/release: the repository that holds the deployed and rollback copies of every released image. Its lifecycle policy never expires a tagged image."
}

resource "aws_ecr_repository" "release" {
  count                = var.create_release_repository ? 1 : 0
  name                 = "${var.name_prefix}/release"
  image_tag_mutability = "MUTABLE" # deployed-<service> and rollback-<service>-<n> are moved on purpose by the release step
  force_delete         = false
  image_scanning_configuration { scan_on_push = true }
  encryption_configuration {
    encryption_type = var.kms_key_id == null ? "AES256" : "KMS"
    kms_key         = var.kms_key_id
  }
  tags = var.tags
  lifecycle { prevent_destroy = true }
}

resource "aws_ecr_lifecycle_policy" "release" {
  count      = var.create_release_repository ? 1 : 0
  repository = aws_ecr_repository.release[0].name
  policy     = file("${path.module}/release-lifecycle-policy.json") # the same file the policy simulation test reads
}

data "aws_iam_policy_document" "ci_release" {
  count = var.create_release_repository && length(var.github_repos) > 0 ? 1 : 0
  statement {
    sid = "ReleaseRepoProtect"
    actions = ["ecr:BatchCheckLayerAvailability", "ecr:InitiateLayerUpload", "ecr:UploadLayerPart", "ecr:CompleteLayerUpload", "ecr:PutImage",
    "ecr:BatchGetImage", "ecr:GetDownloadUrlForLayer", "ecr:DescribeImages", "ecr:ListImages"]
    resources = [aws_ecr_repository.release[0].arn]
  }
  statement {
    # the release role can add and move protected tags but never delete: removal of a protected image is a deliberate, reviewed human action
    sid       = "ReleaseRepoNeverDelete"
    effect    = "Deny"
    actions   = ["ecr:BatchDeleteImage", "ecr:DeleteRepository", "ecr:DeleteLifecyclePolicy", "ecr:PutLifecyclePolicy"]
    resources = [aws_ecr_repository.release[0].arn]
  }
}

resource "aws_iam_role_policy" "ci_release" {
  count  = var.create_release_repository && length(var.github_repos) > 0 ? 1 : 0
  name   = "ci-release-protect"
  role   = aws_iam_role.ci[0].id
  policy = data.aws_iam_policy_document.ci_release[0].json
}

output "release_repository_url" {
  value       = var.create_release_repository ? aws_ecr_repository.release[0].repository_url : null
  description = "Protected release repository (deployed and rollback copies), or null when disabled."
}
