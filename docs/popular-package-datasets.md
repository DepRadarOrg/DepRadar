# Guide: Adding a Popular-Package Dataset

DepRadar's typosquatting scanner (`src/typosquat/`) compares candidate dependency
names against bundled lists of high-download packages stored under
`data/popular-packages/`. This guide explains how those datasets are structured,
generated, embedded, validated, and used during scoring.

## 1. Dataset file format

Each registry has one JSON file under `data/popular-packages/` named
`<registry>-top1000.json` (or `npm-top5000.json` for npm). Every file is a JSON
object with two keys, formatted with two-space indentation and a trailing
newline:

```json
{
  "generated_at": "2026-11-23",
  "packages": [
    "react",
    "lodash"
  ]
}
```

- `generated_at`: UTC snapshot date in `YYYY-MM-DD` format. CI fails when any
  bundled file is older than `MAX_DATASET_AGE_DAYS` (`180` days) in
  `src/typosquat/dataset.rs`.
- `packages`: a flat array of trimmed, lowercase, deduplicated package names
  ordered most-downloaded first. Position in the array is used directly as the
  zero-based popularity rank (`0` = most popular).

Existing datasets and their upstream data sources are tracked in
[`data/popular-packages/README.md`](../data/popular-packages/README.md).

## 2. Generating or adding a registry in `scripts/update-datasets.py`

Datasets are regenerated with the standard-library-only Python 3.9+ script
`scripts/update-datasets.py`:

```bash
python3 scripts/update-datasets.py            # all registries
python3 scripts/update-datasets.py npm pypi   # specific registries
```

To add a new registry:

1. Add a `<REGISTRY>_SOURCE` URL constant and a `<REGISTRY>_NAME` validation
   regex in `scripts/update-datasets.py` that matches the naming rules enforced
   by `src/typosquat/dataset.rs`.
2. Implement a `<registry>_ranked()` fetcher that returns package names ordered
   most-downloaded first, respecting upstream rate limits and sending
   `USER_AGENT`.
3. Register the fetcher, output filename, regex, and limit (`TOP_N = 1000`, or
   `NPM_TOP_N = 5000` for npm) in the script's registry table.
4. Run `python3 scripts/update-datasets.py <registry>` from the repository root.
   The script only rewrites a file when its contents change, so running it twice
   in a row produces no diff.
5. Document the new file, upstream source, ranking metric, and snapshot date in
   [`data/popular-packages/README.md`](../data/popular-packages/README.md).

## 3. Embedding and loading in `src/typosquat/dataset.rs`

Bundled datasets are embedded into the binary at compile time via
`include_str!`:

1. Add a `const <REGISTRY>_TOP_PACKAGES_JSON: &str = include_str!("../../data/popular-packages/<registry>-top1000.json");`
   constant in `src/typosquat/dataset.rs`.
2. Include the new constant in:
   - `dataset_generation_dates()` (updating the fixed array length to match),
   - `load_popular_packages()`, and
   - `registry_lists()` (the `OnceLock`-cached per-registry slices used by
     `popularity_rank`).
3. Add a `Dataset` entry with a registry name-validator function in the
   `#[cfg(test)]` module of `src/typosquat/dataset.rs`.

## 4. Validation tests

Run the dataset validation suite after adding or regenerating any file:

```bash
cargo test --workspace --locked typosquat::dataset
```

The tests in `src/typosquat/dataset.rs` verify that every bundled file:

- parses cleanly via `parse_dataset`,
- contains only trimmed, lowercase, deduplicated names valid for its registry,
- has a valid `generated_at` date no older than `MAX_DATASET_AGE_DAYS` (180
  days) via `datasets_are_not_stale`.

## 5. How scoring selects and weights a dataset

During typosquatting analysis (`src/typosquat/scanner.rs`):

- `popular_packages()` caches the combined list from `load_popular_packages()`
  inside a `OnceLock` and builds a `BkTree` (`src/typosquat/bktree.rs`) for fast
  edit-distance lookup.
- For each matched target package, `popularity_rank(name)` (aliased as `rank`)
  looks up the zero-based position of `name` across all per-registry lists in
  `registry_lists()`, taking the lowest (most popular) rank when a name appears
  in more than one ecosystem.
- Scoring adds a popularity weight based on the best matched rank:
  - `20` points for `rank < 10`,
  - `15` points for `rank < 100`,
  - `10` points for `rank < 500`,
  - `5` points otherwise.
