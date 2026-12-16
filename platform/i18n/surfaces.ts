// KIORLY_I18N_FR_ES, W1-WS-1: the surface manifest of the L01 coverage matrix. One row per inventory row of
// `_docs/i18n-fr-es/BASELINE_INVENTORY.md` section 2 (28 rows). Pure data: no I/O, no product imports. The aggregator (`matrix.ts`) reads this;
// `test/i18n-matrix.test.ts` keeps it in step with the inventory document.
//
// Evidence label of the declared counts: LOCAL_VERIFIED on 16 Dec 2026 (BASELINE_INVENTORY.md sections 2 and 5). They are the ar / en baseline, not
// fr / es progress: fr and es are NOT_STARTED everywhere until a Wave 3 package writes a catalogue.
import type { ContentDomain } from "./matrix.ts";

/** How the strings of a surface are held, which decides how a loader (or a per-repo artefact) can read them. */
export type SurfaceKind =
  | "json-catalogue" // JSON files per language (i18next resources)
  | "inline-catalogue" // TypeScript or JavaScript objects (`{en, ar}` modules, dictionary tuples, `Object.assign` blocks)
  | "content-pairs" // `{ar, en}` pairs in source (static site generator content)
  | "route-table" // language appears in URL policy, validators or schemas, not in a catalogue
  | "template-set" // server templates (notification, WhatsApp, e-mail, PDF, receipts)
  | "db-columns" // `*Ar` / `*En` columns, reference data
  | "setting" // a configuration value (Keycloak supportedLocales)
  | "none"; // no locale content

export type CountBasis = "scripted" | "scripted-pattern" | "estimate" | "not-countable" | "none";
export type ReviewTier = "T1" | "T2" | "T3" | "T2+T3" | "n/a";
export type DeployPath = "kx-test" | "pilot-live" | "none";

export interface JsonLoader {
  /** Directory relative to the repository root. */
  readonly dir: string;
  /** `lang-file`: `<dir>/<lang>.json`. `ns-lang-file`: `<dir>/<namespace>.<lang>.json` (namespace becomes the key prefix). */
  readonly style: "lang-file" | "ns-lang-file";
}

export interface Surface {
  readonly id: string;
  /** Row number in BASELINE_INVENTORY.md section 2. */
  readonly row: number;
  readonly name: string;
  /** GitHub repository under `mshall/`; "workspace" for this repository. */
  readonly repo: string;
  /** Directory names under which a local checkout may be found (the first that exists is used by the live aggregator). */
  readonly repoDirs: readonly string[];
  readonly kind: SurfaceKind;
  readonly mechanism: string;
  readonly sourceLocales: readonly ["ar", "en"];
  /** Review tier of the surface as a whole (PLAN.md section 5). Critical namespaces inside it are in `critical-keys.json`. */
  readonly tier: ReviewTier;
  /** Default content domain of the surface's strings, which fixes the lowest review status that may be shown (contract fallback policy). */
  readonly domain: ContentDomain;
  /** Keys per source language, counted on 16 Dec 2026. null = not a key catalogue. */
  readonly declared: { readonly ar: number | null; readonly en: number | null };
  readonly basis: CountBasis;
  readonly deploy: DeployPath;
  /** The surface is a user-facing application shell: it is one column of the L02 language-switch matrix. */
  readonly appShell: boolean;
  readonly jsonLoaders?: readonly JsonLoader[];
  readonly note?: string;
}

const MP = ["kiorly-marketplace"] as const;

export const SURFACES: readonly Surface[] = Object.freeze([
  { id: "marketplace-web", row: 1, name: "Marketplace web (patient site)", repo: "kiorly-marketplace", repoDirs: MP, kind: "json-catalogue", mechanism: "i18next-static, 21 namespace pairs plus main catalogue", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 4172, en: 4137 }, basis: "scripted", deploy: "kx-test", appShell: true,
    jsonLoaders: [{ dir: "apps/web/src/i18n/locales", style: "lang-file" }, { dir: "apps/web/src/i18n", style: "ns-lang-file" }] },
  { id: "marketplace-public-seo", row: 2, name: "Marketplace public SEO site", repo: "kiorly-marketplace", repoDirs: MP, kind: "route-table", mechanism: "url-policy LOCALES, canonical path, sitemap shard regex", sourceLocales: ["ar", "en"], tier: "T2", domain: "seo", declared: { ar: null, en: null }, basis: "none", deploy: "kx-test", appShell: false },
  { id: "marketplace-mobile", row: 3, name: "Marketplace mobile (patient app)", repo: "kiorly-marketplace", repoDirs: MP, kind: "json-catalogue", mechanism: "i18next-static, modules/patient.ts, infoplist", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 2093, en: 2057 }, basis: "scripted", deploy: "none", appShell: true,
    jsonLoaders: [{ dir: "apps/mobile/src/i18n/locales", style: "lang-file" }] },
  { id: "ops-console", row: 4, name: "Ops console (Control Center)", repo: "kiorly-marketplace", repoDirs: MP, kind: "json-catalogue", mechanism: "i18next with detector, 51 namespace files plus locales", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 8455, en: 8431 }, basis: "scripted", deploy: "kx-test", appShell: true,
    jsonLoaders: [{ dir: "apps/ops/src/i18n/locales", style: "lang-file" }] },
  { id: "booking-widget", row: 5, name: "Booking widget", repo: "kiorly-marketplace", repoDirs: MP, kind: "inline-catalogue", mechanism: "boot.locale and tr(lang,k) in App.tsx", sourceLocales: ["ar", "en"], tier: "T2", domain: "ui", declared: { ar: null, en: null }, basis: "not-countable", deploy: "kx-test", appShell: false, note: "small embedded table, not counted" },
  { id: "marketplace-api-content", row: 6, name: "Marketplace API content and validators", repo: "kiorly-marketplace", repoDirs: MP, kind: "template-set", mechanism: "engagement templates (57), comms templates (42 rows), validators, locale path regexes", sourceLocales: ["ar", "en"], tier: "T2+T3", domain: "messaging", declared: { ar: null, en: null }, basis: "scripted-pattern", deploy: "kx-test", appShell: false },
  { id: "safety-lexicons", row: 7, name: "Safety lexicons (emergency detection)", repo: "kiorly-marketplace", repoDirs: MP, kind: "inline-catalogue", mechanism: "keyword lists ar and en, ADR-025 safety control", sourceLocales: ["ar", "en"], tier: "T3", domain: "clinical", declared: { ar: 35, en: 35 }, basis: "estimate", deploy: "kx-test", appShell: false, note: "about 35 terms in 9 categories; CMO approval needed for fr and es lists" },
  { id: "business-mobile", row: 8, name: "Business mobile (staff app)", repo: "kiorly-business-mobile", repoDirs: ["kiorly-business-mobile"], kind: "inline-catalogue", mechanism: "i18next-static, 24 module files merged by merge(...), core JSON 615", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 3282, en: 3282 }, basis: "scripted", deploy: "none", appShell: true,
    jsonLoaders: [{ dir: "src/i18n/locales", style: "lang-file" }], note: "core 615 plus 24 module files 2,667 (all loaded, W1-INV-2)" },
  { id: "account-business-site", row: 9, name: "Account: Business site (marketing, pricing, join)", repo: "kiorly-account", repoDirs: ["kiorly-account"], kind: "content-pairs", mechanism: "static generator, L10n pairs in content*.ts and pages/*.ts, price fixtures 699 / 6,990 / 29,990 EGP", sourceLocales: ["ar", "en"], tier: "T2+T3", domain: "marketing", declared: { ar: 560, en: 560 }, basis: "scripted-pattern", deploy: "kx-test", appShell: true, note: "about 560 pairs (W1-INV-2)" },
  { id: "passport", row: 10, name: "Account: Passport UI and Home", repo: "kiorly-account", repoDirs: ["kiorly-account"], kind: "inline-catalogue", mechanism: "passport-ui i18n.tsx 744 keys, Home i18n.ts about 79, otp-sender 14 error codes", sourceLocales: ["ar", "en"], tier: "T3", domain: "consent", declared: { ar: 837, en: 837 }, basis: "scripted", deploy: "kx-test", appShell: true, note: "744 + 79 + 14 (W1-INV-2)" },
  { id: "keycloak-realms", row: 11, name: "Keycloak realms (TEST only)", repo: "kiorly-account", repoDirs: ["kiorly-account"], kind: "setting", mechanism: "supportedLocales in three realm files", sourceLocales: ["ar", "en"], tier: "T3", domain: "legal", declared: { ar: null, en: null }, basis: "none", deploy: "none", appShell: false },
  { id: "clinic-web", row: 12, name: "Clinic web (+ Nurse edition, Physio pack)", repo: "kiorly-clinic", repoDirs: ["kiorly-clinic", "kiorly-clinics-management", "clinics-management"], kind: "json-catalogue", mechanism: "i18next-lazy, JSON 6,785 / 6,740, 17 inline strings modules 2,166, command centre 104", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 9055, en: 9010 }, basis: "scripted", deploy: "pilot-live", appShell: true,
    jsonLoaders: [{ dir: "apps/web/src/locales", style: "lang-file" }], note: "pilot-live deploy on merge: CI-skip token only, flags OFF (PLAN.md section 8)" },
  { id: "clinic-api", row: 13, name: "Clinic API, PDFs, assistant playbook", repo: "kiorly-clinic", repoDirs: ["kiorly-clinic", "kiorly-clinics-management", "clinics-management"], kind: "db-columns", mechanism: "Prisma *Ar / *En columns, JSON-schema enums, document code", sourceLocales: ["ar", "en"], tier: "T3", domain: "clinical", declared: { ar: null, en: null }, basis: "none", deploy: "pilot-live", appShell: false },
  { id: "pharmacy-web", row: 14, name: "Pharmacy web", repo: "kiorly-pharmacy", repoDirs: ["kiorly-pharmacy"], kind: "json-catalogue", mechanism: "i18next-static, locales JSON plus growth, setup, subscription, topbar modules", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 3464, en: 3464 }, basis: "scripted", deploy: "kx-test", appShell: true,
    jsonLoaders: [{ dir: "apps/web/src/locales", style: "lang-file" }] },
  { id: "pharmacy-receipts", row: 15, name: "Pharmacy API: receipts and labels", repo: "kiorly-pharmacy", repoDirs: ["kiorly-pharmacy"], kind: "template-set", mechanism: "receipt-template.ts table (thermal width), nameAr columns", sourceLocales: ["ar", "en"], tier: "T3", domain: "financial", declared: { ar: null, en: null }, basis: "not-countable", deploy: "kx-test", appShell: false },
  { id: "lab-web", row: 16, name: "Lab web", repo: "kiorly-lab", repoDirs: ["kiorly-lab"], kind: "json-catalogue", mechanism: "i18next-lazy per-language chunks", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 3657, en: 3657 }, basis: "scripted", deploy: "kx-test", appShell: true,
    jsonLoaders: [{ dir: "apps/web/src/locales", style: "lang-file" }] },
  { id: "lab-reports", row: 17, name: "Lab API: reports and labels", repo: "kiorly-lab", repoDirs: ["kiorly-lab"], kind: "db-columns", mechanism: "Prisma *Ar / *En columns, specimen labels", sourceLocales: ["ar", "en"], tier: "T3", domain: "clinical", declared: { ar: null, en: null }, basis: "none", deploy: "kx-test", appShell: false },
  { id: "radiology-web", row: 18, name: "Radiology web", repo: "kiorly-radiology", repoDirs: ["kiorly-radiology"], kind: "inline-catalogue", mechanism: "app.js T (22 Object.assign blocks + base), ux.js STRINGS, kiorly-shell WORDS", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 1239, en: 1239 }, basis: "scripted", deploy: "kx-test", appShell: true, note: "1,199 merged app.js and ux.js keys + 7 shell words + about 33 inline (W1-INV-2)" },
  { id: "radiology-api", row: 19, name: "Radiology API / KVF templates", repo: "kiorly-radiology", repoDirs: ["kiorly-radiology"], kind: "db-columns", mechanism: "name_ar / name_en fields, template language field, sealed report documents", sourceLocales: ["ar", "en"], tier: "T3", domain: "clinical", declared: { ar: null, en: null }, basis: "none", deploy: "kx-test", appShell: false },
  { id: "dental-web", row: 20, name: "Dental web", repo: "kiorly-dental", repoDirs: ["kiorly-dental"], kind: "inline-catalogue", mechanism: "dict-tuple ROWS [key, en, ar], 1,418 rows", sourceLocales: ["ar", "en"], tier: "T3", domain: "ui", declared: { ar: 1418, en: 1418 }, basis: "scripted", deploy: "kx-test", appShell: true },
  { id: "migration-hub", row: 21, name: "Migration Hub", repo: "kiorly-migration-hub", repoDirs: ["kiorly-migration-hub"], kind: "inline-catalogue", mechanism: "packages/i18n-catalogue (10 keys), journey.ts, agent scaffolds", sourceLocales: ["ar", "en"], tier: "T2", domain: "ui", declared: { ar: 10, en: 10 }, basis: "scripted", deploy: "none", appShell: true },
  { id: "contracts", row: 22, name: "Contracts", repo: "kiorly-contracts", repoDirs: ["kiorly-contracts"], kind: "route-table", mechanism: "generated schemas with locale ar|en, notify layer ternaries", sourceLocales: ["ar", "en"], tier: "n/a", domain: "ui", declared: { ar: 0, en: 0 }, basis: "none", deploy: "none", appShell: false },
  { id: "engines", row: 23, name: "Engines (shared)", repo: "workspace", repoDirs: ["."], kind: "template-set", mechanism: "pdf-document.ts, arabic-text.ts, comms-client.ts, wording and forms engines", sourceLocales: ["ar", "en"], tier: "T3", domain: "clinical", declared: { ar: null, en: null }, basis: "none", deploy: "none", appShell: false },
  { id: "digital-twin", row: 24, name: "Digital Twin", repo: "kiorly-health-twin", repoDirs: ["kiorly-health-twin"], kind: "inline-catalogue", mechanism: "react/i18n.ts 62 UI keys, 5 system labels, 16 brain regions with sublabels, 813 anatomy concepts (reference data)", sourceLocales: ["ar", "en"], tier: "T3", domain: "clinical", declared: { ar: 99, en: 99 }, basis: "scripted", deploy: "none", appShell: false, note: "62 + 5 + 32 strings; the 813 anatomy concept names are reference data counted apart; private repository, tarball delivery only" },
  { id: "messaging-templates", row: 25, name: "E-mail, SMS, WhatsApp, push, PDF, thermal", repo: "kiorly-marketplace", repoDirs: MP, kind: "template-set", mechanism: "engagement and comms templates, document code in every product, no separate e-mail template files", sourceLocales: ["ar", "en"], tier: "T2+T3", domain: "messaging", declared: { ar: null, en: null }, basis: "scripted-pattern", deploy: "kx-test", appShell: false, note: "about 57 notification templates and 42 comms rows; nothing is sent by this programme" },
  { id: "cms-content", row: 26, name: "CMS content", repo: "kiorly-marketplace", repoDirs: MP, kind: "db-columns", mechanism: "CMS resource ABAC (flag OFF), seo-settings, slugAr, titleAr columns", sourceLocales: ["ar", "en"], tier: "T2", domain: "seo", declared: { ar: null, en: null }, basis: "none", deploy: "kx-test", appShell: false },
  { id: "reference-catalogues", row: 27, name: "Reference catalogues", repo: "kiorly-marketplace", repoDirs: MP, kind: "db-columns", mechanism: "nameAr / nameEn columns (specialties, tests, services, drugs)", sourceLocales: ["ar", "en"], tier: "T2+T3", domain: "clinical", declared: { ar: null, en: null }, basis: "not-countable", deploy: "kx-test", appShell: false, note: "thousands of rows" },
  { id: "shared-packages", row: 28, name: "Shared packages without catalogues", repo: "kiorly-erx-core, kiorly-pay-contract, kiorly-patient-identity", repoDirs: ["kiorly-erx-core", "kiorly-pay-contract", "kiorly-patient-identity"], kind: "none", mechanism: "no locale files or ar/en switches found", sourceLocales: ["ar", "en"], tier: "n/a", domain: "ui", declared: { ar: 0, en: 0 }, basis: "none", deploy: "none", appShell: false },
] as readonly Surface[]);

export const SURFACE_IDS: readonly string[] = SURFACES.map((s) => s.id);

/** Surfaces that hold a countable key catalogue (declared counts are numbers). */
export const catalogueSurfaces = (): readonly Surface[] => SURFACES.filter((s) => s.declared.en !== null && (s.declared.en as number) > 0);

/** Application shells: one column of the L02 language-switch matrix. */
export const appShells = (): readonly Surface[] => SURFACES.filter((s) => s.appShell);
