// W513: conformance vectors for the country policy governance core (`engines/policy-governance.ts`). Synthetic data only: country codes ZZ and YY are user-assigned, values are test numbers, nothing is a legal value.
// The JSON next to this file (policy-governance-vectors.json) is generated from this module (`node test/conformance/policy-governance-vectors.ts --write`) and is what a second implementation, such as the pay-contract preview `evaluateGate`, replays.
// Every scenario carries its own hand-written expectation; the test checks the core against it, the JSON against this module, and keeps the vectors independent of the core's internals.
import { writeFileSync } from "node:fs";
import { eventHash, TRANSITIONS, POLICY_STATES, type PolicyEvent, type PolicySet, type PolicyVersion, type ValidationRecord, type VersionBundle, type ActivationWindow, type EvaluationContext } from "../../engines/policy-governance.ts";
import { GENESIS } from "../../engines/audit-chain.ts";

export const T = { a: "2027-01-01T00:00:00.000Z", b: "2027-01-10T00:00:00.000Z", c: "2027-06-01T00:00:00.000Z", d: "2027-12-01T00:00:00.000Z", e: "2028-06-01T00:00:00.000Z" };
export const REGISTRY = {
  countries: ["ZZ", "YY"],
  parameters: { "k.legal": { kind: "LEGAL" }, "k.acct": { kind: "ACCOUNTING" }, "k.comm": { kind: "COMMERCIAL" } },
  operations: {
    GATED_LEGAL: { class: "GATED", keys: ["k.legal"] }, GATED_PAIR: { class: "GATED", keys: ["k.legal", "k.acct"] }, GATED_ACT: { class: "GATED", keys: ["k.legal"], requiresActivation: true },
    FREE: { class: "ALWAYS_AVAILABLE", keys: ["k.legal"] }, OFF: { class: "NOT_OFFERED", keys: [] },
  },
} as const;
const reg = (): any => ({ countries: [...REGISTRY.countries], parameters: Object.fromEntries(Object.entries(REGISTRY.parameters).map(([k, v]) => [k, { key: k, ...v }])), operations: Object.fromEntries(Object.entries(REGISTRY.operations).map(([k, v]) => [k, { id: k, ...v }])) });

type Ev = [event: PolicyEvent["event"], to: PolicyEvent["to"], at: string, extra?: Partial<PolicyEvent>];
const chain = (evs: Ev[]): PolicyEvent[] => {
  let prev = GENESIS; const out: PolicyEvent[] = []; let from: PolicyEvent["from"] = "DRAFT";
  evs.forEach(([event, to, at, extra], i) => { const base = { seq: i + 1, event, from, to, at, actorId: "x", role: "SYSTEM" as const, prevHash: prev, ...extra }; const hash = eventHash(prev, base); out.push({ ...base, hash }); prev = hash; from = to; });
  return out;
};
const ver = (id: string, over: Partial<PolicyVersion> = {}): PolicyVersion => ({ id, setId: "s", versionNo: 1, country: "ZZ", effectiveFrom: T.b, effectiveTo: T.e, reviewDueAt: T.d, makerId: "maker", params: [{ key: "k.legal", value: 7 }], ...over });
const rec = (versionId: string, over: Partial<ValidationRecord> = {}): ValidationRecord => ({ id: `r-${versionId}`, versionId, validatorKind: "COUNSEL", validatorRef: "ref", country: "ZZ", keys: ["k.legal", "k.acct"], outcome: "VALIDATED", validFrom: T.a, documentRefs: ["doc"], recordedBy: "recorder", recordedAt: T.a, ...over });
const activeEvs = (at = T.b): Ev[] => [["SUBMIT", "PENDING_VALIDATION", T.a], ["RECORD_VALIDATED", "VALIDATED", T.a], ["APPROVE", "APPROVED", T.a], ["SCHEDULE", "SCHEDULED", T.a], ["ACTIVATE", "ACTIVE", at]];
const bundle = (id: string, over: Partial<PolicyVersion> = {}, tail: Ev[] = [], records: ValidationRecord[] = [rec(id)], evs: Ev[] = activeEvs()): VersionBundle => ({ version: ver(id, over), records, events: chain([...evs, ...tail]) });
const setOf = (versions: VersionBundle[], over: Partial<PolicySet> = {}): PolicySet => ({ setId: "s", domain: "TEST", country: "ZZ", versions, ...over });
const suspended = (id: string, value: number): VersionBundle => bundle(id, { params: [{ key: "k.legal", value }] }, [["SUSPEND", "SUSPENDED", T.c]]);

export interface Scenario { id: string; title: string; context: EvaluationContext; sets: PolicySet[]; activations: ActivationWindow[]; expect: { decision: string; activation: string; failClosedReason?: string; missing: string[]; values: Record<string, unknown> } }
const sc = (id: string, title: string, sets: PolicySet[], context: Partial<EvaluationContext>, expect: Scenario["expect"], activations: ActivationWindow[] = []): Scenario => ({ id, title, context: { operation: "GATED_LEGAL", country: "ZZ", asOf: T.c, ...context }, sets, activations, expect });
const allowed = (v: unknown, extra: Partial<Scenario["expect"]> = {}): Scenario["expect"] => ({ decision: "ALLOWED", activation: "ACTIVE", missing: [], values: { "k.legal": v }, ...extra });
const blocked = (activation: string, reason: string, missing: string[] = ["k.legal"]): Scenario["expect"] => ({ decision: "BLOCKED", activation, failClosedReason: reason, missing, values: {} });
const country = setOf([bundle("c", { params: [{ key: "k.legal", value: 1 }] })], { setId: "country" });
const entity = (b: VersionBundle, id = "A"): PolicySet => setOf([b], { setId: `ent-${id}`, legalEntityId: id });

export const SCENARIOS: Scenario[] = [
  sc("V01", "country-wide validated active value is allowed", [country], {}, allowed(1)),
  sc("V02", "an empty parameter blocks the operation that lists it (a value the operation does not list changes nothing)", [setOf([bundle("e", { params: [{ key: "k.legal", value: null }, { key: "k.comm", value: 5 }] })])], {}, blocked("INACTIVE_UNVALIDATED", "PARAMETER_EMPTY")),
  sc("V03", "a typed value with no validation record is not operational", [setOf([bundle("u", {}, [], [])])], {}, blocked("INACTIVE_UNVALIDATED", "VALIDATION_RECORD_MISSING", [])),
  sc("V04", "an active entity value wins over the country-wide value for that entity only", [country, entity(bundle("ea", { params: [{ key: "k.legal", value: 2 }] }))], { legalEntityId: "A" }, allowed(2)),
  sc("V05", "another entity gets the country-wide value", [country, entity(bundle("ea", { params: [{ key: "k.legal", value: 2 }] }))], { legalEntityId: "B" }, allowed(1)),
  sc("V06", "SUSPENDED entity value shadows the country-wide value: BLOCKED for that entity, never a fallback", [country, entity(suspended("ea", 2))], { legalEntityId: "A" }, blocked("INACTIVE_SUSPENDED", "VERSION_SUSPENDED")),
  sc("V07", "the suspended entity override does not affect another entity", [country, entity(suspended("ea", 2))], { legalEntityId: "B" }, allowed(1)),
  sc("V08", "an entity value whose validation lapsed (logged ACTIVE) shadows too and reads as unvalidated", [country, entity({ ...bundle("ea", { params: [{ key: "k.legal", value: 2 }] }), records: [rec("ea", { revokedAt: T.c })] })], { legalEntityId: "A" }, blocked("INACTIVE_UNVALIDATED", "VALIDATION_RECORD_MISSING")),
  sc("V09", "a suspended parameter of the entity override never falls back", [country, entity(bundle("ea", { params: [{ key: "k.legal", value: 2 }] }, [["SUSPEND_PARAMETER", "ACTIVE", T.c, { parameterKey: "k.legal", reasonCode: "P" }]]))], { legalEntityId: "A" }, blocked("INACTIVE_PARAMETER_SUSPENDED", "PARAMETER_SUSPENDED")),
  sc("V10", "history: before the suspension the entity value counted", [country, entity(suspended("ea", 2))], { legalEntityId: "A", asOf: T.b }, allowed(2)),
  sc("V11", "lazy expiry: after effectiveTo the version is expired with no scheduler event", [setOf([bundle("x")])], { asOf: T.e }, blocked("INACTIVE_EXPIRED", "VERSION_EXPIRED", [])),
  sc("V12", "CLOSE_WINDOW ends an open-ended version: allowed before closesAt", [setOf([bundle("o", { effectiveTo: undefined }, [["CLOSE_WINDOW", "ACTIVE", T.c, { closesAt: T.d, reasonCode: "R" }]])])], { asOf: T.c }, allowed(7)),
  sc("V13", "CLOSE_WINDOW ends an open-ended version: blocked at closesAt (half-open)", [setOf([bundle("o", { effectiveTo: undefined }, [["CLOSE_WINDOW", "ACTIVE", T.c, { closesAt: T.d, reasonCode: "R" }]])])], { asOf: T.d }, blocked("INACTIVE_EXPIRED", "VERSION_EXPIRED", [])),
  sc("V14", "rollback handover: closed predecessor then successor active, exactly one value at the boundary", [setOf([bundle("o", { effectiveTo: undefined }, [["CLOSE_WINDOW", "ACTIVE", T.c, { closesAt: T.d, reasonCode: "R" }]]), bundle("n", { versionNo: 2, effectiveFrom: T.d, effectiveTo: undefined, params: [{ key: "k.legal", value: 9 }] }, [], [rec("n")], activeEvs(T.d))])], { asOf: T.d }, allowed(9)),
  sc("V15", "two operational versions of one set overlap: conflict, fail closed", [setOf([bundle("o1"), bundle("o2", { versionNo: 2 })])], {}, blocked("INACTIVE_CONFLICT", "VERSION_CONFLICT", [])),
  sc("V16", "scheduled before its window: not yet effective", [setOf([bundle("s1", {}, [], [rec("s1")], activeEvs().slice(0, 4))])], { asOf: T.a }, blocked("INACTIVE_NOT_YET_EFFECTIVE", "VERSION_NOT_YET_EFFECTIVE", [])),
  sc("V17", "scheduled whose validation lapsed after its window opened goes back to pending validation: BLOCKED unvalidated", [setOf([bundle("s2", {}, [], [rec("s2", { revokedAt: T.b })], activeEvs().slice(0, 4))])], { asOf: T.c }, blocked("INACTIVE_UNVALIDATED", "PARAMETER_UNVALIDATED", [])),
  sc("V18", "unknown or empty country is refused, no default country", [country], { country: "QQ" }, blocked("INACTIVE_COUNTRY_UNKNOWN", "COUNTRY_UNKNOWN", [])),
  sc("V19", "ALWAYS_AVAILABLE is never blocked by policy state", [setOf([])], { operation: "FREE" }, { decision: "ALWAYS_AVAILABLE", activation: "INACTIVE_NO_POLICY", missing: [], values: {} }),
  sc("V20", "NOT_OFFERED has no allowed path", [country], { operation: "OFF" }, { decision: "NOT_OFFERED", activation: "NOT_OFFERED", failClosedReason: "NOT_OFFERED", missing: [], values: {} }),
  sc("V21", "commercial activation is separate: validated values without an activation window are blocked", [country], { operation: "GATED_ACT" }, { decision: "BLOCKED", activation: "INACTIVE_NOT_ACTIVATED", failClosedReason: "OPERATION_NOT_ACTIVATED", missing: [], values: { "k.legal": 1 } }),
  sc("V22", "commercial activation window covering asOf allows", [country], { operation: "GATED_ACT" }, allowed(1), [{ operation: "GATED_ACT", country: "ZZ", from: T.a }]),
];

/** Lifecycle differences against pay-contract 2.3.0 `POLICY_MACHINE` (W501 list) and the new transition, each with the outcome the core gives. A preview machine conforms when it gives the same answer. */
export const LIFECYCLE_DIFFERENCES = [
  { id: "L1", title: "VALIDATION_LAPSED on a SCHEDULED version goes back to PENDING_VALIDATION (system role, only when a validation really lapsed)", from: "SCHEDULED", event: "VALIDATION_LAPSED", role: "SYSTEM", expect: { ok: true, to: "PENDING_VALIDATION" } },
  { id: "L2", title: "there is no direct APPROVED to ACTIVE edge: an approved version must be SCHEDULED first", from: "APPROVED", event: "ACTIVATE", role: "SYSTEM", expect: { ok: false, code: "TRANSITION_NOT_ALLOWED" } },
  { id: "L3", title: "a SCHEDULED version cannot be suspended (withdraw it instead, or suspend a parameter)", from: "SCHEDULED", event: "SUSPEND", role: "SUSPENDER", expect: { ok: false, code: "TRANSITION_NOT_ALLOWED" } },
  { id: "L4", title: "SUPERSEDE needs predecessor window end (its effectiveTo or a CLOSE_WINDOW) equal to the successor start and an ACTIVE successor", from: "ACTIVE", event: "SUPERSEDE", role: "SYSTEM", expect: { ok: false, code: "SUCCESSOR_REQUIRED" }, note: "no successor given" },
  { id: "L5", title: "CLOSE_WINDOW is not a state change: one approver with fresh MFA, a ticket and a reason; ACTIVE or SUSPENDED only; the end may only move earlier and never into the past", from: "ACTIVE", event: "CLOSE_WINDOW", role: "APPROVER", expect: { ok: true, to: "ACTIVE" }, note: "with MFA, ticket, reason and a closesAt after now and before the current end" },
] as const;

export const TABLE = { states: POLICY_STATES, transitions: TRANSITIONS.map((t) => ({ id: t.id, from: t.from, event: t.event, to: t.to, roles: t.roles })) };
export const bundleFor = { chain, bundle, rec, ver, suspended, reg };
export const conformance = () => ({ schema: "kiorly.policy-governance.conformance/1", note: "Synthetic vectors, no legal or country values. Replay `scenarios` through an evaluator and compare decision, activation, failClosedReason, missing and values; compare `lifecycle` against the machine.", registry: REGISTRY, scenarios: SCENARIOS, lifecycle: { table: TABLE, differences: LIFECYCLE_DIFFERENCES } });

if (process.argv.includes("--write")) writeFileSync(new URL("./policy-governance-vectors.json", import.meta.url), JSON.stringify(conformance(), null, 2) + "\n");
