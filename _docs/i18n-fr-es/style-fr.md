# French style guide: neutral international French, formal *vous*

Programme KIORLY_I18N_FR_ES, work package W1-GLOSS-1. Written 16 Dec 2026. Status: **MACHINE_ASSISTED, NOT NATIVE-REVIEWED** (a native reviewer must read it before it is final; open choices are marked NATIVE_CHECK). Companion files: `glossary.json` (terms, fixed rows, forbidden crossovers), `critical-keys.json` (T3 copy), `TRANSLATOR_NOTES_TEMPLATE.md`, `DESIGN_RULES.md`. The glossary beats this guide where they disagree on a term; this guide beats an individual translator's taste.

## 1. Who is reading

A person using Kiorly in Egypt-first care settings: a patient booking a visit, a receptionist at a clinic, a pharmacist, a laboratory or imaging technician, a dentist, a clinic owner choosing a plan. The French reader may be a resident, a visitor or a member of the Egyptian French-speaking community; may come from France, Belgium, Switzerland, Québec, the Maghreb or West and Central Africa. So the French is **neutral international French**: correct standard French that no region finds foreign, with no regionalism in vocabulary, no slang and no jargon from one country's health system.

## 2. Register and voice

- **Always *vous***, never *tu*, in every user-facing string: buttons, errors, empty states, notifications, receipts. The lint reports whole-word *tu, toi, ton, ta, tes, peux, veux* as warnings.
- Polite and calm, short sentences. Say what happened, then what the person can do. No humour, no *Oups*, no exclamation mark except a plain greeting. Never blame the person ("Vous avez mal saisi" becomes "Le format n'est pas valide").
- Buttons and commands use the **infinitive** (*Enregistrer, Annuler, Prendre rendez-vous*). Menu items and titles are **noun phrases** (*Mes rendez-vous*). Full sentences use the **present indicative** or the polite future. Avoid the imperative except in instructions to the user ("Saisissez le code reçu par SMS").
- Sentence case everywhere: capital on the first word and on proper nouns only. No title case, no capitals for emphasis. Days and months are lower case.
- Whole sentences only. Never build a sentence from fragments or insert a variable in the middle of a phrase that French agreement or elision would change (*le, la, l'*, *de, d'*, *à + le = au*). Give translators the full sentence with the variable inside it.

## 3. Words

- Use the term in `glossary.json` first. The founder rows are fixed: *Prendre rendez-vous*, *Déplacer le rendez-vous*, *Dossier médical*, *Montant à payer*, *Créditer le solde*.
- **Sign out and discharge are different words.** *Se déconnecter* is logging out; *sortie (fin de prise en charge)* is a patient leaving care. *Sortie*, *Quitter*, *Congé* never mean logout; *Déconnexion* and *Se déconnecter* never appear in a discharge string. *Décharge* is not a translation of discharge.
- Actors: *patient*, *praticien* (an individual licensed person), *prestataire de soins* (the care provider on Kiorly), *établissement* (the licensed place), *payeur* (whoever pays), *destinataire de la facture* (who receives the invoice), *destinataire du reçu*. These can be three different people on one invoice; do not merge them.
- Prefer *e-mail* to *courriel* (Québec form), *téléphone* to *portable* (regional), *mot de passe*, *compte*, *se connecter*, *téléverser* (upload) against *télécharger* (download), *enregistrer* (save) against *sauvegarder*.
- Avoid anglicisms that have a standard French word: *prendre rendez-vous*, not *booker*; *créneau*, not *slot*; *remise*, not *discount*; *essai gratuit*, not *trial*. Keep English where the glossary says so (OTP stays OTP in technical text only; SMS, PDF, QR).
- **Do-not-translate**: Kiorly and every Kiorly product name (Kiorly for Business, Kiorly Passport, Kiorly Pay, Kiorly Clinic, Nurse, Pharmacy, Lab, Radiology, Dental, Migration Hub, Health Twin), third-party names (WhatsApp, Apple, Google), standards and codes (FHIR, HL7, DICOM, ICD-10, LOINC, UCUM), imaging modality codes (CT, MRI, US, XR), EGP, units (mg, ml, mmol/L, kg, cm), drug names (INN and brand), place names as stored, legal entity names, placeholders, tags, URLs and identifiers. Product names are not inflected and not reordered: *Kiorly Clinic*, never *Clinique Kiorly*.
- **Inclusive wording without typographic tricks.** No middle dot (*patient·e*). Use an epicene noun (*la personne*, *l'équipe*, *le patient* as a generic label), a plural, or a rewording that avoids agreement on the user (*Session ouverte*, not *Connecté(e)*). The glossary pairs *Infirmier / infirmière* are the one exception; use the pair, or a plural.
- Medical wording is formal and plain. Say *ordonnance*, *résultat*, *valeurs de référence*, *signes vitaux*. Never explain a clinical meaning in your own words: the clinical, consent, financial and legal domains are T3 and are translated only from approved wording.

## 4. Typography

- **Spaces before double punctuation.** Narrow no-break space (U+202F) before `;` `?` `!` and a no-break space (U+00A0) before `:`; inside guillemets, a no-break space on each inner side (`« texte »`). The lint warns when `?` `!` `;` `:` follow a letter or digit with no space. Times (10:30) and URLs are exempt.
- **Quotation marks** are guillemets `« »`; nested quotes use “ ”. Straight double quotes are not used in French text.
- **Apostrophe**: type the typographic ’ in new text. The glossary stores a straight ' for matching and the lint treats them as equal.
- **Ellipsis** is one character `…`, not three dots. **Capital accents are kept** (*À*, *É*, *Ç*): upper-case text in uppercase keeps accents. Ligature œ in *cœur, sœur, œuf*.
- **Percent** with a no-break space: `50 %`. Ordinals: *1er, 2e*. Abbreviations only from an approved list: *Dr*, *min*, *h*, *EGP*; never invent one.

## 5. Numbers, dates, money (helpers only)

Never type a number, date or amount into a catalogue string; pass it as a placeholder filled by the contract helpers (`formatMinorUnits`, `formatNumber`, `formatDate`), which handle French separators: decimal comma, narrow no-break space as the group separator (`1 234,56`), currency code after the amount (`699,00 EGP`), dates as `16 décembre 2026`, 24-hour time `14:30`, week starting Monday, Gregorian calendar, Africa/Cairo time zone. Western digits are the default. The stored amount is an integer in minor units and never changes with the language (acceptance L05, L08, L17).

Plurals follow CLDR for French: **one** (0 and 1), **many** (exact millions, 1 000 000), **other**. A catalogue entry with a count carries all three keys (`_one`, `_many`, `_other`): *0 rendez-vous, 1 rendez-vous, 2 rendez-vous, 1 million de rendez-vous*. The *many* form needs the preposition *de* before the noun. Probe values 0, 1, 2, 3, 11, 100, the fractions and 1 000 000 are in acceptance L17.

## 6. Length

French runs about **20 to 35 percent longer** than English. Design budgets 30 to 50 percent (`DESIGN_RULES.md`). When a string must fit a fixed place (a thermal receipt line of 32 or 42 characters, a button, a table column), the translator notes give the character limit; shorten by rewording, never by dropping a negation, an amount, a date or a warning, and never by an unapproved abbreviation.

## 7. Errors, empty states, messages

Pattern for an error: *what happened*, then *what to do*. *Le créneau n'est plus disponible. Choisissez un autre horaire.* No codes, no stack traces, no "Erreur 500". An empty state says what will appear and how to start. A confirmation names the action and the object (*Rendez-vous annulé*). Outbound messages (e-mail, SMS, WhatsApp) are T2 and billing, result and consent messages are T3: nothing is sent by this programme.

## 8. Do and do not

| Do | Do not |
|---|---|
| Prendre rendez-vous | Réserver un booking, Booker |
| Se déconnecter | Sortie, Quitter, Déconnexion pour un patient qui sort |
| Sortie (fin de prise en charge) | Se déconnecter, Décharge |
| Montant à payer : 699,00 EGP | Somme due 699 EGP (amount typed by hand) |
| Êtes-vous sûr ? (U+202F) | Êtes-vous sûr? |
| Kiorly Clinic | Clinique Kiorly, Kiorly Cabinet |
| Votre dossier médical | Ton dossier, Votre Dossier Médical |
| Le créneau n'est plus disponible. | Oups ! Ce créneau a été pris !!! |

## 9. Review

Tier T1 (machine draft) is shown on TEST only, for UI and error copy. Tier T2 needs a native French reader before public pages are indexed or any message template is used. Tier T3 (`critical-keys.json`) needs a native reviewer **and** the domain owner (clinical lead, finance, counsel); until then users see the approved Arabic or English source, marked as such. NATIVE_CHECK items for the first reviewer: *Lettre d'adressage / orientation* for referral; *Cabinet / clinique* by context; *Formule* for a subscription plan; *Site* for a branch; *Constatations* for report findings; whether *e-mail* or *courriel* reads better to the Maghreb audience; use of the narrow no-break space on every platform's font.
