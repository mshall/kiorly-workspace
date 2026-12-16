Test fixtures for platform/test/i18n-engines.test.ts (KIORLY_I18N_FR_ES, W1-ENG-1).

NotoSans-Latin-Regular.subset.ttf      Noto Sans Regular, subset: Basic Latin, Latin-1, Latin Extended-A, combining accents U+0300-0308,
                                       general punctuation used by French and Spanish, U+202F, euro, minus. Licence: OFL-NotoSans.txt
NotoNaskhArabic-Regular.subset.ttf     Noto Naskh Arabic Regular, subset: digits and punctuation U+0020-0040, U+0600-06FF, presentation
                                       forms U+FB50-FBFF and U+FE70-FEFF. It has NO Latin letters on purpose (the case the font stack fixes).
                                       Licence: OFL-NotoNaskhArabic.txt

Both are SIL Open Font License 1.1 (Noto Project Authors), no Reserved Font Name. Source: the @expo-google-fonts/noto-sans 0.4.2 and
@expo-google-fonts/noto-naskh-arabic 0.4.5 npm packages (400Regular .ttf). Subsetting (fontTools 4.60, layout features and hinting removed,
name table kept):
  python3 -m fontTools.subset <font>.ttf --unicodes="..." --layout-features="" --no-hinting --name-IDs="*" --notdef-outline
The golden hashes in the test depend on these exact bytes: do not regenerate them without updating the hashes.
