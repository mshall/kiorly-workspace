# Translator notes template

Programme KIORLY_I18N_FR_ES, W1-GLOSS-1. Every string batch handed to a translator or a reviewer (human or machine) travels with one notes block per surface and, where a key needs it, one note per key. Copy the blocks below into the batch file. Notes are data for the translator; they are never shipped to users.

## A. Surface block (once per batch)

```
surface:            <id from platform/i18n/surfaces.ts, e.g. clinic-web>
source language:    en (approved source) / ar (approved source)   # state which is authoritative for this batch
target:             fr | es
register:           formal (vous | usted); see style-fr.md / style-es.md
audience:           <patient | receptionist | pharmacist | lab or imaging staff | dentist | owner | admin>
tier requested:     T1 machine draft | T2 human reviewed | T3 native critical (see critical-keys.json)
domain:             ui | clinical | financial | consent | legal | marketing | template
glossary version:   glossary.json schema glossary/2, commit <sha>
do-not-translate:   see glossary.json doNotTranslate; plus any extra below
screens / context:  <screenshot path or route list; never real patient data>
character limits:   <where a surface has hard limits, e.g. thermal receipt 32 or 42 chars, button 24>
variable rules:     placeholders {name}, {{name}}, %s, tags <b>, links are copied exactly; never translated or reordered unless grammar needs it
```

## B. Key note (only for keys that need one)

```
key:                <catalogue key>
en source:          <exact text>
ar source:          <exact text>
meaning:            <one sentence: what the user sees and what happens when they press it>
where shown:        <screen, component, state (error, empty, confirmation)>
who sees it:        <actor: patient | practitioner | establishment | payer | bill recipient | staff>
placeholders:       <name: what it holds, an example value, whether plural or gender affects the sentence>
plural:             <none | count variable n: provide one, many, other for fr and es>
gender / person:    <who is addressed; keep neutral wording>
length:             <max characters if limited; otherwise the 30 to 50 percent budget applies>
glossary terms:     <term ids that must appear exactly, e.g. book_appointment, amount_due>
must not mean:      <the confusable sense, e.g. "discharge is leaving care, not logging out">
tone:               <neutral | warning | confirmation | legal | reassurance>
reviewer:           <T3 only: native reviewer and domain owner roles; named by role, not by person>
```

## C. Worked examples (synthetic)

```
key:           ward.discharge.confirm
en source:     Discharge this patient?
meaning:       a clinician confirms that the patient is leaving care; not a logout
glossary:      discharge_clinical
must not mean: logout, download, unload
fr target:     Prononcer la sortie de ce patient ?     (NATIVE_CHECK)
es target:     ¿Dar de alta a este paciente?
```

```
key:           pay.due.label
en source:     Amount due: {amount}
placeholders:  amount: integer minor units formatted by the helper, e.g. 699.00 EGP; never retyped
glossary:      amount_due
fr target:     Montant à payer : {amount}
es target:     Importe pendiente: {amount}
```

```
key:           appts.count
en source:     {n} appointments
plural:        n; en one, other. fr one, many, other. es one, many, other.
fr target:     one "{n} rendez-vous", many "{n} de rendez-vous", other "{n} rendez-vous"
es target:     one "{n} cita", many "{n} de citas", other "{n} citas"
```

## D. Reviewer return

A reviewer returns, per batch: the corrected strings; a status per key (`ACCEPTED`, `CHANGED`, `BLOCKED`); any new or changed glossary term as a proposed row (never edited in place); and the reviewer's role and date. A `BLOCKED` key stays on the approved source until resolved. No batch is marked T2 or T3 without the return block. Machine drafts are labelled `MACHINE_DRAFT` and carry no reviewer.
