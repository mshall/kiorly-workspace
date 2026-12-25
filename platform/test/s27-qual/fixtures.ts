// Synthetic evidence builders for the S27 qualification evaluators. Every value is invented for the tests: these are
// FIXTURES of the evaluation rules, not measurements of any product, and they never become recorded evidence.
import { SCENARIO_ASSERTIONS, EVIDENCE_CLASSES, Q24_LANGUAGES } from "../../qualification/s27/scenarios.mjs";

export const goodState = () => ({
  device: "synthetic mid-range Android profile",
  geography: "Africa/Cairo",
  network: "synthetic 4G profile",
  cache: "cold",
  workload: "synthetic checkout mix",
  dataset: "synthetic tenant set T1..T3",
  concurrency: 20,
  measurementWindow: { start: "2026-01-05T10:00:00Z", end: "2026-01-05T10:30:00Z" },
  sampleSize: 20,
});

export const isolated = () => ({ class: "isolated-candidate" });
export const hostedSmoke = () => ({ class: "aws-test", nonDestructive: true });

export function goodScenarioRun(id: keyof typeof SCENARIO_ASSERTIONS) {
  const assertions = Object.fromEntries(SCENARIO_ASSERTIONS[id].map((a) => [a, true]));
  return {
    runId: `synthetic-${id}`,
    environment: isolated(),
    durationMs: 1000,
    assertions,
    oracle: { independent: true, passed: true },
    cleanup: { done: true },
    proof: { present: true, redacted: true },
    evidence: id === "Q24"
      ? EVIDENCE_CLASSES.map((c) => ({ class: c, languages: [...Q24_LANGUAGES], ref: `synthetic-${c}` }))
      : [],
  };
}

/** 20 samples, `over` of them above `limit`. */
export function samples(limit: number, over: number, n = 20): number[] {
  return Array.from({ length: n }, (_, i) => (i < over ? limit * 2 : limit / 2));
}

export function goodEvidence() {
  const scenarioRuns = Object.fromEntries(Object.keys(SCENARIO_ASSERTIONS).map((id) => [id, goodScenarioRun(id as keyof typeof SCENARIO_ASSERTIONS)]));
  const lp = (extra = {}) => ({
    environment: isolated(), parameters: { virtualUsers: 50, durationSec: 600 }, capacity: { id: "CAP-SYN-1", approvedBy: "role:capacity-owner@test.invalid", maxVirtualUsers: 100 },
    state: goodState(), outcome: { completed: true, recovered: true }, ...extra,
  });
  const inventory = Object.fromEntries(Array.from({ length: 26 }, (_, i) => [`S${String(i + 1).padStart(2, "0")}`, i % 2 === 0 ? [`t${i}a`, `t${i}b`] : []]));
  return {
    candidate: { candidateId: "cand-syn-1", environment: isolated(), dataIsolated: true },
    smokePlan: { environment: hostedSmoke(), checks: [{ id: "health", method: "GET" }, { id: "version", method: "HEAD" }] },
    embedded: { inventory, executed: Object.values(inventory).flat() },
    state: goodState(),
    scenarioRuns,
    budgets: {
      P75_LCP: { source: "field", samples: samples(2500, 0) },
      P75_INP: { source: "field", samples: samples(200, 0) },
      P75_CLS: { source: "field", samples: samples(0.1, 0) },
      P95_READS: { source: "isolated-candidate", samples: samples(300, 0) },
      P95_WRITES: { source: "isolated-candidate", samples: samples(700, 0) },
      CRITICAL_JOURNEY_PASS_RATE: { source: "isolated-candidate", passed: 10, total: 10 },
      TENANT_ISOLATION_FAILURES: { source: "isolated-candidate", failures: 0, testsRun: 12 },
      DUPLICATE_CHARGES: { source: "isolated-candidate", failures: 0, testsRun: 12 },
      CONFIRMED_RECORD_LOSS: { source: "isolated-candidate", failures: 0, testsRun: 6 },
      MOBILE_CRASH_FREE_SESSIONS: { source: "field", crashFreeSessions: 1000, sessions: 1000 },
    },
    loadProfiles: { normal: lp(), peak: lp(), burst: lp(), soak: lp(), recovery: lp() },
    measures: {
      errorRate: { source: "isolated-candidate", errors: 1, requests: 1000 },
      saturation: { source: "isolated-candidate", resource: "db-cpu", peakUtilisation: 0.6 },
      tailLatency: { source: "isolated-candidate", percentile: 99, samples: [10, 20, 30, 40, 50] },
      queueLag: { source: "isolated-candidate", queue: "outbox", samples: [5, 9, 3] },
      cost: { source: "isolated-candidate", amount: 12.5, currency: "USD", basis: "estimate" },
    },
  };
}
