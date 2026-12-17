# KFB guides: localisation, editorial and accessibility rules

Status: MACHINE_DRAFT rules from KFB-CORE, NEEDS_NATIVE_REVIEW for the ar, fr and es notes. The shared i18n programme owns the product-wide style guides (`_docs/i18n-fr-es/style-fr.md`, `style-es.md`, `glossary.json`); this file adds what is specific to step-by-step guides. Where they disagree on a word, the glossary wins.

## 1. Languages and register

| Locale | Register | Notes |
|---|---|---|
| ar | Egyptian-friendly Modern Standard: short, familiar words, no stiff legal Arabic. Colloquial words are allowed only as search aliases, never as titles or steps. | Right to left. Western digits unless the product UI of that screen shows Arabic-Indic digits: match the screen (NEEDS_NATIVE_REVIEW). Product names stay Latin (Kiorly, Kiorly Passport). Imperative second person singular ("افتح", "اختر") is the Arabic norm for instructions. |
| en | Plain international English, imperative. | UK or US spelling follows the product UI text. |
| fr | Neutral international French, formal vous. Imperative or infinitive as the product UI does for buttons ("Enregistrer"); steps use vous-imperative ("Ouvrez", "Sélectionnez"). | Accents never dropped, including capitals. Non-breaking space before `: ; ? !` and inside « ». |
| es | International Spanish, usted. Verbs understood in both regions: Escriba, Indique, Seleccione, Elija, Revise. | Inverted ¿ ¡ required. Accents and ñ never dropped. Use "cita", "factura", "recibo". |

Never write one language's text into another file as a placeholder. A missing translation is a gap in coverage (gate G11), not a fallback.

## 2. Writing a guide

1. Title starts with the user's goal ("Move a patient's appointment to a new time"), not the screen name ("Appointment detail").
2. One action per step. Start with a verb. Name the control by its exact visible label for this locale, copied from the product catalogue, in the `exactLabel` field; never paraphrase a label.
3. Say what changes and how to recognise it. A step that only says "click" without a visible result is not finished.
4. Mark optional steps as optional. Say what to type, with a fictional example (`.invalid`, `.example` or `.test` domains, `+999` phone numbers, names carrying Demo or Test).
5. Never write "simply", "just", "obviously", "easy". Never blame the user. Say what happened and what to do next.
6. Recovery only describes actions that exist (a linked task in the matrix). If a step cannot be undone, say so plainly in `noUndoStatement`.
7. Errors: what you see (the exact message), likely reason, safe next step. For payment or settlement uncertainty the safe step is to check the status and never to pay again. Do not tell the user to repeat a payment.
8. Money, clinical and legal wording is taken from approved product text, not paraphrased (T3 content in the i18n programme).
9. Numbers, dates and amounts shown in text come from the fixture or placeholders, never typed as live data. No real patient, provider, payment or message data, ever.
10. No identities of staff, no internal URLs, no test passwords, no security findings in any guide, screenshot, caption or comment (public repositories).
11. Use the glossary: account is a person's sign-in, Kiorly Passport is the identity service (never translated), workspace is an organisation's space, patient is a person receiving care, invoice asks for payment, receipt proves it, claim goes to an insurer, settlement closes amounts between parties. One word per concept in a guide.

## 3. Search aliases

`platform/kfb-guides/glossary/search-aliases.json`. Rules:

- Queries and aliases are normalised the same way (`normalizeQuery`): Arabic diacritics and tatweel removed; أ إ آ ٱ fold to ا; ى to ي; ة to ه; ؤ to و; ئ to ي; Arabic-Indic digits to ASCII; Latin accents stripped (é to e, ñ to n); lower case; punctuation to spaces. So "أغيّر معاد", "اغير معاد" and "تغيير الميعاد" resolve alike.
- Egyptian colloquial phrases ("أغيّر معاد", "أطلع فاتورة", "كنسل الحجز") map to the canonical words the guides use ("نقل", "تغيير الموعد", "فاتورة"). Write the alias in natural spelling.
- French and Spanish aliases include the accent-free form people type ("decaler un rdv", "reagendar cita").
- Aliases never change what is visible: search runs on the already authorised guides (DELIVERY.md).
- Add aliases from real search logs and feedback only, and only after removing personal data.

## 4. Accessibility (WCAG 2.2 AA) for guide content and viewers

Content (checked by gates G18, G19 and the validator):

- Every image has alt text that describes the screen and the highlighted target ("Appointment card with the Reschedule button highlighted"), not "screenshot". Alt text is not identical to a callout caption.
- Callouts are numbered 1..n, gapless, anchored to stable element ids, and each caption is also present as text in the article. The image is never the only carrier of a step; colour is never the only carrier (1.4.1).
- Every guide has a text alternative for keyboard, screen-reader or voice users (`accessibilityAlternative`).
- Arabic frames are captured with the app's own RTL layout; the article sets `dir=rtl`, keeps numbers, Latin product names and keyboard keys as isolated runs (use bidi isolation).
- Required frames: desktop and phone layouts; a 200% text size frame (`text-200`) for tasks where the layout reflows (configure `requiredLayouts`).

Viewer requirements (product teams; not automated here, UNVERIFIED until tested):

- 1.4.4 and 1.4.10: text resizes to 200% and content reflows at 320 CSS pixels without horizontal scrolling, except zoomable images.
- Images are zoomable by pinch, double tap and keyboard (+ and -), with a full-size view and focus management; callout numbers stay legible when zoomed.
- 2.1.1 and 2.4.7: everything works with a keyboard; visible focus; steps are a real ordered list (the delivered `displayNumber` is the list position).
- 2.3.3 and reduced motion: no autoplay, no animated GIFs; transitions and tours honour `prefers-reduced-motion` and the native reduce-motion setting; nothing flashes.
- 2.5.8: targets at least 24 by 24 CSS pixels; 1.4.11: non-text contrast at least 3:1 for callout markers on any frame.
- 3.1.1 and 3.1.2: `lang` on the article and on foreign-language runs (Latin names inside Arabic).
- 4.1.3: status messages (loading, unavailable, wrong context) are announced politely, and each delivery state has distinct text (DELIVERY.md section 3).
- Print and PDF: generated from the authorised view only, same numbering, same alt text as text.

## 5. Review workflow

1. Authors write en first; ar, fr and es drafts are `MACHINE_DRAFT`.
2. When a native reviewer is assigned the file is `NEEDS_NATIVE_REVIEW`.
3. After review a record `approvals/<id>.json` is added by the reviewing process and the article sets `NATIVE_REVIEWED` with `approvalRef`. Tools never create approvals. Gate G12 rejects a `NATIVE_REVIEWED` article without its record.
4. A change to translation source files invalidates the frames for that locale (drift detection), which triggers recapture, not silent reuse.
