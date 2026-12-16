# W1-ENG-1: engines for French and Spanish (engines 0.27.0)

Evidence: **FIXTURE_TESTED** (platform tests, build, `pack:vendor`, smoke-install). **ADOPTED_BY: nobody yet** (consumers vendor the tarball in their Wave 2 packages). Nothing deployed.

## What changed (all additive)

| Area | Change |
|---|---|
| `pdf-document.ts` | `renderPdf` / `layoutDocument` accept a `Font`, a `Font[]` or a `FontStack { arabic, latin, fallbacks }`. Each character is drawn with the font of its script (Arabic script to the Arabic font, Latin letters and accents to the Latin font; numerals, spaces and punctuation follow the run). Only fonts that draw a glyph are embedded, each subset with its own ToUnicode map. Still refuses (`FONT_MISSING_GLYPHS`) what no font can draw, never tofu. New: `resolveFonts`, `missingGlyphs`, `isArabicScriptCp`, optional `DocumentSpec.lang` (PDF `/Lang`, default unchanged), `DOC_SEAL_LABELS_REQUIRED` (a `fr`/`es` document must pass its own reviewed seal labels), `DOC_BAD_LANG`. |
| `arabic-text.ts` | `isolate(text, dir)` and bidi isolates (U+2066 to U+2069) inside `visualOrder`/`toVisual`: an identifier of the other script is ordered on its own and placed as one unit (nested, unmatched controls dropped, controls never reach the font). U+202F is class CS (so `6 990,00` stays one number in an RTL line), combining marks are NSM, Latin Extended Additional is L. |
| `comms-client.ts` | `locale?: CommsLocale` = `"ar" \| "en" \| "fr" \| "es"` (same list as `LocaleId` in `@kiorly/contracts/i18n` 1.90.0; a test pins them when the contracts checkout is present). `toLegacyCommsLocale` maps fr and es to en for a hub or consumer that predates the widening. |
| `thermal-width.ts` (new) | 80 mm and 58 mm columns (48/32 Font A, 64/42 Font B), accent-safe `columnsOf` (NFC, combining marks and joiners take no column), `wrapColumns` (never splits a letter from its accent or at U+00A0/U+202F), `twoColumnLines` (label left, amount flush right, nothing truncated, amounts never reformatted), `expansionBudget` (x1.35 for fr/es). |

Existing ar and en output is **byte-identical** for a single injected font: the test pins SHA-256 values taken before the change. An Arabic-only document through a stack also equals the single-font file.

## Font verdict

Open licence, no founder action needed: **Noto Sans (Latin) + Noto Naskh Arabic**, both SIL OFL 1.1, TrueType outlines, no Reserved Font Name. Test fixtures are small subsets (Latin about 26 KB, Arabic about 45 KB, layout tables and hinting dropped, name table and licence kept) with the licence texts in `platform/test/fixtures/fonts/`. IBM Plex Sans Arabic (OFL) also works and has Latin, but carries the Reserved Font Name "Plex", so a modified subset must be renamed: prefer the Noto pair for subsets. Products inject their own full fonts at runtime: `renderPdf(spec, { arabic, latin }, ...)`. The Clinic font in use today has no Latin glyphs and must be paired with a Latin font from this list. A commercial font is not needed (no `NEEDS_FOUNDER`).

## Consumers that must bump (Wave 2 packages)

Vendor the new tarball and pass a font stack (and `lang`) where a fr or es document is produced:

- **kiorly-clinic** (and Nurse): `billing-platform/bilingual-pdf.ts`, `rx-share`, `comms-client` users (5 files), W2-CL-API.
- **kiorex-platform** (`commissions/bilingual-pdf.ts`, comms): W2 platform packages.
- **kiorly-pharmacy**: receipts (`modules/pos/receipt-template.ts`): thermal-width, W2-PH-API.
- **kiorly-lab**, **kiorly-radiology**, **kiorly-dental**: `pdf-document` and `comms-client` users.
- Anything calling `comms-client` can keep sending `ar` and `en`; send `fr`/`es` only to a hub that accepts them, otherwise map with `toLegacyCommsLocale`.

## Version note

The workspace source is `@kiorex/engines` 0.25.0 on `main`. Products already pin a `kiorly-engines-0.26.0.tgz` built from the closed rename PR #107, so this change is **0.27.0** to avoid two different 0.26.0 tarballs. The package name is unchanged here; whoever lands the rename rebases it over 0.27.0 (name only), and consumers then vendor `kiorly-engines-0.27.0.tgz`.
