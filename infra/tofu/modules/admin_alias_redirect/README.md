# admin_alias_redirect (AWS)

Redirect-only alias hosts of the single admin origin (D-admin-single-origin, 16 Dec 2026).

`marketplace.admin.<env>.kiorly.com` answers `302` to `https://admin.<env>.kiorly.com/marketplace` and `business.admin.<env>.kiorly.com` answers `302` to `.../business`.
Nothing else: no app, no session, no cookie, no OAuth callback, no query forwarding.

- One CloudFront distribution carries both aliases (no per-alias distribution), one viewer-request CloudFront Function does all the work, so there is no app deployment and no origin traffic.
- One dedicated ACM certificate (us-east-1) with the two alias names as explicit subject names. The environment wildcard `*.<env>.kiorly.com` does not cover a name two labels below it, and the shared certificate is left untouched (changing its names would replace a certificate that every site distribution uses).
- Route 53 A and AAAA alias records in the existing environment zone.
- The distribution needs an origin to exist; it points at the canonical admin host over HTTPS and is never contacted because the function always answers first.
- OFF by default (`admin_alias_redirect.enabled = false`). Production values are prepared in `envs/prod` and stay disabled until a human applies production.

Function rules (single source: `alias-redirect.js`, tested by `alias-redirect.test.mjs`):

| Case | Answer |
| --- | --- |
| method other than GET and HEAD | 405, `Allow: GET, HEAD` |
| Host header not in the fixed alias table (any other host, the distribution domain, an IP) | 421, no Location |
| `/` or any other path | 302 to the fixed entry route of that alias |
| path is a validated `/control-center/...` deep link (lower-case letters, digits, hyphens, at most 6 segments) | 302 to the same path on the canonical origin |
| query string | never forwarded |

The Host header is looked up in a table built at plan time; it is never copied into a Location. The destination host is always the canonical origin, so a redirect loop (alias to alias) and an open redirect are impossible by construction.

Incremental cost (eu-central-1 test, estimate): CloudFront distribution and ACM certificate no fixed fee; Route 53 alias records to CloudFront are not billed per query and the two validation records are inside the existing zone; CloudFront Function $0.10 per million invocations; CloudFront requests about $0.01 per 10,000 HTTPS requests in PriceClass_100 regions. Expected traffic is a few hundred requests a month, so the total is well under $0.10 per month.
