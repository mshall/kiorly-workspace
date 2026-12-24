// Minimal service skeleton: GET /health only. The registry manifest (registry/products/<id>/prm.json) declares this path as deploy.healthPath.
import { createServer } from "node:http";

export function handler(req, res) {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "ok", service: "__ID__" }));
    return;
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
}

export function start(port = Number(process.env.PORT ?? 8080)) {
  return createServer(handler).listen(port);
}

if (import.meta.url === `file://${process.argv[1]}`) start();
