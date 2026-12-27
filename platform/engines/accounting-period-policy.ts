// Accounting policy (tenant configuration, never statutory) and the country policy registry (design section 12). EVERY country parameter starts EMPTY and UNVALIDATED: the engine
// never invents a legal or statutory value, never labels a report "statutory" and never applies a country rule until a qualified local accountant entered the value AND an evidence
// reference. Generic rules (immutability, maker-checker, audit) apply everywhere and make no statutory claim. Operations that need an unvalidated parameter stay INACTIVE.
import { compareDates, isIsoDate } from "./day-math.ts";
import { isNonEmpty } from "./accounting-period-types.ts";
import { defaultAdjustmentPolicy, type AdjustmentPolicy } from "./accounting-period-guard.ts";
import { emptyReopenPolicy, type ReopenPolicy } from "./accounting-period-reopen.ts";
import type { ReadinessCheckId } from "./accounting-period-readiness.ts";

export interface AccountingPolicy {
  version: number;
  materialityMinorByCurrency: Record<string, number>; // EMPTY means every discrepancy is material (fail closed)
  exceptableChecks: ReadinessCheckId[]; // which blockers an approver may accept; EMPTY means none
  blockingWarnChecks: ReadinessCheckId[]; // WARN checks the tenant chooses to make blocking
  reopen: ReopenPolicy; adjustment: AdjustmentPolicy;
  autoSoftClose: boolean; // off by default
}
/** The empty policy: nothing configured, everything fails closed. Configuration values are tenant choices, not legal values. */
export const emptyAccountingPolicy = (): AccountingPolicy => ({ version: 1, materialityMinorByCurrency: {}, exceptableChecks: [], blockingWarnChecks: [], reopen: emptyReopenPolicy(), adjustment: defaultAdjustmentPolicy(), autoSoftClose: false });

export const COUNTRY_PARAMETERS = [
  "FISCAL_YEAR_START_OPTIONS", "MANDATORY_CLOSE_DEADLINE", "RETENTION_PERIOD", "REOPEN_RESTRICTION_AFTER_FILING", "REQUIRED_AUDIT_TRAIL_CONTENT",
  "STATUTORY_ADJUSTMENT_TYPES", "ROUNDING_RULE", "SOLO_ATTESTATION_ACCEPTABLE", "QUARTER_REQUIRED",
] as const;
export type CountryParameterId = (typeof COUNTRY_PARAMETERS)[number];
export interface CountryParameter { value: unknown | null; status: "UNVALIDATED" | "VALIDATED"; validatedBy: string | null; evidenceRef: string | null; validFrom: string | null }
export interface CountryAccountingPolicy { countryCode: string; parameters: Record<CountryParameterId, CountryParameter> }

const emptyParam = (): CountryParameter => ({ value: null, status: "UNVALIDATED", validatedBy: null, evidenceRef: null, validFrom: null });
/** Every parameter empty and UNVALIDATED. This is the only constructor the engine offers: there is no built-in value for any country. */
export const emptyCountryPolicy = (countryCode: string): CountryAccountingPolicy =>
  ({ countryCode, parameters: Object.fromEntries(COUNTRY_PARAMETERS.map((p) => [p, emptyParam()])) as Record<CountryParameterId, CountryParameter> });

export type CountryEntryCode = "UNKNOWN_PARAMETER" | "VALUE_REQUIRED" | "EVIDENCE_REFERENCE_REQUIRED" | "VALIDATOR_REQUIRED" | "VALID_FROM_REQUIRED";
/** A parameter entry may be stored as VALIDATED only with a value, the validating accountant and an evidence reference (A-17). Entering one without evidence is refused. */
export function validateCountryEntry(parameter: string, e: CountryParameter): { ok: true } | { ok: false; code: CountryEntryCode } {
  if (!(COUNTRY_PARAMETERS as readonly string[]).includes(parameter)) return { ok: false, code: "UNKNOWN_PARAMETER" };
  if (e.status === "UNVALIDATED") return { ok: true };
  if (e.value === null || e.value === undefined) return { ok: false, code: "VALUE_REQUIRED" };
  if (!isNonEmpty(e.validatedBy)) return { ok: false, code: "VALIDATOR_REQUIRED" };
  if (!isNonEmpty(e.evidenceRef)) return { ok: false, code: "EVIDENCE_REFERENCE_REQUIRED" };
  if (!isNonEmpty(e.validFrom) || !isIsoDate(e.validFrom)) return { ok: false, code: "VALID_FROM_REQUIRED" };
  return { ok: true };
}
/** A rule is ACTIVE only when its parameter passes validateCountryEntry as VALIDATED and its validFrom has begun. Anything else is INACTIVE. */
export function isCountryRuleActive(p: CountryAccountingPolicy | null | undefined, parameter: CountryParameterId, todayLocal: string): boolean {
  const e = p?.parameters?.[parameter]; if (!e || e.status !== "VALIDATED") return false;
  return validateCountryEntry(parameter, e).ok && isIsoDate(todayLocal) && compareDates(e.validFrom as string, todayLocal) <= 0;
}
/** A report may carry the STATUTORY label only if every country parameter it relied on is active; otherwise NON_STATUTORY. A report that relied on none is NON_STATUTORY. */
export function reportLabel(p: CountryAccountingPolicy | null | undefined, usedParameters: readonly CountryParameterId[], todayLocal: string): "STATUTORY" | "NON_STATUTORY" {
  return usedParameters.length > 0 && usedParameters.every((u) => isCountryRuleActive(p, u, todayLocal)) ? "STATUTORY" : "NON_STATUTORY";
}
