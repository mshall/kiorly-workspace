#!/usr/bin/env node
// Static dashboard from the daily series. One self-contained HTML file: inline CSS and SVG, no scripts,
// no external requests. Usage: node dashboard.mjs <series.jsonl> <out.html>
import fs from 'node:fs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function parseSeries(text) {
  return text.split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((r) => r && r.date && r.repo);
}

export function sparkline(values, { w = 120, h = 28 } = {}) {
  const pts = values.map((v, i) => ({ v, i })).filter((p) => typeof p.v === 'number');
  if (pts.length < 2) return `<svg width="${w}" height="${h}" role="img" aria-label="not enough data"><text x="2" y="${h - 8}" font-size="10" fill="#888">n&lt;2</text></svg>`;
  const lo = Math.min(...pts.map((p) => p.v)), hi = Math.max(...pts.map((p) => p.v));
  const span = hi - lo || 1, last = values.length - 1 || 1;
  const xy = pts.map((p) => `${((p.i / last) * (w - 4) + 2).toFixed(1)},${(h - 3 - ((p.v - lo) / span) * (h - 6)).toFixed(1)}`);
  return `<svg width="${w}" height="${h}" role="img" aria-label="trend ${lo} to ${hi}"><polyline fill="none" stroke="#2563eb" stroke-width="1.5" points="${xy.join(' ')}"/><circle cx="${xy.at(-1).split(',')[0]}" cy="${xy.at(-1).split(',')[1]}" r="2.2" fill="#2563eb"/></svg>`;
}

const fmt = (v, d = 0) => (typeof v === 'number' ? (d ? v.toFixed(d) : String(v)) : '-');
const min = (s) => (typeof s === 'number' ? (s / 60).toFixed(1) : '-');

export function render(rows, { last = 30 } = {}) {
  const byRepo = new Map();
  for (const r of rows.filter((x) => x.kind !== 'concurrency')) { if (!byRepo.has(r.repo)) byRepo.set(r.repo, []); byRepo.get(r.repo).push(r); }
  const dates = [...new Set(rows.filter((x) => x.kind !== 'concurrency').map((r) => r.date))].sort();
  const newest = dates.at(-1) ?? 'no data';
  const trs = [...byRepo].sort(([a], [b]) => a.localeCompare(b)).map(([repo, rs]) => {
    rs.sort((a, b) => a.date.localeCompare(b.date));
    const tail = rs.slice(-last), cur = tail.at(-1);
    const p = cur.primary ?? {};
    const ok = p.sample_ok !== false;
    return `<tr><td>${esc(repo)}</td><td>${esc(cur.date)}</td><td>${fmt(cur.runs)}</td>`
      + `<td>${ok ? min(p.p50_s) : 'n&lt;10'}</td><td>${ok ? min(p.p95_s) : 'n&lt;10'}</td>`
      + `<td>${fmt(cur.queue_s?.p95, 0)}</td><td>${fmt(cur.failure)}</td><td>${fmt(cur.cancelled)}</td><td>${fmt(cur.flaky_suspect)}</td>`
      + `<td>${fmt(cur.merge_flow?.merged)}</td><td>${min((cur.merge_flow?.created_to_merged_p50_min ?? NaN) * 60)}</td><td>${fmt(cur.merge_flow?.open)}</td>`
      + `<td>${fmt(cur.health?.blobs_over_1mb)}</td><td>${sparkline(tail.map((r) => r.primary?.p95_s))}</td><td>${sparkline(tail.map((r) => r.queue_s?.p95))}</td></tr>`;
  }).join('\n');
  const conc = rows.filter((r) => r.kind === 'concurrency');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>CI engineering series</title>
<style>body{font:14px system-ui,sans-serif;margin:24px;color:#111}table{border-collapse:collapse}th,td{border:1px solid #ddd;padding:4px 8px;text-align:right}th:first-child,td:first-child{text-align:left}th{background:#f3f4f6}small{color:#666}</style></head><body>
<h1>CI engineering series</h1>
<p><small>Counts and durations only (MEASURED from GitHub Actions metadata). Newest day: ${esc(newest)}. Minutes unless marked; queue is job created to started in seconds (P95). "n&lt;10" means insufficient sample. Sparklines: primary workflow P95 and job queue P95 over the last ${last} days. Rows from different <code>method</code> definitions are not comparable.</small></p>
<table><thead><tr><th>repo</th><th>day</th><th>runs</th><th>P50 min</th><th>P95 min</th><th>queue P95 s</th><th>failed</th><th>cancelled</th><th>flaky suspects</th><th>PRs merged</th><th>PR merge P50 min</th><th>open PRs</th><th>blobs &gt;1MB</th><th>P95 trend</th><th>queue trend</th></tr></thead><tbody>
${trs}
</tbody></table>
${conc.length ? `<h2>Concurrency samples</h2><table><tr><th>day</th><th>samples</th><th>running peak</th><th>running P95</th><th>queued peak</th><th>% of samples at limit</th></tr>${conc.map((c) => `<tr><td>${esc(c.date)}</td><td>${fmt(c.samples)}</td><td>${fmt(c.running_peak)}</td><td>${fmt(c.running_p95)}</td><td>${fmt(c.queued_peak)}</td><td>${fmt(c.share_at_limit, 1)}</td></tr>`).join('')}</table>` : ''}
</body></html>
`;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const [inp, out] = process.argv.slice(2);
  if (!inp || !out) { console.error('usage: dashboard.mjs <series.jsonl> <out.html>'); process.exit(2); }
  fs.writeFileSync(out, render(parseSeries(fs.readFileSync(inp, 'utf8'))));
}
