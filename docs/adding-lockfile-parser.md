# Adding a New Lockfile Parser

This guide walks through adding support for a new lockfile format to DepRadar. We use the existing npm parser (`src/lockfile/npm.rs`) as a worked example throughout.

Before you start, read [CONTRIBUTING.md](../CONTRIBUTING.md) for general project conventions, commit style, and the PR checklist.

## Overview

Adding a parser touches a small, predictable set of files:

| File | What changes |
| --- | --- |
| `src/lockfile/mod.rs` | Add a `LockfileKind` variant, detection logic, and dispatch in `parse_file` |
| `src/lockfile/<your_parser>.rs` | New module implementing the parser |
| `src/model.rs` | Usually no change — reuse the existing `Dependency` model |
| `tests/fixtures/<your_format>/` | Sample lockfiles used by tests |
| `tests/fixtures/README.md` | Attribution for any fixtures you add |
| `tests/lockfile.rs` | Unit and integration tests, including malformed-input cases |
| `PROGRESS.md` | Add an entry describing the change |

## 1. Add a `LockfileKind` variant and detection

Open `src/lockfile/mod.rs`. `LockfileKind` enumerates the lockfile formats DepRadar understands. Add a variant for your format:

```rust
pub enum LockfileKind {
    Npm,
    Yarn,
    Pnpm,
    // ...
    YourFormat,
}
```

Detection maps a filename (and, where needed, file contents) to a `LockfileKind`. Find the detection function in `src/lockfile/mod.rs` and add a branch for your lockfile's canonical filename, mirroring how npm is detected:

```rust
"package-lock.json" => Some(LockfileKind::Npm),
// ...
"your-lockfile.ext" => Some(LockfileKind::YourFormat),
```

If your format shares a filename with another tool or needs a content sniff (for example, checking a header line), follow the pattern used by existing content-based detection in the same function. Keep detection cheap — it runs on every candidate file.

## 2. Implement the parser

Create `src/lockfile/your_format.rs` and declare it in `src/lockfile/mod.rs`:

```rust
mod your_format;
```

A parser's job is to turn lockfile text into a `Vec<Dependency>`. Look at `src/lockfile/npm.rs` for the shape of a typical implementation: a public entry point that takes the file contents and returns a `Result<Vec<Dependency>, ParseError>` (or the error type used by the module), plus private helpers for walking the format's structure.

### The `Dependency` model

`Dependency` is defined in `src/model.rs`. Reuse it rather than inventing a new type. Its fields are:

- `name` — the package name as written in the lockfile.
- `version` — the resolved version string.
- `ecosystem` — the ecosystem identifier (for example, the npm ecosystem value used by the npm parser).
- `direct` — whether the dependency is declared directly by the project (as opposed to transitive).
- `dev` — whether it is a development-only dependency.
- `path` — the location of the dependency within the project or lockfile, when the format provides one.

Set each field as accurately as the lockfile allows. If your format cannot distinguish direct from transitive dependencies, document that limitation in a comment and default conservatively (for example, `direct: false` unless the format gives you a reliable signal). Do the same for `dev`.

### Error handling

Malformed input must produce an error, not a panic. Return the module's error type with a message that identifies what failed to parse. Avoid `unwrap()` and `expect()` on anything derived from file contents; `cargo clippy -- -D warnings` will also flag many of these.

## 3. Register dispatch in `parse_file`

`parse_file` in `src/lockfile/mod.rs` is the single entry point that detects the format and calls the right parser. Add a match arm for your new `LockfileKind`:

```rust
LockfileKind::Npm => npm::parse(contents),
// ...
LockfileKind::YourFormat => your_format::parse(contents),
```

Make sure the arm returns the same result type as the other arms. If detection can fail before dispatch (unknown filename, unreadable file), rely on the existing error path rather than adding a new one.

## 4. Add fixtures

Place sample lockfiles under `tests/fixtures/`. Follow the existing layout: create a directory named after your format (for example, `tests/fixtures/your_format/`) and put one or more representative lockfiles inside it. Include:

- A small, realistic lockfile with both direct and transitive dependencies.
- A lockfile with a dev dependency, if your format supports that distinction.
- A deliberately malformed file for the error tests.

Keep fixtures small — they are committed to the repository. Do not include real credentials, private registry URLs, or personal information; scrub them before committing.

If you copied a fixture from another project or generated it from a tool, record the source in `tests/fixtures/README.md`. The README lists each fixture directory and its attribution; add an entry in the same style as the existing ones.

## 5. Add tests

Tests live in `tests/lockfile.rs`. Add tests that:

- Parse each valid fixture and assert on the resulting `Vec<Dependency>` — check names, versions, and the `direct`/`dev` flags you expect.
- Parse the malformed fixture and assert that an error is returned (not a panic).
- Exercise detection: confirm that your lockfile's filename maps to the new `LockfileKind`.

Follow the existing test style in `tests/lockfile.rs` for locating fixtures (typically via a path relative to `CARGO_MANIFEST_DIR`) and for structuring assertions. If the file has helper functions for loading fixtures, use them.

## 6. Run the checks

Before opening a pull request, run the full check suite from the repository root:

```sh
cargo fmt
cargo clippy -- -D warnings
cargo test --workspace
```

All three must pass. `cargo fmt` will reformat your code; commit the result. `cargo clippy -- -D warnings` treats warnings as errors, so fix any lints rather than allowing them. `cargo test --workspace` runs the new tests alongside the existing suite.

## 7. Update `PROGRESS.md`

Add an entry to `PROGRESS.md` describing the new parser, following the format of the existing entries. In your pull request description, include `Closes #<issue number>` so the issue is closed automatically when the PR merges.

## Checklist

- [ ] `LockfileKind` variant added and detected in `src/lockfile/mod.rs`
- [ ] Parser implemented in `src/lockfile/<your_format>.rs`, returning `Vec<Dependency>`
- [ ] Dispatch added to `parse_file`
- [ ] Fixtures added under `tests/fixtures/` and attributed in `tests/fixtures/README.md`
- [ ] Tests added in `tests/lockfile.rs`, including malformed-input cases
- [ ] `cargo fmt`, `cargo clippy -- -D warnings`, and `cargo test --workspace` all pass
- [ ] `PROGRESS.md` updated
- [ ] PR description includes `Closes #<issue number>`