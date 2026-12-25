// Accounting Period Engine (D-FIN-PERIOD-CLOSE-1), unit U1: the pure rules module. Barrel over the six parts. Adapters (U2, U7, U8, U9) supply storage, locks, clocks and facts; every decision is a call in here.
export * from "./accounting-period-types.ts";
export * from "./accounting-period-calendar.ts";
export * from "./accounting-period-state.ts";
export * from "./accounting-period-guard.ts";
export * from "./accounting-period-readiness.ts";
export * from "./accounting-period-reopen.ts";
export * from "./accounting-period-policy.ts";
export const ACCOUNTING_PERIOD_ENGINE_API = 1;
