# KFB guides: authorization-filtered delivery contract

Status: contract BUILT, reference filter FIXTURE_TESTED (`platform/kfb-guides/delivery/filter.test.ts`). Product wiring is UNVERIFIED until each product's API implements it. The filter consumes the product's existing authorization and eligibility facts as input; it never changes business permissions.

## 1. Principle

Guide content is protected data. The server decides what a caller may receive BEFORE anything is serialised: titles, bodies, steps, image variants, alt text, related links, search snippets, counts, tours, PDFs, recent history and deep links. Clients never receive predicates, permission keys, role names or hidden steps, and never filter by themselves. A hidden feature has no guide, no count, no preview and no search hit.

## 2. Inputs (`AuthContext`, see `delivery/types.ts`)

Authenticated subject, org, branch (or null at organisation level), branch count and type, product, device, locale, market, plan, role keys (resolve grants upstream only; never read by the filter), role-granted permissions, custom overrides (grant, revoke), explicit denials, entitlements, enabled flags, enabled dependencies, workflow state (`readOnly`, `pendingApproval`, `offline`, named states) and `authEpoch` (bumped on any change to roles, grants, overrides, denials, plan or flags). Effective permissions = (grants + custom grants) minus custom revokes minus explicit denials; denials always win. Predicates (`perm: ent: flag: plan: device: state: market: dep:`) are evaluated against these facts; a role name in a predicate is a validation error.

## 3. Decision order (`deliverGuide`)

1. Not authenticated: `denied`.
2. Eligibility lookup failed or timed out: `temporaryFailure` (retryAfterSec). Fail closed: no content, cached content is not substituted.
3. No row for (product, device, locale), status not `AVAILABLE`, market not allowed, plan excluded, a feature gate off, a dependency off, or `permissionPredicate` false: `unavailable`. The body is identical to "this guide does not exist". No hint, count or preview.
4. Only now (the caller may know the feature exists): organisation/branch scope wrong, multi-branch required, or branch type not allowed: `wrongContext` with a coarse hint (`switch-to-branch`, `switch-to-organisation`, `multi-branch-only`, `switch-branch`). Never the name of another branch or org.
5. A precondition predicate is false: `unmetPrerequisite` with only the unmet items (their `unmetState` text, saying where to fix it). No steps.
6. Otherwise deliver, with state `pendingReview` (the caller's own record is pending approval; takes precedence), `readOnly` (workflow is read-only) or `ok`.

State meanings for clients:

| State | Meaning | UI |
|---|---|---|
| ok / readOnly / pendingReview | Guide delivered, variant already matched to the state | show guide; badge for the two special states |
| unmetPrerequisite | Visible and permitted, but something must be done first | show the unmet list and where to resolve it |
| wrongContext | Permitted in another context | offer the context switch the hint names |
| unavailable | Not visible to this caller, or does not exist (indistinguishable) | "This guide is not available"; no detail |
| denied | A handle held by the client (open guide, grant, tour step, history entry) is no longer authorised, or not signed in | drop the handle, clear cache entries under that scope, offer sign-in if applicable |
| temporaryFailure | Authorization could not be evaluated | retry later; show no guide content |

`reauthorize()` maps `unavailable` to `denied`: a previously valid handle that stopped being valid is told so explicitly so the client can clear it.

## 4. What the filter does to the article

- Steps whose `visibleWhen` is false are removed; the remaining steps get `displayNumber` 1..n with no gaps. Branch `stepNumbers` follow the renumbering.
- Prerequisites, branches, errors and recovery actions are kept only when their predicate holds. A recovery action that names `supportedTaskId` is kept only if the caller can perform that task (its own row passes steps 3 to 5). The guide never promises something the caller cannot do.
- `related` keeps only guides the caller can list. FAQ, accessibility text, confirmation and the open shortcut (re-checked against `openShortcut.requires` and the row `deepLink`) follow the same rules.
- Images: only the variant for the caller's device and locale whose `visibilitySignature` equals the caller's own signature (hash of the true atoms among those the guide mentions, `signatureFor`). A frame captured with controls the caller does not have is never served; the step is delivered text-only with its alt-text absent rather than showing a wrong picture. Alt text and callout captions are delivered only together with the image.

## 5. Lists, counts, search, tours, history, exports

- `listGuides`, category counts and totals are computed after filtering. Hidden guides contribute nothing.
- `searchGuides` searches only the delivered text of fully deliverable guides, so ranking, hit counts and snippets cannot leak hidden text. Queries are normalised (`normalizeQuery`: Arabic diacritics, alef/ya/ta marbuta variants, Arabic-Indic digits, Latin accents) and expanded through alias tables (EDITORIAL.md). Search re-authorises per request.
- `filterRecent` stores ids only and re-filters on every read. `filterTour` drops unauthorised stops; a tour with no authorised stop is absent.
- PDF and print are rendered from the filtered delivery (`renderForExport`), never from the stored article, and re-authorised at render time. Offline copies carry the cache scope and expire; a cached document is shown only when the scope still matches.

## 6. Media

Images are never public URLs. A media grant (`issueMediaGrant`) is issued only after the referencing guide was delivered to the caller, is bound to the cache scope, signed (HMAC with a server secret; keys rotate), and expires in at most 300 seconds. `verifyMediaGrant` checks signature, expiry, scope and a fresh authorization on every request, so a permission revoked after issue stops the next fetch. Responses use `Cache-Control: private, no-store` (or `private, max-age` no longer than the grant) and no CDN caching without signed, scope-keyed URLs.

## 7. Cache scoping and clearing

`cacheScopeKey` = hash(subject, org, branch, product, device, locale, plan, market, authEpoch). Clients and servers key every cached delivery, search result, list, history and media by it. `mustClearCache(prev, next)` is true on logout, a different subject, org, branch, product, device, locale, plan, market, or any role/permission change (authEpoch). On true, the client clears guide caches, media caches, recent history and open handles before rendering anything for the new context. Authorization changes must bump `authEpoch` server-side and push it (or fail the next call with `denied`).

## 8. Reauthorise events

open, print, export-pdf, resume (app foreground or tab restore), search, launch (deep link or tour start), tour-step, media. Each runs the full decision order again with fresh facts.

## 9. Deep links

Deep links are templates without identifiers. The shortcut is delivered only when the open requirement and the row gate pass. On resolve the target product screen applies its own authorization again; the guide never grants access.

## 10. Telemetry and feedback

Guide views, search terms and feedback carry no patient data and no identifiers beyond the opaque subject id the platform already holds. Feedback goes through the platform channel named in `feedback.channelKey`; guides never expose a personal contact.

## 11. Non-goals

No change to business permissions, roles, plans or flags. No sharing of internal admin (Control Center) articles or privileges: the internal Help Center keeps its own authorization (`ALIGNMENT.md`).
