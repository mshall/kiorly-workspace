// Report-only: compares the pins in each consumer's libs.lock.json with the latest main of the source repo.
// Reads the public GitHub API only. Never throws out of main(), never exits non-zero, never writes to any repo.
export function parseLock(text, consumer) {
  const j = JSON.parse(text);
  const rows = [];
  for (const [name, e] of Object.entries(j.libs || {})) rows.push(toEntry(consumer, name, e));
  if (j.platform) rows.push(toEntry(consumer, "platform", j.platform));
  return rows;
}
function toEntry(consumer, name, e) {
  const m = /github\.com[/:]([^/]+\/[^/.]+)(?:\.git)?$/.exec(e.repo || "");
  return { consumer, name, repo: m ? m[1] : null, ref: e.ref || null, version: e.version || "", paths: e.paths || (e.dir && e.dir !== "." ? [e.dir] : []) };
}
// cmp = GitHub compare payload (base...main) or null; err = string or null
export function toRow(entry, cmp, err) {
  const base = { consumer: entry.consumer, lib: entry.name, repo: entry.repo || "?", pin: (entry.ref || "").slice(0, 7), version: entry.version };
  if (err || !cmp) return { ...base, behind: "?", relevant: "?", head: "?", status: "ERROR " + (err || "no data") };
  const files = (cmp.files || []).map((f) => f.filename);
  const scoped = entry.paths.length ? files.filter((f) => entry.paths.some((p) => f.startsWith(p.replace(/^\.?\//, "")))) : files;
  // For path-scoped libs (engines lives in a path of the workspace repo) only files under those paths count.
  const rel = entry.name === "engines" || entry.repo?.endsWith("/kiorly-workspace") ? scoped : files;
  const behind = cmp.ahead_by ?? 0;
  const status = behind === 0 ? "current" : rel.length === 0 ? "behind, no relevant change" : "behind";
  return { ...base, behind, relevant: rel.length, head: (cmp.commits?.at(-1)?.sha || "").slice(0, 7), status };
}
export function render(rows, when) {
  const lines = ["## libs.lock.json skew report (report only)", "", `Generated ${when}. Compares each pin with the latest default branch of the source repo. No issue, PR or status is created.`, "",
    "| Consumer | Lib | Source repo | Pin | Version | Commits behind | Changed files (relevant) | Head | Status |", "|---|---|---|---|---|---|---|---|---|"];
  for (const r of rows) lines.push(`| ${r.consumer} | ${r.lib} | ${r.repo} | \`${r.pin}\` | ${r.version} | ${r.behind} | ${r.relevant} | \`${r.head}\` | ${r.status} |`);
  const behind = rows.filter((r) => r.status === "behind").length, errs = rows.filter((r) => r.status.startsWith("ERROR")).length;
  lines.push("", `Summary: ${rows.length} pins, ${behind} behind with relevant changes, ${errs} errors.`);
  return lines.join("\n") + "\n";
}
export async function main({ api, consumers, when = new Date().toISOString() }) {
  const rows = [];
  for (const c of consumers) {
    let entries;
    try { entries = parseLock(await api.raw(`repos/${c}/contents/libs.lock.json?ref=main`), c.split("/")[1]); }
    catch (e) { rows.push(toRow({ consumer: c.split("/")[1], name: "(lock)", repo: c, ref: "", version: "", paths: [] }, null, String(e.message || e).slice(0, 80))); continue; }
    for (const en of entries) {
      if (!en.repo || !en.ref) { rows.push(toRow(en, null, "unparsable entry")); continue; }
      try {
        const repo = await api.json(`repos/${en.repo}`);
        rows.push(toRow(en, await api.json(`repos/${en.repo}/compare/${en.ref}...${repo.default_branch}`), null));
      } catch (e) { rows.push(toRow(en, null, String(e.message || e).slice(0, 80))); }
    }
  }
  return render(rows, when);
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const token = process.env.GITHUB_TOKEN;
  const h = { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const get = async (p, accept) => { const r = await fetch(`https://api.github.com/${p}`, { headers: { ...h, ...(accept ? { Accept: accept } : {}) } }); if (!r.ok) throw new Error(`HTTP ${r.status} ${p.split("?")[0]}`); return r; };
  const api = { json: async (p) => (await get(p)).json(), raw: async (p) => (await get(p, "application/vnd.github.raw+json")).text() };
  try {
    const out = await main({ api, consumers: (process.env.CONSUMERS || "mshall/kiorly-marketplace,mshall/kiorly-provider-services,mshall/kiorly-backend-components").split(",") });
    process.stdout.write(out);
  } catch (e) { process.stdout.write(`## libs skew report\n\nReport failed: ${String(e.message || e)}\n`); }
  process.exit(0);
}
