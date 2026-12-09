# `.depradarignore` Format Reference

A `.depradarignore` file records accepted-risk suppressions for `depradar scan`. When scanning a lockfile or directory, DepRadar looks for `.depradarignore` next to the scanned lockfile (or at the scanned root).

The parser and matching rules live in [`src/ignore.rs`](../src/ignore.rs).

## File Syntax

`.depradarignore` uses a strict subset of TOML: one `[[ignore]]` table per suppression entry.

Supported syntax:

- `[[ignore]]` table headers (any other table header is rejected as a parse error)
- Bare keys (`key = value`) inside an `[[ignore]]` block
- Basic double-quoted strings (`"..."`) and literal single-quoted strings (`'...'`)
- Unquoted ISO local dates (`YYYY-MM-DD`) for `expires`
- `#` line and inline comments

Unsupported TOML constructs or unknown keys produce a parse error rather than being silently ignored.

## Fields

| Key | Type | Required | Description |
| --- | --- | --- | --- |
| `package` | string | **Yes** | Exact package name to match (`finding.package == package`). |
| `reason` | string | **Yes** | Non-empty justification explaining why this risk is accepted. |
| `version` | string | No | Restricts the suppression to this exact package version. When omitted, all versions of `package` match. |
| `advisory` | string | No | Restricts the suppression to a specific vulnerability advisory ID (matched ASCII case-insensitively, e.g. `GHSA-...` or `CVE-...`). When omitted, **all** findings for the package (including typosquat findings) are suppressed. |
| `expires` | date (`YYYY-MM-DD`) | No | Last calendar day (UTC, inclusive) on which the suppression applies. |

## Matching & Expiry Rules

1. **Package-wide vs. advisory-scoped:**
   - Without `advisory`: suppresses every finding for `package` (vulnerabilities, typosquats, etc.), optionally narrowed to `version`.
   - With `advisory`: suppresses only `Vulnerability` findings whose `advisory_id` matches `advisory` (case-insensitively); non-vulnerability findings for the same package are not suppressed.
2. **Expiry (`expires`):**
   - Dates must be valid calendar dates in `YYYY-MM-DD` format (leap years are validated).
   - A suppression remains active through the entire `expires` date in UTC (`today <= expires`).
   - Once `today > expires` (UTC), the entry **stops suppressing** matching findings and DepRadar emits a warning for each expired entry so stale suppressions are cleaned up.

## Examples

```toml
# Suppress a specific advisory on a pinned version until an upgrade lands
[[ignore]]
package = "lodash"
version = "4.17.4"
advisory = "GHSA-29mw-wpgm-hmr9"
reason = "Only used at build time; upgrade tracked in #123"
expires = 2026-12-31

# Suppress all findings (including typosquat alerts) for an internal package name
[[ignore]]
package = "acme-util"
reason = "Internal package verified against private registry"
```
