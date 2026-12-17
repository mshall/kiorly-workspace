// Audit date written into every registry's `_audit.auditDate`: the day the evidence was captured.
// Pin it with TRACE_AUDIT_DATE=YYYY-MM-DD for a reproducible regeneration; otherwise the build date (UTC) is recorded,
// so a regenerated registry can never claim an older audit date than the commit SHAs it records.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function auditDate(env = process.env, now = new Date()) {
  const pinned = env.TRACE_AUDIT_DATE;
  if (pinned != null && pinned !== "") {
    const t = new Date(`${pinned}T00:00:00Z`);
    // Reject malformed or impossible dates (e.g. 2026-02-30) instead of writing them into the registries.
    if (!ISO_DATE.test(pinned) || Number.isNaN(t.getTime()) || t.toISOString().slice(0, 10) !== pinned)
      throw new Error(`TRACE_AUDIT_DATE must be a real calendar date in YYYY-MM-DD form, got ${JSON.stringify(pinned)}`);
    return pinned;
  }
  return now.toISOString().slice(0, 10);
}
