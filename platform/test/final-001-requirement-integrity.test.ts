// FINAL-001: canonical Control Center / Multi-IdP requirement meanings stay unique and exact.
// Fails on duplicate IDs, conflicting meanings, or backlog index drift from the approved directive tables.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..", "..");
const YAML_PATH = join(ROOT, "_docs", "control-center", "CANONICAL_REQUIREMENTS.yaml");
const BACKLOG_PATH = join(ROOT, "_docs", "control-center", "EXECUTABLE_CLOSURE_BACKLOG.md");
const MATRIX_PATH = join(ROOT, "_docs", "control-center", "CLOSURE_MATRIX.md");

/** Exact approved meanings from FINAL INTEGRATION directive §4 + §41 — immutable contract. */
const EXPECTED: Record<string, string> = {
  "IDP-01": "Provider abstraction layer",
  "IDP-02": "Canonical identity independence",
  "IDP-03": "Identity provider configuration model",
  "IDP-04": "Supported operating modes",
  "IDP-05": "Identity Provider Management Center",
  "IDP-06": "Identity provider permissions and governance",
  "IDP-07": "Safe identity provider change lifecycle",
  "IDP-08": "Bidirectional migration engine",
  "IDP-09": "Session and token security during coexistence",
  "IDP-10": "Prevention of administrative lockout",
  "IDP-11": "Controlled rollback",
  "IDP-12": "Monitoring, reliability and provider comparison",
  "IDP-13": "Cloud placement and regional independence",
  "IDP-14": "Completion of existing Keycloak work",
  "IDP-15": "Multi-provider acceptance tests",
  "SEC-01": "Full-dimensional ABAC",
  "SEC-02": "Authorization coverage across all domains",
  "SEC-03": "Customer Success authorization correction",
  "SEC-04": "Generalized persistent role migration",
  "SEC-05": "Privileged MFA, JIT and Break Glass",
  "SEC-06": "Cross-service emergency controls",
  "SEC-07": "Healthcare data protection and audit",
  "FIN-01": "Authoritative cross-vertical billing contracts",
  "FIN-02": "Executive Intelligence Center",
  "FIN-03": "Financial management and commercial governance",
  "OPS-01": "Complete Customer Success Center",
  "OPS-02": "Product Adoption Analytics",
  "OPS-03": "Renewal and Retention Management",
  "OPS-04": "Organization, Facility and Branch Registry",
  "OPS-05": "Patient Account Administration",
  "OPS-06": "Enterprise Support and Unified Operations",
  "OPS-07": "Marketplace and Business Administration",
  "ENT-01": "Marketing and Growth Center",
  "ENT-02": "Enterprise Content Management System",
  "ENT-03": "Unified Reporting Center",
  "ENT-04": "Generalized Secure Export Framework",
  "ENT-05": "Compliance Center",
  "ENT-06": "Platform Health and Incident Operations",
  "ENT-07": "Custom Roles and Access Reviews",
  "ENT-08": "Configuration, Feature Flags and Approval Governance",
  "UX-01": "Complete authenticated administrative workflows",
  "UX-02": "Enterprise tables, forms and responsive design",
  "IDP-A": "Cognito continuation",
  "IDP-B": "Keycloak independent operation",
  "IDP-C": "Controlled coexistence",
  "IDP-D": "Cognito-to-Keycloak migration",
  "IDP-E": "Keycloak-to-Cognito migration",
  "IDP-F": "Privileged workforce migration",
  "IDP-G": "Migration rollback",
  "IDP-H": "Provider failure and secure recovery",
  "IDP-I": "Token confusion prevention",
  "IDP-J": "Unauthorized provider change denial",
  "IDP-K": "Concurrent activation protection",
  "IDP-L": "Administrative recovery",
};

const EVIDENCE = new Set([
  "NOT_STARTED",
  "IN_PROGRESS",
  "BUILT",
  "FIXTURE_TESTED",
  "INTEGRATION_TESTED",
  "LOCAL_E2E_TESTED",
  "PR_CI_VERIFIED",
  "MERGED",
  "MAIN_CI_VERIFIED",
  "DEPLOYED_TEST",
  "SIGNED_IN_VERIFIED",
  "PILOT_VERIFIED",
  "PRODUCTION_QUALIFIED",
  "BLOCKED_FOUNDER",
  "BLOCKED_EXTERNAL",
  "NOT_APPLICABLE",
]);

type Req = { id: string; meaning: string; former_id?: string; status?: string };

/** Minimal YAML list-item extractor for this registry (no deps). */
function parseRegistry(yaml: string): { canonical: Req[]; historical: Req[] } {
  const canonical: Req[] = [];
  const historical: Req[] = [];
  let section: "canonical" | "historical" | null = null;
  let cur: Partial<Req> | null = null;

  const flush = () => {
    if (!cur?.id || !cur.meaning) return;
    const row = cur as Req;
    if (section === "canonical") canonical.push(row);
    else if (section === "historical") historical.push(row);
    cur = null;
  };

  for (const raw of yaml.split(/\r?\n/)) {
    const line = raw.replace(/\t/g, "  ");
    if (/^canonical_requirements:\s*$/.test(line)) {
      flush();
      section = "canonical";
      continue;
    }
    if (/^historical_requirements:\s*$/.test(line)) {
      flush();
      section = "historical";
      continue;
    }
    if (!section) continue;
    if (/^[a-z_]+:/.test(line) && !/^\s/.test(line)) {
      flush();
      section = null;
      continue;
    }
    const item = line.match(/^\s*-\s+id:\s*(.+?)\s*$/);
    if (item) {
      flush();
      cur = { id: stripScalar(item[1]) };
      continue;
    }
    if (!cur) continue;
    const meaning = line.match(/^\s+meaning:\s*(.+?)\s*$/);
    if (meaning) {
      cur.meaning = stripScalar(meaning[1]);
      continue;
    }
    const former = line.match(/^\s+former_id:\s*(.+?)\s*$/);
    if (former) {
      cur.former_id = stripScalar(former[1]);
      continue;
    }
    const status = line.match(/^\s+status:\s*(.+?)\s*$/);
    if (status) cur.status = stripScalar(status[1]);
  }
  flush();
  return { canonical, historical };
}

function stripScalar(v: string): string {
  const t = v.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) return t.slice(1, -1);
  return t;
}

/** Parse `# 0. Index` markdown table rows: | ID | Title | … | */
function parseBacklogIndexTitles(md: string): Record<string, string> {
  const start = md.indexOf("# 0. Index");
  assert.ok(start >= 0, "EXECUTABLE_CLOSURE_BACKLOG.md missing # 0. Index");
  const slice = md.slice(start, md.indexOf("\n# 1.", start));
  const out: Record<string, string> = {};
  for (const line of slice.split(/\r?\n/)) {
    const m = line.match(/^\|\s*(IDP-\d+|IDP-[A-L]|SEC-\d+|FIN-\d+|OPS-\d+|ENT-\d+|UX-\d+)\s*\|\s*([^|]+)\|/);
    if (!m) continue;
    // Collapse "IDP-A..L" aggregate row — skip range placeholders
    if (m[1].includes("..")) continue;
    out[m[1]] = m[2].trim();
  }
  return out;
}

/** Parse IDP-A..L scenario table in backlog §2. */
function parseIdpAcceptanceTitles(md: string): Record<string, string> {
  const start = md.indexOf("# 2. Multi-IdP acceptance scenarios");
  assert.ok(start >= 0, "missing IDP-A..L section");
  const end = md.indexOf("\n# 3.", start);
  const slice = md.slice(start, end > 0 ? end : undefined);
  const out: Record<string, string> = {};
  for (const line of slice.split(/\r?\n/)) {
    const m = line.match(/^\|\s*(IDP-[A-L])\s*\|\s*([^|]+)\|/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

test("FINAL-001 registry: unique IDs, exact meanings, evidence labels", () => {
  const yaml = readFileSync(YAML_PATH, "utf8");
  assert.match(yaml, /drive_mirror:\s*N\/A_UNVERIFIED/);
  const { canonical, historical } = parseRegistry(yaml);

  const expectedIds = Object.keys(EXPECTED);
  assert.equal(canonical.length, expectedIds.length, `canonical count ${canonical.length} ≠ ${expectedIds.length}`);

  const allIds: string[] = [];
  const meaningById = new Map<string, string>();

  for (const r of canonical) {
    allIds.push(r.id);
    assert.equal(r.meaning, EXPECTED[r.id], `${r.id}: meaning drift — got "${r.meaning}"`);
    assert.ok(r.status && EVIDENCE.has(r.status), `${r.id}: invalid status ${r.status}`);
    // False-closure guard: canonical IDs must not claim tip Deployed/cutover from this registry alone
    assert.notEqual(r.status, "DEPLOYED_TEST", `${r.id}: registry must not claim DEPLOYED_TEST (evidence sibling owns tip deploy)`);
    assert.notEqual(r.status, "PRODUCTION_QUALIFIED", `${r.id}: no PRODUCTION_QUALIFIED without programme evidence`);
    meaningById.set(r.id, r.meaning);
  }

  for (const r of historical) {
    allIds.push(r.id);
    assert.match(r.id, /^HIST-/, `${r.id}: historical IDs must be HIST-* namespaced`);
    assert.ok(r.former_id, `${r.id}: needs former_id`);
    assert.ok(EXPECTED[r.former_id!], `${r.id}: former_id ${r.former_id} not a canonical Final Directive ID`);
    // Historical meaning must not equal the canonical meaning for that former ID (otherwise overwrite risk)
    assert.notEqual(
      r.meaning,
      EXPECTED[r.former_id!],
      `${r.id}: historical meaning collides with canonical ${r.former_id}`,
    );
    meaningById.set(r.id, r.meaning);
  }

  assert.equal(new Set(allIds).size, allIds.length, `duplicate requirement id: ${allIds.filter((id, i) => allIds.indexOf(id) !== i).join(", ")}`);

  // Same meaning string must not be claimed by two different canonical IDs
  const byMeaning = new Map<string, string>();
  for (const r of canonical) {
    const prior = byMeaning.get(r.meaning);
    assert.equal(prior, undefined, `conflicting duplicate meaning "${r.meaning}" on ${prior} and ${r.id}`);
    byMeaning.set(r.meaning, r.id);
  }
});

test("FINAL-001 backlog index titles match canonical meanings", () => {
  const backlog = readFileSync(BACKLOG_PATH, "utf8");
  const index = parseBacklogIndexTitles(backlog);
  for (const [id, meaning] of Object.entries(EXPECTED)) {
    if (id.startsWith("IDP-") && /^IDP-[A-L]$/.test(id)) continue; // detailed in §2 table
    if (/^IDP-\d+$|^SEC-\d+$|^FIN-\d+$|^OPS-\d+$|^ENT-\d+$|^UX-\d+$/.test(id)) {
      assert.ok(index[id], `backlog index missing ${id}`);
      assert.equal(
        index[id],
        meaning,
        `backlog index ${id}: expected "${meaning}", got "${index[id]}"`,
      );
    }
  }
});

test("FINAL-001 IDP-A–L backlog scenarios match §41", () => {
  const backlog = readFileSync(BACKLOG_PATH, "utf8");
  const rows = parseIdpAcceptanceTitles(backlog);
  for (const letter of "ABCDEFGHIJKL") {
    const id = `IDP-${letter}`;
    assert.equal(rows[id], EXPECTED[id], `${id}: expected "${EXPECTED[id]}", got "${rows[id]}"`);
  }
  // Guard against reconstructed weaker titles lingering as the primary scenario column
  assert.doesNotMatch(backlog.slice(backlog.indexOf("# 2. Multi-IdP")), /Cognito-only happy path \(default\)/);
});

test("FINAL-001 closure matrix points at canonical registry", () => {
  const matrix = readFileSync(MATRIX_PATH, "utf8");
  assert.match(matrix, /CANONICAL_REQUIREMENTS\.yaml/);
  assert.match(matrix, /FINAL-001/);
});
