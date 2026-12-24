// ClamAV smoke for kx-test: a clean buffer must scan OK and the standard EICAR test string must be rejected.
// Usage (inside any platform container, over the compose network): node kx-clamd-smoke.mjs <host> <port> [waitSeconds]
// Exit 0 only when BOTH hold; exit 1 otherwise (clamd down, EICAR not detected, or clean file flagged). EICAR is the harmless industry test string.
import net from "node:net";

// Built from parts so this file itself does not trip scanners.
export const EICAR = ["X5O!P%@AP[4\\PZX54(P^)7CC)7}$", "EICAR-STANDARD-ANTIVIRUS-TEST-FILE", "!$H+H*"].join("");

export function scan(host, port, bytes, timeoutMs = 20000) {
  return new Promise((resolve, reject) => {
    const sock = net.connect({ host, port: Number(port) });
    const chunks = [];
    sock.setTimeout(timeoutMs, () => { sock.destroy(); reject(new Error("timeout")); });
    sock.on("error", reject);
    sock.on("data", (d) => chunks.push(d));
    sock.on("end", () => resolve(Buffer.concat(chunks).toString("latin1").replace(/\0/g, "").trim()));
    sock.on("connect", () => {
      const len = Buffer.alloc(4); len.writeUInt32BE(bytes.length);
      sock.write(Buffer.concat([Buffer.from("zINSTREAM\0"), len, bytes, Buffer.alloc(4)]));
    });
  });
}

export async function smoke(host, port, waitSeconds = 120, log = console.log) {
  const deadline = Date.now() + waitSeconds * 1000;
  let clean;
  for (;;) {
    try { clean = await scan(host, port, Buffer.from("kiorly clamd smoke: clean file\n")); break; }
    catch (e) { if (Date.now() > deadline) { log(`FAIL clamd ${host}:${port} not reachable: ${e.message}`); return 1; } await new Promise((r) => setTimeout(r, 5000)); }
  }
  const bad = await scan(host, port, Buffer.from(EICAR));
  const cleanOk = /: OK$/.test(clean);
  const badRejected = /FOUND$/.test(bad);
  log(`clean -> ${clean} (${cleanOk ? "ok" : "FAIL"}); eicar -> ${bad} (${badRejected ? "rejected, ok" : "FAIL"})`);
  return cleanOk && badRejected ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1] === "-") {
  const [host = "clamd", port = "3310", wait = "120"] = process.argv.slice(2);
  smoke(host, port, Number(wait)).then((c) => process.exit(c), (e) => { console.log(`FAIL ${e.message}`); process.exit(1); });
}
