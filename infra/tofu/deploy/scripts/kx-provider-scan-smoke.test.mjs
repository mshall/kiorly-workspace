// Offline test of the provider scanner smoke logic with fake scanners (no ClamAV, no container): node --test infra/tofu/deploy/scripts/kx-provider-scan-smoke.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { EICAR, smokeScanner } from "./kx-provider-scan-smoke.mjs";

const opts = { isClamd: true, waitSeconds: 1, log: () => {}, sleep: async () => {} };
const fake = (fn) => ({ scan: async (b) => fn(b.toString("latin1") === EICAR) });
const good = fake((e) => (e ? { clean: false, signature: "Eicar-Test-Signature", engine: "clamav-clamd" } : { clean: true, engine: "clamav-clamd", engineVersion: "ClamAV 1.4" }));

test("clean passes and EICAR is rejected -> 0", async () => { assert.equal(await smokeScanner(good, opts), 0); });
test("scanner that approves EICAR -> 1", async () => { assert.equal(await smokeScanner(fake(() => ({ clean: true, engine: "clamav-clamd" })), opts), 1); });
test("scanner that flags a clean file -> 1", async () => { assert.equal(await smokeScanner(fake(() => ({ clean: false, signature: "X", engine: "clamav-clamd" })), opts), 1); });
test("mock engine instead of clamd (not wired) -> 1", async () => { assert.equal(await smokeScanner(good, { ...opts, isClamd: false }), 1); });
test("no scanner (production-like mock refusal) -> 1", async () => { assert.equal(await smokeScanner(null, opts), 1); });
test("scanner down for the whole wait -> 1", async () => {
  let t = 0; const down = { scan: async () => { throw new Error("clamd connection failed: ECONNREFUSED"); } };
  const realNow = Date.now; Date.now = () => (t += 600_000); try { assert.equal(await smokeScanner(down, opts), 1); } finally { Date.now = realNow; }
});
test("scanner loading at first, ready later -> 0", async () => {
  let n = 0; const s = { scan: async (b) => { if (n++ < 2) throw new Error("not yet"); return good.scan(b); } };
  assert.equal(await smokeScanner(s, { ...opts, waitSeconds: 600 }), 0);
});
test("a clean verdict from another engine name is not accepted -> 1", async () => {
  assert.equal(await smokeScanner(fake((e) => (e ? { clean: false, signature: "S", engine: "mock" } : { clean: true, engine: "mock" })), opts), 1);
});

// The entry point as the host runs it: a script on stdin, the scanner module resolved from the container path (here a throwaway CJS stand-in).
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const src = readFileSync(new URL("./kx-provider-scan-smoke.mjs", import.meta.url), "utf8");
const run = (mod) => spawnSync(process.execPath, ["--input-type=module", "-", "2"], { input: src, env: { ...process.env, KX_PROVIDER_SCAN_SMOKE: "1", KX_SCANNER_MODULE: mod }, encoding: "utf8" });
const stub = (body) => { const f = join(mkdtempSync(join(tmpdir(), "w367-")), "clamd-scanner.js"); writeFileSync(f, body); return f; };
const EIC = JSON.stringify(EICAR);
const adapter = `class ClamdMalwareScanner { async scan(b){ return b.toString('latin1')===${EIC} ? {clean:false,signature:'Eicar-Test-Signature',engine:'clamav-clamd'} : {clean:true,engine:'clamav-clamd',engineVersion:'x'}; } }`;

test("entry: image without the scanner module -> explicit SKIPPED, exit 0", () => {
  const r = run("/nonexistent/clamd-scanner.js"); assert.equal(r.status, 0); assert.match(r.stdout, /SKIPPED \(UNVERIFIED\)/);
});
test("entry: clamd adapter wired -> exit 0", () => {
  const r = run(stub(`${adapter}\nmodule.exports={ClamdMalwareScanner,applicantScannerFromEnv:()=>new ClamdMalwareScanner()};`)); assert.equal(r.status, 0, r.stdout + r.stderr);
});
test("entry: env still selects the mock (host not set) -> exit 1", () => {
  const r = run(stub(`${adapter}\nmodule.exports={ClamdMalwareScanner,applicantScannerFromEnv:()=>({scan:async()=>({clean:true,engine:'mock'})})};`)); assert.equal(r.status, 1);
});
test("entry: scanner null (production-like, mock refused) -> exit 1", () => {
  const r = run(stub(`${adapter}\nmodule.exports={ClamdMalwareScanner,applicantScannerFromEnv:()=>null};`)); assert.equal(r.status, 1);
});
