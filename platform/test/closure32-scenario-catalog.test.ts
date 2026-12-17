// KIORLY_CLOSURE_32 S27 scenario catalog validator.
// The catalog is a scaffold, not evidence: every Q01–Q24 case must carry the 12 catalog fields,
// prompt-derived expectations must match the source prompt, numeric budgets must be listed with
// status NOT_RUN, and no run ID, observation or proof may be claimed before a real run exists.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const HERE = import.meta.dirname;
const ROOT = join(HERE, "..", "..");
const CATALOG_PATH = join(ROOT, "platform", "qualification", "closure32", "scenario-catalog.json");
const PROMPT_PATH = join(ROOT, "_docs", "closure-32", "KIORLY_CLOSURE_32_PROMPT.txt");

const REQUIRED_CONTENT_FIELDS = [
  "fixture",
  "actor",
  "precondition",
  "exactActions",
  "inducedTestCondition",
  "expectedScreen",
  "expectedPersistedRecordsEvents",
  "independentOracle",
  "recovery",
  "cleanup",
  "duration",
  "redactedProof",
];
const ENVELOPE_FIELDS = ["id", "requirementRow", "title", "promptCase", "status", "runId", "evidence"];
const IDS = Array.from({ length: 24 }, (_, i) => `Q${String(i + 1).padStart(2, "0")}`);
const SCAFFOLD_STATUSES = new Set(["NOT_DESIGNED", "NOT_RUN"]);
const RESULT_STATUSES = new Set(["PASS", "FAIL"]);

// Expected S27 numeric budgets, verbatim from the prompt ("Performance budgets:" line).
const EXPECTED_BUDGETS = [
  { id: "P75_LCP", requirementRow: "S27-R042", unit: "ms", comparator: "<=", threshold: 2500 },
  { id: "P75_INP", requirementRow: "S27-R043", unit: "ms", comparator: "<=", threshold: 200 },
  { id: "P75_CLS", requirementRow: "S27-R044", unit: "score", comparator: "<=", threshold: 0.1 },
  { id: "P95_READS", requirementRow: "S27-R045", unit: "ms", comparator: "<=", threshold: 300 },
  { id: "P95_WRITES", requirementRow: "S27-R046", unit: "ms", comparator: "<=", threshold: 700 },
  { id: "CRITICAL_JOURNEY_PASS_RATE", requirementRow: "S27-R047", unit: "percent", comparator: ">=", threshold: 100 },
  { id: "TENANT_ISOLATION_FAILURES", requirementRow: "S27-R048", unit: "count", comparator: "==", threshold: 0 },
  { id: "DUPLICATE_CHARGES", requirementRow: "S27-R049", unit: "count", comparator: "==", threshold: 0 },
  { id: "CONFIRMED_RECORD_LOSS", requirementRow: "S27-R050", unit: "count", comparator: "==", threshold: 0 },
  { id: "MOBILE_CRASH_FREE_SESSIONS", requirementRow: "S27-R051", unit: "percent", comparator: ">=", threshold: 99.8 },
];
const LOAD_PROFILES = [
  ["normal", "S27-R061"],
  ["peak", "S27-R062"],
  ["burst", "S27-R063"],
  ["soak", "S27-R064"],
  ["recovery", "S27-R065"],
];
const REQUIRED_STATE = ["device", "geography", "network", "cache", "workload", "dataset", "concurrency", "measurementWindow", "sampleSize"];
const MEASURES = ["errorRate", "saturation", "tailLatency", "queueLag", "cost"];
const PROHIBITIONS = [
  ["NO_LIVE_LOAD_TESTING", "S27-R071"],
  ["LAB_CANNOT_ESTABLISH_FIELD_METRICS", "S27-R072"],
];

function validateCatalog(catalog: any, promptBytes: Buffer): string[] {
  const errors: string[] = [];
  const fail = (message: string) => {
    errors.push(message);
  };
  if (!catalog || typeof catalog !== "object" || Array.isArray(catalog)) return ["catalog must be a JSON object"];

  const promptText = promptBytes.toString("utf8");
  const promptLines = promptText.split("\n");

  const metadata = catalog.metadata ?? {};
  if (metadata.id !== "KIORLY_CLOSURE_32") fail(`metadata.id must be KIORLY_CLOSURE_32 (got ${JSON.stringify(metadata.id)})`);
  if (metadata.section !== "S27") fail("metadata.section must be S27");
  if (typeof metadata.version !== "string" || metadata.version.trim() === "") fail("metadata.version must be non-empty");
  if (metadata.createdAt !== "2026-12-17") fail("metadata.createdAt must be 2026-12-17");
  if (metadata.resultsClaimed !== false) fail("metadata.resultsClaimed must be false for a scaffold");
  const sourcePrompt = metadata.sourcePrompt ?? {};
  if (sourcePrompt.pathFromWorkspaceRoot !== "_docs/closure-32/KIORLY_CLOSURE_32_PROMPT.txt") fail("metadata.sourcePrompt.pathFromWorkspaceRoot is not the S27 prompt");
  if (sourcePrompt.sha256 !== createHash("sha256").update(promptBytes).digest("hex")) fail("metadata.sourcePrompt.sha256 does not match the prompt file");
  if (sourcePrompt.bytes !== promptBytes.length) fail("metadata.sourcePrompt.bytes does not match the prompt file");
  if (!String(promptLines[(sourcePrompt.sectionLineStart ?? 0) - 1] ?? "").includes("ENTERPRISE QUALIFICATION")) fail("metadata.sourcePrompt.sectionLineStart does not point at section 27");
  if (!String(promptLines[sourcePrompt.sectionLineEnd ?? -1] ?? "").startsWith("28 |")) fail("metadata.sourcePrompt.sectionLineEnd is not immediately before section 28");

  const allowedStatuses = new Set(Array.isArray(catalog.statusValues) ? catalog.statusValues : []);
  for (const status of ["NOT_DESIGNED", "DESIGNED", "READY", "NOT_RUN", "RUNNING", "PASS", "FAIL", "BLOCKED", "SKIPPED"]) {
    if (!allowedStatuses.has(status)) fail(`statusValues missing ${status}`);
  }
  const allowedFieldStatuses = new Set(Array.isArray(catalog.fieldStatusValues) ? catalog.fieldStatusValues : []);
  for (const status of ["TO_BE_DESIGNED", "DERIVED_FROM_PROMPT"]) {
    if (!allowedFieldStatuses.has(status)) fail(`fieldStatusValues missing ${status}`);
  }

  const fields = Array.isArray(catalog.fields) ? catalog.fields : [];
  const declaredNames: string[] = [];
  for (const f of fields) {
    if (typeof f?.name !== "string" || f.name.trim() === "") {
      fail("catalog.fields contains an entry without a name");
      continue;
    }
    if (declaredNames.includes(f.name)) fail(`catalog.fields declares ${f.name} more than once`);
    declaredNames.push(f.name);
    if (f.required !== true) fail(`declared field ${f.name} must be required`);
    if (typeof f.description !== "string" || f.description.trim() === "") fail(`declared field ${f.name} is missing a description`);
  }
  for (const name of [...REQUIRED_CONTENT_FIELDS, ...ENVELOPE_FIELDS]) {
    if (!declaredNames.includes(name)) fail(`catalog.fields missing ${name}`);
    const f = fields.find((x: any) => x?.name === name);
    const expectedGroup = REQUIRED_CONTENT_FIELDS.includes(name) ? "content" : "envelope";
    if (f && f.group !== expectedGroup) fail(`declared field ${name} must have group ${expectedGroup}`);
  }
  if (fields.length !== REQUIRED_CONTENT_FIELDS.length + ENVELOPE_FIELDS.length) {
    fail(`catalog.fields must list exactly ${REQUIRED_CONTENT_FIELDS.length + ENVELOPE_FIELDS.length} fields`);
  }
  const declaredRequired = fields.filter((f: any) => f?.required === true).map((f: any) => f.name);
  const expectedScenarioKeys = [...REQUIRED_CONTENT_FIELDS, ...ENVELOPE_FIELDS];

  const scenarios = Array.isArray(catalog.scenarios) ? catalog.scenarios : [];
  if (scenarios.length !== IDS.length) fail(`expected 24 scenarios, got ${scenarios.length}`);
  const seen = new Set<string>();
  for (const s of scenarios) {
    const id = s?.id;
    if (!IDS.includes(id)) fail(`unknown scenario id ${JSON.stringify(id)}`);
    if (seen.has(id)) fail(`duplicate scenario id ${id}`);
    seen.add(id);
  }
  for (const id of IDS) if (!seen.has(id)) fail(`missing scenario id ${id}`);
  const actualIds = scenarios.map((s: any) => s?.id);
  if (JSON.stringify(actualIds) !== JSON.stringify(IDS)) fail(`scenario ids must be exactly Q01–Q24 once each, in order (got ${actualIds.join(",")})`);

  for (let i = 0; i < IDS.length; i++) {
    const id = IDS[i];
    const s = scenarios.find((x: any) => x?.id === id);
    if (!s) continue;
    for (const key of expectedScenarioKeys) {
      if (!(key in s)) fail(`${id} missing required field ${key}`);
    }
    for (const key of declaredRequired) {
      if (!(key in s)) fail(`${id} missing declared required field ${key}`);
    }
    for (const key of Object.keys(s)) {
      if (!expectedScenarioKeys.includes(key)) fail(`${id} has undeclared field ${key}`);
    }
    const expectedRow = `S27-R${String(18 + i).padStart(3, "0")}`;
    if (s.requirementRow !== expectedRow) fail(`${id} requirementRow must be ${expectedRow} (got ${JSON.stringify(s.requirementRow)})`);
    if (typeof s.title !== "string" || s.title.trim() === "") fail(`${id} title must be non-empty`);
    const promptLine = promptLines.find((line) => line.startsWith(`${id} `));
    if (s.promptCase !== promptLine) fail(`${id} promptCase does not match the source prompt line verbatim`);
    if (!allowedStatuses.has(s.status)) fail(`${id} has invalid status ${JSON.stringify(s.status)}`);
    if (s.runId !== "") fail(`${id} runId must be empty in the scaffold (got ${JSON.stringify(s.runId)})`);
    if (!Array.isArray(s.evidence) || s.evidence.length !== 0) fail(`${id} evidence must be an empty array in the scaffold`);
    if (RESULT_STATUSES.has(s.status) && (typeof s.runId !== "string" || s.runId.trim() === "" || !Array.isArray(s.evidence) || s.evidence.length === 0)) {
      fail(`${id} claims a result (${s.status}) without a runId and evidence`);
    }

    for (const name of REQUIRED_CONTENT_FIELDS) {
      const field = s[name];
      if (!field || typeof field !== "object" || Array.isArray(field)) {
        fail(`${id}.${name} must be an object {status, value}`);
        continue;
      }
      for (const k of Object.keys(field)) {
        if (k !== "status" && k !== "value") fail(`${id}.${name} has undeclared key ${k}`);
      }
      if (!allowedFieldStatuses.has(field.status)) fail(`${id}.${name} has invalid field status ${JSON.stringify(field.status)}`);
      if (field.status === "TO_BE_DESIGNED" && field.value !== null) fail(`${id}.${name} is TO_BE_DESIGNED so its value must be null`);
      if (field.status === "DERIVED_FROM_PROMPT" && (typeof field.value !== "string" || field.value.trim() === "")) {
        fail(`${id}.${name} is DERIVED_FROM_PROMPT so its value must be a non-empty string`);
      }
    }
    if (s.inducedTestCondition?.status !== "DERIVED_FROM_PROMPT") fail(`${id}.inducedTestCondition must be derived from the prompt case text`);
  }

  const budgets = catalog.performanceBudgets;
  if (!budgets || typeof budgets !== "object") {
    fail("performanceBudgets missing");
  } else {
    if (budgets.status !== "NOT_RUN") fail("performanceBudgets.status must be NOT_RUN");
    const metrics = Array.isArray(budgets.metrics) ? budgets.metrics : [];
    if (metrics.length !== EXPECTED_BUDGETS.length) fail(`performanceBudgets.metrics must list exactly ${EXPECTED_BUDGETS.length} budgets`);
    for (const expected of EXPECTED_BUDGETS) {
      const m = metrics.find((x: any) => x?.id === expected.id);
      if (!m) {
        fail(`performanceBudgets.metrics missing ${expected.id}`);
        continue;
      }
      for (const key of Object.keys(expected)) {
        if (m[key] !== (expected as any)[key]) fail(`budget ${expected.id}.${key} must be ${JSON.stringify((expected as any)[key])} (got ${JSON.stringify(m[key])})`);
      }
      if (m.status !== "NOT_RUN") fail(`budget ${expected.id} must be NOT_RUN`);
      if (m.observed !== null) fail(`budget ${expected.id} must not claim an observation`);
      if (m.evidenceUri !== null) fail(`budget ${expected.id} must not claim evidence`);
    }

    const profiles = Array.isArray(budgets.loadProfiles) ? budgets.loadProfiles : [];
    if (profiles.length !== LOAD_PROFILES.length) fail(`loadProfiles must list exactly ${LOAD_PROFILES.length} profiles`);
    for (const [id, row] of LOAD_PROFILES) {
      const p = profiles.find((x: any) => x?.id === id);
      if (!p) {
        fail(`loadProfiles missing ${id}`);
        continue;
      }
      if (p.requirementRow !== row) fail(`loadProfile ${id} requirementRow must be ${row}`);
      if (p.status !== "NOT_RUN") fail(`loadProfile ${id} must be NOT_RUN`);
      if (p.parameters !== "TO_BE_DESIGNED") fail(`loadProfile ${id} parameters must be TO_BE_DESIGNED`);
      if (p.evidenceUri !== null) fail(`loadProfile ${id} must not claim evidence`);
      if (p.withinApprovedIsolatedCapacity !== true) fail(`loadProfile ${id} must be restricted to approved isolated capacity`);
    }

    const states = Array.isArray(budgets.requiredState) ? budgets.requiredState : [];
    if (states.length !== REQUIRED_STATE.length) fail(`requiredState must list exactly ${REQUIRED_STATE.length} conditions`);
    for (let i = 0; i < REQUIRED_STATE.length; i++) {
      const name = REQUIRED_STATE[i];
      const row = `S27-R${String(52 + i).padStart(3, "0")}`;
      const st = states.find((x: any) => x?.id === name);
      if (!st) {
        fail(`requiredState missing ${name}`);
        continue;
      }
      if (st.requirementRow !== row) fail(`requiredState ${name} requirementRow must be ${row}`);
      if (st.value !== null) fail(`requiredState ${name} must not claim a value`);
      if (st.status !== "TO_BE_DESIGNED") fail(`requiredState ${name} must be TO_BE_DESIGNED`);
    }

    const measures = Array.isArray(budgets.measures) ? budgets.measures : [];
    if (measures.length !== MEASURES.length) fail(`measures must list exactly ${MEASURES.length} entries`);
    for (let i = 0; i < MEASURES.length; i++) {
      const name = MEASURES[i];
      const row = `S27-R${String(66 + i).padStart(3, "0")}`;
      const m = measures.find((x: any) => x?.id === name);
      if (!m) {
        fail(`measures missing ${name}`);
        continue;
      }
      if (m.requirementRow !== row) fail(`measures ${name} requirementRow must be ${row}`);
      if (m.status !== "NOT_RUN") fail(`measures ${name} must be NOT_RUN`);
      if (m.value !== null) fail(`measures ${name} must not claim a value`);
    }

    const prohibitions = Array.isArray(budgets.prohibitions) ? budgets.prohibitions : [];
    for (const [id, row] of PROHIBITIONS) {
      const p = prohibitions.find((x: any) => x?.id === id);
      if (!p) {
        fail(`prohibitions missing ${id}`);
        continue;
      }
      if (p.requirementRow !== row) fail(`prohibition ${id} requirementRow must be ${row}`);
      if (typeof p.rule !== "string" || p.rule.trim() === "") fail(`prohibition ${id} must state a rule`);
    }
  }

  return errors;
}

const promptBytes = readFileSync(PROMPT_PATH);
const promptText = promptBytes.toString("utf8");
const promptLines = promptText.split("\n");
const catalog = JSON.parse(readFileSync(CATALOG_PATH, "utf8"));

test("closure32 S27: catalog JSON parses and metadata binds to the source prompt hash", () => {
  assert.ok(catalog && typeof catalog === "object" && !Array.isArray(catalog));
  assert.equal(catalog.metadata.id, "KIORLY_CLOSURE_32");
  assert.equal(catalog.metadata.version, "1.0.0");
  assert.equal(catalog.metadata.createdAt, "2026-12-17");
  assert.equal(catalog.metadata.section, "S27");
  assert.equal(catalog.metadata.resultsClaimed, false);
  assert.equal(catalog.metadata.sourcePrompt.sha256, "fe0a494df3fd4d5e2f915d43f6728325d8aca1c8e198764341dd72c31e95f0b6");
  assert.equal(catalog.metadata.sourcePrompt.sha256, createHash("sha256").update(promptBytes).digest("hex"));
  assert.equal(catalog.metadata.sourcePrompt.bytes, promptBytes.length);
  assert.ok(promptLines[catalog.metadata.sourcePrompt.sectionLineStart - 1].includes("27 | ENTERPRISE QUALIFICATION"));
  assert.ok(promptLines[catalog.metadata.sourcePrompt.sectionLineEnd].startsWith("28 |"));
});

test("closure32 S27: catalog declares the 12 required content fields plus envelope fields", () => {
  assert.ok(Array.isArray(catalog.fields));
  for (const name of REQUIRED_CONTENT_FIELDS) {
    const f = catalog.fields.find((x: any) => x.name === name);
    assert.ok(f, `catalog.fields missing ${name}`);
    assert.equal(f.group, "content", `${name} group`);
    assert.equal(f.required, true, `${name} required`);
    assert.ok(String(f.description ?? "").trim().length > 0, `${name} description`);
  }
  for (const name of ENVELOPE_FIELDS) {
    const f = catalog.fields.find((x: any) => x.name === name);
    assert.ok(f, `catalog.fields missing envelope ${name}`);
    assert.equal(f.required, true, `${name} required`);
  }
  assert.equal(catalog.fields.length, REQUIRED_CONTENT_FIELDS.length + ENVELOPE_FIELDS.length);
});

test("closure32 S27: scenario ids are exactly Q01–Q24 once each in order", () => {
  assert.ok(Array.isArray(catalog.scenarios));
  assert.equal(catalog.scenarios.length, 24);
  const ids = catalog.scenarios.map((s: any) => s.id);
  assert.deepEqual(ids, IDS);
  assert.equal(new Set(ids).size, 24);
});

test("closure32 S27: every scenario carries all required fields and no undeclared keys", () => {
  for (const id of IDS) {
    const s = catalog.scenarios.find((x: any) => x.id === id);
    assert.ok(s, `${id} present`);
    for (const key of REQUIRED_CONTENT_FIELDS) assert.ok(key in s, `${id} missing ${key}`);
    for (const key of ENVELOPE_FIELDS) assert.ok(key in s, `${id} missing ${key}`);
    const expectedKeys = [...REQUIRED_CONTENT_FIELDS, ...ENVELOPE_FIELDS].sort();
    assert.deepEqual(Object.keys(s).sort(), expectedKeys, `${id} keys`);
  }
});

test("closure32 S27: prompt cases and requirement rows match the source prompt", () => {
  for (let i = 0; i < IDS.length; i++) {
    const id = IDS[i];
    const s = catalog.scenarios.find((x: any) => x.id === id);
    const line = promptLines.find((l) => l.startsWith(`${id} `));
    assert.ok(line, `prompt contains ${id}`);
    assert.equal(s.promptCase, line, `${id} promptCase`);
    assert.equal(s.requirementRow, `S27-R${String(18 + i).padStart(3, "0")}`, `${id} requirementRow`);
    assert.ok(typeof s.title === "string" && s.title.trim().length > 0, `${id} title`);
  }
});

test("closure32 S27: content fields are explicit TO_BE_DESIGNED or prompt-derived", () => {
  for (const id of IDS) {
    const s = catalog.scenarios.find((x: any) => x.id === id);
    let derived = 0;
    for (const name of REQUIRED_CONTENT_FIELDS) {
      const f = s[name];
      assert.ok(f && typeof f === "object" && !Array.isArray(f), `${id}.${name} object`);
      assert.deepEqual(Object.keys(f).sort(), ["status", "value"], `${id}.${name} keys`);
      assert.ok(catalog.fieldStatusValues.includes(f.status), `${id}.${name} status ${f.status}`);
      if (f.status === "TO_BE_DESIGNED") {
        assert.equal(f.value, null, `${id}.${name} TO_BE_DESIGNED must have null value`);
      } else {
        derived++;
        assert.ok(typeof f.value === "string" && f.value.trim().length > 0, `${id}.${name} DERIVED_FROM_PROMPT must have a non-empty value`);
      }
    }
    assert.ok(derived >= 1, `${id} must fill at least one field from the prompt case text`);
    assert.equal(s.inducedTestCondition.status, "DERIVED_FROM_PROMPT", `${id} inducedTestCondition derived`);
    // Design-only fields must stay explicit placeholders in this scaffold.
    for (const name of ["fixture", "precondition", "exactActions", "independentOracle", "recovery", "cleanup", "duration", "redactedProof"]) {
      assert.equal(s[name].status, "TO_BE_DESIGNED", `${id}.${name} must remain TO_BE_DESIGNED`);
      assert.equal(s[name].value, null, `${id}.${name} value must be null`);
    }
  }
});

test("closure32 S27: scaffold statuses allowed; runId empty and no evidence fabricated", () => {
  for (const id of IDS) {
    const s = catalog.scenarios.find((x: any) => x.id === id);
    assert.ok(catalog.statusValues.includes(s.status), `${id} status allowed`);
    assert.ok(SCAFFOLD_STATUSES.has(s.status), `${id} status must be NOT_DESIGNED or NOT_RUN in the scaffold`);
    assert.equal(s.runId, "", `${id} runId must be empty`);
    assert.deepEqual(s.evidence, [], `${id} evidence must be empty`);
  }
  assert.equal(catalog.metadata.resultsClaimed, false);
});

test("closure32 S27: performance budgets list every S27 threshold and are NOT_RUN", () => {
  const budgets = catalog.performanceBudgets;
  assert.equal(budgets.status, "NOT_RUN");
  assert.equal(budgets.metrics.length, 10);
  for (const expected of EXPECTED_BUDGETS) {
    const m = budgets.metrics.find((x: any) => x.id === expected.id);
    assert.ok(m, `missing budget ${expected.id}`);
    assert.equal(m.requirementRow, expected.requirementRow, `${expected.id} row`);
    assert.equal(m.threshold, expected.threshold, `${expected.id} threshold`);
    assert.equal(m.comparator, expected.comparator, `${expected.id} comparator`);
    assert.equal(m.unit, expected.unit, `${expected.id} unit`);
    assert.equal(m.status, "NOT_RUN", `${expected.id} status`);
    assert.equal(m.observed, null, `${expected.id} observed`);
    assert.equal(m.evidenceUri, null, `${expected.id} evidenceUri`);
  }
  const thresholds = Object.fromEntries(budgets.metrics.map((m: any) => [m.id, [m.comparator, m.threshold, m.unit]]));
  assert.deepEqual(thresholds, {
    P75_LCP: ["<=", 2500, "ms"],
    P75_INP: ["<=", 200, "ms"],
    P75_CLS: ["<=", 0.1, "score"],
    P95_READS: ["<=", 300, "ms"],
    P95_WRITES: ["<=", 700, "ms"],
    CRITICAL_JOURNEY_PASS_RATE: [">=", 100, "percent"],
    TENANT_ISOLATION_FAILURES: ["==", 0, "count"],
    DUPLICATE_CHARGES: ["==", 0, "count"],
    CONFIRMED_RECORD_LOSS: ["==", 0, "count"],
    MOBILE_CRASH_FREE_SESSIONS: [">=", 99.8, "percent"],
  });
});

test("closure32 S27: load profiles, required state conditions and measures are present but NOT_RUN", () => {
  const budgets = catalog.performanceBudgets;
  assert.deepEqual(budgets.loadProfiles.map((p: any) => p.id), ["normal", "peak", "burst", "soak", "recovery"]);
  for (const [id, row] of LOAD_PROFILES) {
    const p = budgets.loadProfiles.find((x: any) => x.id === id);
    assert.equal(p.requirementRow, row, `${id} row`);
    assert.equal(p.status, "NOT_RUN", `${id} status`);
    assert.equal(p.parameters, "TO_BE_DESIGNED", `${id} parameters`);
    assert.equal(p.evidenceUri, null, `${id} evidence`);
    assert.equal(p.withinApprovedIsolatedCapacity, true, `${id} isolated capacity`);
  }
  assert.deepEqual(budgets.requiredState.map((s: any) => s.id), REQUIRED_STATE);
  budgets.requiredState.forEach((s: any, i: number) => {
    assert.equal(s.requirementRow, `S27-R${String(52 + i).padStart(3, "0")}`, `${s.id} row`);
    assert.equal(s.status, "TO_BE_DESIGNED", `${s.id} status`);
    assert.equal(s.value, null, `${s.id} value`);
  });
  assert.deepEqual(budgets.measures.map((m: any) => m.id), MEASURES);
  budgets.measures.forEach((m: any, i: number) => {
    assert.equal(m.requirementRow, `S27-R${String(66 + i).padStart(3, "0")}`, `${m.id} row`);
    assert.equal(m.status, "NOT_RUN", `${m.id} status`);
    assert.equal(m.value, null, `${m.id} value`);
  });
  for (const [id, row] of PROHIBITIONS) {
    const p = budgets.prohibitions.find((x: any) => x.id === id);
    assert.ok(p, `missing prohibition ${id}`);
    assert.equal(p.requirementRow, row);
    assert.ok(typeof p.rule === "string" && p.rule.trim().length > 0, `${id} rule`);
  }
});

test("closure32 S27: validator accepts the committed catalog with zero errors", () => {
  assert.deepEqual(validateCatalog(catalog, promptBytes), []);
});

test("closure32 S27: validator rejects missing, duplicated or unknown scenario ids", () => {
  const dropped = structuredClone(catalog);
  dropped.scenarios.pop();
  assert.ok(validateCatalog(dropped, promptBytes).some((e) => e.includes("expected 24 scenarios")));
  assert.ok(validateCatalog(dropped, promptBytes).some((e) => e.includes("missing scenario id Q24")));

  const swapped = structuredClone(catalog);
  swapped.scenarios[0].id = "Q99";
  const unknown = validateCatalog(swapped, promptBytes);
  assert.ok(unknown.some((e) => e.includes("unknown scenario id \"Q99\"")));
  assert.ok(unknown.some((e) => e.includes("missing scenario id Q01")));

  const duplicated = structuredClone(catalog);
  duplicated.scenarios[1].id = "Q01";
  const dup = validateCatalog(duplicated, promptBytes);
  assert.ok(dup.some((e) => e.includes("duplicate scenario id Q01")));
  assert.ok(dup.some((e) => e.includes("missing scenario id Q02")));
});

test("closure32 S27: validator rejects a missing catalog field, invalid field status or bad value shape", () => {
  const missing = structuredClone(catalog);
  delete missing.scenarios[0].fixture;
  assert.ok(validateCatalog(missing, promptBytes).some((e) => e.includes("Q01 missing required field fixture")));

  const badFieldStatus = structuredClone(catalog);
  badFieldStatus.scenarios[0].fixture.status = "DONE";
  assert.ok(validateCatalog(badFieldStatus, promptBytes).some((e) => e.includes("Q01.fixture has invalid field status")));

  const tbdWithValue = structuredClone(catalog);
  tbdWithValue.scenarios[0].fixture.value = "invented fixture";
  assert.ok(validateCatalog(tbdWithValue, promptBytes).some((e) => e.includes("Q01.fixture is TO_BE_DESIGNED so its value must be null")));

  const derivedEmpty = structuredClone(catalog);
  derivedEmpty.scenarios[0].expectedScreen.value = "";
  assert.ok(validateCatalog(derivedEmpty, promptBytes).some((e) => e.includes("Q01.expectedScreen is DERIVED_FROM_PROMPT")));

  const undeclaredKey = structuredClone(catalog);
  undeclaredKey.scenarios[0].proofUri = "s3://example/proof";
  assert.ok(validateCatalog(undeclaredKey, promptBytes).some((e) => e.includes("Q01 has undeclared field proofUri")));

  const undeclaredField = structuredClone(catalog);
  undeclaredField.fields.pop();
  assert.ok(validateCatalog(undeclaredField, promptBytes).some((e) => e.includes("catalog.fields missing evidence")));
});

test("closure32 S27: validator rejects invalid status and fabricated runId or evidence", () => {
  const badStatus = structuredClone(catalog);
  badStatus.scenarios[0].status = "GREEN";
  assert.ok(validateCatalog(badStatus, promptBytes).some((e) => e.includes("Q01 has invalid status")));

  const runId = structuredClone(catalog);
  runId.scenarios[0].runId = "run-2026-12-17-q01";
  assert.ok(validateCatalog(runId, promptBytes).some((e) => e.includes("Q01 runId must be empty in the scaffold")));

  const evidence = structuredClone(catalog);
  evidence.scenarios[0].evidence = [{ uri: "s3://example/q01.png" }];
  assert.ok(validateCatalog(evidence, promptBytes).some((e) => e.includes("Q01 evidence must be an empty array in the scaffold")));

  const passWithoutRun = structuredClone(catalog);
  passWithoutRun.scenarios[0].status = "PASS";
  assert.ok(validateCatalog(passWithoutRun, promptBytes).some((e) => e.includes("Q01 claims a result (PASS) without a runId and evidence")));

  const claimed = structuredClone(catalog);
  claimed.metadata.resultsClaimed = true;
  assert.ok(validateCatalog(claimed, promptBytes).some((e) => e.includes("metadata.resultsClaimed must be false")));
});

test("closure32 S27: validator rejects a missing or altered budget threshold or fabricated observation", () => {
  const missingBudget = structuredClone(catalog);
  missingBudget.performanceBudgets.metrics = missingBudget.performanceBudgets.metrics.filter((m: any) => m.id !== "P75_LCP");
  assert.ok(validateCatalog(missingBudget, promptBytes).some((e) => e.includes("performanceBudgets.metrics missing P75_LCP")));

  const alteredThreshold = structuredClone(catalog);
  alteredThreshold.performanceBudgets.metrics.find((m: any) => m.id === "P95_WRITES").threshold = 500;
  assert.ok(validateCatalog(alteredThreshold, promptBytes).some((e) => e.includes("budget P95_WRITES.threshold must be 700")));

  const alteredComparator = structuredClone(catalog);
  alteredComparator.performanceBudgets.metrics.find((m: any) => m.id === "P75_CLS").comparator = ">=";
  assert.ok(validateCatalog(alteredComparator, promptBytes).some((e) => e.includes("budget P75_CLS.comparator must be \"<=\"")));

  const observed = structuredClone(catalog);
  observed.performanceBudgets.metrics.find((m: any) => m.id === "P75_INP").observed = 120;
  assert.ok(validateCatalog(observed, promptBytes).some((e) => e.includes("budget P75_INP must not claim an observation")));

  const evidence = structuredClone(catalog);
  evidence.performanceBudgets.metrics.find((m: any) => m.id === "P75_LCP").evidenceUri = "s3://example/lcp.json";
  assert.ok(validateCatalog(evidence, promptBytes).some((e) => e.includes("budget P75_LCP must not claim evidence")));

  const budgetStatus = structuredClone(catalog);
  budgetStatus.performanceBudgets.metrics.find((m: any) => m.id === "P75_LCP").status = "PASS";
  assert.ok(validateCatalog(budgetStatus, promptBytes).some((e) => e.includes("budget P75_LCP must be NOT_RUN")));

  const profileStatus = structuredClone(catalog);
  profileStatus.performanceBudgets.loadProfiles.find((p: any) => p.id === "soak").status = "PASS";
  assert.ok(validateCatalog(profileStatus, promptBytes).some((e) => e.includes("loadProfile soak must be NOT_RUN")));
});

test("closure32 S27: validator rejects prompt case drift and prompt hash mismatch", () => {
  const drifted = structuredClone(catalog);
  drifted.scenarios[0].promptCase = "Q01 Two staff compete for the same slot. Exactly one confirmation, other gets alternatives. [edited]";
  assert.ok(validateCatalog(drifted, promptBytes).some((e) => e.includes("Q01 promptCase does not match the source prompt line verbatim")));

  const wrongRow = structuredClone(catalog);
  wrongRow.scenarios[23].requirementRow = "S27-R018";
  assert.ok(validateCatalog(wrongRow, promptBytes).some((e) => e.includes("Q24 requirementRow must be S27-R041")));

  const badHash = structuredClone(catalog);
  badHash.metadata.sourcePrompt.sha256 = "0".repeat(64);
  assert.ok(validateCatalog(badHash, promptBytes).some((e) => e.includes("metadata.sourcePrompt.sha256 does not match the prompt file")));

  assert.ok(validateCatalog(catalog, Buffer.from(promptText + "\nstray line\n", "utf8")).some((e) => e.includes("metadata.sourcePrompt.sha256 does not match the prompt file")));
});
