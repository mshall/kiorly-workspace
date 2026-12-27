// W493 / CP-U1: country policy governance core (design: Clinic _docs/architecture-hardening/COUNTRY_FINANCIAL_POLICY_MANAGEMENT_DESIGN.md).
// One pure lifecycle (9 states, explicit transition table), parameter-level validation records, effective-window and history resolution, and a fail-closed evaluator.
// Pure and deterministic: no I/O, no clock reads (`now` and `asOf` are inputs), no defaults for any country, no legal or accounting value anywhere in this file.
// A value typed by an admin is never operational by itself: it needs the right professional validation record, governance approval, an effective window and no suspension.
import { createHash } from "node:crypto";
import { GENESIS, stableJson } from "./audit-chain.ts";

export const POLICY_STATES = ["DRAFT", "PENDING_VALIDATION", "VALIDATED", "APPROVED", "SCHEDULED", "ACTIVE", "SUSPENDED", "EXPIRED", "SUPERSEDED"] as const;
export type PolicyState = (typeof POLICY_STATES)[number];
export const TERMINAL_STATES: readonly PolicyState[] = ["EXPIRED", "SUPERSEDED"];

export type ParameterKind = "STRUCTURAL" | "COMMERCIAL" | "LEGAL" | "ACCOUNTING" | "COMPLIANCE";
export type ValidatorKind = "COUNSEL" | "ACCOUNTANT" | "COMPLIANCE";
/** Which professional validation a parameter kind needs. STRUCTURAL and COMMERCIAL need none (governance approval only, which is NOT a professional validation). */
export const REQUIRED_VALIDATOR: Readonly<Record<ParameterKind, ValidatorKind | null>> = { STRUCTURAL: null, COMMERCIAL: null, LEGAL: "COUNSEL", ACCOUNTING: "ACCOUNTANT", COMPLIANCE: "COMPLIANCE" };

export type Role = "AUTHOR" | "RECORDER" | "APPROVER" | "SUSPENDER" | "SYSTEM";
export type EventName = "SUBMIT" | "RECORD_VALIDATED" | "RETURN" | "APPROVE" | "SCHEDULE" | "ACTIVATE" | "VALIDATION_LAPSED" | "SUSPEND" | "RESUME" | "SUPERSEDE" | "EXPIRE" | "WITHDRAW";
export type ParamEventName = "SUSPEND_PARAMETER" | "RESUME_PARAMETER";
/** W513: ends the window of an ACTIVE or SUSPENDED version at `closesAt` without changing its state (version content is immutable, so the early end lives in the log). */
export type WindowEventName = "CLOSE_WINDOW";

export interface TransitionRow { id: string; from: readonly PolicyState[]; event: EventName; to: PolicyState; roles: readonly Role[] }
/** The only legal state changes. Every other (state, event) pair is refused with TRANSITION_NOT_ALLOWED. */
export const TRANSITIONS: readonly TransitionRow[] = [
  { id: "T1", from: ["DRAFT"], event: "SUBMIT", to: "PENDING_VALIDATION", roles: ["AUTHOR"] },
  { id: "T2", from: ["PENDING_VALIDATION"], event: "RECORD_VALIDATED", to: "VALIDATED", roles: ["RECORDER"] },
  { id: "T3", from: ["PENDING_VALIDATION"], event: "RETURN", to: "DRAFT", roles: ["RECORDER", "AUTHOR"] },
  { id: "T4", from: ["VALIDATED"], event: "APPROVE", to: "APPROVED", roles: ["APPROVER"] },
  { id: "T5", from: ["APPROVED"], event: "SCHEDULE", to: "SCHEDULED", roles: ["APPROVER"] },
  { id: "T6", from: ["SCHEDULED"], event: "ACTIVATE", to: "ACTIVE", roles: ["SYSTEM", "APPROVER"] },
  { id: "T7", from: ["SCHEDULED"], event: "VALIDATION_LAPSED", to: "PENDING_VALIDATION", roles: ["SYSTEM"] },
  { id: "T8", from: ["ACTIVE"], event: "SUSPEND", to: "SUSPENDED", roles: ["SUSPENDER", "APPROVER", "SYSTEM"] },
  { id: "T9", from: ["SUSPENDED"], event: "RESUME", to: "ACTIVE", roles: ["APPROVER"] },
  { id: "T10", from: ["ACTIVE", "SUSPENDED"], event: "SUPERSEDE", to: "SUPERSEDED", roles: ["SYSTEM"] },
  { id: "T11", from: ["ACTIVE", "SUSPENDED"], event: "EXPIRE", to: "EXPIRED", roles: ["SYSTEM"] },
  { id: "T14", from: ["VALIDATED", "APPROVED", "SCHEDULED"], event: "WITHDRAW", to: "DRAFT", roles: ["APPROVER"] },
];

export interface ParameterDef { key: string; kind: ParameterKind; /** Value shape check. Absent means any non-null value. */ validate?: (value: unknown) => boolean }
export type OperationClass = "GATED" | "ALWAYS_AVAILABLE" | "NOT_OFFERED";
export interface OperationDef { id: string; /** Evidence id of the code and tests that implement the operation (TECHNICALLY_IMPLEMENTED). */ technicalEvidence?: string; class: OperationClass; keys: readonly string[]; requiresActivation?: boolean; statutory?: boolean; minScope?: "COUNTRY" | "LEGAL_ENTITY" }
export interface Registry { countries: readonly string[]; parameters: Readonly<Record<string, ParameterDef>>; operations: Readonly<Record<string, OperationDef>> }

export interface ParameterEntry { key: string; value: unknown | null }
export interface PolicyVersion { id: string; setId: string; versionNo: number; country: string; effectiveFrom: string; effectiveTo?: string; reviewDueAt?: string; params: readonly ParameterEntry[]; makerId: string }
export interface PolicyEvent { seq: number; event: EventName | ParamEventName | WindowEventName; from: PolicyState; to: PolicyState; at: string; actorId: string; role: Role; reasonCode?: string; parameterKey?: string; closesAt?: string; prevHash: string; hash: string }
export interface ValidationRecord { id: string; versionId: string; validatorKind: ValidatorKind; validatorRef: string; country: string; keys: readonly string[]; outcome: "VALIDATED" | "REJECTED"; validFrom: string; validUntil?: string; documentRefs: readonly string[]; recordedBy: string; recordedAt: string; revokedAt?: string; revokedBy?: string }
export interface Approval { versionId: string; approverId: string; mfaFresh: boolean; ticketNo: string; at: string }
export interface VersionBundle { version: PolicyVersion; events: readonly PolicyEvent[]; records: readonly ValidationRecord[]; approvals?: readonly Approval[] }
export interface PolicySet { setId: string; domain: string; country: string; legalEntityId?: string; productCode?: string; providerClass?: string; versions: readonly VersionBundle[] }
export interface ActivationWindow { operation: string; country: string; legalEntityId?: string; productCode?: string; from: string; to?: string }

const ms = (iso: string): number => Date.parse(iso);
const validIso = (iso: unknown): iso is string => typeof iso === "string" && /^\d{4}-\d{2}-\d{2}T/.test(iso) && !Number.isNaN(Date.parse(iso));
const nonEmpty = (s: unknown): s is string => typeof s === "string" && s.trim().length > 0;

// ---------- history ----------

/** State recorded by the log at instant `t` (the last event at or before t). DRAFT before any event. */
export function stateAt(events: readonly PolicyEvent[], t: string): PolicyState {
  let s: PolicyState = "DRAFT";
  for (const e of events) if (ms(e.at) <= ms(t)) s = e.to;
  return s;
}
/** Parameters suspended at instant `t` (SUSPEND_PARAMETER without a later RESUME_PARAMETER at or before t). */
export function suspendedParametersAt(events: readonly PolicyEvent[], t: string): Set<string> {
  const out = new Set<string>();
  for (const e of events) {
    if (ms(e.at) > ms(t) || !e.parameterKey) continue;
    if (e.event === "SUSPEND_PARAMETER") out.add(e.parameterKey); else if (e.event === "RESUME_PARAMETER") out.delete(e.parameterKey);
  }
  return out;
}
/** The end of the version's window: its own `effectiveTo`, shortened by every CLOSE_WINDOW in the log (each one can only shorten, so the earliest wins). Infinity-like `undefined` means open-ended. */
export function windowEnd(b: VersionBundle): string | undefined {
  let end = b.version.effectiveTo;
  for (const e of b.events) if (e.event === "CLOSE_WINDOW" && e.closesAt !== undefined && (end === undefined || ms(e.closesAt) < ms(end))) end = e.closesAt;
  return end;
}
/** A validation record counts at `t` only if it validated, had been recorded, its window covers t, and it was not revoked at or before t. */
export function recordValidAt(r: ValidationRecord, t: string): boolean {
  if (r.outcome !== "VALIDATED" || ms(r.recordedAt) > ms(t) || ms(r.validFrom) > ms(t)) return false;
  if (r.validUntil !== undefined && ms(r.validUntil) <= ms(t)) return false;
  if (r.revokedAt !== undefined && ms(r.revokedAt) <= ms(t)) return false;
  return r.documentRefs.length > 0;
}
/** Is the parameter backed by a professional validation valid at t (for the version's country)? Kinds that need none are always backed. */
export function parameterValidatedAt(reg: Registry, b: VersionBundle, key: string, t: string): boolean {
  const def = reg.parameters[key]; if (!def) return false;
  const need = REQUIRED_VALIDATOR[def.kind]; if (need === null) return true;
  return b.records.some((r) => r.versionId === b.version.id && r.validatorKind === need && r.country === b.version.country && r.keys.includes(key) && recordValidAt(r, t));
}
const valuedKeys = (v: PolicyVersion): string[] => v.params.filter((p) => p.value !== null && p.value !== undefined).map((p) => p.key);
const allValuedValidatedAt = (reg: Registry, b: VersionBundle, t: string): boolean => valuedKeys(b.version).every((k) => parameterValidatedAt(reg, b, k, t));

/** The state that counts at `t`: the logged state plus the lazy rules, so a late scheduler can never extend, delay or hide a policy. */
export function effectiveStateAt(reg: Registry, b: VersionBundle, t: string): PolicyState {
  const base = stateAt(b.events, t), v = b.version;
  const end = windowEnd(b), past = end !== undefined && ms(t) >= ms(end);
  if (base === "SCHEDULED") {
    if (past) return "EXPIRED";
    if (ms(t) < ms(v.effectiveFrom)) return "SCHEDULED";
    return allValuedValidatedAt(reg, b, t) ? "ACTIVE" : "PENDING_VALIDATION";
  }
  if (base === "ACTIVE" || base === "SUSPENDED") {
    if (past) return "EXPIRED";
    if (base === "ACTIVE" && !allValuedValidatedAt(reg, b, t)) return "SUSPENDED";
  }
  return base;
}

// ---------- hash chain ----------
export const eventHash = (prev: string, e: Omit<PolicyEvent, "hash">): string => createHash("sha256").update(prev).update("\n").update(stableJson(e)).digest("hex");
/** Verifies seq continuity, linkage and every hash. Returns the first broken seq or null. */
export function verifyEventChain(events: readonly PolicyEvent[]): number | null {
  let prev = GENESIS;
  for (let i = 0; i < events.length; i++) {
    const e = events[i]!, { hash, ...rest } = e;
    if (e.seq !== i + 1 || e.prevHash !== prev || hash !== eventHash(prev, rest)) return e.seq;
    prev = hash;
  }
  return null;
}
export const contentHash = (v: PolicyVersion): string => createHash("sha256").update(stableJson({ id: v.id, setId: v.setId, no: v.versionNo, c: v.country, f: v.effectiveFrom, t: v.effectiveTo ?? null, p: Object.fromEntries(v.params.map((q) => [q.key, q.value])) })).digest("hex");

// ---------- transitions ----------
export type TransitionCode = "TRANSITION_NOT_ALLOWED" | "ROLE_NOT_ALLOWED" | "SAME_PERSON" | "MFA_REQUIRED" | "TICKET_REQUIRED" | "REASON_REQUIRED" | "NOT_YET_EFFECTIVE" | "WINDOW_INVALID" | "VALUE_INVALID" | "NOTHING_TO_SUBMIT" | "DATES_REQUIRED"
  | "VALIDATION_MISSING" | "SECOND_APPROVER_REQUIRED" | "VERSION_CONFLICT" | "NOT_EXPIRED" | "CLOCK_BACKWARDS" | "UNKNOWN_COUNTRY" | "STILL_VALIDATED" | "PARAMETER_UNKNOWN" | "SUCCESSOR_REQUIRED";
export interface TransitionRequest {
  event: EventName | ParamEventName | WindowEventName; actorId: string; role: Role; now: string; reasonCode?: string;
  mfaFresh?: boolean; ticketNo?: string; secondApproverId?: string; secondMfaFresh?: boolean; parameterKey?: string; closesAt?: string;
  /** Other versions of the same set (for overlap and predecessor checks on ACTIVATE) and, for SUPERSEDE, the successor that became ACTIVE. */
  others?: readonly VersionBundle[]; successor?: VersionBundle;
}
export type TransitionResult = { ok: true; events: PolicyEvent[]; transition?: string } | { ok: false; code: TransitionCode };
const refuse = (code: TransitionCode): TransitionResult => ({ ok: false, code });

function draftEvent(b: VersionBundle, req: TransitionRequest, to: PolicyState, from: PolicyState): PolicyEvent {
  const prev = b.events.length ? b.events[b.events.length - 1]!.hash : GENESIS;
  const base: Omit<PolicyEvent, "hash"> = { seq: b.events.length + 1, event: req.event, from, to, at: req.now, actorId: req.actorId, role: req.role, prevHash: prev, ...(req.reasonCode ? { reasonCode: req.reasonCode } : {}), ...(req.parameterKey ? { parameterKey: req.parameterKey } : {}), ...(req.event === "CLOSE_WINDOW" && req.closesAt ? { closesAt: req.closesAt } : {}) };
  return { ...base, hash: eventHash(prev, base) };
}

/** Decide one transition. Pure: returns the new append-only events (and, on ACTIVATE with a predecessor, the predecessor's SUPERSEDE event is returned by `activatePlan`). */
export function transition(reg: Registry, b: VersionBundle, req: TransitionRequest): TransitionResult {
  const last = b.events.length ? b.events[b.events.length - 1]! : undefined;
  if (!validIso(req.now) || (last && ms(req.now) < ms(last.at))) return refuse("CLOCK_BACKWARDS");
  const from = stateAt(b.events, req.now), v = b.version;
  // parameter-level suspension (no state change)
  if (req.event === "SUSPEND_PARAMETER" || req.event === "RESUME_PARAMETER") {
    if (!v.params.some((p) => p.key === req.parameterKey)) return refuse("PARAMETER_UNKNOWN");
    if (!["ACTIVE", "SUSPENDED", "SCHEDULED"].includes(from)) return refuse("TRANSITION_NOT_ALLOWED");
    if (req.event === "SUSPEND_PARAMETER") {
      if (!(["SUSPENDER", "APPROVER", "SYSTEM"] as Role[]).includes(req.role)) return refuse("ROLE_NOT_ALLOWED");
      if (!nonEmpty(req.reasonCode)) return refuse("REASON_REQUIRED");
    } else {
      if (req.role !== "APPROVER") return refuse("ROLE_NOT_ALLOWED");
      if (!req.mfaFresh || !req.secondMfaFresh) return refuse("MFA_REQUIRED");
      if (!nonEmpty(req.secondApproverId) || req.secondApproverId === req.actorId) return refuse("SECOND_APPROVER_REQUIRED");
      if (!nonEmpty(req.reasonCode)) return refuse("REASON_REQUIRED");
    }
    return { ok: true, events: [draftEvent(b, req, from, from)] };
  }
  // window close (retire): an ACTIVE or SUSPENDED version ends early so that a successor or a rollback clone can take over. No state change; one approver with fresh MFA and a ticket (design T5, T15).
  if (req.event === "CLOSE_WINDOW") {
    const st = effectiveStateAt(reg, b, req.now);
    if (st !== "ACTIVE" && st !== "SUSPENDED") return refuse("TRANSITION_NOT_ALLOWED");
    if (req.role !== "APPROVER") return refuse("ROLE_NOT_ALLOWED");
    if (!req.mfaFresh) return refuse("MFA_REQUIRED");
    if (!nonEmpty(req.ticketNo)) return refuse("TICKET_REQUIRED");
    if (!nonEmpty(req.reasonCode)) return refuse("REASON_REQUIRED");
    if (req.closesAt === undefined) return refuse("DATES_REQUIRED");
    const end = windowEnd(b);
    if (!validIso(req.closesAt) || ms(req.closesAt) < ms(req.now) || (end !== undefined && ms(req.closesAt) >= ms(end))) return refuse("WINDOW_INVALID");
    return { ok: true, events: [draftEvent(b, req, from, from)] };
  }
  const row = TRANSITIONS.find((t) => t.event === req.event && t.from.includes(from));
  if (!row) return refuse("TRANSITION_NOT_ALLOWED");
  if (!row.roles.includes(req.role)) return refuse("ROLE_NOT_ALLOWED");
  const needsReason = ["RETURN", "SUSPEND", "WITHDRAW", "RESUME"].includes(req.event);
  if (needsReason && !nonEmpty(req.reasonCode)) return refuse("REASON_REQUIRED");
  const covering = b.records.filter((r) => r.versionId === v.id);
  switch (req.event) {
    case "SUBMIT": {
      if (req.actorId !== v.makerId) return refuse("ROLE_NOT_ALLOWED");
      if (!validIso(v.effectiveFrom) || !validIso(v.reviewDueAt)) return refuse("DATES_REQUIRED");
      if (v.effectiveTo !== undefined && (!validIso(v.effectiveTo) || ms(v.effectiveTo) <= ms(v.effectiveFrom))) return refuse("WINDOW_INVALID");
      if (!reg.countries.includes(v.country)) return refuse("UNKNOWN_COUNTRY");
      if (valuedKeys(v).length === 0) return refuse("NOTHING_TO_SUBMIT");
      for (const p of v.params) {
        const def = reg.parameters[p.key];
        if (!def) return refuse("PARAMETER_UNKNOWN");
        if (p.value !== null && p.value !== undefined && def.validate && !def.validate(p.value)) return refuse("VALUE_INVALID");
      }
      break;
    }
    case "RETURN": if (req.role === "AUTHOR" && req.actorId !== v.makerId) return refuse("ROLE_NOT_ALLOWED"); break;
    case "RECORD_VALIDATED": {
      if (req.actorId === v.makerId) return refuse("SAME_PERSON");
      if (covering.some((r) => r.recordedBy === v.makerId)) return refuse("SAME_PERSON");
      if (!allValuedValidatedAt(reg, b, req.now) || !allValuedValidatedAt(reg, b, v.effectiveFrom)) return refuse("VALIDATION_MISSING");
      break;
    }
    case "APPROVE": {
      if (req.actorId === v.makerId || covering.some((r) => r.recordedBy === req.actorId)) return refuse("SAME_PERSON");
      if (!req.mfaFresh) return refuse("MFA_REQUIRED");
      if (!nonEmpty(req.ticketNo)) return refuse("TICKET_REQUIRED");
      if (!allValuedValidatedAt(reg, b, req.now) || !allValuedValidatedAt(reg, b, v.effectiveFrom)) return refuse("VALIDATION_MISSING");
      break;
    }
    case "SCHEDULE": {
      if (!req.mfaFresh) return refuse("MFA_REQUIRED");
      if (ms(v.effectiveFrom) < ms(req.now)) return refuse("NOT_YET_EFFECTIVE"); // the window itself was validated at SUBMIT and content is immutable afterwards
      break;
    }
    case "ACTIVATE": {
      if (ms(req.now) < ms(v.effectiveFrom)) return refuse("NOT_YET_EFFECTIVE");
      if (v.effectiveTo !== undefined && ms(req.now) >= ms(v.effectiveTo)) return refuse("WINDOW_INVALID");
      if (!allValuedValidatedAt(reg, b, req.now)) return refuse("VALIDATION_MISSING");
      for (const o of req.others ?? []) {
        if (o.version.id === v.id) continue;
        const st = effectiveStateAt(reg, o, req.now);
        // an ACTIVE or SUSPENDED version has `now` inside its own window, and so do we: it overlaps. A predecessor must have ended (its own end or a CLOSE_WINDOW) at or before our start.
        if (st === "ACTIVE" || st === "SUSPENDED") return refuse("VERSION_CONFLICT");
      }
      break;
    }
    case "VALIDATION_LAPSED": if (allValuedValidatedAt(reg, b, req.now)) return refuse("STILL_VALIDATED"); break;
    case "RESUME": {
      if (!req.mfaFresh || !req.secondMfaFresh) return refuse("MFA_REQUIRED");
      if (!nonEmpty(req.secondApproverId) || req.secondApproverId === req.actorId) return refuse("SECOND_APPROVER_REQUIRED");
      if (!allValuedValidatedAt(reg, b, req.now)) return refuse("VALIDATION_MISSING");
      const end = windowEnd(b);
      if (ms(req.now) < ms(v.effectiveFrom) || (end !== undefined && ms(req.now) >= ms(end))) return refuse("WINDOW_INVALID");
      break;
    }
    case "SUPERSEDE": {
      const s = req.successor;
      if (!s || s.version.id === v.id || s.version.setId !== v.setId) return refuse("SUCCESSOR_REQUIRED");
      if (effectiveStateAt(reg, s, req.now) !== "ACTIVE" || windowEnd(b) !== s.version.effectiveFrom) return refuse("SUCCESSOR_REQUIRED");
      break;
    }
    case "EXPIRE": { const end = windowEnd(b); if (end === undefined || ms(req.now) < ms(end)) return refuse("NOT_EXPIRED"); break; }
    default: break;
  }
  return { ok: true, events: [draftEvent(b, req, row.to, from)], transition: row.id };
}

// ---------- evaluation ----------
export type ReasonCode = "COUNTRY_UNKNOWN" | "OPERATION_UNKNOWN" | "POLICY_NOT_FOUND" | "PARAMETER_EMPTY" | "PARAMETER_UNVALIDATED" | "VALIDATION_RECORD_MISSING" | "VERSION_NOT_APPROVED" | "VERSION_NOT_YET_EFFECTIVE" | "VERSION_EXPIRED"
  | "VERSION_SUSPENDED" | "PARAMETER_SUSPENDED" | "OPERATION_NOT_ACTIVATED" | "VERSION_CONFLICT" | "SNAPSHOT_STALE" | "SNAPSHOT_COLD" | "NOT_OFFERED" | "REVIEW_OVERDUE_ALERT";
export type Activation = "ACTIVE" | "INACTIVE_NO_POLICY" | "INACTIVE_UNVALIDATED" | "INACTIVE_NOT_APPROVED" | "INACTIVE_NOT_YET_EFFECTIVE" | "INACTIVE_EXPIRED" | "INACTIVE_SUSPENDED" | "INACTIVE_PARAMETER_SUSPENDED"
  | "INACTIVE_NOT_ACTIVATED" | "INACTIVE_CONFLICT" | "INACTIVE_COUNTRY_UNKNOWN" | "INACTIVE_STALE_SNAPSHOT" | "NOT_OFFERED";
export type SnapshotState = "FRESH" | "STALE_WITHIN_BOUND" | "STALE_EXPIRED" | "COLD";
export interface EvaluationContext { operation: string; country: string; legalEntityId?: string; productCode?: string; providerClass?: string; asOf: string; snapshot?: SnapshotState; deployed?: "YES" | "NO" | "UNKNOWN" }
export type Tri = "YES" | "NO" | "NOT_REQUIRED" | "UNKNOWN";
export interface PolicyEvaluation {
  evaluationId: string; operation: string; country: string; asOf: string;
  decision: "ALLOWED" | "BLOCKED" | "ALWAYS_AVAILABLE" | "NOT_OFFERED"; activation: Activation;
  values: Record<string, { value: unknown; kind: ParameterKind; versionId: string }>;
  policyVersions: { setId: string; versionId: string; versionNo: number; stateAtAsOf: PolicyState }[];
  reasonCodes: ReasonCode[]; failClosedReason?: ReasonCode; missing: string[];
  readiness: { technicallyImplemented: Tri; deployed: Tri; professionallyValidated: Tri; commerciallyActivated: Tri };
  reportLabel: "INTERNAL_MANAGEMENT" | "STATUTORY";
}
const RANK: Record<PolicyState, number> = { ACTIVE: 8, SUSPENDED: 7, SCHEDULED: 6, EXPIRED: 5, APPROVED: 4, VALIDATED: 4, PENDING_VALIDATION: 3, DRAFT: 1, SUPERSEDED: 0 };
const REASON_FOR: Partial<Record<PolicyState, [ReasonCode, Activation]>> = {
  SUSPENDED: ["VERSION_SUSPENDED", "INACTIVE_SUSPENDED"], SCHEDULED: ["VERSION_NOT_YET_EFFECTIVE", "INACTIVE_NOT_YET_EFFECTIVE"], EXPIRED: ["VERSION_EXPIRED", "INACTIVE_EXPIRED"],
  APPROVED: ["VERSION_NOT_APPROVED", "INACTIVE_NOT_APPROVED"], VALIDATED: ["VERSION_NOT_APPROVED", "INACTIVE_NOT_APPROVED"], PENDING_VALIDATION: ["PARAMETER_UNVALIDATED", "INACTIVE_UNVALIDATED"], DRAFT: ["VERSION_NOT_APPROVED", "INACTIVE_NOT_APPROVED"], SUPERSEDED: ["VERSION_EXPIRED", "INACTIVE_EXPIRED"],
};
const spec = (s: PolicySet): number => (s.legalEntityId ? 1 : 0) + (s.productCode ? 1 : 0) + (s.providerClass ? 1 : 0);
const scopeMatches = (s: PolicySet, c: EvaluationContext): boolean => s.country === c.country
  && (s.legalEntityId === undefined || s.legalEntityId === c.legalEntityId) && (s.productCode === undefined || s.productCode === c.productCode) && (s.providerClass === undefined || s.providerClass === c.providerClass);

function finish(c: EvaluationContext, op: OperationDef | undefined, e: Partial<PolicyEvaluation> & Pick<PolicyEvaluation, "decision" | "activation">): PolicyEvaluation {
  const base: PolicyEvaluation = { evaluationId: "", operation: c.operation, country: c.country, asOf: c.asOf, values: {}, policyVersions: [], reasonCodes: [], missing: [], reportLabel: "INTERNAL_MANAGEMENT",
    readiness: { technicallyImplemented: op?.technicalEvidence ? "YES" : "UNKNOWN", deployed: c.deployed ?? "UNKNOWN", professionallyValidated: "UNKNOWN", commerciallyActivated: op?.requiresActivation ? "NO" : "NOT_REQUIRED" }, ...e };
  base.evaluationId = createHash("sha256").update(stableJson({ o: c.operation, c: c.country, le: c.legalEntityId ?? null, p: c.productCode ?? null, pc: c.providerClass ?? null, a: c.asOf, d: base.decision, v: base.policyVersions.map((p) => [p.versionId, p.stateAtAsOf]), x: base.values, r: base.reasonCodes })).digest("hex");
  return base;
}

/** Evaluate one operation as of an instant. Total (never throws), deterministic, fail closed for GATED operations only, never falls back to another country. */
export function evaluate(reg: Registry, sets: readonly PolicySet[], activations: readonly ActivationWindow[], c: EvaluationContext): PolicyEvaluation {
  const op = reg.operations[c.operation];
  if (!op) return finish(c, undefined, { decision: "BLOCKED", activation: "INACTIVE_NO_POLICY", reasonCodes: ["OPERATION_UNKNOWN"], failClosedReason: "OPERATION_UNKNOWN" });
  if (op.class === "NOT_OFFERED") return finish(c, op, { decision: "NOT_OFFERED", activation: "NOT_OFFERED", reasonCodes: ["NOT_OFFERED"], failClosedReason: "NOT_OFFERED" });
  const gated = op.class === "GATED";
  const out = (activation: Activation, reasons: ReasonCode[], extra: Partial<PolicyEvaluation> = {}): PolicyEvaluation =>
    finish(c, op, { decision: gated ? "BLOCKED" : "ALWAYS_AVAILABLE", activation, reasonCodes: reasons, ...(gated ? { failClosedReason: reasons[0] } : {}), ...extra });
  if (!nonEmpty(c.country) || !reg.countries.includes(c.country) || !validIso(c.asOf)) return out("INACTIVE_COUNTRY_UNKNOWN", ["COUNTRY_UNKNOWN"]);
  if (gated && c.snapshot === "COLD") return out("INACTIVE_STALE_SNAPSHOT", ["SNAPSHOT_COLD"]);
  if (gated && c.snapshot === "STALE_EXPIRED") return out("INACTIVE_STALE_SNAPSHOT", ["SNAPSHOT_STALE"]);
  const candidates = sets.filter((s) => scopeMatches(s, c));
  const live: { s: PolicySet; b: VersionBundle }[] = [], seen: { s: PolicySet; b: VersionBundle; st: PolicyState }[] = [];
  const suspended: { s: PolicySet; b: VersionBundle; lapsed: boolean }[] = []; // in force but not operational: they SHADOW broader sets for the keys they hold
  for (const s of candidates) {
    for (const b of s.versions) if (effectiveStateAt(reg, b, c.asOf) === "SUSPENDED") suspended.push({ s, b, lapsed: stateAt(b.events, c.asOf) === "ACTIVE" });
    const operational = s.versions.filter((b) => effectiveStateAt(reg, b, c.asOf) === "ACTIVE");
    if (operational.length > 1) return out("INACTIVE_CONFLICT", ["VERSION_CONFLICT"]);
    if (operational[0]) live.push({ s, b: operational[0] });
    for (const b of s.versions) seen.push({ s, b, st: effectiveStateAt(reg, b, c.asOf) });
  }
  if (live.length === 0) {
    if (seen.length === 0) return out("INACTIVE_NO_POLICY", ["POLICY_NOT_FOUND"]);
    const best = [...seen].sort((a, b) => RANK[b.st] - RANK[a.st] || b.b.version.versionNo - a.b.version.versionNo)[0]!;
    const lapsed = best.st === "SUSPENDED" && stateAt(best.b.events, c.asOf) === "ACTIVE"; // logged ACTIVE, but a validation record lapsed: say so, not "suspended"
    const [reason, act] = lapsed ? (["VALIDATION_RECORD_MISSING", "INACTIVE_UNVALIDATED"] as [ReasonCode, Activation]) : REASON_FOR[best.st]!;
    return out(act, [reason], { policyVersions: [{ setId: best.s.setId, versionId: best.b.version.id, versionNo: best.b.version.versionNo, stateAtAsOf: best.st }] });
  }
  const order = [...live].sort((a, b) => spec(b.s) - spec(a.s));
  const values: PolicyEvaluation["values"] = {}, missing: string[] = [], reasons: ReasonCode[] = [], used = new Map<string, PolicyEvaluation["policyVersions"][number]>();
  let professional: Tri = "YES";
  for (const key of op.keys) {
    const def = reg.parameters[key];
    const holders = order.filter((h) => h.b.version.params.some((p) => p.key === key && p.value !== null && p.value !== undefined));
    // a suspended (or validation-lapsed) version of another set that is at least as specific as the best live holder and holds this key shadows every broader value: fail closed, never fall back
    const shadow = def && suspended.find((x) => x.s.setId !== holders[0]?.s.setId && (holders.length === 0 || spec(x.s) >= spec(holders[0]!.s)) && x.b.version.params.some((p) => p.key === key && p.value !== null && p.value !== undefined));
    if (shadow) { missing.push(key); reasons.push(shadow.lapsed ? "VALIDATION_RECORD_MISSING" : "VERSION_SUSPENDED"); if (shadow.lapsed) professional = "NO"; continue; }
    if (!def || holders.length === 0) { missing.push(key); reasons.push("PARAMETER_EMPTY"); professional = "NO"; continue; }
    const top = spec(holders[0]!.s), tied = holders.filter((h) => spec(h.s) === top);
    if (tied.length > 1) return out("INACTIVE_CONFLICT", ["VERSION_CONFLICT"]);
    const h = holders[0]!;
    if (def.kind !== "STRUCTURAL" && op.minScope === "LEGAL_ENTITY" && h.s.legalEntityId === undefined) { missing.push(key); reasons.push("PARAMETER_EMPTY"); professional = "NO"; continue; }
    if (suspendedParametersAt(h.b.events, c.asOf).has(key)) { missing.push(key); reasons.push("PARAMETER_SUSPENDED"); continue; }
    if (!parameterValidatedAt(reg, h.b, key, c.asOf)) { missing.push(key); reasons.push("VALIDATION_RECORD_MISSING"); professional = "NO"; continue; }
    const entry = h.b.version.params.find((p) => p.key === key)!;
    values[key] = { value: entry.value, kind: def.kind, versionId: h.b.version.id };
    used.set(h.b.version.id, { setId: h.s.setId, versionId: h.b.version.id, versionNo: h.b.version.versionNo, stateAtAsOf: "ACTIVE" });
  }
  const versions = [...used.values()]; // insertion order = the operation's key order: deterministic
  const onlyBase = op.keys.every((k) => reg.parameters[k] !== undefined && REQUIRED_VALIDATOR[reg.parameters[k]!.kind] === null);
  const readinessBase = { professionallyValidated: onlyBase ? ("NOT_REQUIRED" as Tri) : professional };
  if (missing.length) {
    const act: Activation = reasons.includes("PARAMETER_SUSPENDED") ? "INACTIVE_PARAMETER_SUSPENDED" : reasons.includes("VERSION_SUSPENDED") ? "INACTIVE_SUSPENDED" : "INACTIVE_UNVALIDATED";
    const r = finish(c, op, { decision: gated ? "BLOCKED" : "ALWAYS_AVAILABLE", activation: act, reasonCodes: reasons, missing, values, policyVersions: versions, ...(gated ? { failClosedReason: reasons[0] } : {}) });
    r.readiness.professionallyValidated = readinessBase.professionallyValidated; return r;
  }
  let commercial: Tri = op.requiresActivation ? "NO" : "NOT_REQUIRED";
  if (op.requiresActivation) {
    const a = activations.some((w) => w.operation === op.id && w.country === c.country && (w.legalEntityId === undefined || w.legalEntityId === c.legalEntityId) && (w.productCode === undefined || w.productCode === c.productCode) && ms(w.from) <= ms(c.asOf) && (w.to === undefined || ms(c.asOf) < ms(w.to)));
    if (a) commercial = "YES"; else {
      const r = finish(c, op, { decision: gated ? "BLOCKED" : "ALWAYS_AVAILABLE", activation: "INACTIVE_NOT_ACTIVATED", reasonCodes: ["OPERATION_NOT_ACTIVATED"], values, policyVersions: versions, ...(gated ? { failClosedReason: "OPERATION_NOT_ACTIVATED" as const } : {}) });
      r.readiness.professionallyValidated = readinessBase.professionallyValidated; return r;
    }
  }
  const reviewLate = live.some((h) => h.b.version.reviewDueAt !== undefined && ms(h.b.version.reviewDueAt) <= ms(c.asOf));
  const r = finish(c, op, { decision: gated ? "ALLOWED" : "ALWAYS_AVAILABLE", activation: "ACTIVE", values, policyVersions: versions, reasonCodes: reviewLate ? ["REVIEW_OVERDUE_ALERT"] : [], reportLabel: op.statutory && gated ? "STATUTORY" : "INTERNAL_MANAGEMENT" });
  r.readiness = { technicallyImplemented: op.technicalEvidence ? "YES" : "UNKNOWN", deployed: c.deployed ?? "UNKNOWN", professionallyValidated: readinessBase.professionallyValidated, commerciallyActivated: commercial };
  return r;
}
