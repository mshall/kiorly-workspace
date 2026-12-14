/**
 * FINAL-001: canonical Control Center requirement titles must not be redefined
 * with conflicting meanings in the executable backlog index / IDP-A..L table.
 *
 * Source of truth: _docs/control-center/CANONICAL_REQUIREMENTS.yaml
 * Checked file:   _docs/control-center/EXECUTABLE_CLOSURE_BACKLOG.md (§0 index + §2 acceptance)
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..", "..");
const YAML_PATH = join(ROOT, "_docs", "control-center", "CANONICAL_REQUIREMENTS.yaml");
const MD_PATH = join(ROOT, "_docs", "control-center", "CANONICAL_REQUIREMENTS.md");
const BACKLOG_PATH = join(ROOT, "_docs", "control-center", "EXECUTABLE_CLOSURE_BACKLOG.md");

const ALLOWED_STATUS = new Set([
  "NOT_STARTED",
  "PLANNED",
  "IN_PROGRESS",
  "BUILT",
  "FIXTURE_TESTED",
  "LOCAL_E2E_TESTED",
  "CI_VERIFIED",
  "DEPLOYED_TEST",
  "SIGNED_IN_VERIFIED",
  "ENABLED",
  "PARTIAL",
  "REUSE",
  "UNVERIFIED",
  "BLOCKED",
  "BLOCKED_FOUNDER",
  "NOT_APPLICABLE",
  "CLOSED",
]);

type Req = { id: string; title: string; status: string };

/** Minimal YAML extractor for our `- id:` / `title:` / `status:` requirement blocks. */
function parseCanonicalYaml(text: string): { requirements: Req[]; historical: { id: string; former_id: string; title: string }[] } {
  const requirements: Req[] = [];
  const historical: { id: string; former_id: string; title: string }[] = [];
  let section: "none" | "requirements" | "historical" = "none";
  let cur: Partial<Req & { former_id: string }> = {};

  const flush = () => {
    if (!cur.id || !cur.title) {
      cur = {};
      return;
    }
    if (section === "requirements") {
      assert.ok(cur.status, `${cur.id}: missing status`);
      assert.ok(ALLOWED_STATUS.has(cur.status), `${cur.id}: illegal status ${cur.status}`);
      requirements.push({ id: cur.id, title: cur.title, status: cur.status });
    } else if (section === "historical") {
      assert.ok(cur.former_id, `${cur.id}: missing former_id`);
      historical.push({ id: cur.id, former_id: cur.former_id, title: cur.title });
    }
    cur = {};
  };

  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    if (line === "requirements:") {
      flush();
      section = "requirements";
      continue;
    }
    if (line === "historical_aliases:") {
      flush();
      section = "historical";
      continue;
    }
    if (/^[a-zA-Z_][\w]*:/.test(line) && !line.startsWith(" ") && !line.startsWith("-")) {
      // top-level key other than our list sections
      if (section !== "none" && !line.startsWith(" ")) {
        flush();
        if (line !== "requirements:" && line !== "historical_aliases:") section = "none";
      }
    }
    const idM = line.match(/^\s*-\s+id:\s*(.+)\s*$/);
    if (idM) {
      flush();
      cur.id = idM[1].trim();
      continue;
    }
    const titleM = line.match(/^\s+title:\s*(.+)\s*$/);
    if (titleM && cur.id) {
      let t = titleM[1].trim();
      if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) t = t.slice(1, -1);
      cur.title = t;
      continue;
    }
    const statusM = line.match(/^\s+status:\s*(.+)\s*$/);
    if (statusM && cur.id) {
      cur.status = statusM[1].trim();
      continue;
    }
    const formerM = line.match(/^\s+former_id:\s*(.+)\s*$/);
    if (formerM && cur.id) {
      cur.former_id = formerM[1].trim();
      continue;
    }
  }
  flush();
  return { requirements, historical };
}

/** Extract `| ID | Title | …` rows from a markdown table section between start and end markers. */
function extractIndexTitles(md: string, startMarker: string, endMarker: string | null): Map<string, string> {
  const start = md.indexOf(startMarker);
  assert.ok(start >= 0, `missing section marker: ${startMarker}`);
  const end = endMarker ? md.indexOf(endMarker, start + startMarker.length) : md.length;
  assert.ok(end > start, `missing end marker after ${startMarker}`);
  const chunk = md.slice(start, end);
  const out = new Map<string, string>();
  for (const line of chunk.split("\n")) {
    // Index: | IDP-01 | Title | provenance | …
    // Acceptance: | IDP-A | Title | Pri | …
    const m = line.match(/^\|\s*((?:IDP|SEC|FIN|OPS|ENT|UX)-(?:\d{2}|[A-L]))\s*\|\s*([^|]+?)\s*\|/);
    if (!m) continue;
    const id = m[1];
    const title = m[2].trim();
    // Skip separator / header-ish
    if (title === "Title" || title.startsWith("---") || /^Scenario$/i.test(title)) continue;
    out.set(id, title);
  }
  return out;
}

/** Titles in CANONICAL_REQUIREMENTS.md tables for the same IDs. */
function extractMdCanonicalTitles(md: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of md.split("\n")) {
    const m = line.match(/^\|\s*((?:IDP|SEC|FIN|OPS|ENT|UX)-(?:\d{2}|[A-L])|AZ-[A-Z]|K\d{2})\s*\|\s*([^|]+?)\s*\|\s*([A-Z_]+)\s*\|/);
    if (!m) continue;
    const title = m[2].trim();
    if (title === "Title (exact)" || title.startsWith("---")) continue;
    out.set(m[1], title);
  }
  return out;
}

test("FINAL-001: canonical YAML has unique IDs, exact titles, allowed statuses", () => {
  const yaml = readFileSync(YAML_PATH, "utf8");
  const { requirements, historical } = parseCanonicalYaml(yaml);
  assert.ok(requirements.length >= 50, `expected full Final Directive set, got ${requirements.length}`);
  const ids = requirements.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length, "duplicate canonical id in YAML");
  assert.ok(yaml.includes("drive_mirror: N/A/UNVERIFIED") || yaml.includes("Drive mirror"), "Drive mirror must be N/A/UNVERIFIED");
  assert.ok(historical.length > 0, "historical_aliases must preserve pre-FINAL-001 titles");
  for (const h of historical) {
    assert.ok(h.id.startsWith("HIST-"), `${h.id}: historical id must be HIST-*`);
    assert.ok(ids.includes(h.former_id), `${h.id}: former_id ${h.former_id} unknown`);
  }
});

test("FINAL-001: CANONICAL_REQUIREMENTS.md titles match YAML", () => {
  const { requirements } = parseCanonicalYaml(readFileSync(YAML_PATH, "utf8"));
  const mdTitles = extractMdCanonicalTitles(readFileSync(MD_PATH, "utf8"));
  const conflicts: string[] = [];
  for (const r of requirements) {
    const t = mdTitles.get(r.id);
    if (t === undefined) {
      conflicts.push(`${r.id}: missing from CANONICAL_REQUIREMENTS.md`);
      continue;
    }
    if (t !== r.title) conflicts.push(`${r.id}: md "${t}" ≠ yaml "${r.title}"`);
  }
  assert.deepEqual(conflicts, []);
});

test("FINAL-001: backlog §0 index must not redefine canonical IDs with conflicting titles", () => {
  const { requirements } = parseCanonicalYaml(readFileSync(YAML_PATH, "utf8"));
  const byId = new Map(requirements.map((r) => [r.id, r.title]));
  const backlog = readFileSync(BACKLOG_PATH, "utf8");

  // §0 Index — stop before Multi-IdP workstream body
  const indexTitles = extractIndexTitles(backlog, "# 0. Index — all required IDs", "# 1. Multi-IdP workstream");
  const conflicts: string[] = [];
  for (const [id, expected] of byId) {
    if (/^IDP-[A-L]$/.test(id)) continue; // acceptance IDs live in §2 table
    if (/^(AZ-[A-Z]|K\d{2})$/.test(id)) continue; // §8 / §9 — acceptance-az-idp-integrity.test.ts
    const got = indexTitles.get(id);
    if (got === undefined) {
      conflicts.push(`${id}: missing from backlog §0 index (expected "${expected}")`);
      continue;
    }
    if (got !== expected) {
      conflicts.push(`${id}: backlog title "${got}" conflicts with canonical "${expected}" — move alternate under HIST-*`);
    }
  }
  assert.deepEqual(conflicts, []);
});

test("FINAL-001: backlog IDP-A..L acceptance table titles match canonical", () => {
  const { requirements } = parseCanonicalYaml(readFileSync(YAML_PATH, "utf8"));
  const acceptance = requirements.filter((r) => /^IDP-[A-L]$/.test(r.id));
  const backlog = readFileSync(BACKLOG_PATH, "utf8");
  const table = extractIndexTitles(backlog, "# 2. Multi-IdP acceptance scenarios", "# 3. Security workstream");
  const conflicts: string[] = [];
  for (const r of acceptance) {
    const got = table.get(r.id);
    if (got === undefined) {
      conflicts.push(`${r.id}: missing from backlog acceptance table`);
      continue;
    }
    if (got !== r.title) {
      conflicts.push(`${r.id}: backlog "${got}" conflicts with canonical "${r.title}" — preserve old under HIST-IDP-*`);
    }
  }
  assert.deepEqual(conflicts, []);
});
