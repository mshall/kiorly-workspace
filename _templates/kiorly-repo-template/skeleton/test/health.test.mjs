import { test } from "node:test";
import assert from "node:assert/strict";
import { start } from "../src/server.mjs";

test("GET /health answers 200 ok and unknown paths answer 404", async () => {
  const server = start(0);
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const ok = await fetch(`${base}/health`);
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { status: "ok", service: "__ID__" });
    assert.equal((await fetch(`${base}/nope`)).status, 404);
  } finally {
    server.close();
  }
});
