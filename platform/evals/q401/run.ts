// Q-401 local-versus-Claude comparison runner over RECORDED outputs. Pure file I/O + scoring: it never calls a model or opens a socket.
// Usage (from the repo root):
//   node platform/evals/q401/run.ts            human-readable comparison; exit 1 when either run or the held-out fingerprint fails
//   node platform/evals/q401/run.ts --json     machine-readable result (the committed results.json is this output)
//   node platform/evals/q401/run.ts --dir <d>  run against another suite directory with the same layout
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { compareRecordings } from "../../engines/ai-eval.ts";
import type { ComparisonReport, ComparisonRun, EvalCase, EvalSplit, Recorded } from "../../engines/ai-eval.ts";

const HERE = dirname(fileURLToPath(import.meta.url));

interface SuiteFile {
  suiteId: string; workflow: string; featureFlag?: string; dataClass?: string; syntheticOnly?: boolean;
  languages?: string[]; cases: EvalCase[];
}
interface RecordRun { adapter: string; modelId?: string | null; live?: boolean; outputsOrigin?: string; recording: string }
interface ThresholdFile { thresholdBps?: number; byLanguage?: Record<string, number>; byKind?: Record<string, number> }
interface RecordFile {
  suiteId: string; workflow: string; evidenceLabel?: string; outputsOrigin?: string; recordedAt?: string; recordedBy?: string;
  heldOutFingerprint: string; devFingerprint?: string; allCasesFingerprint?: string;
  thresholds?: ThresholdFile; runs: RecordRun[];
}
export interface RunnerOutput {
  suiteId: string; workflow: string; evidenceLabel: string | null; outputsOrigin: string | null;
  thresholds: ThresholdFile | null;
  report: ComparisonReport;
}
export interface SuiteRun { output: RunnerOutput; suite: SuiteFile; record: RecordFile; runs: ComparisonRun[]; counts: { total: number; dev: number; heldOut: number } }

function readJson<T>(path: string): T { return JSON.parse(readFileSync(path, "utf8")) as T; }

export function runSuite(dir: string = HERE): SuiteRun {
  const suite = readJson<SuiteFile>(join(dir, "cases.json"));
  const record = readJson<RecordFile>(join(dir, "record.json"));
  if (!Array.isArray(suite.cases) || suite.cases.length === 0) throw new Error(`suite ${dir}: cases.json has no cases`);
  if (!Array.isArray(record.runs) || record.runs.length < 2) throw new Error(`suite ${dir}: record.json needs at least two recorded runs (local and Claude)`);
  const runs: ComparisonRun[] = record.runs.map((run) => {
    const recorded = readJson<Recorded[]>(join(dir, run.recording));
    if (!Array.isArray(recorded)) throw new Error(`suite ${dir}: recording ${run.recording} is not an array`);
    return { adapter: run.adapter, modelId: run.modelId ?? null, live: run.live === true, recorded };
  });
  const report = compareRecordings(suite.cases, runs, {
    workflow: record.workflow,
    thresholdBps: record.thresholds?.thresholdBps,
    byLanguage: record.thresholds?.byLanguage,
    byKind: record.thresholds?.byKind,
    expectedHeldOutFingerprint: record.heldOutFingerprint,
  });
  const split = (s: EvalSplit) => suite.cases.filter((c) => (c.split ?? "dev") === s).length;
  return {
    output: {
      suiteId: suite.suiteId, workflow: record.workflow,
      evidenceLabel: record.evidenceLabel ?? null, outputsOrigin: record.outputsOrigin ?? null,
      thresholds: record.thresholds ?? null, report,
    },
    suite, record, runs, counts: { total: suite.cases.length, dev: split("dev"), heldOut: split("held-out") },
  };
}

function pct(bps: number): string { return `${(bps / 100).toFixed(2)}%`; }

export function renderText(result: SuiteRun): string {
  const { output, record, counts } = result;
  const r = output.report;
  const lines: string[] = [];
  lines.push(`Q-401 ai-eval comparison — suite ${output.suiteId}`);
  lines.push(`workflow: ${output.workflow} · evidence: ${output.evidenceLabel} · outputs: ${output.outputsOrigin}`);
  lines.push(`cases: ${counts.total} (dev ${counts.dev}, held-out ${counts.heldOut})`);
  lines.push(`held-out fingerprint: ${r.heldOutFingerprint} (recorded: ${record.heldOutFingerprint}) ${r.heldOutFingerprintMatches ? "MATCH" : "MISMATCH"}`);
  lines.push("");
  lines.push(["adapter", "total", "passed", "pass-rate", "strict injection+tool", "ok"].join("\t"));
  for (const run of r.runs) {
    lines.push([
      run.adapter, String(run.total), String(run.passed), pct(run.passRateBps),
      `${run.strict.passed}/${run.strict.total} (${pct(run.strict.passRateBps)})`, run.ok ? "PASS" : "FAIL",
    ].join("\t"));
  }
  lines.push("");
  lines.push(["language", ...r.runs.map((x) => x.adapter)].join("\t"));
  for (const [lang, byAdapter] of Object.entries(r.byLanguage)) {
    lines.push([lang, ...r.runs.map((x) => (byAdapter[x.adapter] === undefined ? "n/a" : pct(byAdapter[x.adapter])))].join("\t"));
  }
  for (const run of r.runs) {
    if (run.failures.length === 0) continue;
    lines.push("");
    lines.push(`failures [${run.adapter}]:`);
    for (const f of run.failures) lines.push(`- ${f.caseId} (${f.language} ${f.kind}): ${f.reasons.join("; ")}`);
  }
  lines.push("");
  lines.push(`overall: ${r.ok ? "PASS" : "FAIL"}`);
  return lines.join("\n");
}

function main(argv: string[]): void {
  const json = argv.includes("--json");
  const dirIndex = argv.indexOf("--dir");
  const dir = dirIndex >= 0 ? resolve(argv[dirIndex + 1] ?? "") : HERE;
  const result = runSuite(dir);
  process.stdout.write(json ? JSON.stringify(result.output, null, 2) + "\n" : renderText(result) + "\n");
  process.exitCode = result.output.report.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
