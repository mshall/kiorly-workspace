// Fitness-function registry validator (AH-E2 follow-up). Pure functions, no network, no dependencies.
// A registry entry names a rule kind; the kind is evaluated against case.json of its negative fixture (must report >= 1 violation)
// and of its good fixture (must report 0), so a registry row cannot point at a fixture that does not actually fail the rule.
import fs from 'node:fs';
import path from 'node:path';
import { checkImports, checkOwnerWrites, checkDirection, BUDGET_SECONDS } from './boundary-checks.mjs';
import { checkForeignHandleAccess, checkForeignHandleInjection, checkUndeclaredSchedulerOrModule, checkCrossOwnerOrDuplicateWriter, checkRuntimeImportCycles } from './extended-boundaries.mjs';
import { evaluateCase } from '../ci-baseline/check.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const MODES = ['shadow', 'enforce'];
export const REQUIRED = ['id', 'name', 'rule', 'dataSource', 'baseline', 'negativeFixture', 'runner', 'mode', 'owner'];

// Each evaluator returns an array of violation strings. Input comes from the fixture case.json, params from the registry rule.
export const EVALUATORS = {
  // Strongly connected components with more than one node (or a self loop) that are not in data.allowed (list of node lists).
  'no-cycle'(data) {
    const adj = new Map();
    for (const [a, b] of data.edges ?? []) { if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push(b); }
    let idx = 0; const st = []; const on = new Set(); const ix = new Map(); const low = new Map(); const out = [];
    const go = (v) => {
      ix.set(v, idx); low.set(v, idx); idx++; st.push(v); on.add(v);
      for (const w of adj.get(v)) {
        if (!ix.has(w)) { go(w); low.set(v, Math.min(low.get(v), low.get(w))); } else if (on.has(w)) low.set(v, Math.min(low.get(v), ix.get(w)));
      }
      if (low.get(v) === ix.get(v)) { const c = []; let w; do { w = st.pop(); on.delete(w); c.push(w); } while (w !== v); if (c.length > 1 || adj.get(v).includes(v)) out.push(c.sort()); }
    };
    for (const v of adj.keys()) if (!ix.has(v)) go(v);
    const allowed = new Set((data.allowed ?? []).map((c) => [...c].sort().join('|')));
    return out.filter((c) => !allowed.has(c.join('|'))).map((c) => `unauthorized cycle: ${c.join(' -> ')}`);
  },
  // value may not exceed baseline (ratchet).
  'ratchet-max'(data) {
    return typeof data.value === 'number' && typeof data.baseline === 'number' && data.value <= data.baseline ? [] : [`value ${data.value} exceeds baseline ${data.baseline} (or not numbers)`];
  },
  // growth in percent between before and after may not exceed params.maxGrowthPct.
  'size-growth'(data, params) {
    const max = params?.maxGrowthPct;
    if (typeof max !== 'number' || !(data.before > 0) || typeof data.after !== 'number') return ['size-growth: bad input'];
    const g = ((data.after - data.before) / data.before) * 100;
    return g > max ? [`growth ${g.toFixed(1)}% exceeds ${max}%`] : [];
  },
  // no file content may match params.pattern (regex source, flags i).
  'forbidden-pattern'(data, params) {
    let re; try { re = new RegExp(params?.pattern, 'i'); } catch { return ['forbidden-pattern: invalid pattern']; }
    if (!params?.pattern) return ['forbidden-pattern: missing pattern'];
    const files = data.files ?? {};
    if (Object.keys(files).length === 0) return ['forbidden-pattern: empty scan (fails closed)'];
    return Object.entries(files).filter(([p, t]) => re.test(p) || re.test(t)).map(([p]) => `forbidden pattern in ${p}`);
  },
  // every item must have every field in params.fields (non-empty).
  'required-field'(data, params) {
    const fields = params?.fields ?? []; const items = data.items ?? [];
    if (!fields.length || !items.length) return ['required-field: empty input (fails closed)'];
    return items.flatMap((it, i) => fields.filter((f) => it?.[f] === undefined || it[f] === null || it[f] === '').map((f) => `item ${it?.id ?? i} lacks ${f}`));
  },
  // set a (found) must equal set b (declared).
  'set-equal'(data) {
    const a = new Set(data.a ?? []); const b = new Set(data.b ?? []);
    if (a.size === 0 && b.size === 0) return ['set-equal: both sets empty (fails closed)'];
    return [...[...a].filter((x) => !b.has(x)).map((x) => `only in a: ${x}`), ...[...b].filter((x) => !a.has(x)).map((x) => `only in b: ${x}`)];
  },
  // every pin must be one of data.allowed.
  'allowed-values'(data) {
    const pins = Object.entries(data.pins ?? {}); const allowed = new Set(data.allowed ?? []);
    if (!pins.length || !allowed.size) return ['allowed-values: empty input (fails closed)'];
    return pins.filter(([, v]) => !allowed.has(v)).map(([k, v]) => `${k} pinned to ${v}, outside allowed range`);
  },
  // each flag default must equal params.policy[flag.class]; unknown class fails.
  'default-policy'(data, params) {
    const pol = params?.policy ?? {}; const flags = data.flags ?? [];
    if (!flags.length || !Object.keys(pol).length) return ['default-policy: empty input (fails closed)'];
    return flags.flatMap((f) => (!(f.class in pol) ? [`${f.key}: unknown or missing class`] : f.default !== pol[f.class] ? [`${f.key}: default ${f.default} violates ${f.class} policy ${pol[f.class]}`] : []));
  },
  // AH-E2 boundary checks (scanners live in boundary-checks.mjs): F-10 cross-repo import / DB name, F-11 owner-only write, F-12 dependency direction.
  'boundary-imports': (data, params) => checkImports(data, params),
  'owner-only-write': (data, params) => checkOwnerWrites(data, params),
  'dependency-direction': (data, params) => checkDirection(data, params),
  // AH-V14 mandatory CI baseline (tools/ci-baseline): F-13 evaluates a repo checkout (case.dir or the bootstrap template) against CB-01..CB-20.
  // Extended boundaries (STEER addendum 20261226T2342Z): F-14 handle/alias foreign access, F-15 foreign handle injection, F-16 undeclared scheduler/bootstrap, F-17 cross-owner/duplicate writers, F-18 runtime cycles. No allowlist.
  'foreign-handle-access': (data, params) => checkForeignHandleAccess(data, params),
  'foreign-owner-handle-injection': (data, params) => checkForeignHandleInjection(data, params),
  'undeclared-scheduler-or-module': (data, params) => checkUndeclaredSchedulerOrModule(data, params),
  'cross-owner-or-duplicate-writer': (data, params) => checkCrossOwnerOrDuplicateWriter(data, params),
  'runtime-import-cycles': (data, params) => checkRuntimeImportCycles(data, params),
  'ci-baseline': (data) => evaluateCase(data, ROOT),
};

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);

export function validateRegistry(registryPath) {
  const root = path.dirname(path.resolve(registryPath));
  const errors = []; const err = (id, m) => errors.push(`${id}: ${m}`);
  let reg;
  try { reg = readJson(registryPath); } catch (e) { return [`registry unreadable: ${e.message}`]; }
  if (!Array.isArray(reg.functions) || reg.functions.length === 0) return ['registry has no functions (fails closed)'];
  const seen = new Set();
  for (const f of reg.functions) {
    const id = f?.id ?? '(no id)';
    if (!isObj(f)) { err(id, 'entry is not an object'); continue; }
    for (const k of REQUIRED) if (f[k] === undefined || f[k] === null || f[k] === '') { if (!(k === 'baseline' && isObj(f.baseline))) err(id, `missing ${k}`); }
    if (typeof f.id === 'string') { if (!/^F-\d{2}$/.test(f.id)) err(id, 'id must match F-NN'); if (seen.has(f.id)) err(id, 'duplicate id'); seen.add(f.id); }
    if (f.mode !== undefined && !MODES.includes(f.mode)) err(id, `mode must be one of ${MODES.join('|')}`);
    if (f.rule !== undefined) {
      if (!isObj(f.rule) || !f.rule.text || !EVALUATORS[f.rule.kind]) err(id, `rule needs text and a known kind (${Object.keys(EVALUATORS).join(', ')})`);
    }
    if (f.dataSource !== undefined && (!Array.isArray(f.dataSource) || !f.dataSource.length || f.dataSource.some((d) => !d?.repo || !d?.path || !['EXISTS', 'EXTEND', 'NEW'].includes(d.status)))) err(id, 'dataSource must be a non-empty list of {repo, path, status EXISTS|EXTEND|NEW}');
    if (f.baseline !== undefined) {
      if (!isObj(f.baseline) || !('value' in f.baseline)) err(id, 'baseline must be {value, label, reason?}');
      else {
        if (f.baseline.value === null && !f.baseline.reason) err(id, 'null baseline needs a reason');
        if (f.baseline.value !== null && !f.baseline.label) err(id, 'baseline needs an evidence label (CODE-READ, CITED, MEASURED)');
        if (f.mode === 'enforce' && f.baseline.value === null) err(id, 'enforce needs a measured baseline');
      }
    }
    if (f.budgetSeconds !== undefined && !(typeof f.budgetSeconds === 'number' && f.budgetSeconds > 0 && f.budgetSeconds <= BUDGET_SECONDS)) err(id, `budgetSeconds must be a number in (0, ${BUDGET_SECONDS}]`);
    if (f.runner !== undefined && (!isObj(f.runner) || !f.runner.repo || !f.runner.job)) err(id, 'runner needs repo and job');
    if (typeof f.negativeFixture === 'string' && f.rule && EVALUATORS[f.rule.kind]) {
      const dir = path.resolve(root, f.negativeFixture);
      if (!dir.startsWith(root + path.sep)) { err(id, 'negativeFixture escapes the registry directory'); continue; }
      for (const [name, want] of [['bad', true], ['good', false]]) {
        const file = path.join(dir, name, 'case.json');
        if (!fs.existsSync(file)) { err(id, `fixture ${name}/case.json does not exist`); continue; }
        let data; try { data = readJson(file); } catch (e) { err(id, `fixture ${name}/case.json invalid: ${e.message}`); continue; }
        const v = EVALUATORS[f.rule.kind](data, f.rule.params ?? {});
        if (want && v.length === 0) err(id, 'negative fixture does not make the rule fail');
        if (!want && v.length > 0) err(id, `good fixture must pass but reported: ${v[0]}`);
      }
    } else if (f.negativeFixture !== undefined && typeof f.negativeFixture !== 'string') err(id, 'negativeFixture must be a path string');
  }
  return errors;
}
