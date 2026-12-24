/**
 * Post-#465 compose boot guard (TEST deploy 51207107870, 23 Dec 2026).
 *
 * After the marketplace separation (#465) the `platform` image is the marketplace service only: every container that runs it
 * (platform-api, platform-jobs) boots runService('marketplace'), which fails closed (FATAL) without SEPARATION_PEER_PROVIDER_URL
 * and refuses any provider-owned *_REMOTE=false. A compose file that leaves those containers without the marketplace peer
 * settings crash-loops the API on TEST (release 20261222T...-ae689c65). This file is the config check: it fails before a
 * deploy when the compose would hit that FATAL, and it pins the post-#465 topology (platform-api is the single marketplace
 * service; no platform-marketplace service; no provider-path fallback to platform-api in Caddy).
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const COMPOSE = "infra/tofu/deploy/compose/docker-compose.yml";
const OVERRIDE = "infra/tofu/deploy/compose/test/docker-compose.override.yml";
const CADDY = "infra/tofu/deploy/compose/Caddyfile";
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");

type ParsedService = { env: Record<string, string> };

/** Extract the `{...}` flow mapping that follows `environment:` in a text tail (braces inside ${...} balance). */
function flowAfterEnvironment(tail: string): string | null {
  const i = tail.indexOf("environment:");
  if (i < 0) return null;
  const open = tail.indexOf("{", i);
  if (open < 0) return null;
  let depth = 0;
  for (let k = open; k < tail.length; k++) {
    if (tail[k] === "{") depth++;
    else if (tail[k] === "}") { depth--; if (depth === 0) return tail.slice(open + 1, k); }
  }
  return null;
}

function parseFlow(content: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of content.split(",")) {
    const p = part.trim();
    if (!p) continue;
    const c = p.indexOf(":");
    if (c < 0) continue;
    const key = p.slice(0, c).trim();
    let val = p.slice(c + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    out[key] = val;
  }
  return out;
}

/** Minimal services+environment reader for the flow style used in these compose files. */
function parseServices(text: string): Record<string, ParsedService> {
  const services: Record<string, ParsedService> = {};
  let cur: string | null = null;
  let blockEnv = false;
  for (const line of text.split("\n")) {
    const m = /^  ([A-Za-z0-9_.-]+):(.*)$/.exec(line);
    if (m) {
      cur = m[1];
      blockEnv = false;
      services[cur] ??= { env: {} };
      const flow = flowAfterEnvironment(m[2]);
      if (flow !== null) Object.assign(services[cur].env, parseFlow(flow));
      continue;
    }
    if (!cur) continue;
    if (/^    environment:\s*\{/.test(line)) {
      const flow = flowAfterEnvironment(line);
      if (flow !== null) Object.assign(services[cur].env, parseFlow(flow));
      continue;
    }
    if (/^    environment:\s*$/.test(line)) { blockEnv = true; continue; }
    if (blockEnv) {
      const kv = /^      ([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
      if (kv) {
        let v = kv[2].trim();
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
        services[cur].env[kv[1]] = v;
      } else if (!/^      /.test(line)) blockEnv = false;
    }
  }
  return services;
}

const base = parseServices(read(COMPOSE));
const override = parseServices(read(OVERRIDE));
const mergedEnv = (name: string) => ({ ...(base[name]?.env ?? {}), ...(override[name]?.env ?? {}) });

/** Provider-owned ports are forced remote by the post-#465 marketplace boot (providerRemoteEnv); a literal/false default makes it refuse to start. */
const PROVIDER_OWNED_REMOTE =
  /^SEPARATION_PORT_(BOOKING|PROVIDER_DIRECTORY|OWNER_READ_PROVIDER|OWNER_WRITE_PROVIDER|SERVICE_HANDLE_PROVIDER|OWNER_BOOKING_[A-Z0-9_]+|OWNER_PROVIDER_[A-Z0-9_]+)_REMOTE$/;

describe("compose boot config — post-#465 marketplace service", () => {
  it("platform-api is the marketplace service and can reach the provider (no SEPARATION_PEER_PROVIDER_URL FATAL)", () => {
    const env = mergedEnv("platform-api");
    assert.equal(env.KIORLY_SERVICE_ROLE, "marketplace");
    assert.equal(env.SEPARATION_PEER_PROVIDER_URL, "http://platform-provider:4020");
    assert.equal(env.SEPARATION_PEER_SHARED_URL, "http://platform-provider:4020");
    assert.equal(env.PORT, "4000"); // Caddy upstream stays platform-api:4000
  });

  it("platform-jobs (same platform image) has the marketplace peer settings too", () => {
    const env = mergedEnv("platform-jobs");
    assert.equal(env.KIORLY_SERVICE_ROLE, "marketplace");
    assert.equal(env.SEPARATION_PEER_PROVIDER_URL, "http://platform-provider:4020");
    assert.equal(env.SEPARATION_PEER_SHARED_URL, "http://platform-provider:4020");
  });

  it("no marketplace-role container turns a provider-owned port remote flag to false", () => {
    for (const name of ["platform-api", "platform-jobs"]) {
      const env = mergedEnv(name);
      for (const [k, v] of Object.entries(env)) {
        if (!PROVIDER_OWNED_REMOTE.test(k)) continue;
        assert.ok(v !== "false" && !v.endsWith(":-false}"), `${name} sets ${k}=${v}: the post-#465 marketplace boot refuses a provider-owned port in process`);
      }
    }
  });

  it("the duplicate platform-marketplace service is gone and nothing references it", () => {
    assert.equal(base["platform-marketplace"], undefined);
    assert.equal(override["platform-marketplace"], undefined);
    const all = read(COMPOSE) + read(OVERRIDE) + read(CADDY);
    assert.equal(all.includes("platform-marketplace"), false);
  });

  it("provider reaches the marketplace at platform-api:4000 and the TEST override serves the marketplace-owned handles", () => {
    const prov = mergedEnv("platform-provider");
    assert.equal(prov.SEPARATION_PEER_MARKETPLACE_URL, "http://platform-api:4000");
    const api = mergedEnv("platform-api");
    assert.equal(api.SEPARATION_PORT_OWNER_READ_MARKETPLACE_SERVE, "true");
    assert.equal(api.SEPARATION_PORT_OWNER_WRITE_MARKETPLACE_SERVE, "true");
    assert.equal(api.SEPARATION_PORT_SERVICE_HANDLE_MARKETPLACE_SERVE, "true");
  });

  it("DEFECT-26: the provider service runs the provider-owned jobs on TEST (platform-jobs stays marketplace)", () => {
    const prov = mergedEnv("platform-provider");
    assert.equal(prov.KIORLY_SERVICE_ROLE, "provider");
    assert.equal(prov.JOBS_ENABLED, "true");
    const jobs = mergedEnv("platform-jobs");
    assert.equal(jobs.KIORLY_SERVICE_ROLE, "marketplace");
    assert.equal(jobs.JOBS_ENABLED, "true");
    assert.equal(mergedEnv("platform-api").JOBS_ENABLED, "false");
  });

  it("Caddy @provider_split has no platform-api fallback (it is the marketplace service and has no provider routes)", () => {
    const caddy = read(CADDY);
    const start = caddy.indexOf("handle @provider_split {");
    assert.ok(start >= 0, "@provider_split handler must still exist (KX_PROVIDER_SPLIT rollback path)");
    const end = caddy.indexOf("\n\t}", start);
    const block = caddy.slice(start, end < 0 ? undefined : end);
    assert.equal(block.includes("platform-api"), false);
    assert.ok(block.includes("platform-provider:4020"));
    assert.ok(caddy.includes("KX_PROVIDER_SPLIT"));
  });

  // B7 (W189): release/rollback matrix cases B, D, F, H release the Provider alone, also with the Marketplace down.
  const serviceBlock = (name: string) => {
    const lines = read(COMPOSE).split("\n");
    const start = lines.findIndex((l) => new RegExp(`^  ${name}:\\s*$`).test(l));
    assert.ok(start >= 0, `${name} not found`);
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) if (/^  \S/.test(lines[i]) || /^\S/.test(lines[i])) { end = i; break; }
    return lines.slice(start, end).filter((l) => !/^\s*#/.test(l)).join("\n");
  };

  it("B7: the Provider has no hard start or health dependency on platform-api (it can be released alone)", () => {
    const prov = serviceBlock("platform-provider");
    assert.equal(/depends_on:/.test(prov), false, "platform-provider must not declare depends_on");
    assert.equal(/platform-api\s*:\s*\{[^}]*service_healthy/.test(prov), false);
    assert.equal(/service_healthy/.test(prov), false);
  });

  it("B7: the Provider's own readiness check is intact (same endpoint and timings, nothing weakened)", () => {
    const prov = serviceBlock("platform-provider");
    assert.match(prov, /http:\/\/127\.0\.0\.1:4020\/api\/v1\/health\/ready/);
    for (const [k, v] of [["interval", "30s"], ["timeout", "5s"], ["start_period", "90s"], ["retries", "3"]] as const) {
      assert.match(prov, new RegExp(`^\\s+${k}: ${v}$`, "m"), `${k} must stay ${v}`);
    }
  });

  it("B7: nothing else loses its gate (platform-jobs still waits for platform-api health; platform-api still has its live check)", () => {
    assert.match(serviceBlock("platform-jobs"), /platform-api: \{ condition: service_healthy \}/);
    assert.match(serviceBlock("platform-api"), /health\/live/);
    assert.match(serviceBlock("caddy"), /platform-api: \{ condition: service_started, required: false \}/);
  });
});

// S0 hold (W189): the Marketplace can be held stopped across releases, and the default stays one container each.
describe("compose — S0 Marketplace hold (KX_MARKETPLACE_SCALE)", () => {
  const block = (name: string) => {
    const lines = read(COMPOSE).split("\n");
    const start = lines.findIndex((l) => new RegExp(`^  ${name}:\\s*$`).test(l));
    assert.ok(start >= 0, `${name} not found`);
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) if (/^  \S/.test(lines[i]) || /^\S/.test(lines[i])) { end = i; break; }
    return lines.slice(start, end).filter((l) => !/^\s*#/.test(l)).join("\n");
  };

  it("platform-api scale and platform-jobs replicas come from KX_MARKETPLACE_SCALE and default to 1", () => {
    assert.match(block("platform-api"), /^\s+scale: \$\{KX_MARKETPLACE_SCALE:-1\}$/m);
    assert.match(block("platform-jobs"), /deploy: \{ replicas: "\$\{KX_MARKETPLACE_SCALE:-1\}" \}/);
  });

  it("nothing else is held by it (the Provider, Passport, products and caddy never read the key)", () => {
    for (const name of ["platform-provider", "passport", "caddy"]) assert.equal(block(name).includes("KX_MARKETPLACE_SCALE"), false, name);
  });

  it("the deploy script test (real deploy.sh, fake object store) passes: hold persists across releases, unhold restores, pilot/prod refused", () => {
    const r = spawnSync("bash", [path.join(ROOT, "infra/tofu/deploy/scripts/test-marketplace-hold.sh")], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /hold survives the next release/);
  });
});
