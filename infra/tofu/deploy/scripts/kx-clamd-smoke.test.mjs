// Offline test of the smoke logic against a fake clamd (no ClamAV needed): node --test infra/tofu/deploy/scripts/kx-clamd-smoke.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { EICAR, smoke } from "./kx-clamd-smoke.mjs";

const fake = (verdict) => new Promise((res) => {
  const srv = net.createServer((s) => {
    const parts = [];
    s.on("data", (d) => { parts.push(d); const b = Buffer.concat(parts); if (b.length >= 15 && b.subarray(b.length - 4).equals(Buffer.alloc(4))) { s.end(`stream: ${verdict(b.includes(Buffer.from(EICAR)))}\0`); } });
  }).listen(0, "127.0.0.1", () => res(srv));
});

test("clean OK and EICAR FOUND -> exit 0", async () => {
  const srv = await fake((isEicar) => (isEicar ? "Win.Test.EICAR_HDB-1 FOUND" : "OK"));
  assert.equal(await smoke("127.0.0.1", srv.address().port, 5, () => {}), 0); srv.close();
});
test("scanner that approves EICAR -> exit 1", async () => {
  const srv = await fake(() => "OK");
  assert.equal(await smoke("127.0.0.1", srv.address().port, 5, () => {}), 1); srv.close();
});
test("scanner down -> exit 1", async () => {
  assert.equal(await smoke("127.0.0.1", 1, 1, () => {}), 1);
});
