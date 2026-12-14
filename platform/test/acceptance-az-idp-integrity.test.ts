/**
 * CLOSE-037: A–Z / IDP-A..L / K01–K20 acceptance definitions must not drift.
 *
 * Source of truth: _docs/control-center/ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md
 * Checked:         CANONICAL_REQUIREMENTS.yaml / .md, EXECUTABLE_CLOSURE_BACKLOG.md,
 *                  CLOSURE_MATRIX.md, ACCEPTANCE_SCENARIOS_AO.md, WS6_RELEASE_QUALIFICATION_*.md
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const CC = join(import.meta.dirname, "..", "..", "_docs", "control-center");
const SPEC = "ACCEPTANCE_AZ_IDP_CANONICAL_2026-12-14.md";
const read = (f: string) => readFileSync(join(CC, f), "utf8");

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const IDP_LETTERS = "ABCDEFGHIJKL".split("");

function specTitles(): { az: Map<string, string>; idp: Map<string, string> } {
  const az = new Map<string, string>();
  const idp = new Map<string, string>();
  for (const line of read(SPEC).split("\n")) {
    const a = line.match(/^###\s+([A-Z])\s+—\s+(.+?)\s*$/);
    if (a) az.set(a[1], a[2]);
    const i = line.match(/^###\s+IDP-([A-L])\s+—\s+(.+?)\s*$/);
    if (i) idp.set(i[1], i[2]);
  }
  return { az, idp };
}

/** Minimal reader for `- id:` / `title:` / `status:` blocks under `requirements:`. */
function yamlRequirements(): Map<string, { title: string; status: string }> {
  const out = new Map<string, { title: string; status: string }>();
  let inReq = false;
  let id: string | null = null;
  let title = "";
  let status = "";
  const flush = () => {
    if (inReq && id) out.set(id, { title, status });
    id = null;
    title = "";
    status = "";
  };
  for (const raw of read("CANONICAL_REQUIREMENTS.yaml").split("\n")) {
    const line = raw.replace(/\s+$/, "");
    if (/^[a-z_]+:/.test(line)) {
      flush();
      inReq = line === "requirements:";
      continue;
    }
    const m = line.match(/^\s*-\s+id:\s*(.+)$/);
    if (m) {
      flush();
      id = m[1].trim();
      continue;
    }
    const t = line.match(/^\s+title:\s*(.+)$/);
    if (t && id) title = t[1].trim().replace(/^["']|["']$/g, "");
    const s = line.match(/^\s+status:\s*(.+)$/);
    if (s && id) status = s[1].trim();
  }
  flush();
  return out;
}

const clean = (cell: string) => cell.replace(/\*\*/g, "").trim();

/** Rows whose first cell is a single letter A–Z (or AZ-X) → { letter, name, status }. */
function letterRows(md: string): { letter: string; name: string; status: string; line: string }[] {
  const rows: { letter: string; name: string; status: string; line: string }[] = [];
  for (const line of md.split("\n")) {
    const m = line.match(/^\|\s*(?:AZ-)?([A-Z])\s*\|(.+)$/);
    if (!m) continue;
    const cells = m[2].split("|").map(clean);
    rows.push({ letter: m[1], name: cells[0], status: cells[1] ?? "", line });
  }
  return rows;
}

function idpRows(md: string): { letter: string; name: string; line: string }[] {
  const rows: { letter: string; name: string; line: string }[] = [];
  for (const line of md.split("\n")) {
    const m = line.match(/^\|\s*IDP-([A-L])\s*\|\s*([^|]+?)\s*\|/);
    if (m) rows.push({ letter: m[1], name: clean(m[2]), line });
  }
  return rows;
}

const ws6Files = () => readdirSync(CC).filter((f) => /^WS6_RELEASE_QUALIFICATION_.*\.md$/.test(f));
const CHECKED = () => [
  "CANONICAL_REQUIREMENTS.md",
  "EXECUTABLE_CLOSURE_BACKLOG.md",
  "CLOSURE_MATRIX.md",
  "ACCEPTANCE_SCENARIOS_AO.md",
  ...ws6Files(),
];
/** Files that must carry the full 26-letter table. */
const FULL_AZ = () => ["EXECUTABLE_CLOSURE_BACKLOG.md", "CLOSURE_MATRIX.md", "WS6_RELEASE_QUALIFICATION_2026-12-14-R2.md"];

test("CLOSE-037: canonical spec defines all 26 letters and IDP-A..L exactly once", () => {
  const { az, idp } = specTitles();
  assert.deepEqual([...az.keys()].sort(), LETTERS);
  assert.deepEqual([...idp.keys()].sort(), IDP_LETTERS);
  assert.equal(az.get("A"), "Standalone Clinic");
  assert.equal(az.get("Z"), "Cross-Vertical Operational Independence");
});

test("CLOSE-037: YAML AZ-* / IDP-A..L titles equal the canonical spec", () => {
  const { az, idp } = specTitles();
  const req = yamlRequirements();
  const conflicts: string[] = [];
  for (const [l, title] of az) {
    const got = req.get(`AZ-${l}`);
    if (!got) conflicts.push(`AZ-${l}: missing from YAML`);
    else if (got.title !== title) conflicts.push(`AZ-${l}: yaml "${got.title}" ≠ spec "${title}"`);
  }
  for (const [l, title] of idp) {
    const got = req.get(`IDP-${l}`);
    if (!got) conflicts.push(`IDP-${l}: missing from YAML`);
    else if (got.title !== title) conflicts.push(`IDP-${l}: yaml "${got.title}" ≠ spec "${title}"`);
  }
  assert.deepEqual(conflicts, []);
  assert.match(read("CANONICAL_REQUIREMENTS.yaml"), new RegExp(`acceptance_spec:\\s*${SPEC.replace(/\./g, "\\.")}`));
});

test("CLOSE-037: every A–Z / IDP-A..L table in control-center docs uses the canonical names", () => {
  const { az, idp } = specTitles();
  const conflicts: string[] = [];
  for (const f of CHECKED()) {
    const md = read(f);
    for (const r of letterRows(md)) {
      if (r.name !== az.get(r.letter)) conflicts.push(`${f}: ${r.letter} "${r.name}" ≠ canonical "${az.get(r.letter)}"`);
    }
    for (const r of idpRows(md)) {
      if (r.name !== idp.get(r.letter)) conflicts.push(`${f}: IDP-${r.letter} "${r.name}" ≠ canonical "${idp.get(r.letter)}"`);
    }
  }
  assert.deepEqual(conflicts, []);
});

test("CLOSE-037: full A–Z tables cover all 26 letters", () => {
  for (const f of FULL_AZ()) {
    const letters = new Set(letterRows(read(f)).map((r) => r.letter));
    assert.deepEqual([...letters].sort(), LETTERS, `${f} must list A–Z`);
  }
  const md = read("CANONICAL_REQUIREMENTS.md");
  for (const l of LETTERS) assert.match(md, new RegExp(`^\\| AZ-${l} \\|`, "m"), `CANONICAL_REQUIREMENTS.md missing AZ-${l}`);
});

test("CLOSE-037: withdrawn P–Z placeholder framing is not reintroduced", () => {
  const forbidden: [RegExp, string][] = [
    [/letters\s+\**P–Z\**\s+are\s+\**not\**\s+specified/i, "P–Z described as unspecified"],
    [/P–Z\s*\((?:RECONSTRUCTED|extended letters)/i, "P–Z reconstructed section"],
    [/^\|\s*[P-Y]–[Q-Z]\s*\|/m, "range-grouped P–Z placeholder row"],
    [/Working assumption/i, "placeholder 'working assumption' column"],
    [/Extended A–Z letters/i, "extended-letters placeholder index row"],
  ];
  const hits: string[] = [];
  for (const f of CHECKED()) {
    const md = read(f);
    for (const [re, why] of forbidden) if (re.test(md)) hits.push(`${f}: ${why}`);
  }
  assert.deepEqual(hits, []);
});

test("CLOSE-037: directive rules for B and F are respected", () => {
  const req = yamlRequirements();
  const bad: string[] = [];
  const b = req.get("AZ-B")?.status ?? "";
  const fs = req.get("AZ-F")?.status ?? "";
  if (["REUSE", "CLOSED"].includes(b)) bad.push(`YAML AZ-B status ${b}`);
  if (["BLOCKED", "BLOCKED_FOUNDER"].includes(fs)) bad.push(`YAML AZ-F status ${fs}`);
  for (const f of CHECKED()) {
    for (const r of letterRows(read(f))) {
      if (r.letter === "B" && /^(REUSE|CLOSED)\b/.test(r.status)) bad.push(`${f}: B status "${r.status}"`);
      if (r.letter === "F" && /^(BLOCKED|BLOCKED_FOUNDER)\b/.test(r.status)) bad.push(`${f}: F status "${r.status}"`);
    }
  }
  assert.deepEqual(bad, []);
});

test("CLOSE-037: K01–K20 complete in YAML and no hosted PASS claimed", () => {
  const req = yamlRequirements();
  const ids = Array.from({ length: 20 }, (_, i) => `K${String(i + 1).padStart(2, "0")}`);
  const missing = ids.filter((k) => !req.has(k));
  assert.deepEqual(missing, []);
  const md = read("CANONICAL_REQUIREMENTS.md");
  for (const k of ids) assert.match(md, new RegExp(`^\\| ${k} \\|`, "m"), `CANONICAL_REQUIREMENTS.md missing ${k}`);
  const passClaims: string[] = [];
  for (const f of CHECKED()) {
    for (const line of read(f).split("\n")) {
      if (/^\|\s*K(0[1-9]|1\d|20)\s*\|/.test(line) && /\bPASS(ED)?\b/.test(line)) passClaims.push(`${f}: ${line}`);
    }
  }
  assert.deepEqual(passClaims, []);
});
