// Effective-dated, scoped plan prices (ADR-212 rule 1, D-G): mandatory validFrom, optional validTo, scheduled future versions, deterministic resolution,
// tenant / market / cohort scope, currency and timezone awareness, no overlapping versions of one segment. Pure functions over rows the product stores;
// the product enforces the same invariant in its database (per-segment lock + exclusion constraint) as the second line. Additive: price-book.ts is unchanged.
import { assertMinor } from "./money.ts";
import { PriceBookError, type BillingInterval } from "./price-book.ts";

export interface ScopedPlanPrice {
  edition: string; marketCode: string; interval: BillingInterval; amountMinor: number; currency: string;
  validFrom: Date; validTo: Date | null;
  /** null = applies to every tenant of the market. */
  tenantId?: string | null;
  /** null = applies to every cohort. */
  cohort?: string | null;
  /** IANA zone of the market, informational on stored rows (boundaries are already instants). */
  timezone?: string | null;
  id?: string; supersedesId?: string | null; createdBy?: string; reason?: string;
}
export interface ScopedPriceQuery { edition: string; marketCode: string; interval: BillingInterval; at: Date; tenantId?: string | null; cohort?: string | null }

const t = (d: Date) => d.getTime();
const OPEN = Number.POSITIVE_INFINITY;
const end = (p: Pick<ScopedPlanPrice, "validTo">) => (p.validTo === null ? OPEN : t(p.validTo));
export const segmentKey = (p: Pick<ScopedPlanPrice, "edition" | "marketCode" | "interval" | "tenantId" | "cohort">) =>
  [p.edition, p.marketCode, p.interval, p.tenantId ?? "*", p.cohort ?? "*"].join("|");

/** Two half-open ranges [from, to) overlap. */
export const rangesOverlap = (a: Pick<ScopedPlanPrice, "validFrom" | "validTo">, b: Pick<ScopedPlanPrice, "validFrom" | "validTo">) => t(a.validFrom) < end(b) && t(b.validFrom) < end(a);

function assertDate(d: unknown, what: string): asserts d is Date {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) throw new PriceBookError("PRICE_VALID_FROM_REQUIRED", `${what} is required and must be a valid date`, { field: what });
}
function assertCurrency(c: string) { if (!/^[A-Z]{3}$/.test(c)) throw new PriceBookError("PRICE_CURRENCY_MISMATCH", "currency must be an ISO 4217 code", { currency: c }); }

/**
 * Midnight (00:00 local) of a date-only value in an IANA timezone, as an instant. DST-safe: the offset is resolved at the candidate instant and re-checked.
 * A date-only price boundary ("from 2027-01-01") means the start of that day in the MARKET's zone, never UTC midnight.
 */
export function startOfLocalDay(ymd: string, timeZone: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd); if (!m) throw new PriceBookError("PRICE_VALID_FROM_REQUIRED", "date must be YYYY-MM-DD", { field: "date", value: ymd });
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
  const offsetAt = (ms: number) => { const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return Date.UTC(+p.year!, +p.month! - 1, +p.day!, +p.hour!, +p.minute!, +p.second!) - Math.floor(ms / 1000) * 1000; };
  const wall = Date.UTC(y, mo - 1, d, 0, 0, 0);
  let guess = wall - offsetAt(wall);
  guess = wall - offsetAt(guess);
  if (new Date(Date.UTC(y, mo - 1, d)).getUTCDate() !== d) throw new PriceBookError("PRICE_VALID_FROM_REQUIRED", "not a calendar date", { field: "date", value: ymd });
  return new Date(guess);
}

export interface ScheduleViolation { code: "PRICE_RANGE_INVALID" | "PRICE_OVERLAP" | "PRICE_CURRENCY_MISMATCH"; segment: string; a: number; b?: number }
/** Checks stored rows against the invariants: valid range (validTo after validFrom), no overlap inside a segment, one currency per segment. Returns every violation (empty = healthy). */
export function validatePriceSchedule(rows: readonly ScopedPlanPrice[]): ScheduleViolation[] {
  const out: ScheduleViolation[] = []; const seg = new Map<string, number[]>();
  rows.forEach((r, i) => { const k = segmentKey(r); (seg.get(k) ?? seg.set(k, []).get(k)!).push(i); if (r.validTo !== null && t(r.validTo) <= t(r.validFrom)) out.push({ code: "PRICE_RANGE_INVALID", segment: k, a: i }); });
  for (const [k, idx] of seg) {
    for (let x = 0; x < idx.length; x++) for (let y = x + 1; y < idx.length; y++) {
      const a = rows[idx[x]!]!, b = rows[idx[y]!]!;
      if (rangesOverlap(a, b)) out.push({ code: "PRICE_OVERLAP", segment: k, a: idx[x]!, b: idx[y]! });
      if (a.currency !== b.currency) out.push({ code: "PRICE_CURRENCY_MISMATCH", segment: k, a: idx[x]!, b: idx[y]! });
    }
  }
  return out;
}

/**
 * Deterministic resolution: rows of the market whose scope matches (tenantId / cohort null = wildcard), valid at the instant; the most specific scope wins
 * (tenant+cohort > tenant > cohort > market-wide). Null when none (never zero). Two different rows at the same specificity cannot exist under the
 * invariant; if stored data breaks it, PRICE_AMBIGUOUS is thrown instead of guessing (a price must never depend on row order).
 */
export function resolveScopedPrice(rows: readonly ScopedPlanPrice[], q: ScopedPriceQuery): ScopedPlanPrice | null {
  const hits = rows.filter((r) => r.edition === q.edition && r.marketCode === q.marketCode && r.interval === q.interval
    && (r.tenantId == null || r.tenantId === q.tenantId) && (r.cohort == null || r.cohort === q.cohort) && t(r.validFrom) <= t(q.at) && t(q.at) < end(r));
  if (!hits.length) return null;
  const score = (r: ScopedPlanPrice) => (r.tenantId != null ? 2 : 0) + (r.cohort != null ? 1 : 0);
  const best = Math.max(...hits.map(score)); const top = hits.filter((r) => score(r) === best);
  if (top.length > 1) throw new PriceBookError("PRICE_AMBIGUOUS", "more than one active price version at the same scope", { count: top.length, at: q.at.toISOString() });
  return top[0]!;
}

export type SchedulePriceResult =
  | { kind: "created"; close: ScopedPlanPrice | null; open: ScopedPlanPrice }
  | { kind: "replay"; existing: ScopedPlanPrice };
export interface SchedulePriceInput {
  edition: string; marketCode: string; interval: BillingInterval; amountMinor: number; currency: string;
  /** Mandatory. No default: a missing or invalid value is refused. */
  validFrom: Date; validTo?: Date | null; tenantId?: string | null; cohort?: string | null; timezone?: string | null; actorId?: string; reason?: string;
}
/**
 * Writes a (possibly future) price version. Append-only: no existing row is edited except closing the open predecessor at the new start.
 * - validFrom is mandatory; validTo, when given, must be after validFrom.
 * - Replay: an identical version (same segment, validFrom, validTo, amount, currency) returns { kind: "replay" } and writes nothing (retry safe).
 * - The new range must not overlap any existing row, except that the single open-ended row that STARTS BEFORE validFrom is closed at validFrom.
 *   A later scheduled row is never silently closed or shortened: inserting before it is allowed only when the new row ends at or before its start
 *   (validTo given); otherwise PRICE_OVERLAP.
 * - One currency per segment (PRICE_CURRENCY_MISMATCH).
 */
export function schedulePlanPrice(rows: readonly ScopedPlanPrice[], i: SchedulePriceInput): SchedulePriceResult {
  assertDate(i.validFrom, "validFrom"); assertMinor(i.amountMinor); if (i.amountMinor < 0) throw new PriceBookError("PRICE_NEGATIVE", "a price is >= 0"); assertCurrency(i.currency);
  const validTo = i.validTo ?? null; if (validTo !== null) { assertDate(validTo, "validTo"); if (t(validTo) <= t(i.validFrom)) throw new PriceBookError("PRICE_RANGE_INVALID", "validTo must be after validFrom", { validFrom: i.validFrom.toISOString(), validTo: validTo.toISOString() }); }
  const probe = { edition: i.edition, marketCode: i.marketCode, interval: i.interval, tenantId: i.tenantId ?? null, cohort: i.cohort ?? null };
  const key = segmentKey(probe); const seg = rows.filter((r) => segmentKey(r) === key);
  const same = seg.find((r) => t(r.validFrom) === t(i.validFrom) && end(r) === (validTo === null ? OPEN : t(validTo)) && r.amountMinor === i.amountMinor && r.currency === i.currency);
  if (same) return { kind: "replay", existing: same };
  const cur = seg.find((r) => r.currency !== i.currency); if (cur) throw new PriceBookError("PRICE_CURRENCY_MISMATCH", `segment price is in ${cur.currency}, not ${i.currency}`, { currency: cur.currency });
  const candidate = { ...probe, validFrom: i.validFrom, validTo };
  let close: ScopedPlanPrice | null = null;
  for (const r of seg) {
    if (!rangesOverlap(r, candidate)) continue;
    const closable = r.validTo === null && t(r.validFrom) < t(i.validFrom) && validTo === null && !seg.some((o) => o !== r && t(o.validFrom) > t(i.validFrom));
    if (closable && !close) { close = r; continue; }
    throw new PriceBookError("PRICE_OVERLAP", "the new version overlaps an existing version of the same segment", { existingFrom: r.validFrom.toISOString(), existingTo: r.validTo?.toISOString() ?? null });
  }
  const open: ScopedPlanPrice = { ...probe, amountMinor: i.amountMinor, currency: i.currency, validFrom: i.validFrom, validTo, timezone: i.timezone ?? null, supersedesId: close?.id ?? null, createdBy: i.actorId, reason: i.reason };
  return { kind: "created", close: close ? { ...close, validTo: i.validFrom } : null, open };
}
