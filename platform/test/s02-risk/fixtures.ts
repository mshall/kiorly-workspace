// Deterministic SYNTHETIC fixtures for the ten drills, with the numbers from the register document (section 5). Identifiers
// are `syn-*`; money is invented minor units, not Kiorly prices, not invoices, not real money. No patient data of any kind.
import type { RiskId } from "./catalogue.ts";

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const pad = (n: number, w = 3): string => String(n).padStart(w, "0");
const HOUR = 3_600_000;

export const NOW_XR08 = Date.parse("2027-01-11T09:00:00Z");

export interface Drill { breach: unknown; recovery: unknown }

export const DRILLS: Readonly<Record<RiskId, Drill>> = {
  "XR-01": {
    // 25 accounts, 9 activated (36%) then 25 with 22 activated (88%)
    breach: { accounts: range(25).map((i) => ({ id: `syn-eg-clinic-${pad(i)}`, activatedWithin30d: i <= 9 })), nonWedgeFlagsOn: 0, wedgeGatePassed: false },
    recovery: { accounts: range(25).map((i) => ({ id: `syn-eg-clinic-${pad(i)}`, activatedWithin30d: i <= 22 })), nonWedgeFlagsOn: 0, wedgeGatePassed: true },
  },
  "XR-02": {
    breach: { tasks: [{ task: "book_existing_patient", starts: 60, abandoned: 18 }] },
    recovery: { tasks: [{ task: "book_existing_patient", starts: 60, abandoned: 8 }] },
  },
  "XR-03": {
    // 12 tenants: revenue 100 EGP and cost 150 EGP each, two months; recovery 250 EGP revenue
    breach: { feedConnected: true, months: ["2027-01", "2027-02"].map((month) => ({ month, payingTenants: 12, revenueMinor: 12 * 10_000, variableCostMinor: 12 * 15_000 })) },
    recovery: { feedConnected: true, months: ["2027-03", "2027-04"].map((month) => ({ month, payingTenants: 12, revenueMinor: 12 * 25_000, variableCostMinor: 12 * 15_000 })) },
  },
  "XR-04": {
    breach: { months: [{ month: "2027-01", supportMinutes: 18 * 60, activeTenants: 6 }, { month: "2027-02", supportMinutes: 15 * 60, activeTenants: 6 }] },
    recovery: { months: [{ month: "2027-03", supportMinutes: 6 * 60, activeTenants: 6 }, { month: "2027-04", supportMinutes: 8 * 60, activeTenants: 6 }] },
  },
  "XR-05": {
    breach: { activatedTenants: 10, d30Retention: 0.9, weeks: range(4).map(() => ({ medianActiveDays: 2, repeatEventsPerTenant: 3 })) },
    recovery: { activatedTenants: 10, d30Retention: 0.9, weeks: range(4).map(() => ({ medianActiveDays: 5, repeatEventsPerTenant: 12 })) },
  },
  "XR-06": {
    breach: { jobs: [{ id: "syn-mig-001", sourceRecords: 1000, unresolved: 45, unexplainedDiscrepancies: 1, phase: "dry-run" }] },
    recovery: { jobs: [{ id: "syn-mig-001", sourceRecords: 1000, unresolved: 15, unexplainedDiscrepancies: 0, phase: "dry-run" }] },
  },
  "XR-07": {
    breach: { products: [{ name: "syn-clinic", operations: 2000, failures: 3 }, { name: "syn-pharmacy", operations: 2000, failures: 24 }, { name: "syn-lab", operations: 2000, failures: 6 }] },
    recovery: { products: [{ name: "syn-clinic", operations: 2000, failures: 3 }, { name: "syn-pharmacy", operations: 2000, failures: 4 }, { name: "syn-lab", operations: 2000, failures: 6 }] },
  },
  "XR-08": {
    // Sev-1 duplicate-charge incident detected 25 hours before evaluation, still open; recovery: resolved, no duplicate
    breach: { incidents: [{ id: "INC-SYN-FIN-001", severity: 1, detectedAtMs: NOW_XR08 - 25 * HOUR, resolvedAtMs: null }], confirmedDuplicateCharges: 0, unexplainedLedgerImbalances: 0, nowMs: NOW_XR08 },
    recovery: { incidents: [{ id: "INC-SYN-FIN-001", severity: 1, detectedAtMs: NOW_XR08 - 25 * HOUR, resolvedAtMs: NOW_XR08 - HOUR }], confirmedDuplicateCharges: 0, unexplainedLedgerImbalances: 0, nowMs: NOW_XR08 },
  },
  "XR-09": {
    breach: { quarters: [{ quarter: "2027-Q1", invitations: 40, completed: 8 }, { quarter: "2027-Q2", invitations: 40, completed: 8 }] },
    recovery: { quarters: [{ quarter: "2027-Q2", invitations: 40, completed: 8 }, { quarter: "2027-Q3", invitations: 40, completed: 16 }] },
  },
  "XR-10": {
    // 40 changes, 6 failed (15%); one safety-path change without a human approver is a second independent trigger
    breach: { changes: range(40).map((i) => ({ id: `syn-chg-${pad(i)}`, failed: i <= 6, safetyPath: i === 40, humanApprover: i === 40 ? null : "syn-reviewer-001" })), ownerCoverage: 1 },
    recovery: { changes: range(40).map((i) => ({ id: `syn-chg-${pad(i)}`, failed: i <= 2, safetyPath: i === 40, humanApprover: "syn-reviewer-001" })), ownerCoverage: 1 },
  },
};
