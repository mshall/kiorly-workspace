// Readiness-check catalogue and pure evaluators (design section 5). Adapters COMPUTE the facts from their own data (count and value per currency per check); this module decides what
// they mean: which check blocks a hard close, what is material (an EMPTY materiality means every discrepancy is material), what an approver may accept, and whether the period can be
// finalised. It composes the existing `prepareClose` for the check ids that already exist there, per currency, and adds the new ids. No close is ever silent. No I/O.
import { createHash } from "node:crypto";
import { stableJson } from "./audit-chain.ts";
import { prepareClose, type CloseCheckId } from "./financial-close.ts";
import { decideMakerChecker } from "./maker-checker.ts";
import { hasCapability, isCurrency, isMinor, isNonEmpty, type Actor, type PeriodKind } from "./accounting-period-types.ts";

export const READINESS_CHECK_IDS = [
  "UNRECONCILED_PAYMENTS", "PAYMENT_SETTLEMENT_DRIFT", "REVENUE_RECONCILIATION", "MISSING_INVOICES", "EXPENSE_RECONCILIATION", "MISSING_COST_RECORDS", "UNRESOLVED_REFUNDS",
  "PENDING_ADJUSTMENTS", "CASH_DIFFERENCE", "INVENTORY_MISMATCH", "OPEN_RECEIVABLES", "OPEN_PAYABLES", "MIXED_CURRENCY", "CHILD_PERIODS_NOT_CLOSED", "PRIOR_PERIOD_NOT_LOCKED",
  "DOCUMENT_SEQUENCE_GAPS", "AMEND_WITHOUT_HISTORY", "BACKDATED_POSTING",
] as const;
export type ReadinessCheckId = (typeof READINESS_CHECK_IDS)[number];
export type Severity = "BLOCKER" | "WARN" | "INFO";
/** ALWAYS: any item blocks. IF_MATERIAL: blocks when material. POLICY: blocks only if the tenant policy lists it. NEVER: informational. */
export type Blocking = "ALWAYS" | "IF_MATERIAL" | "POLICY" | "NEVER";
export interface CheckDef { id: ReadinessCheckId; severity: Severity; blocking: Blocking; neverExceptable: boolean; fromPrepareClose: boolean; source: string }
const def = (id: ReadinessCheckId, severity: Severity, blocking: Blocking, source: string, neverExceptable = false): CheckDef => ({ id, severity, blocking, neverExceptable, fromPrepareClose: PREPARE_CLOSE_IDS.has(id), source });
const PREPARE_CLOSE_IDS = new Set<string>(["UNRECONCILED_PAYMENTS", "MISSING_INVOICES", "OPEN_RECEIVABLES", "OPEN_PAYABLES", "INVENTORY_MISMATCH", "UNRESOLVED_REFUNDS", "PENDING_ADJUSTMENTS", "MISSING_COST_RECORDS", "CASH_DIFFERENCE", "MIXED_CURRENCY"]);
export const READINESS_CATALOGUE: readonly CheckDef[] = [
  def("UNRECONCILED_PAYMENTS", "BLOCKER", "ALWAYS", "payments not matched to a settlement or deposit"),
  def("PAYMENT_SETTLEMENT_DRIFT", "BLOCKER", "IF_MATERIAL", "settlement file totals versus recorded payments"),
  def("REVENUE_RECONCILIATION", "BLOCKER", "ALWAYS", "closed fingerprint now versus at day close; revenue without invoice or visit"),
  def("MISSING_INVOICES", "BLOCKER", "IF_MATERIAL", "revenue rows without an invoice"),
  def("EXPENSE_RECONCILIATION", "BLOCKER", "IF_MATERIAL", "expenses without approval; drawer expenses versus cash close"),
  def("MISSING_COST_RECORDS", "BLOCKER", "IF_MATERIAL", "expenses without a cost record"),
  def("UNRESOLVED_REFUNDS", "BLOCKER", "ALWAYS", "refunds pending or unsettled"),
  def("PENDING_ADJUSTMENTS", "BLOCKER", "ALWAYS", "adjustments awaiting approval"),
  def("CASH_DIFFERENCE", "BLOCKER", "ALWAYS", "unreviewed cash variance, or an open shift or Z report"),
  def("INVENTORY_MISMATCH", "BLOCKER", "IF_MATERIAL", "stock valuation versus the accounting figure, negative stock, unposted movements"),
  def("OPEN_RECEIVABLES", "INFO", "NEVER", "ageing receivables"),
  def("OPEN_PAYABLES", "INFO", "NEVER", "ageing payables"),
  def("MIXED_CURRENCY", "BLOCKER", "ALWAYS", "an entry whose currency conflicts with its ledger", true),
  def("CHILD_PERIODS_NOT_CLOSED", "BLOCKER", "ALWAYS", "a child day or branch period not soft-closed"),
  def("PRIOR_PERIOD_NOT_LOCKED", "BLOCKER", "ALWAYS", "the previous period of the same kind is not locked"),
  def("DOCUMENT_SEQUENCE_GAPS", "WARN", "POLICY", "missing document numbers"),
  def("AMEND_WITHOUT_HISTORY", "BLOCKER", "ALWAYS", "a posted row changed with no history row (bypass signal)", true),
  def("BACKDATED_POSTING", "BLOCKER", "ALWAYS", "rows created outside their period without a reopen request id"),
];
const BY_ID = new Map(READINESS_CATALOGUE.map((d) => [d.id, d]));
export const checkDef = (id: ReadinessCheckId): CheckDef | undefined => BY_ID.get(id);

export interface ReadinessFact { check: ReadinessCheckId; currency: string; count: number; valueMinor: number }
export interface AcceptedException { check: ReadinessCheckId; currency: string; amountMinor: number; justification: string; acceptedBy: Actor; expiresAtMs: number }
export interface ReadinessPolicy { materialityMinorByCurrency: Record<string, number>; exceptableChecks: readonly ReadinessCheckId[]; blockingWarnChecks: readonly ReadinessCheckId[] }
export interface ReadinessInput {
  periodKind: PeriodKind; periodLabel: string; facts: readonly ReadinessFact[];
  notApplicable?: readonly ReadinessCheckId[]; // e.g. INVENTORY_MISMATCH where the product has no stock
  policy: ReadinessPolicy; exceptions?: readonly AcceptedException[];
  preparerId: string; nowMs: number;
}
export interface CheckResult { check: ReadinessCheckId; severity: Severity; currency: string; count: number; valueMinor: number; material: boolean; blocks: boolean; excepted: boolean }
export type NotCloseableReason = "INVALID_FACTS" | "NOT_EVALUATED" | "UNRESOLVED_BLOCKERS" | "NONE";
export interface ReadinessReport {
  results: CheckResult[]; blockers: CheckResult[]; exceptedBlockers: CheckResult[]; warnings: CheckResult[]; informational: CheckResult[];
  notEvaluated: ReadinessCheckId[]; invalidFacts: number; totalsByCurrency: Record<string, { count: number; valueMinor: number }>;
  canFinalise: boolean; reason: NotCloseableReason; inputFingerprint: string;
}
const factOk = (f: ReadinessFact): boolean => !!checkDef(f.check) && isCurrency(f.currency) && Number.isSafeInteger(f.count) && f.count >= 0 && isMinor(f.valueMinor);
const sortFacts = (fs: readonly ReadinessFact[]) => [...fs].sort((a, b) => (a.check < b.check ? -1 : a.check > b.check ? 1 : a.currency < b.currency ? -1 : a.currency > b.currency ? 1 : 0));

/** Deterministic fingerprint of the INPUTS of a readiness run (kind, label, facts, applicability, materiality). Exceptions and the clock are not part of it, so freshness compares like with like. */
export function readinessFingerprint(i: Pick<ReadinessInput, "periodKind" | "periodLabel" | "facts" | "notApplicable"> & { policy: Pick<ReadinessPolicy, "materialityMinorByCurrency"> }): string {
  const mat = Object.fromEntries(Object.entries(i.policy.materialityMinorByCurrency).sort(([a], [b]) => (a < b ? -1 : 1)));
  return createHash("sha256").update(stableJson([i.periodKind, i.periodLabel, sortFacts(i.facts).map((f) => [f.check, f.currency, f.count, f.valueMinor]), [...(i.notApplicable ?? [])].sort(), mat])).digest("hex");
}

/** Material for the ids prepareClose knows is decided BY prepareClose, per currency; EMPTY materiality for a currency means materiality 0, so every discrepancy is material (fail closed). */
function materialMap(facts: readonly ReadinessFact[], policy: ReadinessPolicy, preparerId: string): Map<string, boolean> {
  const out = new Map<string, boolean>();
  for (const cur of [...new Set(facts.map((f) => f.currency))].sort()) {
    const counts: Partial<Record<CloseCheckId, number>> = {}; const valueMinor: Partial<Record<CloseCheckId, number>> = {};
    for (const f of facts) if (f.currency === cur && PREPARE_CLOSE_IDS.has(f.check)) { counts[f.check as CloseCheckId] = (counts[f.check as CloseCheckId] ?? 0) + f.count; valueMinor[f.check as CloseCheckId] = (valueMinor[f.check as CloseCheckId] ?? 0) + Math.abs(f.valueMinor); }
    const mat = policy.materialityMinorByCurrency[cur];
    const r = prepareClose({ period: "readiness", currency: cur, counts, valueMinor, materialityMinor: mat !== undefined && mat > 0 ? mat : 0, openedBy: preparerId });
    for (const b of r.blockers) out.set(`${b.check}|${cur}`, b.material);
  }
  return out;
}
const newIdMaterial = (count: number, abs: number, mat: number | undefined): boolean => count > 0 && (!(mat !== undefined && mat > 0) || abs >= mat || abs === 0);

export function evaluateReadiness(i: ReadinessInput): ReadinessReport {
  const valid = i.facts.filter(factOk); const invalidFacts = i.facts.length - valid.length;
  const ex = i.exceptions ?? [];
  const mm = materialMap(valid, i.policy, i.preparerId);
  const results: CheckResult[] = [];
  for (const f of sortFacts(valid)) {
    const d = checkDef(f.check)!; const abs = Math.abs(f.valueMinor);
    const material = f.count === 0 ? false : d.fromPrepareClose ? (mm.get(`${f.check}|${f.currency}`) ?? (d.severity === "INFO" ? false : true)) : newIdMaterial(f.count, abs, i.policy.materialityMinorByCurrency[f.currency]);
    const policyBlocks = d.blocking === "POLICY" && i.policy.blockingWarnChecks.includes(f.check);
    const blocks = f.count > 0 && (d.blocking === "ALWAYS" || (d.blocking === "IF_MATERIAL" && material) || policyBlocks);
    const excepted = blocks && ex.some((e) => covers(e, f, d, i));
    results.push({ check: f.check, severity: d.severity, currency: f.currency, count: f.count, valueMinor: f.valueMinor, material, blocks, excepted });
  }
  const na = new Set(i.notApplicable ?? []);
  const seen = new Set(valid.map((f) => f.check));
  const notEvaluated = READINESS_CATALOGUE.filter((d) => d.severity === "BLOCKER" && !na.has(d.id) && !seen.has(d.id)).map((d) => d.id);
  const blockers = results.filter((r) => r.blocks && !r.excepted);
  const exceptedBlockers = results.filter((r) => r.blocks && r.excepted);
  const warnings = results.filter((r) => r.severity === "WARN" && r.count > 0 && !r.blocks);
  const informational = results.filter((r) => r.severity === "INFO" && r.count > 0);
  const totalsByCurrency: Record<string, { count: number; valueMinor: number }> = {};
  for (const r of results) { const t = (totalsByCurrency[r.currency] ??= { count: 0, valueMinor: 0 }); t.count += r.count; t.valueMinor += r.valueMinor; }
  const reason: NotCloseableReason = invalidFacts > 0 ? "INVALID_FACTS" : notEvaluated.length > 0 ? "NOT_EVALUATED" : blockers.length > 0 ? "UNRESOLVED_BLOCKERS" : "NONE";
  return { results, blockers, exceptedBlockers, warnings, informational, notEvaluated, invalidFacts, totalsByCurrency, canFinalise: reason === "NONE", reason, inputFingerprint: readinessFingerprint(i) };
}

function covers(e: AcceptedException, f: ReadinessFact, d: CheckDef, i: ReadinessInput): boolean {
  return e.check === f.check && e.currency === f.currency && !d.neverExceptable && i.policy.exceptableChecks.includes(f.check) && isNonEmpty(e.justification) && isMinor(e.amountMinor) && e.amountMinor >= Math.abs(f.valueMinor)
    && e.expiresAtMs > i.nowMs && e.acceptedBy.id !== i.preparerId && hasCapability(e.acceptedBy.role, "APPROVE");
}

export type ExceptionCode = "CHECK_NEVER_EXCEPTABLE" | "CHECK_NOT_EXCEPTABLE_BY_POLICY" | "JUSTIFICATION_REQUIRED" | "INVALID_AMOUNT" | "EXPIRY_NOT_IN_FUTURE" | "NOT_A_BLOCKER" | "CHECKER_LACKS_ROLE" | "MAKER_CANNOT_CHECK" | "NOT_PENDING";
/** Accepting a named blocker for this close: a different qualified approver, a justification, an expiry, an amount per currency; AMEND_WITHOUT_HISTORY and MIXED_CURRENCY are never exceptable. */
export function acceptException(p: { check: ReadinessCheckId; currency: string; amountMinor: number; justification: string; expiresAtMs: number }, by: Actor, preparerId: string, policy: Pick<ReadinessPolicy, "exceptableChecks">, nowMs: number): { ok: true; exception: AcceptedException } | { ok: false; code: ExceptionCode } {
  const d = checkDef(p.check);
  if (!d || d.severity === "INFO") return { ok: false, code: "NOT_A_BLOCKER" };
  if (d.neverExceptable) return { ok: false, code: "CHECK_NEVER_EXCEPTABLE" };
  if (!policy.exceptableChecks.includes(p.check)) return { ok: false, code: "CHECK_NOT_EXCEPTABLE_BY_POLICY" };
  if (!isNonEmpty(p.justification)) return { ok: false, code: "JUSTIFICATION_REQUIRED" };
  if (!isCurrency(p.currency) || !isMinor(p.amountMinor) || p.amountMinor < 0) return { ok: false, code: "INVALID_AMOUNT" };
  if (!Number.isFinite(p.expiresAtMs) || p.expiresAtMs <= nowMs) return { ok: false, code: "EXPIRY_NOT_IN_FUTURE" };
  const v = decideMakerChecker({ state: "PENDING", makerId: preparerId }, { id: by.id, qualified: hasCapability(by.role, "APPROVE") }, "PENDING");
  if (!v.ok) return { ok: false, code: v.code };
  return { ok: true, exception: { check: p.check, currency: p.currency, amountMinor: p.amountMinor, justification: p.justification.trim(), acceptedBy: by, expiresAtMs: p.expiresAtMs } };
}
