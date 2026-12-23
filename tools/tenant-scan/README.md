# tools/tenant-scan (N06, AH-C6 F4)

Read-only static scan: lists Prisma queries on **tenant-keyed models** (a model with a field named `organizationId`, `orgId`, `tenantId`, `clinicId` or `orgRef`) that carry no tenant/organisation scoping predicate. Counts per module, a baseline JSON and a shrink-only `--enforce` mode. **Not wired into CI yet.**

```
node tools/tenant-scan/tenant-scan.mjs <checkout-dir>            --consumer marketplace|provider [--list] [--json] [--enforce]
node tools/tenant-scan/tenant-scan.mjs --git <repo> --ref <sha>  --consumer marketplace|provider           # reads git blobs, no checkout
node tools/tenant-scan/tenant-scan.mjs ... --write-baseline tools/tenant-scan/baselines/tenant-scope.json [--source-ref <sha>]   # the only write, opt-in
node --test tools/tenant-scan/test/tenant-scan.test.mjs
```

Classification of each `<x>.<model>.<op>(...)` call (spec/test/seed/prisma/script files are not counted):

| Kind | Meaning |
|---|---|
| scoped | `where` (reads, update, delete, upsert, count, aggregate, groupBy) or `data` (create*) names a tenant field, nested relation filters included |
| unscoped | no `where`, or a `where` literal without a tenant field (an id-only lookup is the IDOR shape); `create` without a tenant field |
| indirect | the predicate is a variable, a helper call or a spread: cannot be read statically (counted, reported separately) |
| raw | `$queryRaw` / `$executeRaw` (+`Unsafe`) naming a tenant-keyed table and no tenant column |

`total = unscoped + indirect + raw`. `--enforce` exits 1 when the total **or any single module** exceeds the baseline (a module cannot grow while another shrinks). Shadow mode always exits 0.

Limits (read before quoting a number): lexical, not type-aware; a tenant field anywhere in `where` counts as scoped (it may be OR-ed); system jobs and platform-level tables legitimately query across tenants, so the count is an upper bound on risk and a ratchet against regressions, not proof of isolation or of a leak. Cross-tenant negative tests per module and the RLS pilot (D02) are the next evidence steps. Marketplace and provider are measured at the commits recorded in the baseline (`sourceRef`).
