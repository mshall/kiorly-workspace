#!/usr/bin/env node
/**
 * G12 — Control Center outage with signed last-known-good flag snapshot, restrict-only flags.
 *
 * Config-driven drill spec (config: g12-control-center-drill.config.json; expected table:
 * _docs/separation-drills/expected/g12-expected-status.json).
 *
 * Honesty: post-trigger drill. Until `SEPARATION VERIFIED on TEST | evidence` is posted (with an
 * evidence reference) and every prerequisite (G12-P1..G12-P10) is met with evidenceRef, every step
 * is BLOCKED with the exact unmet ids. --dry-run makes no probe call, no injection and never PASS.
 * --record refuses (BLOCKED, no live call) while any gate is missing; it only validates
 * operator-supplied REAL_TEST observations against the configured expectations. Scripts never stop
 * or start containers, never call SSM/docker and never flip flags or set env.
 *
 * Expiry beyond KIORLY_FLAGS_MAX_STALE_MS (24 h default), managed cold start and tampered cache are
 * conditional: without a documented coordinator-approved override/procedure they stay BLOCKED/PARTIAL
 * (G12-P5), never PASS by assumption; offline fixtures never count as TEST evidence.
 *
 * Exit codes: 0 = record PASS candidate; 3 = completed, not PASS; 2 = BLOCKED / refused / config error; 1 = usage error.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  runDrill as runCoreDrill, runGateCli, parseArgs as coreParseArgs, formatSummary as coreFormatSummary,
  validateConfig as coreValidateConfig,
} from './drill-core.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const GATE = 'G12';
export const DEFAULT_CONFIG_PATH = path.join(HERE, 'g12-control-center-drill.config.json');

export function validateConfig(config) { return coreValidateConfig(config, { gate: GATE }); }
export async function runDrill(opts = {}) { return runCoreDrill({ ...opts, gate: GATE }); }
export function parseArgs(argv, opts = {}) { return coreParseArgs(argv, { ...opts, defaultConfigPath: DEFAULT_CONFIG_PATH }); }
export function formatSummary(evidence, outPath = null) { return coreFormatSummary(evidence, outPath); }

export const USAGE = [
  'G12 control-center outage drill — last-known-good flag snapshot, launch-locked held OFF, no flag flips (AWS TEST only; synthetic data; config-driven).',
  '',
  'Usage:',
  '  node platform/test/separation-drills/g12-control-center-drill.mjs --dry-run [--out <file containing "dryrun">] [options]',
  '  node platform/test/separation-drills/g12-control-center-drill.mjs --record --observations <operator-observation.json> [options]',
  '',
  'Options:',
  '  --config <path>          G12 drill config JSON (default: g12-control-center-drill.config.json next to this script)',
  '  --out <path>             dry-run: inside repo and named *dryrun*; record: default _docs/separation-drills/evidence/G12-<utc>.json',
  '  --observations <path>    record only: operator-collected REAL_TEST observations (steps keyed by step id)',
  '  --expect <sha-prefix>    record only: coordinator-announced TEST build prefix (default DS-3 bdf86560 or config.expectedBuildPrefix)',
  '  --no-network             do not read build-id.json during dry-run',
  '  --json                   print the full evidence JSON to stdout instead of the summary',
  '  --help                   show this help',
  '',
  'Honesty: every step reports BLOCKED with the exact unmet prerequisite id(s) until the trigger is posted and prerequisites are met.',
  '--dry-run is labelled DRY_RUN, makes no probe call, no injection, never flips flags, and never claims PASS.',
  '--record refuses (verdict BLOCKED, no live call) until trigger + prerequisites + scope lock + window + REAL_TEST observations + READY preflight are present.',
  'Expiry beyond KIORLY_FLAGS_MAX_STALE_MS, managed cold start and tampered cache require an approved documented override/procedure (G12-P5) — otherwise BLOCKED/PARTIAL, never PASS.',
  'Exit codes: 0 = record PASS candidate; 3 = completed, not PASS; 2 = BLOCKED / refused / config error; 1 = usage error.',
].join('\n');

export function usage() { return USAGE; }

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runGateCli({ gate: GATE, argv: process.argv.slice(2), defaultConfigPath: DEFAULT_CONFIG_PATH, usageText: USAGE }).then((code) => {
    process.exitCode = code;
  });
}
