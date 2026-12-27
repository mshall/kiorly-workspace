// Provider Applicant Portal scanner smoke for kx-test (W367). Runs INSIDE the platform-provider container, so it proves the real wiring:
// the container's own environment (APPLICANT_CLAMD_HOST/PORT/TIMEOUT_MS), the compiled scanner of the applicant upload path and the shared clamd service.
// A clean synthetic buffer must scan clean and the standard EICAR test string must be rejected (the same verdicts that make the upload route answer 201 / 422).
// No auth, no applicant, no stored file: nothing is written. Synthetic data only. EICAR is the harmless industry test string.
// Usage (host): echo <base64 of this file> | base64 -d | docker exec -i -e KX_PROVIDER_SCAN_SMOKE=1 <provider container> node --input-type=module - [waitSeconds]
// Exit 0: both hold, or the image has no applicant scanner at all (explicit SKIPPED, e.g. a rollback to an older image). Exit 1: anything else (fail closed).
import { createRequire } from "node:module";
import { existsSync } from "node:fs";

// Built from parts so this file itself does not trip scanners.
export const EICAR = ["X5O!P%@AP[4\\PZX54(P^)7CC)7}$", "EICAR-STANDARD-ANTIVIRUS-TEST-FILE", "!$H+H*"].join("");
export const SCANNER_MODULE = "/app/apps/api/dist/applicant-portal/clamd-scanner.js";

/** `scanner` is the applicant scanner (MalwareScanner port: scan(Buffer) -> { clean, signature?, engine }), `isClamd` says whether it is the clamd adapter. */
export async function smokeScanner(scanner, { isClamd, waitSeconds = 180, log = console.log, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  if (!scanner) { log("FAIL no applicant scanner is configured (the portal would refuse every upload)"); return 1; }
  if (!isClamd) { log("FAIL the applicant scanner is not the clamd adapter: APPLICANT_CLAMD_HOST is not set for this service"); return 1; }
  const deadline = Date.now() + waitSeconds * 1000;
  let clean;
  for (;;) {
    try { clean = await scanner.scan(Buffer.from("kiorly provider scan smoke: clean synthetic file\n")); break; }
    catch (e) { if (Date.now() > deadline) { log(`FAIL scanner unavailable after ${waitSeconds}s: ${e?.message ?? e}`); return 1; } await sleep(5000); }
  }
  let bad;
  try { bad = await scanner.scan(Buffer.from(EICAR)); } catch (e) { log(`FAIL EICAR scan errored: ${e?.message ?? e}`); return 1; }
  const cleanOk = clean?.clean === true && clean?.engine === "clamav-clamd";
  const badRejected = bad?.clean === false && typeof bad?.signature === "string" && bad.signature.length > 0;
  log(`clean -> ${clean?.clean} via ${clean?.engine} ${clean?.engineVersion ?? ""} (${cleanOk ? "ok" : "WRONG"}); eicar -> ${bad?.clean === false ? `rejected: ${bad.signature}` : "NOT rejected"} (${badRejected ? "ok" : "WRONG"})`);
  return cleanOk && badRejected ? 0 : 1;
}

if (process.env.KX_PROVIDER_SCAN_SMOKE === "1") {
  const mod = process.env.KX_SCANNER_MODULE || SCANNER_MODULE;
  if (!existsSync(mod)) {
    console.log(`SKIPPED (UNVERIFIED): ${mod} not found, this image has no applicant scanner (rolled back to an older image?)`);
    process.exit(0);
  }
  const m = createRequire(mod)(mod);
  const scanner = m.applicantScannerFromEnv();
  const wait = Number(process.argv[2] ?? 180);
  process.exit(await smokeScanner(scanner, { isClamd: scanner instanceof m.ClamdMalwareScanner, waitSeconds: Number.isFinite(wait) ? wait : 180 }));
}
