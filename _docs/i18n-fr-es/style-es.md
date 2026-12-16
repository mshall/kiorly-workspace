# Spanish style guide: international Spanish, formal *usted*

Programme KIORLY_I18N_FR_ES, work package W1-GLOSS-1. Written 16 Dec 2026. Status: **MACHINE_ASSISTED, NOT NATIVE-REVIEWED** (a native reviewer must read it before it is final; open choices are marked NATIVE_CHECK). Companion files: `glossary.json`, `critical-keys.json`, `TRANSLATOR_NOTES_TEMPLATE.md`, `DESIGN_RULES.md`. The glossary beats this guide where they disagree on a term.

## 1. Who is reading

A patient, receptionist, pharmacist, laboratory or imaging technician, dentist or clinic owner using Kiorly in Egypt-first care settings, who may come from Spain, Mexico, Colombia, Argentina, Chile or anywhere else in the Spanish-speaking world. The Spanish is **international Spanish**: standard written Spanish understood in Spain and in Latin America, without voseo, without slang, without a national health-system vocabulary. Where Spain and Latin America diverge, use the **neutral or Latin American form** when one exists (the glossary records each choice) and record it for native review.

## 2. Register and voice

- **Always *usted*** (and *ustedes* for a plural audience), never *tú*, *vos* or *vosotros*, in every string: buttons, errors, empty states, notifications, receipts. The lint reports whole-word *tú, tu, tus, vos, tienes, puedes, quieres, necesitas* as warnings. Spanish drops the pronoun: write the verb in the *usted* form (*Escriba el código*), not *Usted escriba*.
- For instructions use verbs understood in both regions: ***Escriba, Indique, Seleccione, Elija, Revise*** (not *Ingrese*, which is Latin American, nor *Introduzca*, which is Peninsular). Buttons and commands use the **infinitive** (*Guardar, Cancelar, Reservar una cita*); menus and titles are noun phrases (*Mis citas*).
- Polite, calm, short. Say what happened and what the person can do. No *¡Ups!*, no humour, no exclamation except a plain greeting. Never blame the person.
- Sentence case everywhere: capital on the first word and on proper nouns only. **Days of the week and months are lower case** (*lunes, diciembre*). Languages and nationalities are lower case (*español, francés*).
- Whole sentences only. Never build a sentence from fragments: gender and number agreement (*el/la, un/una, -o/-a*) and clitics change with the variable. Give translators the full sentence.

## 3. Punctuation and typography (mandatory)

- **Inverted question and exclamation marks are required** and open the clause they belong to: *¿Está seguro?* *¡Listo!* A question inside a sentence opens where the question starts: *Si desea cambiar la cita, ¿qué horario prefiere?* The lint **fails** a string that has `?` without `¿` or `!` without `¡`; a question mark inside a URL is ignored.
- **Accents and ñ are never dropped, including on capitals** (*ÁREA, ÓRDENES, AÑO*). A string in upper case keeps its accents; sort and search treat *ñ* as its own letter (acceptance L17).
- **Quotation marks** are `« »` (RAE standard); nested quotes use “ ”. Latin American readers understand both. NATIVE_CHECK.
- Ellipsis is one character `…`. Percent: `50 %` with a no-break space (international rule); NATIVE_CHECK for Latin American readers who write `50%`.
- **Gender-neutral writing without symbols.** No `@`, `x`, `-e` or `/a` forms in running text. Use an epicene noun (*la persona, el equipo, el paciente* as a generic label, *paciente* is already epicene), a collective, or a rewording (*Le damos la bienvenida*, not *Bienvenido/a*). The glossary pairs *Enfermero / enfermera* are the one exception.
- Use the typographic apostrophe only inside quoted foreign text; Spanish needs none.

## 4. Words

- Use the term in `glossary.json` first. The founder rows are fixed: *Reservar una cita*, *Cambiar la cita*, *Historia clínica*, *Importe pendiente*, *Recargar saldo*.
- **Sign out and discharge are different words.** *Cerrar sesión* is logging out; *alta médica* is a patient leaving care. *Alta*, *Salir* and *Quitar* never mean logout; *Cerrar sesión* never appears in a discharge string. *Descarga* is a file download, not a discharge: *Descargar* is correct for a file, wrong for a hospital.
- Actors: *paciente*, *profesional de la salud* (an individual licensed person), *prestador de servicios de salud* (the care provider on Kiorly), *establecimiento* (the licensed place), *pagador* (whoever pays), *destinatario de la factura*, *destinatario del recibo*. Three different people on one invoice; do not merge them.
- Regional pairs, chosen neutral: *cita* (not *turno*, *hora*); *teléfono* (avoid both *móvil* and *celular*; write *número de teléfono*); *correo electrónico*; *contraseña*; *factura* for an invoice and *recibo* for a receipt (not *boleta*); *cotización* for a price quote (Spain says *presupuesto*; NATIVE_CHECK); *saldo* for the Kiorly balance (avoid *billetera* and *monedero*); *dispositivo* (avoid *computadora* and *ordenador*); *reembolso*; *anticipo* for a booking deposit; *suscripción*; *consulta* for a visit; *receta* for a prescription; *seguro* for insurance.
- Prefer a Spanish word to an anglicism: *Reservar una cita*, not *Bookear*; *franja horaria*, not *slot*; *descuento*, not *discount*; *prueba gratuita*, not *trial*.
- **Do-not-translate**: Kiorly and every Kiorly product name, third-party names (WhatsApp, Apple, Google), standards and codes (FHIR, HL7, DICOM, ICD-10, LOINC, UCUM), imaging modality codes (CT, MRI, US, XR), EGP, units (mg, ml, mmol/L, kg, cm), drug names, place names as stored, legal entity names, placeholders, tags, URLs and identifiers. Product names are not translated or reordered: *Kiorly Clinic*, never *Clínica Kiorly*. In Spanish text *US* stays the modality code; write *Estados Unidos* for the country.
- Medical wording is formal and plain. Never explain a clinical meaning in your own words: clinical, consent, financial and legal domains are T3 and are translated only from approved wording.

## 5. Numbers, dates, money (helpers only)

Never type a number, date or amount into a catalogue string; pass it as a placeholder filled by the contract helpers, which handle Spanish formatting: decimal comma, dot as group separator when the number has five or more digits (`6990,00`, `29.990,00`), the currency code (`699,00 EGP`), dates as `16 de diciembre de 2026`, 24-hour time `14:30`, week starting Monday, Gregorian calendar, Africa/Cairo time zone. Western digits are the default. The contract uses the neutral `es` locale; Mexican and some Central American readers write a decimal point instead, and a native reviewer decides whether a regional setting is needed (NATIVE_CHECK; not modelled in 1.90.0). The stored amount is an integer in minor units and never changes with the language (acceptance L05, L08, L17).

Plurals follow CLDR for Spanish: **one** (exactly 1), **many** (exact millions, 1 000 000), **other**, so `0` and `2` use *other*. A catalogue entry with a count carries all three keys (`_one`, `_many`, `_other`): *0 citas, 1 cita, 2 citas, 1 millón de citas*. The *many* form needs *de* before the noun. Probe values 0, 1, 2, 3, 11, 100, fractions and 1 000 000 are in acceptance L17.

## 6. Length

Spanish runs about **20 to 30 percent longer** than English. Design budgets 30 to 50 percent (`DESIGN_RULES.md`). Where a string must fit a fixed place (thermal receipt line, button, table column) the translator notes give the character limit; shorten by rewording, never by dropping a negation, an amount, a date or a warning, and never by an unapproved abbreviation.

## 7. Errors, empty states, messages

Pattern for an error: *what happened*, then *what to do*. *El horario ya no está disponible. Elija otro.* No codes, no stack traces. An empty state says what will appear and how to start. A confirmation names the action and the object (*Cita cancelada*). Outbound messages are T2 (billing, result and consent messages T3); nothing is sent by this programme.

## 8. Do and do not

| Do | Do not |
|---|---|
| Reservar una cita | Bookear, Reservar un turno |
| Cerrar sesión | Salir, Alta |
| Alta médica | Cerrar sesión, Descarga |
| Importe pendiente: 699,00 EGP | Monto adeudado 699 EGP (amount typed by hand) |
| ¿Está seguro? | Está seguro? |
| Kiorly Clinic | Clínica Kiorly |
| Su historia clínica | Tu historia, Vuestra historia |
| El horario ya no está disponible. | ¡Ups! ¡Alguien te ganó el horario! |

## 9. Review

Tier T1 (machine draft) is shown on TEST only, for UI and error copy. Tier T2 needs a native Spanish reader before public pages are indexed or any message template is used. Tier T3 (`critical-keys.json`) needs a native reviewer **and** the domain owner (clinical lead, finance, counsel); until then users see the approved Arabic or English source, marked as such. NATIVE_CHECK items for the first reviewer: *derivación* for referral; *consultorio / clínica* by context; *cotización* against *presupuesto*; *sucursal* for a branch; *hallazgos* for report findings; *franja horaria* against *horario*; *Indique / Escriba* instead of *Ingrese / Introduzca*; decimal comma against decimal point for Latin American readers; percent spacing; quotation marks.
