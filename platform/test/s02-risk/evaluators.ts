// Pure signal evaluators for the ten S02 risks. Binding rules (register section 3.3):
//  - a missing source (null/undefined/empty) is NO_MEASUREMENT with value null, never numeric 0 and never OK;
//  - a sample below the declared minimum is INSUFFICIENT_DATA with value null (a 0 of 0 is not a rate);
//  - OK is only returned for a measured signal inside its threshold.
import type { RiskId } from "./catalogue.ts";

export type SignalState = "OK" | "BREACHED" | "INSUFFICIENT_DATA" | "NO_MEASUREMENT";

export interface Evaluation {
  risk: RiskId;
  state: SignalState;
  /** Measured value, or null when there is no measurement. Never a fabricated 0. */
  value: number | null;
  reason: string;
}

const none = (risk: RiskId, reason = "no source"): Evaluation => ({ risk, state: "NO_MEASUREMENT", value: null, reason });
const few = (risk: RiskId, reason: string): Evaluation => ({ risk, state: "INSUFFICIENT_DATA", value: null, reason });
const ok = (risk: RiskId, value: number, reason: string): Evaluation => ({ risk, state: "OK", value, reason });
const bad = (risk: RiskId, value: number | null, reason: string): Evaluation => ({ risk, state: "BREACHED", value, reason });
const isEmpty = (a: unknown): boolean => a == null || (Array.isArray(a) && a.length === 0);

// XR-01
export interface Xr01Source { accounts: { id: string; activatedWithin30d: boolean }[]; nonWedgeFlagsOn: number; wedgeGatePassed: boolean }
export function evalXr01(s: Xr01Source | null | undefined): Evaluation {
  if (s == null) return none("XR-01");
  if (s.nonWedgeFlagsOn > 0 && !s.wedgeGatePassed) return bad("XR-01", null, "non-wedge acquisition flag ON while the wedge gate is not passed");
  if (isEmpty(s.accounts)) return none("XR-01", "no accounts in the cohort");
  if (s.accounts.length < 20) return few("XR-01", "fewer than 20 eligible accounts");
  const rate = s.accounts.filter((a) => a.activatedWithin30d).length / s.accounts.length;
  return rate < 0.8 ? bad("XR-01", rate, "activation_rate below 80%") : ok("XR-01", rate, "activation_rate at or above 80%");
}

// XR-02
export interface Xr02Source { tasks: { task: string; starts: number; abandoned: number }[] }
export function evalXr02(s: Xr02Source | null | undefined): Evaluation {
  if (s == null || isEmpty(s.tasks)) return none("XR-02");
  const sized = s.tasks.filter((t) => t.starts >= 50);
  if (sized.length === 0) return few("XR-02", "no core task has 50 starts in 14 days");
  const rates = sized.map((t) => t.abandoned / t.starts);
  const worst = Math.max(...rates);
  return worst > 0.2 ? bad("XR-02", worst, "a core task abandonment rate is above 20%") : ok("XR-02", worst, "all measured core tasks at or below 20%");
}

// XR-03 (money in minor units, synthetic only)
export interface Xr03Source { feedConnected: boolean; months: { month: string; payingTenants: number; revenueMinor: number; variableCostMinor: number }[] }
export function evalXr03(s: Xr03Source | null | undefined): Evaluation {
  if (s == null || isEmpty(s.months)) return none("XR-03");
  if (!s.feedConnected) return few("XR-03", "revenue feed not connected");
  const last2 = s.months.slice(-2);
  if (last2.length < 2 || last2.some((m) => m.payingTenants < 5)) return few("XR-03", "needs 2 months with >= 5 paying tenants");
  const margins = last2.map((m) => m.revenueMinor - m.variableCostMinor);
  const latest = margins[1] as number;
  return margins.every((m) => m < 0) ? bad("XR-03", latest, "contribution margin negative for 2 consecutive months") : ok("XR-03", latest, "contribution margin not negative for 2 consecutive months");
}

// XR-04
export interface Xr04Source { months: { month: string; supportMinutes: number | null; activeTenants: number }[] }
export function evalXr04(s: Xr04Source | null | undefined): Evaluation {
  if (s == null || isEmpty(s.months)) return none("XR-04");
  const last2 = s.months.slice(-2);
  if (last2.some((m) => m.supportMinutes == null)) return none("XR-04", "support time is not logged");
  if (last2.length < 2 || last2.some((m) => m.activeTenants < 5)) return few("XR-04", "needs 2 months with >= 5 active tenants");
  const perTenant = last2.map((m) => (m.supportMinutes as number) / 60 / m.activeTenants);
  const latest = perTenant[1] as number;
  return perTenant.every((h) => h > 2.0) ? bad("XR-04", latest, "support hours per tenant above 2.0 for 2 months") : ok("XR-04", latest, "support hours per tenant within 2.0");
}

// XR-05
export interface Xr05Source { activatedTenants: number; weeks: { medianActiveDays: number; repeatEventsPerTenant: number }[]; d30Retention: number | null }
export function evalXr05(s: Xr05Source | null | undefined): Evaluation {
  if (s == null || (isEmpty(s.weeks) && s.d30Retention == null)) return none("XR-05");
  if (s.activatedTenants < 10) return few("XR-05", "fewer than 10 activated tenants");
  if (s.d30Retention != null && s.d30Retention < 0.85) return bad("XR-05", s.d30Retention, "Day-30 retention below 85%");
  const w4 = (s.weeks ?? []).slice(-4);
  if (w4.length < 4) return few("XR-05", "needs 4 consecutive weeks");
  const lowDays = w4.every((w) => w.medianActiveDays < 3);
  const lowEvents = w4.every((w) => w.repeatEventsPerTenant < 10);
  const latest = (w4[3] as { repeatEventsPerTenant: number }).repeatEventsPerTenant;
  return lowDays || lowEvents ? bad("XR-05", latest, "active days or repeat events below the floor for 4 weeks") : ok("XR-05", latest, "above the floors");
}

// XR-06
export interface Xr06Source { jobs: { id: string; sourceRecords: number; unresolved: number; unexplainedDiscrepancies: number; phase: "dry-run" | "cutover" }[] }
export function evalXr06(s: Xr06Source | null | undefined): Evaluation {
  if (s == null || isEmpty(s.jobs)) return none("XR-06");
  const cutoverGap = s.jobs.find((j) => j.phase === "cutover" && j.unexplainedDiscrepancies > 0);
  if (cutoverGap) return bad("XR-06", null, "unexplained source-versus-target discrepancy at cutover");
  const sized = s.jobs.filter((j) => j.sourceRecords >= 100);
  if (sized.length === 0) return few("XR-06", "no job has 100 source records");
  const worst = Math.max(...sized.map((j) => j.unresolved / j.sourceRecords));
  return worst > 0.02 ? bad("XR-06", worst, "unresolved exceptions above 2%") : ok("XR-06", worst, "unresolved exceptions within 2%");
}

// XR-07 (first trigger only: the 2x-median-for-14-days trigger is NOT implemented, see the knowledge file)
export interface Xr07Source { products: { name: string; operations: number; failures: number }[] }
export function evalXr07(s: Xr07Source | null | undefined): Evaluation {
  if (s == null || isEmpty(s.products)) return none("XR-07");
  const sized = s.products.filter((p) => p.operations >= 1000);
  if (sized.length === 0) return few("XR-07", "no product has 1,000 core operations in 7 days");
  const worst = Math.max(...sized.map((p) => p.failures / p.operations));
  return worst > 0.005 ? bad("XR-07", worst, "a product error rate is above 0.5%") : ok("XR-07", worst, "all measured products at or below 0.5%");
}

// XR-08 (times are epoch milliseconds; the caller passes the evaluation time so the test clock is fixed)
export interface Xr08Source {
  incidents: { id: string; severity: 1 | 2; detectedAtMs: number; resolvedAtMs: number | null }[];
  confirmedDuplicateCharges: number;
  unexplainedLedgerImbalances: number;
  nowMs: number;
}
const HOUR = 3_600_000;
export function evalXr08(s: Xr08Source | null | undefined): Evaluation {
  if (s == null) return none("XR-08", "no incident channel: absence of reports is not zero harm");
  if (s.confirmedDuplicateCharges > 0) return bad("XR-08", s.confirmedDuplicateCharges, "confirmed duplicate charge");
  if (s.unexplainedLedgerImbalances > 0) return bad("XR-08", s.unexplainedLedgerImbalances, "unexplained ledger imbalance");
  const stale = s.incidents.filter((i) => i.severity === 1 && i.resolvedAtMs == null && s.nowMs - i.detectedAtMs > 24 * HOUR);
  if (stale.length > 0) return bad("XR-08", stale.length, "Sev-1 incident unresolved for more than 24 hours");
  const sev2 = s.incidents.filter((i) => i.severity === 2 && s.nowMs - i.detectedAtMs <= 30 * 24 * HOUR).length;
  if (sev2 >= 3) return bad("XR-08", sev2, "3 or more Sev-2 incidents in 30 days");
  return ok("XR-08", sev2, "no harm trigger met");
}

// XR-09
export interface Xr09Source { quarters: { quarter: string; invitations: number; completed: number }[] }
export function evalXr09(s: Xr09Source | null | undefined): Evaluation {
  if (s == null || isEmpty(s.quarters)) return none("XR-09");
  const last2 = s.quarters.slice(-2);
  if (last2.length < 2 || last2.some((q) => q.invitations < 20)) return few("XR-09", "needs 2 quarters with >= 20 invitations");
  const rates = last2.map((q) => q.completed / q.invitations);
  const latest = rates[1] as number;
  return rates.every((r) => r < 0.3) ? bad("XR-09", latest, "referral completion below 30% for 2 quarters") : ok("XR-09", latest, "referral completion not below 30% for 2 quarters");
}

// XR-10
export interface Xr10Source { changes: { id: string; failed: boolean; safetyPath: boolean; humanApprover: string | null }[]; ownerCoverage: number | null }
export function evalXr10(s: Xr10Source | null | undefined): Evaluation {
  if (s == null || isEmpty(s.changes)) return none("XR-10");
  const unapproved = s.changes.filter((c) => c.safetyPath && c.humanApprover == null);
  if (unapproved.length > 0) return bad("XR-10", unapproved.length, "safety-path change without a named human approver");
  if (s.ownerCoverage != null && s.ownerCoverage < 1) return bad("XR-10", s.ownerCoverage, "named-owner coverage below 100%");
  if (s.changes.length < 20) return few("XR-10", "fewer than 20 agent-authored changes");
  const rate = s.changes.filter((c) => c.failed).length / s.changes.length;
  return rate > 0.1 ? bad("XR-10", rate, "change failure rate above 10%") : ok("XR-10", rate, "change failure rate within 10%");
}

export const EVALUATORS: Readonly<Record<RiskId, (s: never) => Evaluation>> = {
  "XR-01": evalXr01 as (s: never) => Evaluation, "XR-02": evalXr02 as (s: never) => Evaluation, "XR-03": evalXr03 as (s: never) => Evaluation,
  "XR-04": evalXr04 as (s: never) => Evaluation, "XR-05": evalXr05 as (s: never) => Evaluation, "XR-06": evalXr06 as (s: never) => Evaluation,
  "XR-07": evalXr07 as (s: never) => Evaluation, "XR-08": evalXr08 as (s: never) => Evaluation, "XR-09": evalXr09 as (s: never) => Evaluation,
  "XR-10": evalXr10 as (s: never) => Evaluation,
};
