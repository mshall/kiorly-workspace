# Admin single origin: evidence (16 Dec 2026)

Decision: `_docs/depth-master/decisions/D-admin-single-origin.md`. Inventory: `ADMIN_HOST_INVENTORY_2026-12-16.md`. Re-run runtime checks with `platform/ops/admin-origin-verify.sh test` (read-only).
Labels: BUILT, FIXTURE_TESTED, LOCAL_VERIFIED, DEPLOYED_TEST, UNVERIFIED, BLOCKED, NEEDS_FOUNDER. A check without a command and a result is not claimed.

## 1. Summary

| Item | Label | Evidence |
| --- | --- | --- |
| Console entry routes `/global` `/marketplace` `/business`, role entry, access-denied without loop | FIXTURE_TESTED | section 2 |
| Flag `VITE_ADMIN_SINGLE_ORIGIN` default OFF; Business role refused without it | FIXTURE_TESTED | section 2 |
| API: entry paths mirrored (drift test), admin responses `private, no-store` | FIXTURE_TESTED | section 2 |
| Alias redirect function (302, GET/HEAD only, 421 unknown host, no query, no cookie, no loop) | FIXTURE_TESTED | section 3 |
| Alias and legacy infrastructure (OpenTofu) | BUILT, LOCAL_VERIFIED (validate and read-only plan) | section 4 |
| Alias and legacy infrastructure applied on AWS Test | BLOCKED, NEEDS_FOUNDER | no GitHub Action applies `infra/tofu/envs/test`; section 4 |
| Console deployed to AWS Test | see section 5 | |
| TLS coverage of the alias names | BLOCKED until applied; the gap is proven now | section 6 |
| Signed-in workspace checks with synthetic accounts | UNVERIFIED | section 7 |
| Production | not touched (no DNS, no apply) | section 8 |

## 2. Console and API tests (LOCAL_VERIFIED / FIXTURE_TESTED)

Commands run in the `kiorly-marketplace` worktree on branch `feat/admin-single-origin`:

- `cd apps/ops && npx vitest run` -> Test Files 75 passed, Tests 548 passed (includes `src/__tests__/workspace-entry.test.tsx`: 10 tests: platform_owner -> global, marketplace_super_admin -> marketplace, business_super_admin -> business from `/`; platform_owner opens all three; a product super admin typing the other entry gets the access-denied page whose only link is its own entry and whose text holds no role name; failing workspace APIs produce alerts and no zero counts; without the flag a Business-only role is still refused).
- `cd apps/ops && npx tsc -b --noEmit` -> no output; `npx eslint src --max-warnings 0` -> no output.
- `cd apps/api && NODE_OPTIONS=--experimental-vm-modules npx jest --selectProjects unit --testPathPatterns "control-center-workspaces|ops-path-workspace-drift|http-hardening"` -> all suites passed (entry paths tagged global/marketplace/business and never an API route; admin responses `private, no-store`, other paths untouched).

## 3. Alias function (FIXTURE_TESTED)

`node --test infra/tofu/modules/admin_alias_redirect/aws/alias-redirect.test.mjs` -> tests 10, pass 10, fail 0. Covers: fixed destinations; HEAD like GET; POST/PUT/PATCH/DELETE/OPTIONS 405 with `Allow: GET, HEAD` and no Location; host case and `:443`; foreign, look-alike, production, distribution-domain, IP, empty and missing hosts all 421 with no Location; `x-forwarded-host` ignored; `?return_to=`, `code`, `state` never forwarded; only `^/control-center(/[a-z0-9-]+){0,6}/?$` paths carried (traversal, `//evil.example`, `%2e%2e`, uppercase, dots, seven segments, backslash and absolute URLs fall back to the fixed entry); every Location starts with the canonical origin and the canonical host is not in the alias table (no loop); no `set-cookie`, `cache-control: no-store`.
This runs the function source in a Node VM, not on CloudFront; the CloudFront runtime is only exercised after apply (section 4).

## 4. OpenTofu (BUILT, LOCAL_VERIFIED, applied = BLOCKED)

- `tofu validate` in `envs/test`, `envs/pilot`, `envs/prod` -> "Success! The configuration is valid" (warnings pre-existing).
- Read-only `tofu plan -lock=false` against the real test state (`kx-tofu-state-990597228737-eu-central-1`, IAM user `kiorly_clinics`): **Plan: 16 to add, 11 to change, 0 to destroy.** Added by this change: ACM certificate, certificate validation, CloudFront distribution, CloudFront function, 4 alias records (A and AAAA for two hosts), 2 validation records, and the legacy redirect function; changed: the legacy admin distribution's function association. Not part of this change: 3 CDN 5xx alarms, 2 SNS subscriptions, an EBS volume attribute and one IAM role policy; 8 bucket policy updates only follow from the changed distribution.
- Why not applied: the stack's apply is a human decision (`infra/tofu/README.md`), the local IAM user is a planning user, and no GitHub Action in `kiorly-workspace`, `kiorly-marketplace` or the product repos runs `tofu apply` for `envs/test` (checked: workflows are `architecture`, `e2e`, `kx-test-release`, `public-sites-uptime`, `security-scan` in the workspace; marketplace `deploy.yml` and `release.yml` apply only the staging and production stacks). A new workflow cannot be merged with the available token, so the apply is reported, not worked around. **NEEDS_FOUNDER:** apply `envs/test` (read the whole plan first), then run section 6.

## 5. Deployment to AWS Test

(filled after merge: PR numbers, merge SHAs, Deploy-to-kx-test run ids, `build-id.json`.)

## 6. Runtime checks (`platform/ops/admin-origin-verify.sh test`)

Baseline before the change was captured on 16 Dec 2026 and is kept below; it proves the TLS gap and the missing aliases.

```
== DNS
$ dig +short admin.test.kiorly.com -> 3.174.255.78 3.174.255.104 3.174.255.121 3.174.255.48 
$ dig +short marketplace.admin.test.kiorly.com -> <no answer>
$ dig +short business.admin.test.kiorly.com -> <no answer>
$ dig +short admin.test.kiorex.com -> 3.164.85.104 3.164.85.110 3.164.85.86 3.164.85.20 
PASS  canonical host resolves
FAIL  marketplace.admin.test.kiorly.com does not resolve (alias infra not applied?)
FAIL  business.admin.test.kiorly.com does not resolve (alias infra not applied?)
== TLS coverage (openssl s_client, SNI)
    Verify return code: 0 (ok)
SANs(admin.test.kiorly.com): DNS:test.kiorly.com, DNS:*.test.kiorly.com
PASS  admin.test.kiorly.com: certificate chain verifies against the system trust store
PASS  admin.test.kiorly.com: covered by a SAN
FAIL  marketplace.admin.test.kiorly.com: no TLS answer
FAIL  business.admin.test.kiorly.com: no TLS answer
== Canonical entry routes (SPA served, no redirect, no cookie)
$ curl -sI https://admin.test.kiorly.com/global
HTTP/2 200 
cache-control: no-cache
PASS  /global -> 200
PASS  /global: no Set-Cookie
$ curl -sI https://admin.test.kiorly.com/marketplace
HTTP/2 200 
cache-control: no-cache
PASS  /marketplace -> 200
PASS  /marketplace: no Set-Cookie
$ curl -sI https://admin.test.kiorly.com/business
HTTP/2 200 
cache-control: no-cache
PASS  /business -> 200
PASS  /business: no Set-Cookie
$ curl -sI https://admin.test.kiorly.com/control-center/providers
HTTP/2 200 
cache-control: no-cache
PASS  /control-center/providers -> 200
PASS  /control-center/providers: no Set-Cookie
== Deployed artifact
$ curl -s https://admin.test.kiorly.com/build-id.json
{"buildId":"efaa13952a2f54bcf6aa5cc916f331a136aa3867","builtAt":"2026-12-16T02:31:36.824Z"}

== Authenticated API answers are not publicly cacheable
$ curl -sI https://admin.test.kiorly.com/api/v1/admin/internal/me
HTTP/2 401 
FAIL  admin API: no Cache-Control no-store (API not yet deployed with the change?)
== Alias redirects
$ curl -sI https://marketplace.admin.test.kiorly.com/
curl: (6) Could not resolve host: marketplace.admin.test.kiorly.com
FAIL  marketplace.admin.test.kiorly.com/ expected 302 https://admin.test.kiorly.com/marketplace, got '(6)' ''
$ curl -sI https://business.admin.test.kiorly.com/
curl: (6) Could not resolve host: business.admin.test.kiorly.com
FAIL  business.admin.test.kiorly.com/ expected 302 https://admin.test.kiorly.com/business, got '(6)' ''
$ curl -sI https://marketplace.admin.test.kiorly.com/?return_to=https://evil.example&code=x
curl: (6) Could not resolve host: marketplace.admin.test.kiorly.com
FAIL  marketplace.admin.test.kiorly.com/?return_to=https://evil.example&code=x expected 302 https://admin.test.kiorly.com/marketplace, got '(6)' ''
$ curl -sI https://business.admin.test.kiorly.com/anything/else
curl: (6) Could not resolve host: business.admin.test.kiorly.com
FAIL  business.admin.test.kiorly.com/anything/else expected 302 https://admin.test.kiorly.com/business, got '(6)' ''
$ curl -sI https://business.admin.test.kiorly.com/control-center/providers
curl: (6) Could not resolve host: business.admin.test.kiorly.com
FAIL  business.admin.test.kiorly.com/control-center/providers expected 302 https://admin.test.kiorly.com/control-center/providers, got '(6)' ''
$ curl -sI https://business.admin.test.kiorly.com//evil.example
curl: (6) Could not resolve host: business.admin.test.kiorly.com
FAIL  business.admin.test.kiorly.com//evil.example expected 302 https://admin.test.kiorly.com/business, got '(6)' ''
== Negatives
$ curl -sI -X POST https://marketplace.admin.test.kiorly.com/
curl: (6) Could not resolve host: marketplace.admin.test.kiorly.com
FAIL  POST not refused
SKIP  host-header probes (alias does not resolve)
== Legacy host (temporary redirect)
$ curl -sI https://admin.test.kiorex.com/control-center/providers
HTTP/2 200 
FAIL  legacy host does not redirect to the canonical origin
== Production names are never created by this change
PASS  admin.kiorly.com has no DNS answer (prepared only)
PASS  marketplace.admin.kiorly.com has no DNS answer (prepared only)
PASS  business.admin.kiorly.com has no DNS answer (prepared only)
== Result: 13 failed
```
