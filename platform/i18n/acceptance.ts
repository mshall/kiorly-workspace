// KIORLY_I18N_FR_ES: the executable acceptance catalogue L01 to L18 (founder gates of 16 Dec 2026), as data. `cli.ts acceptance --write` renders it into
// `_docs/i18n-fr-es/ACCEPTANCE_L01_L18.md` and `acceptance-catalogue.json`; `test/i18n-acceptance-catalogue.test.ts` fails when those files differ
// from this module or when a founder-fixed number (12 transitions, 48 price combinations, 9 widths, 18 gates) drifts.
//
// A gate has CHILDREN (the distinct checks the founder text names, each with a stable id) and CASES (how many concrete executions a child expands to
// when its dimensions are multiplied out: languages, transitions, shells, widths, sectors). Children are exact. Cases derive from the dimensions below;
// where a dimension rests on an inventory estimate the gate says so (`basis`). Nothing here has been run: status is DEFINED_NOT_RUN everywhere.
import { LOCALES, type Locale } from "./matrix.ts";
import { SURFACES, appShells } from "./surfaces.ts";

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Shared dimensions
// ---------------------------------------------------------------------------------------------------------------------------------------------

export const LANGUAGES: readonly Locale[] = LOCALES;
/** All ordered language-switch transitions between two different languages: 4 x 3 = 12 (L02, L05, L08, L09, L13, L15, L16). */
export const TRANSITIONS: readonly string[] = LANGUAGES.flatMap((a) => LANGUAGES.filter((b) => b !== a).map((b) => `${a}>${b}`));
export const SECTORS = ["clinic", "dental", "pharmacy", "lab", "radiology", "nurse"] as const;
export const TERMS = ["monthly", "annual"] as const;
/** L05: 6 sectors x 2 terms x 4 languages = 48 price combinations. */
export const PRICE_COMBINATIONS: readonly string[] = SECTORS.flatMap((s) => TERMS.flatMap((t) => LANGUAGES.map((l) => `${s}|${t}|${l}`)));
export const WIDTHS = [320, 360, 390, 412, 768, 1024, 1280, 1440, 1920] as const;
export const SHELLS: readonly string[] = appShells().map((s) => s.id);
export const TEST_SHELLS: readonly string[] = appShells().filter((s) => s.deploy === "kx-test").map((s) => s.id);
export const VERTICALS = ["clinic", "nurse", "pharmacy", "lab", "radiology", "dental"] as const;
export const MOBILE_APPS = ["marketplace-mobile", "business-mobile"] as const;
export const PLATFORMS = ["ios", "android"] as const;
/** L17: plural probe values for ar, en, fr and es. */
export const PLURAL_PROBES = ["0", "1", "2", "3", "11", "100", "0.5", "1.5", "2.5", "1000000"] as const;
export const ENVIRONMENTS = ["browser", "server", "mobile", "export", "print"] as const;
export const PRODUCT_NAMES = ["Kiorly", "Kiorly for Business", "Kiorly Passport", "Kiorly Pay", "Kiorly Clinic", "Kiorly Nurse", "Kiorly Pharmacy", "Kiorly Lab", "Kiorly Radiology", "Kiorly Dental", "Kiorly Migration Hub", "Health Twin"] as const;
/** Anatomy concepts in the Digital Twin manifest on 16 Dec 2026: 345 left, 345 right, 118 midline, 5 bilateral (W1-INV-2, LOCAL_VERIFIED). */
export const TWIN_CONCEPTS = 813;
/** Templates counted by the inventory (57 notification + 42 comms rows); an estimate until Wave 3 recounts per template. */
export const TEMPLATE_COUNT = 99;

/** Money fixtures, in minor units of EGP (exponent 2). Identical before and after any language switch. */
export interface MoneyFixture { id: string; minor: number; note: string }
export const MONEY_FIXTURES: readonly MoneyFixture[] = [
  { id: "price_699", minor: 69_900, note: "699 EGP, plan price fixture" },
  { id: "price_6990", minor: 699_000, note: "6,990 EGP, annual price fixture" },
  { id: "price_29990", minor: 2_999_000, note: "29,990 EGP, plan price fixture" },
  { id: "price_699_50", minor: 69_950, note: "699.50 EGP, decimals" },
  { id: "price_6990_75", minor: 699_075, note: "6,990.75 EGP, decimals" },
  { id: "price_29990_25", minor: 2_999_025, note: "29,990.25 EGP, decimals" },
  { id: "smallest_unit", minor: 1, note: "0.01 EGP" },
  { id: "zero", minor: 0, note: "0.00 EGP, zero total and zero balance" },
  { id: "negative_credit", minor: -69_900, note: "-699.00 EGP, credit note or reversal line" },
  { id: "negative_smallest", minor: -1, note: "-0.01 EGP" },
  { id: "partial_refund", minor: 25_050, note: "250.50 EGP refunded from a 699.00 EGP payment (remainder 448.50)" },
  { id: "partial_refund_remainder", minor: 44_850, note: "448.50 EGP left after the partial refund" },
  { id: "discount_10_percent", minor: 6_990, note: "10% of 699.00 = 69.90 EGP" },
  { id: "discounted_net", minor: 62_910, note: "699.00 - 69.90 = 629.10 EGP" },
  { id: "discount_fixed", minor: 1_250, note: "12.50 EGP fixed discount" },
  { id: "annual_twelve_months", minor: 838_800, note: "12 x 699.00 = 8,388.00 EGP" },
  { id: "annual_savings", minor: 139_800, note: "8,388.00 - 6,990.00 = 1,398.00 EGP saved by the annual term" },
  { id: "tax_line_example", minor: 9_786, note: "arithmetic example only (rate 14% of 699.00); the real rate and any tax claim come from market configuration, never from this fixture" },
  { id: "large_amount", minor: 999_999_999, note: "9,999,999.99 EGP, widest amount the layouts must hold" },
];

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Catalogue model
// ---------------------------------------------------------------------------------------------------------------------------------------------

export interface Child { id: string; text: string; cases: number }
export type Automation = "FIXTURE_TESTED" | "LOCAL_BROWSER" | "HOSTED_TEST" | "DEVICE" | "NATIVE_REVIEW";
export interface Gate {
  id: string;
  title: string;
  /** The founder gate text of 16 Dec 2026, as given. */
  founder: string;
  children: Child[];
  /** How the cases are multiplied out. */
  expansion: string;
  /** What the cases rest on when not exact. */
  basis: "exact" | "inventory-estimate";
  /** Strongest evidence this gate can reach without human or device help, and where it runs. */
  automation: Automation[];
  /** Work packages that build or run the gate. */
  packages: string[];
  firstWave: 1 | 2 | 3 | 4 | 5;
  status: "DEFINED_NOT_RUN";
  notes?: string;
}

const c = (id: string, text: string, cases = 1): Child => ({ id, text, cases });
const nL = LANGUAGES.length; // 4
const nT = TRANSITIONS.length; // 12
const nS = SHELLS.length;

function gate1(): Gate {
  const cells = SURFACES.length * nL;
  return {
    id: "L01", title: "Four-locale coverage matrix",
    founder: "four-locale coverage matrix (fail on missing/blank/duplicate/malformed/stale owned strings, plural keys, interpolation names, rich text, Unicode, CMS/native/async assets)",
    children: [
      c("L01-01", "missing: a source key has no string in the language", cells),
      c("L01-02", "blank: a string is empty or only whitespace and zero-width characters", cells),
      c("L01-03", "duplicate: a key is defined twice in one file or owned by two files", cells),
      c("L01-04", "malformed: unbalanced braces or tags, unterminated interpolation", cells),
      c("L01-05", "stale: a key exists in the language but not in the source (removed or renamed upstream)", cells),
      c("L01-06", "plural keys: every plural group carries all CLDR forms (ar six, en two, fr and es three)", cells),
      c("L01-07", "interpolation names: {{x}}, {x}, ICU arguments, %s and $t() identical to the source", cells),
      c("L01-08", "rich text: tags and entities identical to the source", cells),
      c("L01-09", "Unicode: NFC, no replacement character, lone surrogate, control character, bidi override, zero-width space or mojibake", cells),
      c("L01-10", "CMS assets: CMS-held titles, slugs and descriptions exist per language (CMS flag stays OFF)", nL),
      c("L01-11", "native assets: iOS Info.plist and Android resource strings and the app name per language, two apps", 2 * nL),
      c("L01-12", "async assets: lazily loaded language chunks, service-worker precache entries and CDN-served bundles list every language", 3 * nL),
    ],
    expansion: `Checks L01-01 to L01-09 run on every cell of the matrix: ${SURFACES.length} surfaces x ${nL} languages = ${cells} cells. L01-10 is 4 languages. L01-11 is 2 apps x 4 languages. L01-12 is 3 asset kinds x 4 languages.`,
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER"], packages: ["W1-WS-1", "W3-*", "W4-QA-1"], firstWave: 1, status: "DEFINED_NOT_RUN",
    notes: "The aggregator and its defect fixtures exist (platform/i18n/matrix.ts, test/i18n-matrix.test.ts). Fr and es cells are NOT_STARTED until Wave 3.",
  };
}

function gate2(): Gate {
  const T = TRANSITIONS.map((t, i) => c(`L02-${String(i + 1).padStart(2, "0")}`, `switch ${t.replace(">", " to ")} from the language menu in every app shell: text, dir, lang attribute, saved preference, URL`, nS));
  let k = T.length;
  const id = () => `L02-${String(++k).padStart(2, "0")}`;
  const noop = LANGUAGES.map((l) => c(id(), `same-language no-op: choosing ${l} while in ${l} causes no reload, no preference write, no event and no history entry`, nS));
  const fresh = LANGUAGES.map((l) => c(id(), `fresh session with device language ${l}: resolves to ${l} when selectable, no saved preference written`, nS));
  const variants = ["fr-FR", "fr-CA", "es-ES", "es-MX", "es-419", "ar-EG", "en-GB"].map((v) => c(id(), `regional variant ${v}: resolves to its base language and the region never selects a different language`, nS))
    .concat(["de", "pt-BR", "zh-Hans"].map((v) => c(id(), `unsupported ${v}: skipped and reported, next signal or the Arabic default applies, never fatal`, nS)))
    .concat([c(id(), "hostile tag (__proto__, over-length, path traversal, script): rejected, never throws", nS)]);
  const corrupt = ["garbage string", "empty string", "wrong case (FR)", "unsupported id (de)", "JSON object or array", "over-length value (10,000 characters)"].map((v) => c(id(), `corrupted stored preference, ${v}: ignored, next signal applies, bad value cleaned`, nS));
  const shared = [
    "logout clears the account language from the device storage",
    "the next user on the same device resolves their own saved preference, not the previous user's",
    "a language chosen on the sign-in screen is device-scoped and never written to an account",
    "a language in a shared link never overwrites the saved preference",
  ].map((v) => c(id(), `shared device: ${v}`, nS));
  return {
    id: "L02", title: "Language-switch transitions per app shell",
    founder: "all 12 ordered language-switch transitions per app shell + same-language no-op, fresh session, unsupported/regional variants, corrupted preference, logout on shared device",
    children: [...T, ...noop, ...fresh, ...variants, ...corrupt, ...shared],
    expansion: `Each child runs in every app shell (${nS}: ${SHELLS.join(", ")}). 12 transitions + 4 no-ops + 4 fresh sessions + 11 variants + 6 corrupted values + 4 shared-device checks = 41 children x ${nS} shells.`,
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER", "DEVICE"], packages: ["W2-*", "W4-QA-2"], firstWave: 2, status: "DEFINED_NOT_RUN",
  };
}

function gate3(): Gate {
  const links: [string, string, number][] = [
    ["patient home", "", nL], ["public search results", "", nL], ["provider profile page", "", nL], ["Business site home", "", nL],
    ["Business sector page (6 sectors)", "each of the 6 sectors", SECTORS.length * nL], ["Business pricing page", "", nL], ["Passport sign-in", "", nL], ["privacy and terms pages", "2 pages", 2 * nL],
  ];
  const D = links.map(([t, , n], i) => c(`L03-${String(i + 1).padStart(2, "0")}`, `direct link to the ${t} opened cold in each language: right language, dir and lang before paint, canonical and hreflang`, n));
  const rest = [
    c("L03-09", "back button returns to the page in the same language after a switch and after navigation", nL),
    c("L03-10", "refresh keeps the URL language and never reverts to the saved preference", nL),
    c("L03-11", "share: the copied link carries the language; a viewer with another saved language sees the link's language without it being saved", nT),
    c("L03-12", "login-return: returning from Passport lands on the language-prefixed URL even when the account preference differs", nT),
    c("L03-13", "cache isolation, CDN: one object per language, never the Arabic page served for /fr/", nL),
    c("L03-14", "cache isolation, service worker and browser cache: a language switch never serves another language's cached shell", nL),
    c("L03-15", "cache isolation, stale entry after a switch: the next load fetches the new language", nL),
    c("L03-16", "root lang and dir attributes are in the first HTML response, before paint, no flash of the wrong direction", nL),
    c("L03-17", "client-side navigation keeps lang and dir correct on every route", nL),
    c("L03-18", "no-JavaScript and crawler view carries lang, dir, canonical and hreflang for four languages plus x-default", nL),
  ];
  return {
    id: "L03", title: "Direct links in all languages",
    founder: "direct links in all languages incl public search, Business sector and pricing, back/refresh/share/login-return, cache isolation, root lang before paint",
    children: [...D, ...rest],
    expansion: "Link children run once per language (the sector child once per sector and language, the legal child for two pages); share and login-return run once per ordered transition (12).",
    basis: "exact", automation: ["LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-MP-WEB", "W2-MP-ROUTES", "W2-AC-SITE", "W4-QA-4"], firstWave: 2, status: "DEFINED_NOT_RUN",
    notes: "/es/ is always the language segment, never the country Spain (BASELINE_INVENTORY.md section 3, hazard 3).",
  };
}

function gate4(): Gate {
  return {
    id: "L04", title: "Patient journey with mixed languages",
    founder: "patient signup/recovery, synthetic booking to reception, slot collision, reschedule, cancel, refund, French patient with Spanish staff and Arabic receipt recipient",
    children: [
      c("L04-01", "patient signup in the patient's language, verification code and consent screens", nL),
      c("L04-02", "account recovery in the patient's language", nL),
      c("L04-03", "synthetic booking created from the public search result", nL),
      c("L04-04", "reception sees the booking in the staff member's language, patient and staff languages crossed", nL * nL),
      c("L04-05", "slot collision: the second patient gets the collision message in their own language and no double booking", nL),
      c("L04-06", "reschedule keeps one booking, releases the old slot", nL),
      c("L04-07", "cancel releases the slot and tells the patient and the staff in their languages", nL),
      c("L04-08", "refund after cancel: identical minor-unit amount in every language", nL),
      c("L04-09", "French patient, Spanish staff, Arabic receipt recipient: three views, each in its own language, one booking, one amount", 3),
      c("L04-10", "every notification of the journey is rendered in the recipient's language", 4 * nL),
      c("L04-11", "synthetic data only: no real person, number or payment appears in any fixture", 1),
    ],
    expansion: "Journey steps run once per patient language; the reception check runs for every patient x staff language pair (16); the mixed scenario is one scenario with three views; notifications are 4 events x 4 languages.",
    basis: "exact", automation: ["LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-MP-WEB", "W2-CL-WEB", "W5-REL-1"], firstWave: 5, status: "DEFINED_NOT_RUN",
    notes: "Clinic stays HOSTED UNVERIFIED until the founder provides an isolated Clinic TEST or authorises a Pilot deploy (PLAN.md section 8). Reception checks run on Pharmacy, Lab, Radiology and Dental TEST hosts meanwhile.",
  };
}

function gate5(): Gate {
  const base = ["market (Egypt, EGP only, no other market appears)", "term (monthly or annual)", "branch count", "quote", "trial", "tax", "expiry", "checkout", "renewal", "unpublished offers preserved (not shown, not deleted, not reordered)"];
  const kids = base.map((t, i) => c(`L05-${String(i + 1).padStart(2, "0")}`, `${t}, checked on each of the ${PRICE_COMBINATIONS.length} combinations`, PRICE_COMBINATIONS.length));
  kids.push(c("L05-11", "price fixtures 699, 6,990 and 29,990 EGP with decimals show the same minor units in every language", 3 * nL));
  kids.push(c("L05-12", "a language switch on the pricing page keeps sector, term, branch count and quote", nT));
  return {
    id: "L05", title: "Business pricing: 48 combinations",
    founder: "6 sectors x 2 terms x 4 languages = 48 price combinations (market, term, branch count, quote, trial, tax, expiry, checkout, renewal; unpublished offers preserved)",
    children: kids,
    expansion: `${SECTORS.length} sectors (${SECTORS.join(", ")}) x ${TERMS.length} terms (${TERMS.join(", ")}) x ${nL} languages = ${PRICE_COMBINATIONS.length} combinations; ten child checks run on each; the fixture child runs 3 prices x 4 languages; the switch child runs once per ordered transition.`,
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-AC-SITE", "W4-QA-5"], firstWave: 2, status: "DEFINED_NOT_RUN",
    notes: "Existing guard: apps/kiorly-site/test/price01.test.ts (billing period survives a sector switch). No price is invented or changed; the platform price source stays the only source.",
  };
}

function gate6(): Gate {
  const steps = ["onboarding form", "resume after leaving (also in another language)", "document upload and requirements list", "staff invitation", "correction request", "rejection reason", "appeal", "trial start", "first task"];
  const kids = steps.map((s, i) => c(`L06-${String(i + 1).padStart(2, "0")}`, `provider activation step in each language: ${s}`, nL));
  kids.push(c("L06-10", "reviewer language differs from applicant language: the rejection or correction reason is shown in the applicant's language, the reviewer's note is kept as written", nT));
  kids.push(c("L06-11", "invitation recipient language differs from the inviter's: the invitation arrives in the recipient's language", nT));
  return {
    id: "L06", title: "Provider activation per language",
    founder: "provider activation per language (onboarding, resume, documents, invitation, correction, rejection reason, appeal, trial, first task)",
    children: kids, expansion: "Nine steps x 4 languages; the two cross-language checks run once per ordered transition (12).",
    basis: "exact", automation: ["LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-AC-PASSPORT", "W2-CL-WEB", "W5-REL-1"], firstWave: 5, status: "DEFINED_NOT_RUN",
  };
}

function gate7(): Gate {
  const V = VERTICALS.length;
  return {
    id: "L07", title: "One operational day per vertical per language",
    founder: "one operational day per vertical per language with downstream views in another language",
    children: [
      c("L07-01", "an operational day (open, patient arrives, service, documents, money, close) in each language", V * nL),
      c("L07-02", "downstream view: the next role sees the same record in another language (producer and consumer languages differ)", V * nT),
      c("L07-03", "day-close totals equal in minor units in every language", V * nL),
      c("L07-04", "printed and exported outputs of the day exist in each language", V * nL),
      c("L07-05", "audit trail entries are language-neutral codes, not translated text", V),
      c("L07-06", "notifications of the day are rendered in the recipient's language", V * nL),
    ],
    expansion: `${V} verticals (${VERTICALS.join(", ")}) x 4 languages; downstream views use the 12 ordered transitions.`,
    basis: "exact", automation: ["LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-CL-WEB", "W2-PH-WEB", "W2-LB-WEB", "W2-RD-WEB", "W2-DN-WEB", "W5-REL-1"], firstWave: 5, status: "DEFINED_NOT_RUN",
    notes: "Clinic and Nurse verticals stay HOSTED UNVERIFIED (PLAN.md section 8).",
  };
}

function gate8(): Gate {
  const flow = ["top-up (add funds)", "balance display", "overpayment", "pending terminal payment", "re-entry (return to the page or reload)", "duplicate event (same payment event delivered twice)", "refund", "printed and shared invoice", "statement", "day close"];
  const kids = flow.map((s, i) => c(`L08-${String(i + 1).padStart(2, "0")}`, `${s}, in each language, identical minor-unit amounts`, nL));
  kids.push(c("L08-11", "language switch at each of 6 states (top-up form, pending terminal, overpayment prompt, refund confirmation, duplicate-event screen, statement): no duplicate side effect, no second charge, same idempotency key", 6 * nT));
  return {
    id: "L08", title: "Money flows and language switching",
    founder: "top-up, balance, overpayment, pending terminal, re-entry, duplicate event, refund, printed/shared invoice, statement, day close, no duplicate side effects on switch",
    children: kids, expansion: "Ten flow checks x 4 languages; the switch check runs at 6 states x 12 ordered transitions. All amounts come from the money fixtures (MONEY_FIXTURES).",
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-CL-WEB", "W2-PH-WEB", "W2-MP-WEB", "W4-QA-5"], firstWave: 2, status: "DEFINED_NOT_RUN",
    notes: "No real payment, no real money. Provider calls stay mock.",
  };
}

function gate9(): Gate {
  const consoles = 3;
  const inv = ["permissions", "market", "workplace", "approvals queue", "filters", "scope"];
  const kids = inv.map((s, i) => c(`L09-${String(i + 1).padStart(2, "0")}`, `switching language leaves ${s} unchanged`, consoles * nT));
  kids.push(c("L09-07", "audit records of a switch hold language-neutral codes and make no permission decision", consoles * nT));
  return {
    id: "L09", title: "Admin consoles keep their state across a language switch",
    founder: "global/marketplace/business admin switching without changing permissions/market/workplace/approvals/filters/scope",
    children: kids, expansion: "3 consoles (global, marketplace, business admin) x 12 ordered transitions per child.",
    basis: "exact", automation: ["LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-MP-OPS", "W2-AC-SITE"], firstWave: 2, status: "DEFINED_NOT_RUN",
  };
}

function gate10(): Gate {
  const a = ["selection of a region or structure", "navigation (zoom, rotate, isolate, hide)", "timeline", "stale measurements flagged as stale", "no-GPU fallback list holds the same information", "identity banner (patient name in its own script, bidi-isolated)", "source notes and the 'not clinically reviewed' notice", "no accidental mirroring of the model when the interface is Arabic"];
  const kids = a.map((s, i) => c(`L10-${String(i + 1).padStart(2, "0")}`, `${s}, in each language`, nL));
  kids.push(c("L10-09", "laterality invariant: every anatomy concept keeps its left, right, midline or bilateral value and its rendered side in all four languages", TWIN_CONCEPTS * nL));
  return {
    id: "L10", title: "Digital Twin",
    founder: "Digital Twin selection, navigation, timeline, stale measurements, no-GPU fallback, identity, source notes, no accidental mirroring",
    children: kids, expansion: `Eight UI checks x 4 languages; the laterality check runs on all ${TWIN_CONCEPTS} anatomy concepts x 4 languages.`,
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER", "NATIVE_REVIEW"], packages: ["W2-TW-1", "W4-QA-6"], firstWave: 2, status: "DEFINED_NOT_RUN",
    notes: "Private repository: delivery to consumers stays the private tarball route. Anatomy names and left/right wording need native clinical sign-off (T3).",
  };
}

function gate11(): Gate {
  const a = ["file upload (picker and drag and drop)", "field mapping", "preview", "error download (codes stable, headers localized)", "retry", "reconciliation", "cleanup", "desktop agent and installer UI copy"];
  const kids = a.map((s, i) => c(`L11-${String(i + 1).padStart(2, "0")}`, `${s}, in each UI language`, nL));
  kids.splice(3, 0, c("L11-X", "mixed-language validation: datasets mixing ar, en, fr and es values and diacritics (6 pairs + 1 all-four dataset) validate and map correctly in each UI language", 7 * nL));
  const renum = kids.map((k, i) => ({ ...k, id: `L11-${String(i + 1).padStart(2, "0")}` }));
  return {
    id: "L11", title: "Migration Hub",
    founder: "Migration Hub upload, mapping, preview, mixed-language validation, error download, retry, reconciliation, cleanup, desktop UI",
    children: renum, expansion: "Eight flow checks x 4 UI languages; the mixed-language check runs 7 datasets x 4 UI languages.",
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER"], packages: ["W2-MH-1", "W4-QA-3"], firstWave: 2, status: "DEFINED_NOT_RUN",
  };
}

function gate12(): Gate {
  const otpCodes = 14;
  return {
    id: "L12", title: "Account, Keycloak, sessions and redirects",
    founder: "account, Keycloak, session expiry, invited users, notification deep links, language-specific errors, no unsafe redirect",
    children: [
      c("L12-01", "account profile language is the saved authenticated preference and changes only on an explicit choice", nL),
      c("L12-02", "Keycloak login and recovery screens in each supported language (isolated TEST realm)", nL),
      c("L12-03", "Keycloak ui_locales / kc_locale honoured when supported, ignored when not", nL),
      c("L12-04", "session expiry mid-use returns to sign-in and back in the same language", nL),
      c("L12-05", "invited user lands in the inviter-selected language and may change it", nL),
      c("L12-06", "notification deep link opens in the notification's language without saving it", nL),
      c("L12-07", `language-specific errors: all ${otpCodes} OTP error codes have a message in each language`, otpCodes * nL),
      c("L12-08", "no unsafe redirect: absolute URL, protocol-relative, backslash, javascript:, encoded variants, user-info and locale-segment injection in the language or returnTo parameter are refused", 7 * nL),
    ],
    expansion: "Most checks run once per language; the error check runs 14 codes x 4 languages; the redirect check runs 7 attack shapes x 4 languages.",
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-AC-PASSPORT", "W2-AC-KC"], firstWave: 2, status: "DEFINED_NOT_RUN",
    notes: "Keycloak runs on TEST only and cutover stays OFF. Test credentials come from the repository's own seed files, never typed into chat or docs.",
  };
}

function gate13(): Gate {
  const chans = 4;
  return {
    id: "L13", title: "Transactional templates in four languages",
    founder: "every transactional template in four languages incl recipient overrides, offline retries, expired links, no sensitive preview, stable archived output",
    children: [
      c("L13-01", "every template renders in each language with its placeholders filled", TEMPLATE_COUNT * nL),
      c("L13-02", "recipient override: the message uses the recipient's language even when the sender context differs (e-mail, SMS, WhatsApp, push)", chans * nT),
      c("L13-03", "offline retry: a message queued offline is sent once, in the recipient's language, not the device's current one", chans * nL),
      c("L13-04", "expired link: the expired page is in the link's language and offers a fresh link", nL),
      c("L13-05", "no sensitive preview: push, SMS, WhatsApp and e-mail subject carry no clinical detail or amount in any language", chans * nL),
      c("L13-06", "stable archived output: an archived invoice, receipt or report renders byte-identical after a later template or language change", 3 * nL),
      c("L13-07", "names in another script inside a sentence are bidi-isolated in every direction pair", nT),
    ],
    expansion: `Template count ${TEMPLATE_COUNT} (57 notification templates + 42 comms rows, an inventory estimate to be recounted in Wave 3) x 4 languages; four channels; three archived document types.`,
    basis: "inventory-estimate", automation: ["FIXTURE_TESTED"], packages: ["W2-MP-CONTENT", "W1-ENG-1", "W2-PH-API", "W4-REV-1"], firstWave: 3, status: "DEFINED_NOT_RUN",
    notes: "Nothing is sent. Outbound templates need human review (T2) before any use; billing, result and consent messages need T3.",
  };
}

function gate14(): Gate {
  const combos = MOBILE_APPS.length * PLATFORMS.length * nL;
  const a = ["first launch with each language chosen or resolved", "upgrade from a build that knew only ar and en: saved preference kept", "restart: language survives kill and relaunch", "device language is fr, es, ar, en or unsupported", "offline start: bundled strings present, no blank screen", "font scaling at the largest system size: critical buttons and amounts not clipped", "VoiceOver and TalkBack announce labels in the app language with correct direction", "push and deep-link recovery: a push tapped on a killed app opens the right screen in the notification's language"];
  return {
    id: "L14", title: "Patient and staff mobile apps",
    founder: "patient and staff iOS/Android all four languages, first launch, upgrade, restart, device language, offline start, font scaling, VoiceOver/TalkBack, push/deep-link recovery",
    children: a.map((s, i) => c(`L14-${String(i + 1).padStart(2, "0")}`, s, combos)),
    expansion: `2 apps (patient ${MOBILE_APPS[0]}, staff ${MOBILE_APPS[1]}) x 2 platforms x 4 languages = ${combos} combinations per child.`,
    basis: "exact", automation: ["FIXTURE_TESTED", "DEVICE"], packages: ["W2-MP-MOBILE", "W2-BM-1", "W4-QA-3"], firstWave: 2, status: "DEFINED_NOT_RUN",
    notes: "Simulator and emulator runs are LOCAL; real devices and store builds are out of scope (no store release in this programme).",
  };
}

function gate15(): Gate {
  const classes = 5; // home, sign-in, booking, list or invoice table, ops table page
  return {
    id: "L15", title: "Responsive layout, direction and resilience",
    founder: "widths 320,360,390,412,768,1024,1280,1440,1920 RTL/LTR, keyboard, zoom, low bandwidth, network loss, loading/error states, visual diffs, RTL Lab regression, long sign-in product names",
    children: [
      c("L15-01", `layout at the ${WIDTHS.length} widths (${WIDTHS.join(", ")}) in ar (RTL) and en, fr, es (LTR): no overflow, no clipped control`, WIDTHS.length * nL * classes),
      c("L15-02", "keyboard-only use: tab order and focus follow the direction; arrow keys mirror only where meaning does", nL * classes),
      c("L15-03", "browser zoom 200% and 400% reflow without horizontal scroll", 2 * nL * classes),
      c("L15-04", "low bandwidth (slow 3G profile): cold and warm language load, no layout shift, fallback text shown", 2 * nL),
      c("L15-05", "network loss during a language switch: stay in the current language, show a retry, never a half-translated screen", nT),
      c("L15-06", "loading states in each language", nL * classes),
      c("L15-07", "error states in each language", nL * classes),
      c("L15-08", "visual diffs at 360, 768 and 1280 px against reviewed baselines", 3 * nL * classes),
      c("L15-09", "RTL Lab regression: the existing Arabic Lab suite passes unchanged after fr and es are added", 1),
      c("L15-10", "long sign-in product names: all 12 product names fit the sign-in chooser at 320 and 360 px with 30 to 50% expansion", PRODUCT_NAMES.length * nL * 2),
      c("L15-11", "pseudo-expansion at 30% and 50% in every app shell: no clipped or overlapping control", nS * 2),
    ],
    expansion: `Page classes: ${classes} (home, sign-in, booking, list or invoice table, ops table page). Widths 9 x languages 4 x classes 5 = ${WIDTHS.length * nL * classes} layout cases.`,
    basis: "exact", automation: ["LOCAL_BROWSER"], packages: ["W1-DS-1", "W4-QA-2", "W4-QA-3"], firstWave: 4, status: "DEFINED_NOT_RUN",
  };
}

function gate16(): Gate {
  const s = ["unsaved form keeps every value", "OTP entry keeps the typed code, does not re-send, timer continues", "booking hold keeps the held slot and its timer, no second hold", "payment keeps its pending state and exact amount, no second charge", "open modal stays open with focus preserved", "upload in progress continues and is not restarted", "approval shows the exact amount, subject and consent version unchanged in the new language", "no repeated transaction: the idempotency key and the stored minor-unit amount are identical before and after"];
  return {
    id: "L16", title: "Language switch in the middle of a task",
    founder: "locale switched during unsaved form, OTP, booking hold, payment, modal, upload, approval with exact amount/subject/consent version and no repeat transaction",
    children: s.map((t, i) => c(`L16-${String(i + 1).padStart(2, "0")}`, t, nT)),
    expansion: "8 situations x 12 ordered transitions.",
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER", "HOSTED_TEST"], packages: ["W2-*", "W4-QA-5"], firstWave: 2, status: "DEFINED_NOT_RUN",
  };
}

function gate17(): Gate {
  const E = ENVIRONMENTS.length, P = PLURAL_PROBES.length;
  return {
    id: "L17", title: "Search, sort, plurals, dates, currency and Unicode across environments",
    founder: "search/sort/plurals/dates/currency/timezone/accent/Unicode across browser, server, mobile, export, print (plural check 0,1,2,3,11,100, fractions, 1,000,000 for ar/en/fr/es)",
    children: [
      c("L17-01", "search: accent-insensitive where the language allows it (é and e), n-tilde kept distinct in Spanish, Arabic letter variants and diacritics normalized", 3 * nL),
      c("L17-02", "sort: collation per language (Spanish n-tilde after n, French accents, Arabic alphabet)", 4 * nL),
      c("L17-03", `plurals: probe values ${PLURAL_PROBES.join(", ")} give the right CLDR form in ar, en, fr and es`, E * P * nL),
      c("L17-04", "dates: Gregorian calendar, Africa/Cairo, ordinary day and a daylight-saving boundary", E * nL * 2),
      c("L17-05", `currency: EGP shown from minor units, ${MONEY_FIXTURES.length} money fixtures round-trip to the same integer`, E * nL * MONEY_FIXTURES.length),
      c("L17-06", "timezone: an appointment shows its Cairo time in every language and every environment", E * nL),
      c("L17-07", "accents and Unicode: NFC and NFD input, diacritics and Arabic shaping survive storage, export and print", E * nL),
      c("L17-08", "numerals: Western digits by default, Arabic-Indic digits as a user setting, both parse back to the same value", E * nL),
    ],
    expansion: `Environments: ${ENVIRONMENTS.join(", ")}. Plural probes: ${P} values (0, 1, 2, 3, 11, 100, three fractions, 1,000,000) x 4 languages x ${E} environments = ${E * P * nL}. Search runs in browser, server and mobile; sort in four environments.`,
    basis: "exact", automation: ["FIXTURE_TESTED", "LOCAL_BROWSER"], packages: ["W1-CON-2", "W4-QA-1", "W4-QA-5"], firstWave: 2, status: "DEFINED_NOT_RUN",
  };
}

function gate18(): Gate {
  const T = TEST_SHELLS.length;
  return {
    id: "L18", title: "Delivery: CDN, caches, old builds, flags and rollback",
    founder: "fresh+warm CDN, offline worker cache, older app builds, missing optional bundle, stale tab, staged flag changes, rollback, re-run critical journeys against deployed digests",
    children: [
      c("L18-01", "fresh CDN (cold edge): each language loads from the origin", nL * T),
      c("L18-02", "warm CDN: each language served from the edge without cross-language leakage", nL * T),
      c("L18-03", "offline worker cache: an offline reload shows the last language", nL * T),
      c("L18-04", "older app builds (before the four-language contract) keep working: the producer maps fr and es to ar or en and never sends them a bundle they cannot read", MOBILE_APPS.length * PLATFORMS.length),
      c("L18-05", "missing optional bundle: a 404 on the fr or es bundle falls back along the chain with a notice, no crash", 2 * T),
      c("L18-06", "stale tab: a tab opened before a deploy switches language after the deploy without a chunk error", T),
      c("L18-07", "staged flag changes: platform.i18n_fr and platform.i18n_es off and on at global, market and organisation scope", 2 * 2 * 3),
      c("L18-08", "rollback: flag off and previous digest redeployed; a saved fr or es preference degrades to the resolved default without an error", 2 * T),
      c("L18-09", "critical journeys L03, L04, L05, L08 and L12 re-run against the deployed digests in four languages, digest recorded in the evidence", 5 * nL),
    ],
    expansion: `TEST-deployed app shells: ${T} (${TEST_SHELLS.join(", ")}). Clinic is excluded unless the founder decides on an isolated Clinic TEST or a Pilot deploy.`,
    basis: "exact", automation: ["HOSTED_TEST"], packages: ["W5-REL-1", "W5-REL-2"], firstWave: 5, status: "DEFINED_NOT_RUN",
    notes: "HOSTED UNVERIFIED until a hosted run exists. Production, Pilot and store are never touched.",
  };
}

export const GATES: readonly Gate[] = [gate1(), gate2(), gate3(), gate4(), gate5(), gate6(), gate7(), gate8(), gate9(), gate10(), gate11(), gate12(), gate13(), gate14(), gate15(), gate16(), gate17(), gate18()];

export const totalsOf = (gates: readonly Gate[] = GATES) => ({
  gates: gates.length,
  children: gates.reduce((a, g) => a + g.children.length, 0),
  cases: gates.reduce((a, g) => a + g.children.reduce((b, k) => b + k.cases, 0), 0),
});

export const casesOf = (g: Gate): number => g.children.reduce((a, k) => a + k.cases, 0);

// ---------------------------------------------------------------------------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------------------------------------------------------------------------

const num = (n: number): string => n.toLocaleString("en-US");

export function catalogueJson() {
  return {
    schema: "kiorly.i18n.acceptance-catalogue/1",
    programme: "KIORLY_I18N_FR_ES",
    recordedAt: "2026-12-16",
    status: "DEFINED_NOT_RUN",
    totals: totalsOf(),
    dimensions: {
      languages: LANGUAGES, transitions: TRANSITIONS, sectors: SECTORS, terms: TERMS, priceCombinations: PRICE_COMBINATIONS.length, widths: WIDTHS, appShells: SHELLS, testDeployedShells: TEST_SHELLS,
      verticals: VERTICALS, mobileApps: MOBILE_APPS, platforms: PLATFORMS, pluralProbes: PLURAL_PROBES, environments: ENVIRONMENTS, productNames: PRODUCT_NAMES, twinConcepts: TWIN_CONCEPTS, templateCount: TEMPLATE_COUNT,
    },
    moneyFixtures: MONEY_FIXTURES,
    gates: GATES.map((g) => ({ ...g, childCount: g.children.length, caseCount: casesOf(g) })),
  };
}

export function renderAcceptanceMarkdown(): string {
  const t = totalsOf();
  const L: string[] = [];
  L.push("# KIORLY_I18N_FR_ES: executable acceptance catalogue L01 to L18", "");
  L.push("Generated by `platform/i18n/cli.ts acceptance --write` from `platform/i18n/acceptance.ts`. Do not edit by hand: `platform/test/i18n-acceptance-catalogue.test.ts` fails when this file or `acceptance-catalogue.json` differs from the module. The gates are the founder gates of 16 Dec 2026, one per area, each broken into numbered CHILDREN (the distinct checks) and CASES (the concrete executions a child expands to when its dimensions are multiplied out).", "");
  L.push(`**Totals: ${t.gates} gates, ${t.children} children, ${num(t.cases)} cases.** Status of every child: DEFINED_NOT_RUN. Nothing in this catalogue has been executed; running it is the work of Waves 2 to 5. Evidence labels follow the programme: FIXTURE_TESTED, LOCAL_VERIFIED, HOSTED UNVERIFIED (until a hosted TEST run exists), NEEDS_FOUNDER.`, "");
  L.push("| Gate | Title | Children | Cases | Evidence reachable | First wave | Packages |", "|---|---|---:|---:|---|---:|---|");
  for (const g of GATES) L.push(`| ${g.id} | ${g.title} | ${g.children.length} | ${num(casesOf(g))} | ${g.automation.join(", ")} | ${g.firstWave} | ${g.packages.join(", ")} |`);
  L.push("", "## Shared dimensions and fixtures", "");
  L.push(`- **Languages (4):** ${LANGUAGES.join(", ")}; autonyms العربية, English, Français, Español; Arabic is right to left and the default, the others left to right.`);
  L.push(`- **Ordered transitions (12):** ${TRANSITIONS.join(", ")}.`);
  L.push(`- **App shells (${nS}):** ${SHELLS.join(", ")}. TEST-deployed (${TEST_SHELLS.length}): ${TEST_SHELLS.join(", ")}.`);
  L.push(`- **Price combinations (${PRICE_COMBINATIONS.length}):** ${SECTORS.length} sectors (${SECTORS.join(", ")}) x ${TERMS.length} terms (${TERMS.join(", ")}) x ${nL} languages.`);
  L.push(`- **Widths (${WIDTHS.length}):** ${WIDTHS.join(", ")} px, in right-to-left and left-to-right.`);
  L.push(`- **Plural probes (${PLURAL_PROBES.length}):** ${PLURAL_PROBES.join(", ")} for ar, en, fr and es.`);
  L.push(`- **Verticals (${VERTICALS.length}):** ${VERTICALS.join(", ")}. **Mobile apps:** ${MOBILE_APPS.join(", ")} on ${PLATFORMS.join(" and ")}.`);
  L.push("", "### Money fixtures (EGP, minor units, exponent 2)", "", "Every amount below is an integer of minor units and must be identical before and after any language switch, in every environment (browser, server, mobile, export, print). Display varies by language; the stored value never does. `price_699`, `price_6990` and `price_29990` are the founder fixtures 699, 6,990 and 29,990 EGP; the rest cover decimals, negatives, partial refunds, zero, discounts and annual savings.", "");
  L.push("| Fixture | Minor units | Meaning |", "|---|---:|---|");
  for (const m of MONEY_FIXTURES) L.push(`| ${m.id} | ${num(m.minor)} | ${m.note} |`);
  for (const g of GATES) {
    L.push("", `## ${g.id}: ${g.title}`, "", `**Founder gate:** ${g.founder}`, "");
    L.push(`**Children: ${g.children.length}. Cases: ${num(casesOf(g))}** (${g.basis === "exact" ? "dimensions exact" : "rests on an inventory estimate"}). ${g.expansion}`, "");
    L.push("| Child | Check | Cases |", "|---|---|---:|");
    for (const k of g.children) L.push(`| ${k.id} | ${k.text} | ${num(k.cases)} |`);
    L.push("", `Evidence reachable: ${g.automation.join(", ")}. First wave: ${g.firstWave}. Packages: ${g.packages.join(", ")}.${g.notes ? ` ${g.notes}` : ""}`);
  }
  L.push("", "## Rules that apply to every gate", "",
    "- Synthetic data only. No real person, patient, number, credential or payment in a fixture. Providers stay mock; nothing is sent.",
    "- A gate passes only with evidence of its own level: a unit test does not prove a hosted behaviour. Hosted evidence comes only from the isolated AWS TEST environment; Clinic and Nurse stay HOSTED UNVERIFIED until the founder decides on an isolated Clinic TEST (PLAN.md section 8).",
    "- French and Spanish drafts are MACHINE_DRAFT. A gate never counts a draft as human-reviewed; T2 and T3 review is separate evidence (PLAN.md section 5).",
    "- Critical copy (clinical, consent, financial, legal) is served from the approved source until native-approved, and the gates check that fallback (L01 and L18).",
    "- A case that cannot run is reported as NOT RUN with its reason, never as passed.", "");
  return L.join("\n");
}
