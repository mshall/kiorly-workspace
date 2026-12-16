# The shared four-language contract (Wave 0 deliverable)

Code: `@kiorly/contracts/i18n`, merged in `mshall/kiorly-contracts` PR #16 as contracts **1.90.0** (merge commit `426f972891902651d943b522792046c779d764ea`). Evidence: **FIXTURE_TESTED** (75 new tests, 774 total, all contract CI steps run locally and on GitHub: generate with no diff, lint, test, build, pack, ESM and CJS smoke). **HOSTED UNVERIFIED** and **ADOPTED_BY: nobody yet**: no product consumes it until Wave 2.

## 1. Why contracts is the home

`@kiorly/contracts` is already the one dependency every product repo vendors (events, flags, schemas, the notify layer), is zero-runtime-dependency, and has a subpath-export pattern (`./notify`). A language contract is exactly "a versioned thing every surface must agree on". Engines (`@kiorly/engines`) stays the home for server documents (PDF, Arabic shaping); it will import the contract, not redefine it. No new package and no per-app translation system was created.

## 2. What is in the package

| Module | Contents | Why |
|---|---|---|
| `registry` | `LOCALE_IDS = ar, en, fr, es`; per language: stable `id`, canonical `bcp47`, **autonym** (`العربية`, `English`, `Français`, `Español`; never a flag), `dir`, `script`, CLDR plural categories, `intl` locale, default numbering (`latn` for all: the founder's Western-digit default of 28 Nov 2026 is preserved; Arabic-Indic digits stay a user setting), first day of week, formality (`vous`, `usted`), `sourceLocale`, `approvedFallback`; `extendRegistry` (fifth language); `LocaleSupport` rollout switches `selectable`, `indexable`, `messaging` (default **ar, en on; fr, es off**); `toLegacyLocale` | one definition of a language instead of a union in 28 places |
| `bcp47` | `parseLocaleTag`, `normalizeLocaleTag`, `toLocaleId`, `tagFallbackChain` | `fr-FR`, `fr-CA`, `es-ES`, `es-MX`, `es-419`, `ar-EG`, `en-GB` all normalise; the region never selects a different language; hostile input (`__proto__`, over-length, path traversal, script) returns null and never throws |
| `accept-language` | `parseAcceptLanguage` (RFC 9110 q-values, q=0 dropped, duplicates keep best q, bounded to 1,024 characters and 32 entries), `negotiateLocale` over selectable languages only; a lone `*` is "no preference" | server and edge negotiation |
| `resolve` | `resolveLocale`, `explicitLocaleChoice` | the preference resolution order (below) |
| `fallback` | `ReviewStatus`, `ContentDomain`, `DOMAIN_POLICY`, `fallbackChain`, `pickText` | regional to base to approved source; never unreviewed critical text |
| `bundles` | manifest `kiorly.i18n.bundle/1`, `validateBundleManifest`, `selectBundle`, `isStale`, `contentFingerprint` (non-cryptographic) | versioned bundles with review status travelling with the text |
| `format` | `formatMinorUnits`, `parseFormattedMinorUnits`, `minorToDecimalString`, `formatNumber`, `formatDate` (default `Africa/Cairo`, Gregorian), `selectPlural`, `missingPluralForms`, `bidiIsolate` | display never changes stored values; EGP exponent from Intl |
| `pseudo` | `pseudoLocalize`, `pseudoLocalizeTree`, `placeholdersOf` | the pseudo-expansion tool |
| `coverage` | `buildCoverageRows`, `renderCoverageMarkdown`, `flattenCatalogue` | the L01 coverage matrix |
| tools | `scripts/i18n-tools.mjs` (`npm run i18n:pseudo`, `npm run i18n:coverage`) | run in any repo that vendors the tarball |

The module is isomorphic (a test fails on any Node-only import or global) so web, Expo and edge code can import it.

## 3. Preference resolution order (implemented in `resolveLocale`)

1. An explicit **valid URL language**, for this view only. `persist` is always `false`: a shared `/fr/…` link shows French to a signed-in Arabic user and **does not rewrite** the saved preference.
2. The **saved authenticated account** preference.
3. The **device** preference (localStorage, cookie, AsyncStorage).
4. A **supported browser or OS** language: Accept-Language by q-value, then `navigator.languages` or the OS list.
5. The **market default**: Arabic for Egypt (Egypt market, EGP, `Africa/Cairo` unchanged).
6. The platform default: Arabic.

A value that is malformed, outside the allowlist, or not yet selectable is skipped and reported in `rejected` (never fatal). Only `explicitLocaleChoice` (the user picks a language in a switcher or settings) returns `persist: true`. This supersedes two existing rules: the marketplace and Account-site comments "Accept-Language is never consulted", and the marketplace behaviour where an explicit URL prefix updates the stored choice.

## 4. Fallback policy per domain (implemented in `fallback.ts`)

Chain: regional tag, then base language, then the approved source languages of that language (`fr`: `en`, `ar`; `es`: `en`, `ar`; `ar`: `en`; `en`: `ar`). Example: `fr-CA` gives `[fr-CA, fr, en, ar]`.

| Domain | Lowest review status that may be shown | Index (hreflang, sitemap) |
|---|---|---|
| `ui`, `error`, `marketing` | `MACHINE_DRAFT` | `HUMAN_REVIEWED` |
| `seo`, `messaging` | `HUMAN_REVIEWED` | `HUMAN_REVIEWED` |
| `clinical`, `consent`, `financial`, `legal` | `NATIVE_CRITICAL_APPROVED` (or `SOURCE_APPROVED` for ar and en) | `NATIVE_CRITICAL_APPROVED` |

`pickText` therefore shows the English (or Arabic) source for a consent paragraph that exists only as a French machine draft, marks it `degraded`, and refuses (`BLOCKED_UNREVIEWED`) if nothing eligible exists. A manifest cannot be cleared for a critical domain unless its review status allows it (validator test).

## 5. Wire and client compatibility (additive, older ar/en clients keep working)

- **No existing schema changed.** `locale: "ar" | "en"` in events, OpenAPI and generated types is untouched in 1.90.0.
- **Widening order** (Wave 1 and 2): servers first accept `fr` and `es` (tolerant reader, additive minor), then clients send them. A producer never sends `fr` or `es` to a consumer whose pinned contract predates widening; the producer uses `toLegacyLocale` (fr and es become `en`) for such consumers. A bundle for fr or es carries `minClientContract >= 2`, so old clients never download it.
- **Database**: language columns are free `String` (`locale`, `preferredLocale`, `language`), so no enum migration is needed; any new storage (per-locale content, saved preference column) is additive.
- **Defaults keep production behaviour**: `DEFAULT_SUPPORT` leaves fr and es unselectable, so adopting the package changes nothing a user sees until a surface enables them (flag wiring below).
- **Flags** (not added in 1.90.0, to keep the generated catalogue and its counts untouched): `platform.i18n_fr` and `platform.i18n_es` (Module class, default OFF, scopes global, market, organisation) are Wave 1 work package W1-CON-2, so each language can be enabled per environment from the Control Center and `LocaleSupport` is computed from them.

## 6. L01 coverage-matrix generator (design and what exists)

Exists now: `buildCoverageRows(surfaces)` and `renderCoverageMarkdown(rows)` plus `i18n-tools.mjs coverage`. Input per surface: id, repo, `sourceLocale`, the loaded catalogues per language, optional review status per language, optional do-not-translate list. For each surface and language it reports: source keys, present, **missing**, extra (plural suffix forms the target language legitimately needs are not counted as extra), **empty**, **same as source** (probably untranslated; brand and do-not-translate values excluded), **placeholder mismatch** (`{{x}}`, `{x}`, `%s`, `$t()` parity; plural forms may omit the count but never add a variable), **plural incomplete** (every i18next `_zero/_one/_two/_few/_many/_other` group must carry all categories of that language: Arabic six, English two, French and Spanish three), translated percentage, review status, and an L01 verdict (complete when missing, empty, placeholder and plural counts are all zero).

To build in Wave 1 (W1-WS-1): the surface manifest for the 28 inventory rows (paths and loaders for TypeScript-embedded catalogues such as business-mobile modules, Dental `ROWS`, Radiology `T`), an aggregator that writes `_docs/i18n-fr-es/COVERAGE_MATRIX.md` and `.json` from each repo's CI artefact, and a per-repo CI step `npm run i18n:coverage -- --fail-on-open` enabled only for languages whose flag is ON in that environment. A repo's CI workflow file is not edited by agents (NEEDS_FOUNDER); the step is added to the repo's existing `npm test` chain or `ci:test` script instead.

## 7. Pseudo-expansion tool

`npm run i18n:pseudo -- in.json out.json [--mode expand|rtl] [--expansion 0.4]` writes a copy of a catalogue in which letters are accented look-alikes, strings are about 40% longer, the text is bracketed, and placeholders, tags and entities are unchanged. Load it in a dev build as a fifth fake language to find clipped buttons, hard-coded strings (they stay readable), untranslated areas and concatenated sentences before any translation exists. `--mode rtl` wraps text in a bidi override to expose mirroring problems. French and Spanish usually run 20 to 35% longer than English, so 40% is a safe budget.

## 8. Adding a fifth language

See `ADDING_A_LANGUAGE.md`. It is a data change: one `LocaleDef` passed to `extendRegistry`. The synthetic test registers Portuguese and an RTL Hebrew-like language and proves normalisation, negotiation, resolution, fallback, plurals, money round-trip and the coverage matrix need no other source change.

## 9. Money invariance (EGP minor units)

`formatMinorUnits` builds the decimal string with integer arithmetic and hands it to Intl; `parseFormattedMinorUnits` reads display text back with the language's own separators. The test proves that **699, 6,990 and 29,990 EGP** (minor units 69,900, 699,000 and 2,999,000) round-trip to the same integer in `ar`, `en`, `fr` and `es`, with both Western and Arabic-Indic digits. No price is invented or changed; amounts stay integers everywhere and only display varies.

## 10. Not in this contract (decided, so nobody re-opens it by accident)

- No new country, currency or time zone: the Egypt market, EGP and `Africa/Cairo` are unchanged. The emergency number stays `123`.
- No automatic machine translation at runtime and no external translation service: bundles are files in git with a review status.
- No AI feature: the assistant playbooks and lexicons are out of scope while AI is excluded from the programme.
