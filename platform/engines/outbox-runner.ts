// E39/E46 transactional outbox, async runtime over a store port (G-P1-04: one outbox state machine instead of a copy per product).
// A product enqueues INSIDE the transaction of its state change (the event exists iff the change committed), once per (orgId, dedupeKey),
// and never writes an envelope that fails its contract check. Delivery claims each due row with a lease (parallel workers never send the
// same row twice; a crash lets the lease expire), retries with capped exponential backoff and, after the fast attempt budget (maxAttempts),
// DEFERS a retryable failure: the row stays PENDING on a slower cadence so events outlive a long receiver outage. It is parked as FAILED
// (the outbound dead-letter queue) only when the receiver refuses permanently or the row is older than the deadAfterMs horizon
// (default 72 h, from horizonStartedAt after a replay, else occurredAt). An operator replay resets only FAILED rows of ONE organisation
// and restarts that horizon. Receivers de-duplicate on eventId.
// Pure logic: no framework, no database client, no network. The product keeps a store adapter and its sender (signing, transport).

export type OutboxState = "PENDING" | "SENT" | "FAILED";
export interface OutboxEnvelope { eventId: string; type: string; aggregateType: string; aggregateId: string; target: string; occurredAt: string; data: Record<string, unknown> }
export interface OutboxRow {
  id: string; orgId: string; type: string; payload: unknown; attempts: number;
  /** Optional start of the wall-clock horizon (ISO string or Date). Falls back to the payload envelope's occurredAt. */
  occurredAt?: string | Date;
  /** Optional replay anchor: set to the replay time by resetFailed so a replayed row gets a fresh horizon. */
  horizonStartedAt?: string | Date | null;
}
export interface OutboxInsert { id: string; orgId: string; type: string; aggregateType: string; aggregateId: string; target: string; dedupeKey: string; payload: OutboxEnvelope }

export interface OutboxStore<Tx = unknown> {
  /** The row already stored for (orgId, dedupeKey), read in `tx` when given. */
  findByDedupe(orgId: string, dedupeKey: string, tx?: Tx): Promise<{ id: string } | null>;
  /** Insert one PENDING row in `tx` when given (the caller's business transaction). */
  insert(row: OutboxInsert, tx?: Tx): Promise<void>;
  /** PENDING rows due at `now` (nextAttemptAt null or <= now), oldest first. */
  findDue(now: Date, limit: number): Promise<OutboxRow[]>;
  /** Compare-and-set claim: push nextAttemptAt to `leaseUntil` only if the row is still PENDING and due at `now`. True when this caller won. */
  claim(id: string, now: Date, leaseUntil: Date): Promise<boolean>;
  markSent(id: string, at: Date, attempts: number): Promise<void>;
  markFailed(id: string, attempts: number, nextAttemptAt: Date, error: string, dead: boolean): Promise<void>;
  /** Reset FAILED rows of this org among `ids` to PENDING, attempts 0, due now. Returns how many. */
  resetFailed(orgId: string, ids: string[], now: Date): Promise<number>;
  /** True when an error is a unique violation on (orgId, dedupeKey) (a concurrent enqueue won). Optional. */
  isDuplicateError?(err: unknown): boolean;
}

export interface OutboxPolicy {
  maxAttempts: number; leaseMs: number; backoffMs: (attempts: number) => number; claim: boolean;
  /** Wall-clock horizon after which a retryable failure is dead-lettered (default 72 h). */
  deadAfterMs?: number;
  /** Classifies a send error as permanent (dead-letter at once). Default recognises OutboxPermanentFailure and errors with retryable === false. */
  isPermanent?: (err: unknown) => boolean;
}
/** Default dead-letter horizon for retryable failures: 72 hours from the row's occurredAt (or replay anchor). */
export const OUTBOX_DEAD_AFTER_MS = 72 * 60 * 60 * 1000;
/** 8 fast attempts (2^n seconds capped at 10 minutes) then deferred slow retries every 10 minutes until the 72 h horizon; 2-minute claim lease. */
export const defaultOutboxPolicy = (): OutboxPolicy => ({ maxAttempts: 8, leaseMs: 120_000, backoffMs: (a) => Math.min(2 ** a, 600) * 1000, claim: true, deadAfterMs: OUTBOX_DEAD_AFTER_MS });

/** A send error a retry cannot fix (for example a receiver 4xx refusal): the row is dead-lettered at once. */
export class OutboxPermanentFailure extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) { super(message); this.name = "OutboxPermanentFailure"; this.status = status; }
}
/** Default permanent-error classifier of deliverDue (override with policy.isPermanent). */
export const isPermanentOutboxError = (err: unknown): boolean => err instanceof OutboxPermanentFailure || (typeof err === "object" && err !== null && (err as { retryable?: unknown }).retryable === false);

export type Validate = (type: string, envelope: OutboxEnvelope) => { valid: boolean; errors?: unknown };
export class OutboxContractViolation extends Error {
  readonly type: string; readonly errors: unknown;
  constructor(type: string, errors: unknown) { super(`Outbound ${type} does not match the event contract`); this.name = "OutboxContractViolation"; this.type = type; this.errors = errors; }
}

export interface EnqueueInput { orgId: string; type: string; aggregateType: string; aggregateId: string; target: string; dedupeKey: string; data: Record<string, unknown> }

/** Enqueue once per (orgId, dedupeKey), fail closed on a contract violation (nothing is written). Run it inside the business transaction. */
export async function enqueueOnce<Tx>(store: OutboxStore<Tx>, input: EnqueueInput, deps: { validate: Validate; newId: () => string; now?: () => Date }, tx?: Tx): Promise<{ id: string; created: boolean }> {
  const existing = await store.findByDedupe(input.orgId, input.dedupeKey, tx);
  if (existing) return { id: existing.id, created: false };
  const id = deps.newId();
  const envelope: OutboxEnvelope = { eventId: id, type: input.type, aggregateType: input.aggregateType, aggregateId: input.aggregateId, target: input.target, occurredAt: (deps.now?.() ?? new Date()).toISOString(), data: input.data };
  const v = deps.validate(input.type, envelope);
  if (!v.valid) throw new OutboxContractViolation(input.type, v.errors);
  try {
    await store.insert({ id, orgId: input.orgId, type: input.type, aggregateType: input.aggregateType, aggregateId: input.aggregateId, target: input.target, dedupeKey: input.dedupeKey, payload: envelope }, tx);
  } catch (err) {
    if (!store.isDuplicateError?.(err)) throw err;
    const won = await store.findByDedupe(input.orgId, input.dedupeKey);
    if (!won) throw err;
    return { id: won.id, created: false };
  }
  return { id, created: true };
}

export interface DeliverReport {
  sent: number;
  /** Every row whose send threw this pass (dead and deferred included). */
  failed: number;
  /** Rows parked as FAILED (permanent refusal or past the horizon) this pass; onDead was called for each. */
  dead: number;
  skipped: number;
  /** Retryable failures at or past maxAttempts that stay PENDING on the slow cadence (subset of failed): the deferred result. */
  deferred: number;
}
const errText = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 500);
const parseHorizonMs = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v instanceof Date && Number.isFinite(v.getTime())) return v.getTime();
  if (typeof v === "string" && v.trim()) { const t = Date.parse(v); return Number.isFinite(t) ? t : null; }
  return null;
};
/** Horizon origin of a row: the replay anchor when present, else the row's occurredAt, else the payload envelope's occurredAt. */
const horizonStartMs = (row: OutboxRow): number | null => parseHorizonMs(row.horizonStartedAt) ?? parseHorizonMs(row.occurredAt) ?? parseHorizonMs((row.payload as { occurredAt?: unknown } | null)?.occurredAt);

/**
 * Deliver due rows with `send` (throws = retryable failure unless OutboxPermanentFailure / policy.isPermanent).
 * Each row is claimed first, so concurrent runs deliver it once. After maxAttempts a retryable failure is
 * DEFERRED (still PENDING, reported in `deferred`) instead of dead-lettered; the row keeps retrying on the
 * backoffMs cadence until delivered, refused permanently, or past deadAfterMs.
 */
export async function deliverDue(store: OutboxStore, send: (row: OutboxRow) => Promise<void>, opts: { policy?: Partial<OutboxPolicy>; now?: () => Date; limit?: number; onDead?: (row: OutboxRow, attempts: number) => Promise<void> } = {}): Promise<DeliverReport> {
  const p = { ...defaultOutboxPolicy(), ...opts.policy }; const now = opts.now ?? (() => new Date());
  const deadAfterMs = p.deadAfterMs ?? OUTBOX_DEAD_AFTER_MS;
  const permanent = p.isPermanent ?? isPermanentOutboxError;
  const r: DeliverReport = { sent: 0, failed: 0, dead: 0, skipped: 0, deferred: 0 };
  for (const row of await store.findDue(now(), opts.limit ?? 50)) {
    if (p.claim) {
      const t = now();
      if (!(await store.claim(row.id, t, new Date(t.getTime() + p.leaseMs)))) { r.skipped++; continue; }
    }
    const attempts = row.attempts + 1;
    try {
      await send(row);
      await store.markSent(row.id, now(), attempts); r.sent++;
    } catch (err) {
      const at = now();
      const started = horizonStartMs(row);
      const dead = permanent(err) || (started != null && at.getTime() - started >= deadAfterMs);
      const deferred = !dead && attempts >= p.maxAttempts;
      await store.markFailed(row.id, attempts, new Date(at.getTime() + p.backoffMs(attempts)), errText(err), dead);
      r.failed++;
      if (dead) { r.dead++; await opts.onDead?.(row, attempts); }
      else if (deferred) r.deferred++;
    }
  }
  return r;
}

/** Operator replay of the outbound dead-letter queue, scoped to one organisation. The caller audits the result. */
export async function replayFailed(store: OutboxStore, orgId: string, ids: string[], now: () => Date = () => new Date()): Promise<{ reset: number; requested: number }> {
  const unique = [...new Set(ids)];
  return { reset: unique.length ? await store.resetFailed(orgId, unique, now()) : 0, requested: ids.length };
}

/** In-memory store for tests and the reference behaviour. */
export class MemoryOutboxStore implements OutboxStore {
  readonly rows = new Map<string, OutboxInsert & { status: OutboxState; attempts: number; nextAttemptAt: Date | null; lastError: string | null; sentAt: Date | null; horizonStartedAt: string | null }>();
  async findByDedupe(orgId: string, dedupeKey: string) { for (const r of this.rows.values()) if (r.orgId === orgId && r.dedupeKey === dedupeKey) return { id: r.id }; return null; }
  async insert(row: OutboxInsert) {
    for (const r of this.rows.values()) if (r.orgId === row.orgId && r.dedupeKey === row.dedupeKey) throw Object.assign(new Error("duplicate"), { code: "DUP" });
    this.rows.set(row.id, { ...row, status: "PENDING", attempts: 0, nextAttemptAt: null, lastError: null, sentAt: null, horizonStartedAt: null });
  }
  isDuplicateError(err: unknown) { return (err as { code?: string })?.code === "DUP"; }
  async findDue(now: Date, limit: number) {
    return [...this.rows.values()].filter((r) => r.status === "PENDING" && (!r.nextAttemptAt || r.nextAttemptAt <= now)).slice(0, limit).map((r) => ({ id: r.id, orgId: r.orgId, type: r.type, payload: r.payload, attempts: r.attempts, occurredAt: r.payload.occurredAt, horizonStartedAt: r.horizonStartedAt }));
  }
  async claim(id: string, now: Date, leaseUntil: Date) {
    const r = this.rows.get(id); if (!r || r.status !== "PENDING" || (r.nextAttemptAt && r.nextAttemptAt > now)) return false;
    r.nextAttemptAt = leaseUntil; return true;
  }
  async markSent(id: string, at: Date, attempts: number) { const r = this.rows.get(id)!; Object.assign(r, { status: "SENT", sentAt: at, attempts, lastError: null }); }
  async markFailed(id: string, attempts: number, nextAttemptAt: Date, error: string, dead: boolean) { const r = this.rows.get(id)!; Object.assign(r, { attempts, nextAttemptAt, lastError: error, status: dead ? "FAILED" : "PENDING" }); }
  async resetFailed(orgId: string, ids: string[], now: Date) {
    let n = 0; for (const id of ids) { const r = this.rows.get(id); if (r && r.orgId === orgId && r.status === "FAILED") { Object.assign(r, { status: "PENDING", attempts: 0, nextAttemptAt: now, lastError: null, horizonStartedAt: now.toISOString() }); n++; } }
    return n;
  }
}
