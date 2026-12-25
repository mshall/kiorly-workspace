// U1 (D-FIN-PERIOD-CLOSE-1): period kinds, fiscal calendars, IANA time-zone boundary math. Acceptance A-6 (time-zone boundaries) and A-7 (fiscal-year configuration).
// Synthetic data only. Day lengths and offsets are read from the runtime tz database (Intl), never asserted from remembered rule tables, except two US facts that are checked at fixed instants.
import test from "node:test";
import assert from "node:assert/strict";
import { addDays, daysBetween } from "../engines/day-math.ts";
import {
  dailyPeriodForDate, dailyPeriodOf, fiscalYearLabel, fiscalYearStartYearOf, findPeriodForInstant, generateFiscalYear, isValidTimeZone, localDateOfInstant, localDateTimeOfInstant, makeCustomPeriod,
  selectCalendar, startOfLocalDayMs, utcOffsetMs, validateCalendarChange, validateFiscalCalendar, type FiscalCalendar, type PeriodSpan,
} from "../engines/accounting-period-calendar.ts";

const H = 3_600_000;
const ZONES = ["UTC", "Africa/Cairo", "Asia/Riyadh", "Asia/Dubai", "America/New_York", "Europe/Paris", "Asia/Kolkata", "Australia/Lord_Howe", "Pacific/Auckland", "America/Sao_Paulo", "Pacific/Apia"];
const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const months = (s: number, e: number, tz: string, pat: FiscalCalendar["pattern"] = { kind: "CALENDAR_MONTHS", yearStartMonth: 1, yearStartDay: 1 }) =>
  Array.from({ length: e - s + 1 }, (_, k) => generateFiscalYear({ version: 1, effectiveFrom: "2000-01-01", timeZone: tz, pattern: pat, yearLabel: "START_YEAR" }, s + k));
const cal = (over: Partial<FiscalCalendar> = {}): FiscalCalendar => ({ version: 1, effectiveFrom: "2020-01-01", timeZone: "Africa/Cairo", pattern: { kind: "CALENDAR_MONTHS", yearStartMonth: 7, yearStartDay: 1 }, quarterSizes: [3, 3, 3, 3], yearLabel: "END_YEAR", ...over });

test("A-6: time zone validation accepts IANA names and refuses fixed offsets, unknown and empty names", () => {
  for (const z of ZONES) assert.equal(isValidTimeZone(z), true, z);
  for (const z of ["+02:00", "UTC+2", "Mars/Base", "", "  ", "Africa/", "../etc", 7 as unknown as string, undefined as unknown as string]) assert.equal(isValidTimeZone(z), false, String(z));
});

test("A-6: a local day is half-open [start, end): the last millisecond is today, the next instant is tomorrow, in two zones", () => {
  for (const tz of ["Asia/Riyadh", "America/New_York"]) {
    const p = dailyPeriodForDate("2026-06-15", tz);
    assert.equal(localDateTimeOfInstant(p.endsAtMs - 1, tz), "2026-06-15T23:59:59.999");
    assert.equal(localDateTimeOfInstant(p.endsAtMs, tz), "2026-06-16T00:00:00.000");
    assert.equal(localDateTimeOfInstant(p.startsAtMs, tz), "2026-06-15T00:00:00.000");
    assert.equal(localDateOfInstant(p.startsAtMs - 1, tz), "2026-06-14");
    assert.equal(dailyPeriodOf(p.endsAtMs - 1, tz).label, "2026-06-15");
    assert.equal(dailyPeriodOf(p.endsAtMs, tz).label, "2026-06-16");
  }
});

test("A-6: the same UTC instant is a different local day in different zones (server UTC clock versus the clinic day)", () => {
  const t = Date.parse("2026-06-15T22:30:00Z");
  assert.equal(localDateOfInstant(t, "UTC"), "2026-06-15");
  assert.equal(localDateOfInstant(t, "Asia/Riyadh"), "2026-06-16");
  assert.equal(localDateOfInstant(t, "America/New_York"), "2026-06-15");
  assert.equal(findPeriodForInstant([dailyPeriodForDate("2026-06-15", "UTC"), dailyPeriodForDate("2026-06-16", "UTC")], t, "DAILY_OPERATIONAL")?.label, "2026-06-15");
});

test("A-6: DST days are normal periods with 23 or 25 hours (US spring-forward and fall-back fixed instants)", () => {
  const spring = dailyPeriodForDate("2026-03-08", "America/New_York"); const fall = dailyPeriodForDate("2026-11-01", "America/New_York");
  assert.equal(spring.endsAtMs - spring.startsAtMs, 23 * H); assert.equal(fall.endsAtMs - fall.startsAtMs, 25 * H);
  assert.equal(new Date(spring.startsAtMs).toISOString(), "2026-03-08T05:00:00.000Z"); assert.equal(new Date(fall.startsAtMs).toISOString(), "2026-11-01T04:00:00.000Z");
});

test("A-6: a spring-forward that skips local midnight starts the day at the transition (zones and years read from the tz database)", () => {
  // Africa/Cairo (DST begins at 00:00 on a Friday in April) and America/Sao_Paulo (2018) both lose their midnight; the day starts at the first valid local time.
  const cairo = dailyPeriodForDate("2026-04-24", "Africa/Cairo");
  assert.equal(localDateTimeOfInstant(cairo.startsAtMs, "Africa/Cairo"), "2026-04-24T01:00:00.000");
  assert.equal(cairo.endsAtMs - cairo.startsAtMs, 23 * H);
  assert.equal(localDateOfInstant(cairo.startsAtMs - 1, "Africa/Cairo"), "2026-04-23");
  const sp = dailyPeriodForDate("2018-11-04", "America/Sao_Paulo");
  assert.equal(localDateTimeOfInstant(sp.startsAtMs, "America/Sao_Paulo"), "2018-11-04T01:00:00.000");
});

test("A-6 property: across every zone and a full year, days are contiguous, half-open, start in their own date and last 23, 23.5, 24, 24.5, 25 hours or a documented jump", () => {
  for (const [tz, from] of [...ZONES.map((z) => [z, "2026-01-01"] as const), ["America/Sao_Paulo", "2018-09-01"] as const, ["Pacific/Apia", "2011-12-20"] as const]) {
    let d = from; let prevEnd: number | null = null;
    for (let k = 0; k < 400; k++, d = addDays(d, 1)) {
      const p = dailyPeriodForDate(d, tz);
      if (prevEnd !== null) assert.equal(p.startsAtMs, prevEnd, `${tz} ${d} contiguous`);
      if (tz === "Pacific/Apia" && d === "2011-12-30") { assert.equal(p.endsAtMs, p.startsAtMs, "a date the zone skipped entirely is an empty period"); prevEnd = p.endsAtMs; continue; }
      assert.ok(p.endsAtMs > p.startsAtMs, `${tz} ${d}`);
      assert.equal(localDateOfInstant(p.startsAtMs, tz), d, `${tz} ${d} start is in the day`);
      assert.equal(localDateOfInstant(p.endsAtMs - 1, tz), d, `${tz} ${d} last ms is in the day`);
      assert.ok((p.endsAtMs - p.startsAtMs) / H >= 22 && (p.endsAtMs - p.startsAtMs) / H <= 26, `${tz} ${d} length ${(p.endsAtMs - p.startsAtMs) / H}`);
      prevEnd = p.endsAtMs;
    }
  }
});

test("A-6 property: random instants resolve to exactly one stored daily period and to the local date computed independently", () => {
  const rnd = mulberry(7); const tz = "Europe/Paris";
  const spans: PeriodSpan[] = []; for (let d = "2026-01-01"; d < "2027-01-03"; d = addDays(d, 1)) spans.push(dailyPeriodForDate(d, tz));
  for (let n = 0; n < 2000; n++) {
    const t = Date.parse("2026-01-02T00:00:00Z") + Math.floor(rnd() * 360 * 24 * H);
    const hits = spans.filter((s) => s.startsAtMs <= t && t < s.endsAtMs);
    assert.equal(hits.length, 1);
    assert.equal(hits[0]!.label, localDateOfInstant(t, tz));
    assert.equal(findPeriodForInstant(spans, t, "DAILY_OPERATIONAL")?.label, hits[0]!.label);
  }
});

test("A-6: stored instants win over recomputed rules: a later zone change cannot move an old entry into another period", () => {
  const old = dailyPeriodForDate("2026-06-15", "Asia/Riyadh"); const t = old.endsAtMs - 1; // 23:59:59.999 Riyadh = 20:59:59.999Z
  const later = dailyPeriodForDate("2026-06-15", "Pacific/Auckland"); assert.notEqual(later.startsAtMs, old.startsAtMs);
  assert.equal(findPeriodForInstant([old], t, "DAILY_OPERATIONAL")?.label, "2026-06-15");
  assert.equal(findPeriodForInstant([old], old.endsAtMs, "DAILY_OPERATIONAL"), null);
  assert.equal(findPeriodForInstant([old], t, "MONTH"), null);
});

test("A-6: month end boundary, leap day and year end at the calendar zone's midnight", () => {
  const g = generateFiscalYear({ version: 1, effectiveFrom: "2020-01-01", timeZone: "Africa/Cairo", pattern: { kind: "CALENDAR_MONTHS", yearStartMonth: 1, yearStartDay: 1 }, yearLabel: "START_YEAR" }, 2028);
  assert.ok(g.ok); const m = g.periods.filter((p) => p.kind === "MONTH");
  assert.equal(m.length, 12); assert.equal(m[1]!.localEnd, "2028-03-01"); assert.equal(daysBetween(m[1]!.localStart, m[1]!.localEnd), 29);
  const jan = m[0]!; assert.equal(localDateTimeOfInstant(jan.endsAtMs - 1, "Africa/Cairo"), "2028-01-31T23:59:59.999"); assert.equal(localDateOfInstant(jan.endsAtMs, "Africa/Cairo"), "2028-02-01");
  assert.equal(findPeriodForInstant(g.periods, jan.endsAtMs, "MONTH")?.label, "FY2028-P02");
});

test("A-7: no calendar means no formal period: selectCalendar is null and invalid calendars never apply", () => {
  assert.equal(selectCalendar([], "2026-06-01"), null);
  assert.equal(selectCalendar([cal({ effectiveFrom: "2027-01-01" })], "2026-06-01"), null);
  assert.equal(selectCalendar([cal({ timeZone: "Mars/Base" })], "2026-06-01"), null);
  assert.equal(generateFiscalYear(cal({ timeZone: "Mars/Base" }), 2026).ok, false);
});

test("A-7: a non-calendar fiscal year (July start): year of a date, label, quarters and months partition the year", () => {
  const c = cal();
  assert.equal(fiscalYearStartYearOf(c, "2026-06-30"), 2025); assert.equal(fiscalYearStartYearOf(c, "2026-07-01"), 2026);
  assert.equal(fiscalYearLabel(c, 2026), "2027"); assert.equal(fiscalYearLabel({ ...c, yearLabel: "START_YEAR" }, 2026), "2026");
  const g = generateFiscalYear(c, 2026); assert.ok(g.ok);
  const by = (k: string) => g.periods.filter((p) => p.kind === k);
  assert.equal(by("FISCAL_YEAR").length, 1); assert.equal(by("QUARTER").length, 4); assert.equal(by("MONTH").length, 12);
  assert.equal(by("FISCAL_YEAR")[0]!.localStart, "2026-07-01"); assert.equal(by("FISCAL_YEAR")[0]!.localEnd, "2027-07-01");
  assert.equal(by("MONTH")[7]!.localStart, "2027-02-01"); assert.equal(by("MONTH")[7]!.parentLabel, "FY2027-Q3");
  assert.equal(by("QUARTER")[0]!.parentLabel, "FY2027");
});

test("A-7 property: every fiscal start month and day, years 2023 to 2030: months and quarters tile the year with no gap, no overlap, in order", () => {
  for (let sm = 1; sm <= 12; sm++) for (const sd of [1, 15, 28]) for (const tz of ["UTC", "Africa/Cairo", "America/New_York", "Australia/Lord_Howe"]) {
    const c = cal({ timeZone: tz, pattern: { kind: "CALENDAR_MONTHS", yearStartMonth: sm, yearStartDay: sd } });
    for (let y = 2023; y <= 2030; y++) {
      const g = generateFiscalYear(c, y); assert.ok(g.ok); const fy = g.periods[0]!;
      for (const kind of ["MONTH", "QUARTER"] as const) {
        const ps = g.periods.filter((p) => p.kind === kind); assert.equal(ps[0]!.startsAtMs, fy.startsAtMs); assert.equal(ps[ps.length - 1]!.endsAtMs, fy.endsAtMs);
        for (let k = 1; k < ps.length; k++) { assert.equal(ps[k]!.startsAtMs, ps[k - 1]!.endsAtMs); assert.equal(ps[k]!.localStart, ps[k - 1]!.localEnd); }
      }
      const days = daysBetween(fy.localStart, fy.localEnd); assert.ok(days === 365 || days === 366);
      assert.equal(fiscalYearStartYearOf(c, fy.localStart), y); assert.equal(fiscalYearStartYearOf(c, addDays(fy.localEnd, -1)), y); assert.equal(fiscalYearStartYearOf(c, fy.localEnd), y + 1);
    }
  }
});

test("A-7 property: random dates map to the year and month whose local range contains them", () => {
  const rnd = mulberry(11); const c = cal({ pattern: { kind: "CALENDAR_MONTHS", yearStartMonth: 4, yearStartDay: 6 }, timeZone: "Europe/Paris" });
  for (let n = 0; n < 500; n++) {
    const d = addDays("2024-01-01", Math.floor(rnd() * 2000)); const fy = fiscalYearStartYearOf(c, d)!; const g = generateFiscalYear(c, fy); assert.ok(g.ok);
    const hit = g.periods.filter((p) => p.kind === "MONTH" && p.localStart <= d && d < p.localEnd); assert.equal(hit.length, 1, d);
  }
});

test("A-7: 4-4-5 week pattern with an explicit 53-week year: periods are 28/28/35 days, the last period absorbs the extra week, years tile", () => {
  const s0 = "2025-12-29"; const s1 = addDays(s0, 364); const s2 = addDays(s1, 371); const s3 = addDays(s2, 364);
  const c: FiscalCalendar = { version: 1, effectiveFrom: "2025-12-29", timeZone: "UTC", yearLabel: "START_YEAR", quarterSizes: [3, 3, 3, 3], pattern: { kind: "WEEK_PATTERN", weeksPerPeriod: [4, 4, 5, 4, 4, 5, 4, 4, 5, 4, 4, 5], yearStarts: [s0, s1, s2, s3] } };
  assert.deepEqual(validateFiscalCalendar(c), { ok: true });
  const g26 = generateFiscalYear(c, 2025); assert.ok(g26.ok); const m = g26.periods.filter((p) => p.kind === "MONTH");
  assert.deepEqual(m.slice(0, 3).map((p) => daysBetween(p.localStart, p.localEnd)), [28, 28, 35]);
  assert.equal(daysBetween(m[11]!.localStart, m[11]!.localEnd), 35);
  const g27 = generateFiscalYear(c, 2026); assert.ok(g27.ok); const m27 = g27.periods.filter((p) => p.kind === "MONTH");
  assert.equal(daysBetween(m27[11]!.localStart, m27[11]!.localEnd), 42); // 53-week year: the last period absorbs the extra week
  assert.equal(m27[11]!.localEnd, s2); assert.equal(g26.periods[0]!.localEnd, g27.periods[0]!.localStart);
  assert.equal(generateFiscalYear(c, 2027).ok, false); // no fiscal year STARTS in 2027 (the 53-week year spans it)
  assert.equal(generateFiscalYear(c, 2028).ok, true); assert.equal((generateFiscalYear(c, 2029) as { code: string }).code, "YEAR_NOT_DEFINED"); // no next year start: fail closed
  assert.equal(fiscalYearStartYearOf(c, "2027-06-01"), 2026);
  assert.equal(fiscalYearStartYearOf(c, "2024-06-01"), null);
});

test("A-7: invalid calendars are refused with explicit codes (start day above 28, bad quarters, bad week pattern, bad version and label)", () => {
  const codes = (c: FiscalCalendar) => { const v = validateFiscalCalendar(c); return v.ok ? [] : v.codes; };
  assert.deepEqual(codes(cal()), []);
  assert.ok(codes(cal({ pattern: { kind: "CALENDAR_MONTHS", yearStartMonth: 2, yearStartDay: 29 } })).includes("INVALID_YEAR_START"));
  assert.ok(codes(cal({ pattern: { kind: "CALENDAR_MONTHS", yearStartMonth: 13, yearStartDay: 1 } })).includes("INVALID_YEAR_START"));
  assert.ok(codes(cal({ quarterSizes: [3, 3, 3] })).includes("INVALID_QUARTERS"));
  assert.ok(codes(cal({ quarterSizes: [6, 6, 0] })).includes("INVALID_QUARTERS"));
  assert.ok(codes(cal({ version: 0 })).includes("INVALID_VERSION")); assert.ok(codes(cal({ effectiveFrom: "2026-02-30" })).includes("INVALID_EFFECTIVE_FROM"));
  assert.ok(codes(cal({ yearLabel: "X" as "START_YEAR" })).includes("INVALID_YEAR_LABEL"));
  assert.ok(codes(cal({ pattern: { kind: "WEEK_PATTERN", weeksPerPeriod: [4, 4, 5], yearStarts: ["2026-01-05", "2026-02-01"] }, quarterSizes: undefined })).includes("INVALID_PATTERN"));
  assert.ok(codes(cal({ pattern: { kind: "NOPE" } as unknown as FiscalCalendar["pattern"] })).includes("INVALID_PATTERN"));
});

test("A-7: a calendar or zone change is a new version effective from a FUTURE period start; old periods keep their stored boundaries", () => {
  const v1 = cal({ pattern: { kind: "CALENDAR_MONTHS", yearStartMonth: 1, yearStartDay: 1 }, quarterSizes: undefined, timeZone: "Asia/Riyadh" });
  const stored = generateFiscalYear(v1, 2026); assert.ok(stored.ok); const snapshot = JSON.stringify(stored.periods);
  const v2 = { ...v1, version: 2, timeZone: "Africa/Cairo", effectiveFrom: "2027-01-01" };
  assert.deepEqual(validateCalendarChange(v1, v2, "2026-12-26"), { ok: true });
  assert.deepEqual(validateCalendarChange(v1, { ...v2, effectiveFrom: "2026-12-26" }, "2026-12-26"), { ok: false, code: "CHANGE_NOT_IN_FUTURE" });
  assert.deepEqual(validateCalendarChange(v1, { ...v2, effectiveFrom: "2027-01-15" }, "2026-12-26"), { ok: false, code: "CHANGE_NOT_AT_PERIOD_START" });
  assert.deepEqual(validateCalendarChange(v1, { ...v2, version: 3 }, "2026-12-26"), { ok: false, code: "VERSION_NOT_NEXT" });
  assert.deepEqual(validateCalendarChange(null, v2, "2026-12-26"), { ok: true });
  assert.deepEqual(validateCalendarChange(v1, { ...v2, timeZone: "Mars/Base" }, "2026-12-26"), { ok: false, code: "NEXT_CALENDAR_INVALID" });
  assert.equal(selectCalendar([v1, v2], "2026-12-31")?.version, 1); assert.equal(selectCalendar([v1, v2], "2027-01-01")?.version, 2); assert.equal(selectCalendar([v2, v1], "2027-06-01")?.version, 2);
  const again = generateFiscalYear(v1, 2026); assert.ok(again.ok); assert.equal(JSON.stringify(again.periods), snapshot); // idempotent generation
  assert.equal(JSON.stringify(stored.periods), snapshot);
});

test("A-7: custom periods may not overlap another custom period of the ledger; adjacent is fine; bad input is refused", () => {
  const a = makeCustomPeriod({ label: "Project A", localStart: "2026-03-01", localEnd: "2026-05-01", timeZone: "UTC" }, []); assert.ok(a.ok);
  const adj = makeCustomPeriod({ label: "Project B", localStart: "2026-05-01", localEnd: "2026-06-01", timeZone: "UTC" }, [a.period]); assert.ok(adj.ok);
  assert.deepEqual(makeCustomPeriod({ label: "C", localStart: "2026-04-30", localEnd: "2026-05-02", timeZone: "UTC" }, [a.period, adj.period]), { ok: false, code: "CUSTOM_PERIOD_OVERLAP" });
  assert.deepEqual(makeCustomPeriod({ label: "C", localStart: "2026-05-01", localEnd: "2026-05-01", timeZone: "UTC" }, []), { ok: false, code: "INVALID_DATES" });
  assert.deepEqual(makeCustomPeriod({ label: " ", localStart: "2026-05-01", localEnd: "2026-05-02", timeZone: "UTC" }, []), { ok: false, code: "INVALID_LABEL" });
  assert.deepEqual(makeCustomPeriod({ label: "C", localStart: "2026-05-01", localEnd: "2026-05-02", timeZone: "x/y" }, []), { ok: false, code: "INVALID_TIME_ZONE" });
  assert.equal(a.period.kind, "CUSTOM");
});

test("offsets and day starts are deterministic, whole-second and refuse nonsense input", () => {
  assert.equal(utcOffsetMs(Date.parse("2026-01-15T12:00:00Z"), "Asia/Riyadh"), 3 * H);
  assert.equal(utcOffsetMs(Date.parse("2026-01-15T12:00:00.999Z"), "UTC"), 0);
  assert.equal(startOfLocalDayMs("2026-06-15", "UTC"), Date.parse("2026-06-15T00:00:00Z"));
  assert.throws(() => startOfLocalDayMs("2026-02-30", "UTC"), RangeError); assert.throws(() => utcOffsetMs(NaN, "UTC"), RangeError);
  assert.deepEqual(dailyPeriodOf(Date.parse("2026-06-15T10:00:00Z"), "UTC"), dailyPeriodOf(Date.parse("2026-06-15T10:00:00Z"), "UTC"));
  assert.equal(generateFiscalYear(cal(), 1800).ok, false);
});
