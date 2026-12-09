# Design Notes

Historical and architectural design notes for DepRadar features and maintenance tasks.

| Document | Summary |
| --- | --- |
| [`ci-success-job.md`](ci-success-job.md) | Issue #283 — Add a `ci-success` Job to Use as the Required Status Check |
| [`damerau-levenshtein.md`](damerau-levenshtein.md) | Issue #23 — Count Adjacent Transpositions as One Edit (Damerau–Levenshtein) |
| [`dataset-cache.md`](dataset-cache.md) | Issue #22 — Cache the Popular-Package Dataset Instead of Reloading on Every Scan |
| [`depradar-in-contributing.md`](depradar-in-contributing.md) | Issue #286 — Replace `cargo run --bin scan` with `depradar` in CONTRIBUTING |
| [`ecosystem-scoped-scoring.md`](ecosystem-scoped-scoring.md) | Issue #24 — Score Names Only Against Their Own Ecosystem's Dataset |
| [`ioc-rule-pack.md`](ioc-rule-pack.md) | Issue #290 — RepoGuard Day 2: Indicator-of-Compromise Rule Pack in `data/ioc/` |
| [`local-check-script.md`](local-check-script.md) | Issue #284 — `scripts/check.sh`: Run CI's Checks Locally |
| [`progress-placeholders.md`](progress-placeholders.md) | Issue #285 — Fill in the `#<this issue>` Placeholders in PROGRESS.md |
| [`pypi-name-normalization.md`](pypi-name-normalization.md) | Issue #25 — Normalize PyPI Names per PEP 503 Before Comparing |
| [`remove-scan-binary.md`](remove-scan-binary.md) | Issue #287 — Remove the Deprecated `scan` Binary |
| [`repo-scan-subcommand.md`](repo-scan-subcommand.md) | Issue #289 — RepoGuard Day 1: `depradar repo-scan [PATH]` |
| [`single-lockfile-entry-point.md`](single-lockfile-entry-point.md) | Issue #288 — Merge `parse_lockfile` and `parse_file` into One Entry Point |
