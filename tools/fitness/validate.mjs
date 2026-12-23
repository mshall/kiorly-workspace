#!/usr/bin/env node
// Usage: node tools/fitness/validate.mjs [path/to/registry.json]   (default: registry.json next to this file)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateRegistry } from './lib.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] ?? path.join(here, 'registry.json');
const errors = validateRegistry(file);
if (errors.length) { console.error(errors.join('\n')); console.error(`fitness-registry: FAIL (${errors.length} problem(s))`); process.exit(1); }
console.log('fitness-registry: OK');
