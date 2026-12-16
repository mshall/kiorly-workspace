# Design rules for four languages: Arabic, English, French, Spanish

Programme KIORLY_I18N_FR_ES, work package W1-DS-1. Written 16 Dec 2026. These rules apply to every Kiorly surface (web, mobile, staff apps, printed output). They are checked by acceptance gates L02, L14, L15 and L16 (`ACCEPTANCE_L01_L18.md`). Public repository: no vendor assets here.

## 1. Direction: logical, never physical

Arabic is right-to-left; English, French and Spanish are left-to-right. The layout must flip by changing `dir` and nothing else.

- Use **logical CSS properties**: `margin-inline-start/end`, `padding-inline`, `inset-inline-start/end`, `border-inline-start`, `border-start-start-radius`, `text-align: start | end`, `float: inline-start`. Do not use `left`, `right`, `margin-left`, `padding-right`, `text-align: left` for anything that should follow reading direction. In flexbox and grid rely on the direction-aware default; do not reverse with `row-reverse` for RTL.
- Tailwind: use `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `rounded-s-*`. Physical utilities (`ml-*`, `pr-*`, `left-*`, `text-left`) are allowed only for things that never mirror (section 4).
- React Native: `marginStart`, `marginEnd`, `paddingStart`, `start`, `end`, `flexDirection: "row"` (it follows I18nManager); never `left`/`right` for direction-dependent layout.
- Set `lang` and `dir` on `<html>` (or the app root) from the active language: `ar` + `rtl`; `en`, `fr`, `es` + `ltr`. Mixed-language fragments carry their own `lang`.
- **Icons that imply direction mirror in RTL**: back and forward arrows, chevrons, progress and "next", list indent, undo and redo, send, reply, external-link arrow, slider and carousel controls. Icons that do not mirror: clocks, checkmarks, play and pause (media), plus, search, volume, brand marks, charts' time axes in clinical charts when the convention is fixed, numerals.
- **Laterality never mirrors.** Left and right of the body are anatomical, not reading-direction. "Left eye", "right kidney", a left/right arm marker, an ECG lead set, a dental chart (FDI quadrants), an imaging orientation marker (R/L) and a Digital Twin view keep their physical position and their meaning in every language. The word for a side comes from the glossary (`left`, `right`); never infer a side from the `dir`. Only the surrounding chrome flips.
- Number inputs, phone, OTP, card, IBAN and code fields are **LTR inside RTL** (`dir="ltr"` on the field, text aligned to the start). Time and date ranges keep their glyph order by isolation (section 3).

## 2. Space for text: pseudo-expansion

English is the shortest. Arabic is similar in width but taller; French is typically 20 to 35 percent longer than English, Spanish 20 to 30 percent, with word-level outliers over 50 percent.

- Design and build every component to take **30 to 50 percent more text** than the English source without clipping, overlapping, or hiding the primary action. Buttons grow or wrap; do not fix a text width in pixels; do not truncate a label that carries the action, an amount or a warning.
- Test with a **pseudo-expansion** locale before any translation exists: wrap each string `[! ... !]`, pad with 40 percent filler of accented Latin letters (`éàüñçœ`), and run the L15 width matrix (320 to 1920). Hard-coded text stays unpadded and is therefore easy to find.
- Truncation is a last resort: allowed for secondary names, one line, with ellipsis and a tooltip or accessible name carrying the full text. Never for amounts, dates, doses, warnings, consent text or button verbs.
- Table headers wrap to two lines; column widths use content-based sizing with a minimum. Tabs wrap or scroll; they never hide a tab.
- Fixed-width output (thermal receipt 32 and 42 characters, SMS segments, push title length, tab bars on mobile, app-icon labels) has an explicit **character limit in the translator notes** and a test with the longest language.
- **Minimum width 360 px** is supported for all four languages; 320 px must not lose function (it may scroll the page horizontally nowhere). Touch targets 44 by 44 px minimum; text can be enlarged to 200 percent (browser zoom, OS font scale) without loss.
- Line height: Arabic needs room for diacritics and the taller script (at least 1.6 for body text); French and Spanish need room for capital accents (at least 1.4). Do not set `line-height` in px.

## 3. Bidirectional text isolation

Arabic sentences contain Latin product names, numbers, codes and amounts; French and Spanish sentences may contain Arabic names. The display must not reorder the neighbours.

- Wrap every **user-generated or inserted** run in an isolate: `<bdi>` for names, `dir="auto"` on inputs and on lists of mixed names, `unicode-bidi: isolate` (or `plaintext`) in CSS. In React Native wrap with Unicode isolates (U+2068 ... U+2069) at the formatting helper, not in each screen.
- Insert amounts, phone numbers, IDs, OTP codes, drug names, units and dates as **isolated LTR** runs inside Arabic: `<span dir="ltr">699.00 EGP</span>`. Currency code and number stay together, in the order the helper returns.
- Never concatenate a translated fragment with a variable in code (`label + ": " + value`). A full sentence with the placeholder inside is the unit of translation, so the translator controls the order. Colons, parentheses and slashes are part of the string.
- Never use directional marks as decoration. Use U+200E, U+200F or U+061C only inside formatting helpers, with a test.
- Search, sort and filter treat the four languages separately (L17): Arabic normalisation (alef, ya, ta marbuta, diacritics), French and Spanish accent-insensitive matching with accent-sensitive display, Spanish `ñ` as a separate letter in collation.
- Product names that are in the do-not-translate list are rendered as written (LTR run inside RTL); they are not transliterated and not reordered. Long product names (`Kiorly for Business`, `Kiorly Migration Hub`, `Kiorly Radiology`, `Kiorly Passport`) must fit a sign-in card and a navigation bar at 360 px in every language: allow wrapping to two lines, never ellipsis in a sign-in title.

## 4. No flags for language

A flag is a country, not a language: Spanish is spoken in twenty countries, French in thirty, Arabic in twenty-two, English in dozens. **No flag icon, emoji flag or country imagery labels a language anywhere** (menus, settings, footers, onboarding, store listings). The label is text.

Each language is shown in its own **autonym**, in its own script, in the order below, and the autonym is never translated:

| Code | Autonym | Direction | Notes |
|---|---|---|---|
| `ar` | العربية | rtl | primary, Egyptian market first |
| `en` | English | ltr | |
| `fr` | Français | ltr | |
| `es` | Español | ltr | |

Order is fixed (العربية, English, Français, Español), the same in every language and on every surface, so it can be found without reading. Region variants (`fr-CA`, `es-MX`, `ar-SA`) resolve to the four supported languages through the contract fallback chain and are not shown as separate choices.

## 5. Accessible language menu (specification)

One shared component on every surface; no surface builds its own.

- **Trigger**: a button with a visible text label of the current autonym (for example "Français") and a globe or language icon that is decorative (`aria-hidden`). Accessible name: the autonym plus a localised "Language" label, for example "Language: Français". 44 by 44 px minimum. Never an icon alone, never a flag.
- **Menu**: a list of four options, each a button or radio in a single group named "Language" (localised). The active option is exposed with `aria-current="true"` (links) or `aria-checked="true"` (radios); do not rely on a colour or a checkmark alone. Each option carries its own `lang` and `dir` attributes so a screen reader pronounces the autonym correctly: `<span lang="ar" dir="rtl">العربية</span>`.
- **Keyboard**: Enter or Space opens; arrow keys move; Home and End jump; Esc closes and returns focus to the trigger; Tab leaves the menu. A visible focus ring that meets contrast 3:1.
- **Announce**: choosing a language changes `lang` and `dir` on the root, updates `document.title`, and announces the change in the new language through a polite live region ("Français sélectionné"). Focus stays on the trigger.
- **Direct links**: where the language is in the URL (`/fr/...`), the options are links to the same page in the other language, preserving the path, query and anchor (L03). Elsewhere the options are buttons.
- **Persistence**: the choice is stored per device and, when signed in, in the account preference; a corrupted or unsupported stored value falls back to the detected language, then to Arabic or English by market (L02, L18). On a shared device, sign-out clears the personal preference but keeps the device default (L02).
- **Mid-task safety**: switching must never lose an unsaved form, an OTP in progress, a booking hold, a payment, an upload or an approval, and must never repeat a transaction (L16). If a switch cannot be done in place, the menu says so before it acts.
- **Right-to-left**: the menu opens aligned to the start edge in every direction; order stays العربية, English, Français, Español.
- Contrast: 4.5:1 for text, 3:1 for focus and boundaries in light and dark.

## 6. Type

- Arabic: the existing Arabic family of each surface. Latin (English, French, Spanish): a **Latin font stack that carries the full accent range** (À Â Ç É È Ê Ë Î Ï Ô Œ Ù Û Ü Ÿ, Á É Í Ó Ú Ü Ñ ¿ ¡) at every weight used, including the capitals and the typographic apostrophe, guillemets and the narrow no-break space. A web font that is missing an accent glyph is a defect: the browser would substitute a different face mid-word.
- Arabic and Latin fonts are matched in x-height and weight (use `size-adjust` in `@font-face` or per-language font-size scale), so a mixed line does not jump.
- No all-caps transformation on translated text without checking: French and Spanish keep accents on capitals; Arabic has no case. Prefer not to uppercase at all.
- Numerals: Western digits by default in all four languages; Arabic-Indic digits only where a market preference exists, and then through the formatting helpers (never typed).
- Do not letter-space Arabic. Do not use italic for Arabic.

## 7. Content that must not depend on language

- **Integers stay integers.** Money is an integer in minor units; its display changes with the language and its value never does (L05, L08, L17).
- Dates and times come from the helpers; no month names or weekday names typed into strings.
- Images and illustrations carry no embedded text; text in an image needs one image per language or is rendered as live text. Screenshots in marketing pages are per language.
- Audio, video and PDFs produced for users (receipts, prescriptions, results) have a per-language template with the same fixtures as the on-screen text (L13).

## 8. Checklist for a pull request

- [ ] No new physical `left/right` for reading-direction layout; no `row-reverse` for RTL.
- [ ] Layout tested with pseudo-expansion at 360 and 1280 px, Arabic and one Latin language.
- [ ] Mixed-direction runs isolated (names, amounts, codes, product names).
- [ ] No flag, and the four autonyms in the fixed order, in the shared menu.
- [ ] Left/right anatomy and charts keep their physical position.
- [ ] No concatenated sentences; plural and gender handled by whole-sentence keys.
- [ ] No hard-coded Arabic or English text outside a catalogue.
- [ ] Latin font carries every accent used by French and Spanish.
