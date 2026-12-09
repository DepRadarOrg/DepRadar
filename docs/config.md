# `depradar.toml` Reference

`depradar scan` looks for a `depradar.toml` file in the current working directory. If present, its values act as project defaults for every supported option.

## Precedence

Settings merge in the following order (later sources win):

1. Built-in defaults
2. `depradar.toml`
3. CLI flags

Unknown keys are rejected at parse time (`#[serde(deny_unknown_fields)]` in [`src/config.rs`](../src/config.rs)), so typos fail loudly instead of being silently ignored. If no `depradar.toml` exists in the working directory, `depradar scan` simply uses built-in defaults and CLI flags.

## Reference Table

| Key | Type | Accepted Values | Default | CLI Override |
| --- | --- | --- | --- | --- |
| `fail_on` | string | `"none"`, `"low"`, `"medium"`, `"high"`, `"critical"` | `"high"` | `--fail-on <LEVEL>` |
| `format` | string | `"text"`, `"json"` | `"text"` | `--format <FORMAT>` / `-f <FORMAT>` |
| `exclude` | array of strings | Glob patterns matched relative to the scanned root | `[]` | `--exclude <GLOB>` (repeatable) |
| `ecosystems` | array of strings | `"npm"`, `"pypi"`, `"cargo"`, `"go"`, `"maven"`, `"rubygems"`, `"packagist"` | `[]` (all ecosystems) | `--ecosystem <ECOSYSTEM>` (repeatable) |
| `private_packages` | array of strings | Private package names checked for dependency confusion | `[]` | None (`depradar.toml` only) |
| `[typosquat] allow` | array of strings | Package names merged into the built-in typosquat allowlist | `[]` | None (`depradar.toml` only) |

## Key Details

### `fail_on`

Sets the minimum finding severity that causes `depradar scan` to exit with code `1`. Setting `fail_on = "none"` always exits `0` regardless of findings.

### `format`

Controls the scan report output format on `stdout`:

- `"text"` — human-readable summary and findings list.
- `"json"` — a single JSON document on `stdout` (warnings and errors continue to go to `stderr`).

### `exclude`

List of glob patterns for lockfile paths to skip during directory scans. Patterns are matched relative to the scanned root directory. Passing one or more `--exclude` flags on the CLI overrides this list.

### `ecosystems`

Restricts scanning to the listed package ecosystems. Accepted values are `"npm"`, `"pypi"` (alias `"PyPI"`), `"cargo"`, `"go"`, `"maven"`, `"rubygems"` (alias `"RubyGems"`), and `"packagist"`. Leaving this empty (the default) scans all supported ecosystems.

### `private_packages`

Names of internal/private packages used by the project. If any listed name also exists on the corresponding public registry, `depradar` flags it as a potential dependency confusion risk.

### `[typosquat]`

- **`allow`**: Package names treated as known-good and never flagged as typosquats. Entries are merged with the built-in allowlist at scan time.

## Complete Example

```toml
# depradar.toml

fail_on = "high"
format = "text"
exclude = ["vendor/**", "third_party/**"]
ecosystems = ["npm", "pypi", "cargo"]
private_packages = ["@acme/billing", "acme-internal-utils"]

[typosquat]
allow = ["expresss", "@acme/utils"]
```

## Validation & Errors

- Missing `depradar.toml` is **not** an error.
- Unreadable files produce an I/O error (`could not read depradar.toml: ...`).
- Invalid TOML syntax, invalid enum values, or unknown keys produce a parse error (`invalid depradar.toml: ...`).
