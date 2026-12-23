# Capacity harness (AH-F2): local, synthetic

Measures search / list / availability style queries over synthetic provider models
(100, 1,000, 10,000 providers; 56 slots each) and prints p50 / p95 / max and the median row count.

- Synthetic only: names are `Provider 000123`, everything comes from a seeded PRNG. No real data.
- Local only: `guard.mjs` refuses any database that is not `localhost`, `127.0.0.1` or `::1`
  (also refuses `?host=`/`hostaddr=` overrides, multi-host urls, unix sockets) and any database
  whose name does not start with `capacity`. The guard runs before any connection is opened.
- The harness drops and recreates only the schema `capacity_synth` in that disposable database.

## Run

```
cd tools/capacity && npm install
npm test                         # generator + guard unit tests (no database needed)
node run-local.mjs               # starts postgres:16-alpine on 127.0.0.1:<free port>, runs, removes it
node run-local.mjs --sizes 10000 --iterations 500 --json out.json
node run-local.mjs --no-indexes  # compare without the indexes
```

Requires Docker. The container is named `kiorly-capacity-pg-<pid>`, bound to `127.0.0.1` only,
and removed (with its volume) in a `finally` block and on SIGINT/SIGTERM.

## Reading the numbers

Numbers include the Docker Desktop network hop and a busy workstation, so single-digit-ms
differences between runs are noise. Compare orders of magnitude (e.g. with and without indexes),
and always label results "LOCAL synthetic", never as TEST or production capacity.

## Pointing it at the TEST read-only replica later (not done, needs authorization)

The guard stays on. Reach the replica through a localhost tunnel opened by a human with the
TEST access they are authorized for (SSM port forward or SSH `-L 15432:<replica>:5432`), then:

```
CAPACITY_DATABASE_URL=postgres://<user>:<pw>@127.0.0.1:15432/capacity_test node run-local.mjs --no-seed
```

Open items before that works (deliberately not built here, no TEST access in this task):
1. `--no-seed` is not implemented (the example above will not run yet): a read-only replica cannot hold `capacity_synth`, and the
   guard requires a `capacity*` database name. A TEST run needs queries mapped to the real
   table names in `queries.mjs` plus a reviewed exception to the database-name rule.
2. Real data volume and cardinalities replace the synthetic ones; record them next to the results.
3. Use a read-only role; the harness issues SELECTs only in measure mode.
