# Guide: Adding a New Lockfile Parser

This guide walks through adding support for a new lockfile or manifest format in DepRadar, using the existing parsers in [`src/lockfile/`](../src/lockfile/mod.rs) as a blueprint.

## 1. Understand the `Dependency` Model

Every lockfile parser outputs a `Vec<Dependency>` (defined in [`src/model.rs`](../src/model.rs)):

- `name: String` — package name as the registry knows it (e.g. `lodash`, `@babel/core`, `requests`).
- `version: Option<String>` — exact pinned version if recorded (`None` for unpinned entries; unpinned packages still run through typosquat detection, while pinned packages are also checked against OSV).
- `ecosystem: Ecosystem` — registry ecosystem enum re-exported from [`src/cve/osv_client.rs`](../src/cve/osv_client.rs).
- `direct: bool` — `true` if declared directly by the project, `false` if transitive.
- `dev: bool` — `true` for development-only dependencies.
- `path: Vec<String>` — shortest dependency chain from the project root to this package (or empty if unavailable).
- `source: Option<String>` — non-registry origin (git URL, tarball URL, or `file:` path), or `None` for standard registry packages.

## 2. Implement the Parser Module

Create a new submodule under `src/lockfile/<ecosystem>.rs` (for examples, see [`src/lockfile/cargo.rs`](../src/lockfile/cargo.rs), [`src/lockfile/pypi.rs`](../src/lockfile/pypi.rs), or [`src/lockfile/bun.rs`](../src/lockfile/bun.rs)):

1. Parse the raw file content into `Result<Vec<Dependency>, ParseError>` (or return warnings alongside dependencies if malformed/unpinned entries should be skipped gracefully).
2. Avoid `unwrap()`/`expect()` in non-test code — propagate parse errors with context instead of panicking.
3. Deduplicate repeated pins where the same `(name, version)` appears across multiple dependency groups.
4. Add unit tests inside `#[cfg(test)] mod tests` covering:
   - valid pinned dependencies (direct + transitive, dev + runtime),
   - unpinned or non-registry entries (`git:`, `file:`),
   - empty lockfiles and malformed syntax errors.

## 3. Wire It into `src/lockfile/mod.rs`

Register the new format in [`src/lockfile/mod.rs`](../src/lockfile/mod.rs):

1. Export the submodule (`pub mod <name>;`).
2. Add a variant to `LockfileKind`.
3. Match the file name(s) in `detect(path: &Path) -> Option<LockfileKind>`.
4. Dispatch the variant in `parse_file` / `parse_lockfile`.
5. If this introduces a brand-new ecosystem, also add it to `Ecosystem` in [`src/cve/osv_client.rs`](../src/cve/osv_client.rs) and `ConfigEcosystem` in [`src/config.rs`](../src/config.rs).

## 4. Add Fixtures and Integration Tests

1. Add a small, self-contained fixture file under [`tests/fixtures/`](../tests/fixtures/) (for example `tests/fixtures/<format>-basic/`). Keep fixtures synthetic and minimal.
2. Add an end-to-end test in [`tests/scan_lockfile.rs`](../tests/scan_lockfile.rs) verifying that `depradar` detects the new lockfile, extracts expected dependencies, and produces findings cleanly.

## 5. Verify and Submit

Run the local checks before opening a PR:

```sh
cargo fmt --check
cargo clippy -- -D warnings
cargo test --test scan_lockfile
cargo test --workspace
```

Finally, add an entry to [`PROGRESS.md`](../PROGRESS.md) and reference the issue with `Closes #<issue>` in your PR description.
