# AH-C2 N2 (W553, 26 Dec 2026): adopt the existing per-product secret container of the Provider's own database. Created outside OpenTofu by scoped agent roles (W536/W545);
# values are never read here (no secret_version resource). An import block is idempotent: once the resource is in state the block is a no-op.
import {
  to = module.stack.module.secrets_aws[0].aws_secretsmanager_secret.adopted["kiorly_provider"]
  id = "/kx/test/kiorly_provider"
}
