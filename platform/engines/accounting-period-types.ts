// Accounting Period Engine (D-FIN-PERIOD-CLOSE-1), shared vocabulary. Pure: no I/O, no clock (callers pass instants), money is integer minor units only.
// Design: Clinic _docs/architecture-hardening/ACCOUNTING_PERIOD_ENGINE_DESIGN.md (sections 3 to 8). Provider accounting records only: not Kiorly corporate accounting and not regulated payment balances.
export type LocalDate = string; // YYYY-MM-DD in the ledger's fiscal-calendar time zone

export const PERIOD_KINDS = ["DAILY_OPERATIONAL", "MONTH", "QUARTER", "FISCAL_YEAR", "CUSTOM"] as const;
export type PeriodKind = (typeof PERIOD_KINDS)[number];

export const PERIOD_STATES = ["OPEN", "SOFT_CLOSED", "UNDER_REVIEW", "HARD_CLOSED", "REOPEN_REQUESTED", "REOPENED", "RECLOSED"] as const;
export type PeriodState = (typeof PERIOD_STATES)[number];
/** The "locked" class: nothing posts into these states. */
export const LOCKED_STATES = ["HARD_CLOSED", "RECLOSED"] as const;
export type LockedState = (typeof LOCKED_STATES)[number];
export const isLockedState = (s: PeriodState): s is LockedState => s === "HARD_CLOSED" || s === "RECLOSED";

export const PERIOD_ROLES = ["OWNER", "FINANCE_MANAGER", "ACCOUNTANT", "ACCOUNTANT_OF_RECORD", "BRANCH_MANAGER", "CASHIER", "SUPPORT", "SYSTEM"] as const;
export type PeriodRole = (typeof PERIOD_ROLES)[number];
export type Capability = "VIEW" | "PREPARE" | "APPROVE";
/** Design section 8. SUPPORT (Kiorly staff) and CASHIER hold no accounting capability; SYSTEM is handled explicitly per transition, never by capability. */
export const CAPABILITY_ROLES: Readonly<Record<Capability, readonly PeriodRole[]>> = {
  VIEW: ["OWNER", "FINANCE_MANAGER", "ACCOUNTANT", "ACCOUNTANT_OF_RECORD", "BRANCH_MANAGER"],
  PREPARE: ["ACCOUNTANT", "FINANCE_MANAGER"],
  APPROVE: ["FINANCE_MANAGER", "OWNER", "ACCOUNTANT_OF_RECORD"],
};
export const hasCapability = (role: PeriodRole, cap: Capability): boolean => CAPABILITY_ROLES[cap].includes(role);
/** Roles that may post into a SOFT_CLOSED period (labelled POST_SOFT_CLOSE). */
export const isFinanceRole = (role: PeriodRole): boolean => hasCapability(role, "PREPARE") || hasCapability(role, "APPROVE");

export interface Actor { id: string; role: PeriodRole }
export const isNonEmpty = (s: unknown): s is string => typeof s === "string" && s.trim().length > 0;
/** Money is an integer count of minor units (never a float). */
export const isMinor = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n);
export const isCurrency = (c: unknown): c is string => typeof c === "string" && /^[A-Z]{3}$/.test(c);

export type Refusal<C extends string = string> = { ok: false; code: C };
