// Tiny local demo server for the capture tests: serves demo/index.html and /__seed (the seeded fixture). Binds 127.0.0.1 on a random port.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export function startDemoServer(fixture) {
  const html = readFileSync(join(HERE, "index.html"));
  const srv = createServer((req, res) => {
    const p = new URL(req.url, "http://x").pathname;
    if (p === "/index.html" || p === "/") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(html); }
    if (p === "/__seed") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ fixture })); }
    if (p === "/__kfb/reset" && req.method === "POST") { res.writeHead(204); return res.end(); }
    res.writeHead(404, { "content-type": "text/plain" }); res.end("not found");
  });
  return new Promise((resolve) => srv.listen(0, "127.0.0.1", () => resolve({ baseUrl: `http://127.0.0.1:${srv.address().port}`, close: () => new Promise((r) => srv.close(r)) })));
}
