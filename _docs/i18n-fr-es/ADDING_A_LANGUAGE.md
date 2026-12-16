# Procedure: adding a fifth language (or removing the need to ask again)

Applies after KIORLY_I18N_FR_ES. The contract makes a language a row of data; the work is translation and review, not code.

1. **Decide with the founder**: language id (lowercase ISO 639-1/2 subtag), formality register, whether it is selectable in switchers, indexable (SEO), allowed for outbound messaging, and which market(s) default to it. Record it in `_docs/founder-approvals/DECISIONS.json`.
2. **Register**: add a `LocaleDef` and pass it to `extendRegistry` in the contracts package (`registry.ts`): id, canonical tag, autonym (no flag), direction, script, plural categories (must equal `Intl.PluralRules(...).resolvedOptions().pluralCategories`; a test checks it), Intl locale, numbering, first day of week, formality, `approvedFallback` ids. Add its `LocaleSupport` entry as `selectable: false` first. Bump contracts minor, CI, merge, repack the tarball.
3. **Wire flags** (once the Wave 1 flag work package has landed): add `platform.i18n_<id>` (Module class, default OFF) and map it to `LocaleSupport`.
4. **Fonts and layout**: confirm the script renders in the web font stack, the PDF engine font (glyph coverage test against the language's alphabet), thermal receipts and the Expo apps; RTL languages also need mirrored layouts and the bidi checks. Run the pseudo-expansion tool with the language's expected expansion.
5. **Glossary and style guide**: extend `glossary.seed.json` with the language's column, write a short style guide (register, address form, numerals, quotation marks, units), list do-not-translate terms that differ.
6. **Catalogues**: for each surface in the L01 matrix add `<namespace>.<id>.json` (or the module's equivalent). Machine-assisted drafts are labelled `MACHINE_DRAFT` in the bundle manifest and are SOFTWARE-READY only. Critical copy is tagged and queued for native review.
7. **Gates**: `npm run i18n:coverage -- --fail-on-open` green for the language on every enabled surface, plural completeness, placeholder parity, the visual and direction checks, and the money invariance test.
8. **Review**: HUMAN_REVIEWED before indexing and outbound messaging; NATIVE_CRITICAL_APPROVED before clinical, consent, financial and legal copy is served in that language.
9. **Enable per environment**: TEST first, flag ON by scope. Production is a founder decision.

The synthetic regression test `adding a fifth language needs data only` in the contracts repository fails if a future change makes step 2 require source edits elsewhere.
