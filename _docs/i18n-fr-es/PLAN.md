# KIORLY_I18N_FR_ES: the plan (written 16 Dec 2026, Wave 0)

For the founder and for the lead who fans out agents. Plain words first, then the tables.

## 1. What this programme does, in one paragraph

Kiorly is used in Arabic (right to left, Egypt first, the default) and English today. This programme adds **French** (neutral international, formal *vous*) and **Spanish** (international, *usted*) as full languages everywhere Kiorly appears: the patient site and app, the staff app, Passport sign-in, the Business site, Clinic and Nurse, Pharmacy, Lab, Radiology, Dental, the Control Center, Migration Hub, emails, PDFs and receipts, search-engine pages, and the Digital Twin. Arabic and English stay exactly as they are. No new country: Egypt, EGP and `Africa/Cairo` do not change. Nothing goes to production, the Pilot, real data, real payments, real messages, an app store or an outside translation service. Everything is tried only on the isolated AWS TEST environment.

## 2. Honest limits (read before approving anything)

- Drafts of French and Spanish text written by Claude are **SOFTWARE-READY and NOT human-reviewed**. Every language file carries a review status (`MACHINE_DRAFT` until a native person reads it). The product can show drafts on TEST; it will not show them for clinical, consent, financial or legal copy to anyone (the contract refuses; section 5).
- Nothing here claims a person has checked a translation, that a screen works in a deployed environment, or that Clinic works in French or Spanish on a hosted server. Evidence labels used: FIXTURE_TESTED, LOCAL_VERIFIED, HOSTED UNVERIFIED, NEEDS_FOUNDER.
- Clinic cannot be tested on a hosted server without touching the Pilot (section 8). Until you decide, Clinic French and Spanish stays HOSTED UNVERIFIED.
- The full founder acceptance text L01 to L18 was summarised in the brief given to this Wave 0 lead. L01 (coverage matrix) is defined and built. The other seventeen are mapped below by the areas the brief names; the lead must align the numbering with the founder's original text when assigning gates.

## 3. Waves

| Wave | Goal | Needs | Exit evidence |
|---|---|---|---|
| **0** (done) | Register, baseline, contract, plan | nothing | contracts PR #16 merged (1.90.0); workspace docs PR; inventory; this plan |
| **1** Foundations | Wire widening, flags, shared engines and tooling, glossary and style guides, design rules, the surface manifest for the L01 matrix | Wave 0 merged | contracts 1.91.0 (flags + wire), engines build with accent-safe PDFs, aggregator and glossary lint running locally, style guides written |
| **2** Surface runtimes | Each product loads, switches, remembers and renders four languages (direction, plurals, numbers, dates, URLs, hreflang, validators). Catalogues still hold English and pseudo text for fr and es | Wave 1 tarballs | per repo: its own CI steps green, flags OFF, `LocaleSupport` default unchanged, pseudo-expansion screenshots |
| **3** Catalogue translation | Machine-assisted drafts of every catalogue, in files only, labelled `MACHINE_DRAFT`; critical copy tagged | glossary frozen (Wave 1), runtimes merged (Wave 2) | L01 matrix complete for fr and es on non-critical namespaces; critical namespaces listed for native review |
| **4** Quality | Layout, direction, accessibility, SEO, money, laterality, safety checks; review packs for native reviewers (local files only) | Wave 3 | matrix, visual evidence at 360, 768, 1280 px, axe, price fixtures, review packs |
| **5** AWS TEST release | Merge to each repo's `main` so the existing kx-test deploy runs; enable fr and es by flag on TEST only; hosted smoke in four languages | green Waves 2 to 4, founder go for TEST flags | per-surface hosted smoke (LOCAL_VERIFIED to HOSTED_TEST only where a run proves it); Clinic excluded unless founder decides |

Waves 2 and 3 overlap per repo: a repo starts Wave 3 as soon as its Wave 2 runtime PR is merged.

## 4. Work packages

Rules for every package: one agent owns its files; fetch and rebase before pushing; run the repo's own CI steps locally first; merge only when every check is green; normal pushes only; flags OFF; additive migrations only; no `.github/workflows` edits (a workflow change is NEEDS_FOUNDER); no retired brand word; Clinic deploy is manual `workflow_dispatch` only since Clinic PR #286, so a push to `main` does not deploy and the CI-skip token is not a deploy guard. "Parallel group" means packages in the same group touch different files and can run at the same time.

### Wave 1 (parallel group A: all disjoint)

| ID | Repo | Files | Depends on | What |
|---|---|---|---|---|
| W1-CON-2 | kiorly-contracts | `flags/catalogue.json` and generated flags; `events/*.schema.json` and generated types for `locale`; `src/survey-token.ts`; `src/notify/types.ts`, `templates.ts`, `service.ts`; CHANGELOG; version 1.91.0 | Wave 0 | Add flags `platform.i18n_fr`, `platform.i18n_es` (Module, default OFF, global/market/org). Widen `locale` fields to `ar|en|fr|es` additively (tolerant reader). Replace the notify layer's own `Locale` and `c.locale === "ar" ? … : …` ternaries with the contract; remove the retired brand word from the notify default title. Pack tarball. |
| W1-ENG-1 | kiorly-workspace `platform/engines` | `pdf-document.ts`, `arabic-text.ts`, `comms-client.ts`, forms and wording engines, new tests | Wave 0 | Prove Latin accent glyph coverage (é è ê à ù ç î ô œ ñ ¿ ¡ ü) for the injected font; mixed-direction lines (Latin names in Arabic, Arabic in French); locale widening in `comms-client`; a width helper for thermal receipts. Font licence is NEEDS_FOUNDER if the chosen font is not open licence. Engines version bump; vendoring into consumers happens in their Wave 2 packages. |
| W1-WS-1 | kiorly-workspace | new `platform/i18n/` (surface manifest for the 28 inventory rows, aggregator), `_docs/i18n-fr-es/COVERAGE_MATRIX.*`, glossary lint | Wave 0 | The L01 aggregator and glossary lint; wired into `platform/ci-test.sh` (not a workflow file). **Status: BUILT, FIXTURE_TESTED (16 Dec 2026).** |
| W1-GLOSS-1 | kiorly-workspace docs | `_docs/i18n-fr-es/style-fr.md`, `style-es.md`, `glossary.json` (extends the seed), `critical-keys.json` | Wave 0 | Style guides, the complete glossary by domain, the list of critical (T3) namespaces and keys. **Status: BUILT, FIXTURE_TESTED (16 Dec 2026).** |
| W1-DS-1 | kiorly-workspace docs and `_brand` tokens | `_docs/i18n-fr-es/DESIGN_RULES.md` | Wave 0 | Language switcher spec (four autonyms, Arabic first, no flags), Latin font stack and line height next to Arabic, 40% expansion budget, icon mirroring rules, anatomical laterality never mirrors, 360 px checks. Must be shared with the V17-V19 design-system job when it starts (they edit the same render files). **Status: BUILT, FIXTURE_TESTED (16 Dec 2026).** |
| W1-INV-2 | kiorly-workspace docs | `_docs/i18n-fr-es/BASELINE_INVENTORY.md` section 5 | Wave 0 | Close the counting gaps listed there. **Status: BUILT, FIXTURE_TESTED (16 Dec 2026).** |

### Wave 2 (parallel across repos; inside a repo, groups listed)

| ID | Repo | Main files | Depends on | Notes |
|---|---|---|---|---|
| W2-MP-WEB | kiorly-marketplace | `apps/web/src/i18n/index.ts` (lazy per-language chunks, `SUPPORTED` from the contract), `langRoute.ts`, `LangRouter.tsx`, `langHead.ts` (hreflang for four languages plus `x-default`; fix `og:locale` values), `shareMeta.ts`, `public/routes.ts`, `public/components/parts.tsx` (switcher), `lib/provider-links.ts`, `components/MarketSelector.tsx`, `scripts/boot-snapshot.mjs`, `vite.config.ts` proxy | W1-CON-2 | Parallel group B. `/es/` must never be read as the country Spain: language is always the first segment, country the second. Stop writing the URL language into stored preference. |
| W2-MP-ROUTES | kiorly-marketplace | `apps/api/src/public-site/*` (`url-policy.ts`, `loose-path.ts`, `site-mounter.ts`, `sitemap.xml.ts` shard regex), `growth/seo/*` (language-aware slugs), `growth/lifecycle/lifecycle-segments.ts`, zod enums | W1-CON-2 | Parallel group B (different folder from W2-MP-WEB). fr and es pages stay non-indexable until reviewed. |
| W2-MP-CONTENT | kiorly-marketplace | `prisma/schema.prisma` + new migration, `engagement/templates*.ts`, `comms/comms-templates.ts`, reference catalogue and CMS modules | W1-CON-2 | Parallel group B. Additive translation table instead of 66 new `*Fr`/`*Es` columns. Templates become records keyed by language with a review status. Serialise Prisma edits inside this package only. |
| W2-MP-SAFETY | kiorly-marketplace | `safety/emergency.ts`, `care-hub/care-hub.core.ts`, `web/src/lib/searchIntent.ts` | W1-GLOSS-1 | Safety control, never a flag. Lists for fr and es need CMO approval (already NEEDS_HUMAN for ar/en); detection is additive so it can only widen. Tier T3. |
| W2-MP-MOBILE | kiorly-marketplace | `apps/mobile/src/i18n/*`, `app.config.ts` `locales`, `infoplist/{fr,es}.json`, Android per-locale app name, language screen | W1-CON-2 | Native Expo: only Arabic forces RTL and restart; `CFBundleLocalizations` and Android locale list include four languages; align fallback with web. No store release. |
| W2-MP-OPS | kiorly-marketplace | `apps/ops/src/i18n/index.ts` (51 namespace files loaded by glob), detector order, switcher | W1-CON-2 | Parallel group B. |
| W2-MP-WIDGET | kiorly-marketplace | `apps/widget/src/*` locale types | W1-CON-2 | Embedded widget: `boot.locale` accepts four. |
| W2-BM-1 | kiorly-business-mobile | `src/i18n/index.ts` (replace the 25-argument `merge` with a loop over languages), `restart.ts`, `infoplist`, `app.json` locales, digit formatter | W1-CON-2 | Move key `kw-lang` into the shared preference model without losing saved values. |
| W2-AC-SITE | kiorly-account | `apps/kiorly-site/src/config.ts` (`Lang`, `LANGS`, `L10n`), `render.ts`, `platform.ts`, `build.ts`, `lang-pref.ts`, `plural.ts`, generators, per-locale build checks, sitemap, tests | W1-CON-2 | `L10n<T>` pairs gain `fr` and `es`; routes `/fr/`, `/es/`; hreflang plus `x-default`; price fixtures 699 / 6,990 / 29,990 EGP asserted per language (`price01.test.ts`). Parallel group C. |
| W2-AC-PASSPORT | kiorly-account | `apps/passport-ui/src/i18n.tsx` (split by namespace), `apps/kiorly-home/src/i18n.ts`, `packages/otp-sender/src/i18n-errors.ts`, profile language validator and API | W1-CON-2 | Passport's profile language is the "saved authenticated preference" the contract reads. Parallel group C (different folders). |
| W2-AC-KC | kiorly-account | `identity/keycloak/realms/*.json`, isolated realm | W1-CON-2 | TEST only; adds `fr`, `es` to `supportedLocales`; Kiorly-owned text only. Cutover stays OFF. |
| W2-CL-WEB | kiorly-clinic | `apps/web/src/lib/i18n.ts` (lazy chunks for `ar`, `fr`, `es`), `locale-cookie.ts`, `locale-display.ts` (replace Arabic-text classification with codes), `arabic-numerals.ts`, `features/**/*-strings.ts` and `*-i18n.ts`, `edition.ts` (Nurse title) | W1-CON-2 | **Flags OFF; no promotion.** Clinic deploy is manual `workflow_dispatch` only since Clinic PR #286 (a push to `main` does not deploy; `[skip ci]` is not a deploy guard). Physio and Nurse editions covered here. |
| W2-CL-API | kiorly-clinic | `apps/api/src` validators and schemas, `integration-failure-hints-i18n.ts`, document and invoice code | W1-ENG-1 | Same Clinic rules. |
| W2-PH-WEB / W2-PH-API | kiorly-pharmacy | `apps/web/src/lib/i18n.ts`, locales, `growth-strings*.ts`, `setup-strings.ts`, `subscription-strings.ts`, `topbar-strings.ts` / `modules/pos/receipt-template.ts` | W1-CON-2, W1-ENG-1 | Receipts: thermal width with 35% longer text; fiscal wording T3. |
| W2-LB-WEB / W2-LB-API | kiorly-lab | `apps/web/src/lib/i18n.ts`, locales, same four modules / reports and specimen labels | W1-CON-2 | **Check Lab PR #26 (locale parity restore) is merged first**; it edits the same locale files. |
| W2-RD-WEB / W2-RD-API | kiorly-radiology | `apps/web/public/{app.js,ux.js,kiorly-shell.js,ris-ui.js,ops-ui.js,schedule.js,…}` / template `language` and name fields | W1-CON-2 | Replace `getLang()==="ar"` ternaries and hard-coded `ar-EG`/`en-GB` with the contract. |
| W2-DN-WEB / W2-DN-API | kiorly-dental | `apps/dental-web/public/js/{i18n.js,dict.js}`, `pay.html` / API strings | W1-CON-2 | `ROWS` tuples gain `fr` and `es` through new files, not by reshaping the existing tuple. |
| W2-MH-1 | kiorly-migration-hub | `packages/i18n-catalogue/*`, agent and extension scaffolds | W1-CON-2 | Installer and agent copy T2. |
| W2-TW-1 | kiorly-health-twin (private) | `src/react/i18n.ts`, anatomy labels, laterality labels | W1-GLOSS-1 | Anatomical laterality never mirrors with direction. Delivery to consumers stays the private tarball route; never into a public repo. |
| W2-CMS-1 | kiorly-marketplace (inside W2-MP-CONTENT) | CMS resource and `seo-settings` | W2-MP-CONTENT | CMS flag stays OFF. |

**Parallel groups.** Group B (marketplace web, routes, content, ops, widget, mobile) are different folders and can run together; W2-MP-SAFETY runs after the glossary. Group C (account site, passport, Keycloak) are different folders. Every other repo is independent. Never run two packages in the same repo on the same folder. Shared files that serialise: Prisma schema (marketplace, content package only), each repo's `package.json` and `vendor/` (the runtime package of that repo owns them), and `platform/ci-test.sh` (W1-WS-1 only).

**Collision watch (live queue 16 Dec).** V6, V7, V8 are executing and edit Clinic (free-forever quota PR #272 open), Account login-sync, Pharmacy and Lab; V9 to V16 queued; V17 to V19 (global design system) will edit the same render files; POST_V19 comes after. Before each package: `gh pr list`, fetch, rebase, and check the worktree list for another writer on the same folder. Lab PR #26 and health-twin PR #4 are open now.

### Wave 3: catalogues (new files only; parallel inside a repo because each agent owns different namespace files)

Order of work (value first, risk managed): 1 Passport sign-in and consent shell; 2 marketplace web and mobile patient flows; 3 Business site (marketing) and pricing; 4 Clinic and Nurse; 5 Pharmacy, Lab, Radiology, Dental; 6 staff app; 7 Control Center ops; 8 Migration Hub and Keycloak; 9 messaging templates, PDFs, receipts, SEO and CMS content; 10 Digital Twin.
Batching: one agent per about 400 keys or one namespace file, whichever is smaller; the glossary and style guide are inputs; the agent writes `<ns>.fr.json` and `<ns>.es.json` beside the source, plus a sidecar manifest (`kiorly.i18n.bundle/1`) with `review: MACHINE_DRAFT`; the agent runs `npm run i18n:coverage` for that surface and the placeholder and plural checks must pass.

### Wave 4 and 5

W4-QA-1 coverage and pseudo; W4-QA-2 visual direction and 360 px; W4-QA-3 accessibility and keyboard; W4-QA-4 SEO (hreflang four languages plus `x-default`, canonical, sitemaps, no indexing of machine drafts); W4-QA-5 money (699 / 6,990 / 29,990 EGP in four languages on Account site, marketplace plans and Clinic plan screens); W4-QA-6 safety and laterality; W4-REV-1 native review packs (files under `_docs/i18n-fr-es/review-packs/`, no upload anywhere). W5-REL-1 per-repo merge and the existing `deploy-kx-test` run, then TEST flags ON and hosted smoke in four languages; W5-REL-2 the evidence report.

## 5. Translation method and review tiers

Method: (1) glossary and style guide first; (2) translate from the **English source** with the **Arabic** alongside for meaning (Arabic is not translated into French or Spanish directly); (3) keep placeholders, plurals, tags and entities exactly; (4) formal register (*vous*, *usted*); (5) whole sentences, never fragments; (6) money and dates by helpers; (7) the L01 matrix and a second pass for same-as-source strings; (8) drafts are labelled; (9) critical copy is tagged and never served unreviewed.

| Tier | Status in the bundle manifest | Who | May be shown | Applies to |
|---|---|---|---|---|
| T0 | `SOURCE_APPROVED` | Kiorly (ar, en) | everywhere | existing Arabic and English |
| T1 | `MACHINE_DRAFT` | Claude, machine-assisted, **not human-reviewed** | TEST only, ui, error, marketing | most UI strings |
| T2 | `HUMAN_REVIEWED` | a native French or Spanish speaker reads it | before public pages are indexed, before any outbound message template is used | public marketing, SEO, WhatsApp, email, SMS, installer copy |
| T3 | `NATIVE_CRITICAL_APPROVED` | native reviewer plus the domain owner (clinical lead, finance, legal) | before this copy is shown in that language at all | clinical (results, drugs, laboratory flags, radiology findings, discharge and post-visit, emergency), consent, privacy, terms, deletion, guardian, payment, price, invoice, refund, plan billing, eRx, Digital Twin anatomy and laterality |

Until T3 exists, French and Spanish users see the English (or Arabic) source for T3 copy, marked as such (`degraded`). The contract enforces this; the Wave 1 critical-key list names the keys. Namespaces already known to be T3: marketplace web `dx`, `rxc`, `rxw`, `care`, `careHub`, `continuity`, `mt`, `idn`, `ra`, `passport`; ops `pay.*`, `commissions`, `revenueAssurance`, `kiorlyPrices`, `identityGovernance`; Passport `draft.*` (already `NEEDS_HUMAN_KEYS`); Clinic `lab-orders`, `radiology-referrals`, `identity`, `plan-billing`, `pay`, `credits`; business mobile `clinic-erx`, `clinic-credit`, `clinic-settlement`, `desk-pay`; every surface's consent and terms text.

## 6. Glossary seed and do-not-translate

`glossary.seed.json` in this folder. Founder rows (fixed): Book an appointment = Prendre rendez-vous / Reservar una cita; Reschedule = Déplacer le rendez-vous / Cambiar la cita; Health record = Dossier médical / Historia clínica; Amount due = Montant à payer / Importe pendiente; Add funds = Créditer le solde / Recargar saldo. **Discharge** is a clinical term (fr *sortie*, es *alta médica*) and must never be used for logout (fr *Se déconnecter*, es *Cerrar sesión*); the seed lists the forbidden crossovers and the Wave 1 lint rejects them. Do-not-translate: Kiorly and every Kiorly product name, third-party names, standards and codes (FHIR, HL7, DICOM, ICD-10), imaging modality codes, EGP and units, enum, flag and event names, placeholders, URLs, drug INNs and brand names, legal entity names.

## 7. Acceptance areas (mapping the brief to work and evidence)

L01 coverage matrix: contract tool built (FIXTURE_TESTED); aggregator W1-WS-1. Native Expo (iOS and Android locale lists, RTL only for Arabic): W2-MP-MOBILE, W2-BM-1 (device run HOSTED UNVERIFIED; no store release). SEO `/fr` and `/es` routes with hreflang: W2-MP-ROUTES, W2-AC-SITE, W4-QA-4. Messaging templates, PDF, thermal: W2-MP-CONTENT, W1-ENG-1, W2-PH-API (nothing is sent). Migration Hub: W2-MH-1. Keycloak: W2-AC-KC (TEST only). CMS: W2-CMS-1. Digital Twin laterality: W2-TW-1, W4-QA-6. EGP minor-unit invariance: contract test (done), W4-QA-5. Deploy to isolated AWS TEST only: Wave 5, not Clinic. L02 to L18: align with the founder's original numbering.

## 8. Deploy-path risks and blockers

1. **Clinic deploy is manual `workflow_dispatch` only** (Clinic PR #286, `a56f434f`, removed the automatic `push` trigger from `deploy-aws.yml`; a push to `main` does NOT deploy, so the CI-skip token is not a deploy control). No isolated Clinic TEST exists — a dispatch targets the live Pilot. Clinic merges: flags OFF, never promoted. Hosted Clinic check in fr or es stays HOSTED UNVERIFIED. NEEDS_FOUNDER: provide an isolated Clinic TEST or authorise a Pilot deploy.
2. The six TEST-deploying repos (marketplace, account, pharmacy, lab, radiology, dental) deploy to AWS kx-test after green CI on every merge, so each Wave 2 and 3 merge goes to TEST automatically; flags OFF keeps fr and es hidden until Wave 5. Their production and staging workflows are manual only.
3. `.github/workflows` edits are not possible with the coordinator's token: any CI step that needs a workflow change is NEEDS_FOUNDER (the plan puts new checks inside existing `npm test` chains).
4. Open PRs and queued work that edit the same files: Lab #26, Clinic #272, health-twin #4; V6, V7, V8 executing; V17 to V19 and POST_V19 queued.
5. Public repositories: review packs, glossary and inventory contain no secrets or vendor assets; the Twin stays private.
6. Native reviewers are not engaged and this programme uploads nothing: T2 and T3 stay open until the founder arranges reviewers.

## 9. NEEDS_FOUNDER (decisions and actions only he can take)

1. Isolated Clinic TEST or Pilot deploy decision (section 8).
2. Native French and Spanish reviewers, and who signs T3 clinical, consent, financial and legal copy (clinical lead, finance, counsel).
3. CMO approval of fr and es emergency keyword lists (ADR-025 safety control; already NEEDS_HUMAN for ar and en).
4. Confirm whether V17 to V19 and POST_V19 widen their own Arabic-and-English gates to four languages or defer to this programme; their prompts are preserved by hash and not edited.
5. PDF font licence if the chosen Latin and Arabic font is not open licence.
6. Confirm the Spanish register wording in the glossary where Spain and Latin America diverge, once a native has read it.
7. Meta WhatsApp template approvals for fr and es (when messaging is ever enabled; none is sent here).
8. Any workflow-file change the L01 gate needs.
9. Enabling fr or es anywhere beyond TEST, and production Egypt hosting or hreflang indexing of drafts.
