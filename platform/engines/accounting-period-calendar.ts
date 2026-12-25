// Period kinds, tenant fiscal calendars and IANA time-zone boundary math. Pure and deterministic: callers pass instants (epoch ms) and local dates, nothing reads a clock.
// No default calendar exists: without one, only DAILY_OPERATIONAL periods can be generated and month/quarter/year close stay INACTIVE (never Jan to Dec by assumption).
// A period stores its local dates AND the resolved UTC instants as a half-open interval [startsAtMs, endsAtMs); posting resolves against the stored instants, never a recomputed rule.
import { addDays, compareDates, isIsoDate } from "./day-math.ts";
import { isNonEmpty, type LocalDate, type PeriodKind } from "./accounting-period-types.ts";

const HOUR = 3_600_000;
export const MIN_YEAR = 1900;
export const MAX_YEAR = 2200;

// ---------------------------------------------------------------------------------------------------- time zones
const FORMATTERS = new Map<string, Intl.DateTimeFormat>();
const formatter = (tz: string): Intl.DateTimeFormat => {
  let f = FORMATTERS.get(tz);
  if (!f) { f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }); FORMATTERS.set(tz, f); }
  return f;
};
/** An IANA zone name ("Africa/Cairo", "UTC"); fixed offsets such as "+02:00" are not IANA zones and are refused. */
export function isValidTimeZone(tz: unknown): tz is string {
  if (!isNonEmpty(tz) || !/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/.test(tz)) return false;
  try { formatter(tz); return true; } catch { return false; }
}
/** UTC offset (ms, east positive) in force at an instant. Whole-second resolution. */
export function utcOffsetMs(instantMs: number, tz: string): number {
  if (!Number.isFinite(instantMs)) throw new RangeError("instant must be a finite number of epoch milliseconds");
  const s = Math.floor(instantMs / 1000) * 1000;
  const p: Record<string, number> = {};
  for (const x of formatter(tz).formatToParts(new Date(s))) if (x.type !== "literal") p[x.type] = Number(x.value);
  return Date.UTC(p.year!, p.month! - 1, p.day!, (p.hour as number) % 24, p.minute!, p.second!) - s;
}
export const localDateOfInstant = (instantMs: number, tz: string): LocalDate => new Date(instantMs + utcOffsetMs(instantMs, tz)).toISOString().slice(0, 10);
/** Local wall-clock reading of an instant, "YYYY-MM-DDTHH:MM:SS.mmm" (no zone suffix). */
export const localDateTimeOfInstant = (instantMs: number, tz: string): string => new Date(instantMs + utcOffsetMs(instantMs, tz)).toISOString().slice(0, 23);

const dayMs = (d: LocalDate): number => { const [y, m, dd] = d.split("-").map(Number); return Date.UTC(y!, m! - 1, dd!); };
/**
 * First instant of a local calendar day. Exact across daylight-saving changes: a day whose midnight does not exist (spring-forward at 00:00) starts at the
 * transition; a day whose midnight happens twice (fall-back) starts at the first one. A 23 or 25 hour day is a normal day with those two instants.
 */
export function startOfLocalDayMs(date: LocalDate, tz: string): number {
  if (!isIsoDate(date)) throw new RangeError("date must be a calendar date YYYY-MM-DD");
  const W = dayMs(date);
  const lo = W - 26 * HOUR; const hi = W + 14 * HOUR; // every real offset (-12h..+14h) puts the day start inside this window
  const oLo = utcOffsetMs(lo, tz); const oHi = utcOffsetMs(hi, tz);
  if (oLo === oHi) return W - oLo;
  let a = lo; let b = hi; // locate the transition instant (whole seconds)
  while (b - a > 1000) { const mid = Math.floor((a + b) / 2000) * 1000; if (utcOffsetMs(mid, tz) === oLo) a = mid; else b = mid; }
  const tr = b;
  const early = W - oLo; if (early < tr) return early; // the old offset still applies at the wall-clock midnight
  const late = W - oHi; if (late >= tr) return late; // the new offset applies
  return tr; // midnight falls inside the gap: the day starts at the transition
}

// ---------------------------------------------------------------------------------------------------- spans
export interface PeriodSpan {
  kind: PeriodKind; label: string;
  localStart: LocalDate; localEnd: LocalDate; // [localStart, localEnd)
  startsAtMs: number; endsAtMs: number; // [startsAtMs, endsAtMs) UTC instants resolved when the period was created
  timeZone: string; calendarVersion: number | null; parentLabel: string | null;
}
const span = (kind: PeriodKind, label: string, localStart: LocalDate, localEnd: LocalDate, tz: string, calendarVersion: number | null, parentLabel: string | null): PeriodSpan =>
  ({ kind, label, localStart, localEnd, startsAtMs: startOfLocalDayMs(localStart, tz), endsAtMs: startOfLocalDayMs(localEnd, tz), timeZone: tz, calendarVersion, parentLabel });

/** The operational trading day containing an instant, in the clinic or ledger zone (no fiscal calendar needed). */
export function dailyPeriodOf(instantMs: number, tz: string): PeriodSpan {
  const d = localDateOfInstant(instantMs, tz);
  return span("DAILY_OPERATIONAL", d, d, addDays(d, 1), tz, null, null);
}
export const dailyPeriodForDate = (date: LocalDate, tz: string): PeriodSpan => span("DAILY_OPERATIONAL", date, date, addDays(date, 1), tz, null, null);

// ---------------------------------------------------------------------------------------------------- fiscal calendars
export type PeriodPattern =
  | { kind: "CALENDAR_MONTHS"; yearStartMonth: number; yearStartDay: number } // day 1..28 so no month ever clamps
  | { kind: "WEEK_PATTERN"; weeksPerPeriod: number[]; yearStarts: LocalDate[] }; // e.g. [4,4,5,...]; explicit anchored year starts, the last period absorbs any 53rd week
export interface FiscalCalendar {
  version: number; effectiveFrom: LocalDate; timeZone: string; pattern: PeriodPattern;
  quarterSizes?: number[]; // consecutive month-periods per quarter; absent means QUARTER periods are not generated
  yearLabel: "START_YEAR" | "END_YEAR";
}
export type CalendarCode = "INVALID_VERSION" | "INVALID_EFFECTIVE_FROM" | "INVALID_TIME_ZONE" | "INVALID_YEAR_START" | "INVALID_PATTERN" | "INVALID_QUARTERS" | "INVALID_YEAR_LABEL";
export function validateFiscalCalendar(c: FiscalCalendar): { ok: true } | { ok: false; codes: CalendarCode[] } {
  const codes: CalendarCode[] = [];
  if (!Number.isInteger(c.version) || c.version < 1) codes.push("INVALID_VERSION");
  if (!isIsoDate(c.effectiveFrom)) codes.push("INVALID_EFFECTIVE_FROM");
  if (!isValidTimeZone(c.timeZone)) codes.push("INVALID_TIME_ZONE");
  if (c.yearLabel !== "START_YEAR" && c.yearLabel !== "END_YEAR") codes.push("INVALID_YEAR_LABEL");
  const p = c.pattern; let months = 0;
  if (p?.kind === "CALENDAR_MONTHS") {
    if (!Number.isInteger(p.yearStartMonth) || p.yearStartMonth < 1 || p.yearStartMonth > 12 || !Number.isInteger(p.yearStartDay) || p.yearStartDay < 1 || p.yearStartDay > 28) codes.push("INVALID_YEAR_START");
    months = 12;
  } else if (p?.kind === "WEEK_PATTERN") {
    const w = p.weeksPerPeriod;
    if (!Array.isArray(w) || w.length < 1 || w.some((x) => !Number.isInteger(x) || x < 1) || !Array.isArray(p.yearStarts) || p.yearStarts.length < 2 || p.yearStarts.some((d) => !isIsoDate(d))) codes.push("INVALID_PATTERN");
    else {
      months = w.length; const days = w.reduce((a, b) => a + b, 0) * 7;
      for (let i = 0; i + 1 < p.yearStarts.length; i++) { const gap = (dayMs(p.yearStarts[i + 1]!) - dayMs(p.yearStarts[i]!)) / 86_400_000; if (gap < days || gap >= days + 14) { codes.push("INVALID_PATTERN"); break; } }
    }
  } else codes.push("INVALID_PATTERN");
  if (c.quarterSizes !== undefined && (!Array.isArray(c.quarterSizes) || c.quarterSizes.some((x) => !Number.isInteger(x) || x < 1) || (months > 0 && c.quarterSizes.reduce((a, b) => a + b, 0) !== months))) codes.push("INVALID_QUARTERS");
  return codes.length ? { ok: false, codes } : { ok: true };
}

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const ymd = (y: number, m: number, d: number): LocalDate => `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
const yearOf = (d: LocalDate) => Number(d.slice(0, 4));
const startsOfYear = (c: FiscalCalendar, startYear: number): LocalDate[] | null => {
  const p = c.pattern;
  if (p.kind === "CALENDAR_MONTHS") { // 13 boundaries: 12 month starts plus the next year start
    const out: LocalDate[] = [];
    for (let k = 0; k <= 12; k++) { const m0 = p.yearStartMonth - 1 + k; out.push(ymd(startYear + Math.floor(m0 / 12), (m0 % 12) + 1, p.yearStartDay)); }
    return out;
  }
  const i = p.yearStarts.findIndex((d) => yearOf(d) === startYear);
  if (i < 0 || i + 1 >= p.yearStarts.length) return null;
  const out: LocalDate[] = [p.yearStarts[i]!]; let cur = p.yearStarts[i]!;
  p.weeksPerPeriod.forEach((w, k) => { cur = addDays(cur, w * 7); out.push(k === p.weeksPerPeriod.length - 1 ? p.yearStarts[i + 1]! : cur); });
  return out;
};
/** The fiscal year (identified by the calendar year in which it STARTS) containing a local date, or null when the calendar does not define it. */
export function fiscalYearStartYearOf(c: FiscalCalendar, date: LocalDate): number | null {
  if (!isIsoDate(date)) return null;
  const p = c.pattern;
  if (p.kind === "CALENDAR_MONTHS") { const y = yearOf(date); return compareDates(ymd(y, p.yearStartMonth, p.yearStartDay), date) <= 0 ? y : y - 1; }
  for (let i = 0; i + 1 < p.yearStarts.length; i++) if (compareDates(p.yearStarts[i]!, date) <= 0 && compareDates(date, p.yearStarts[i + 1]!) < 0) return yearOf(p.yearStarts[i]!);
  return null;
}
export function fiscalYearLabel(c: FiscalCalendar, startYear: number): string {
  const b = startsOfYear(c, startYear); if (!b) return String(startYear);
  return String(c.yearLabel === "START_YEAR" ? startYear : yearOf(addDays(b[b.length - 1]!, -1)));
}
export type GenerateCode = "CALENDAR_INVALID" | "YEAR_NOT_DEFINED";
/** All formal periods of one fiscal year: the FISCAL_YEAR, its QUARTERs (when the calendar defines them) and its MONTHs (calendar months or week-pattern periods), each with stored UTC instants. Idempotent: same input, same output. */
export function generateFiscalYear(c: FiscalCalendar, startYear: number): { ok: true; periods: PeriodSpan[] } | { ok: false; code: GenerateCode } {
  if (!validateFiscalCalendar(c).ok) return { ok: false, code: "CALENDAR_INVALID" };
  if (!Number.isInteger(startYear) || startYear < MIN_YEAR || startYear > MAX_YEAR) return { ok: false, code: "YEAR_NOT_DEFINED" };
  const b = startsOfYear(c, startYear); if (!b) return { ok: false, code: "YEAR_NOT_DEFINED" };
  const label = fiscalYearLabel(c, startYear); const fy = `FY${label}`;
  const out: PeriodSpan[] = [span("FISCAL_YEAR", fy, b[0]!, b[b.length - 1]!, c.timeZone, c.version, null)];
  const qOf: string[] = [];
  if (c.quarterSizes) { let at = 0; c.quarterSizes.forEach((n, qi) => { const q = `${fy}-Q${qi + 1}`; for (let k = 0; k < n; k++) qOf.push(q); out.push(span("QUARTER", q, b[at]!, b[at + n]!, c.timeZone, c.version, fy)); at += n; }); }
  for (let k = 0; k + 1 < b.length; k++) out.push(span("MONTH", `${fy}-P${pad(k + 1)}`, b[k]!, b[k + 1]!, c.timeZone, c.version, qOf[k] ?? fy));
  return { ok: true, periods: out };
}
/** The calendar version in force on a local date (latest effectiveFrom not after it), or null when no calendar applies: month, quarter and year close stay INACTIVE. */
export function selectCalendar(calendars: readonly FiscalCalendar[], date: LocalDate): FiscalCalendar | null {
  let best: FiscalCalendar | null = null;
  for (const c of calendars) {
    if (!validateFiscalCalendar(c).ok || compareDates(c.effectiveFrom, date) > 0) continue;
    if (!best || compareDates(c.effectiveFrom, best.effectiveFrom) > 0 || (c.effectiveFrom === best.effectiveFrom && c.version > best.version)) best = c;
  }
  return best;
}
export type CalendarChangeCode = "NEXT_CALENDAR_INVALID" | "VERSION_NOT_NEXT" | "CHANGE_NOT_IN_FUTURE" | "CHANGE_NOT_AT_PERIOD_START";
/** A change of zone or calendar is a new version effective from a FUTURE period start; periods already created keep their stored boundaries. */
export function validateCalendarChange(prev: FiscalCalendar | null, next: FiscalCalendar, todayLocal: LocalDate): { ok: true } | { ok: false; code: CalendarChangeCode } {
  if (!validateFiscalCalendar(next).ok) return { ok: false, code: "NEXT_CALENDAR_INVALID" };
  if (prev && next.version !== prev.version + 1) return { ok: false, code: "VERSION_NOT_NEXT" };
  if (compareDates(next.effectiveFrom, todayLocal) <= 0) return { ok: false, code: "CHANGE_NOT_IN_FUTURE" };
  if (!prev) return { ok: true };
  const y = fiscalYearStartYearOf(prev, next.effectiveFrom); if (y === null) return { ok: false, code: "CHANGE_NOT_AT_PERIOD_START" };
  const g = generateFiscalYear(prev, y);
  if (!g.ok || !g.periods.some((p) => p.kind !== "DAILY_OPERATIONAL" && p.localStart === next.effectiveFrom)) return { ok: false, code: "CHANGE_NOT_AT_PERIOD_START" };
  return { ok: true };
}

// ---------------------------------------------------------------------------------------------------- custom periods and lookup
export type CustomPeriodCode = "INVALID_LABEL" | "INVALID_DATES" | "INVALID_TIME_ZONE" | "CUSTOM_PERIOD_OVERLAP";
export const overlaps = (a: Pick<PeriodSpan, "startsAtMs" | "endsAtMs">, b: Pick<PeriodSpan, "startsAtMs" | "endsAtMs">): boolean => a.startsAtMs < b.endsAtMs && b.startsAtMs < a.endsAtMs;
/** A tenant-configured period (a project, a contract, a 4-4-5 oddity). Adjacent periods are fine; any overlap with an existing CUSTOM period of the same ledger is refused. */
export function makeCustomPeriod(i: { label: string; localStart: LocalDate; localEnd: LocalDate; timeZone: string }, existingCustom: readonly PeriodSpan[]): { ok: true; period: PeriodSpan } | { ok: false; code: CustomPeriodCode } {
  if (!isNonEmpty(i.label)) return { ok: false, code: "INVALID_LABEL" };
  if (!isValidTimeZone(i.timeZone)) return { ok: false, code: "INVALID_TIME_ZONE" };
  if (!isIsoDate(i.localStart) || !isIsoDate(i.localEnd) || compareDates(i.localStart, i.localEnd) >= 0) return { ok: false, code: "INVALID_DATES" };
  const p = span("CUSTOM", i.label, i.localStart, i.localEnd, i.timeZone, null, null);
  if (existingCustom.some((e) => e.kind === "CUSTOM" && overlaps(e, p))) return { ok: false, code: "CUSTOM_PERIOD_OVERLAP" };
  return { ok: true, period: p };
}
/** The stored period of a kind containing an instant, resolved on the STORED half-open instants (a later zone or calendar change cannot move an old entry). Null when none; the first by start time when stored periods overlap. */
export function findPeriodForInstant(spans: readonly PeriodSpan[], instantMs: number, kind: PeriodKind): PeriodSpan | null {
  let hit: PeriodSpan | null = null;
  for (const s of spans) if (s.kind === kind && s.startsAtMs <= instantMs && instantMs < s.endsAtMs && (!hit || s.startsAtMs < hit.startsAtMs)) hit = s;
  return hit;
}
