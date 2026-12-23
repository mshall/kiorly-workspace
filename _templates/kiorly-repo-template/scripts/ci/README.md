Hooks used by `.github/workflows/ci.yml`:

- naming gate: `mshall/kiorly-workspace/.github/actions/naming-gate` (ceiling in `.kiorly-naming-ceiling.json`, default 0, only shrinks).
- flag default-enabled check: `.../actions/flags-default-enabled` reads `flags/catalogue.json` (override with the `catalogue` input). A repo with no catalogue passes; the first catalogue is checked from day one.

Add repo-specific hooks (route classification lint, OpenAPI drift, money-path coverage) as extra jobs in `ci.yml` and add them to the `needs` list of the `ci-required` aggregate job.
