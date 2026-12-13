//! Built-in allowlist of legitimate near-collisions.
//!
//! Some real packages sit one or two edits from a more popular one by
//! design (`preact` / `react`, `nock` / `mock`). Flagging them on every scan
//! would be noise, so `data/allowlist.json` records them with the reason
//! they are legitimate. [`builtin_allowlist`] exposes that list; the scanner
//! merges it with the project-level `typosquat.allow` entries.

use std::sync::OnceLock;

use serde::Deserialize;

/// Raw JSON text of the allowlist, embedded at compile time.
const ALLOWLIST_JSON: &str = include_str!("../../data/allowlist.json");

/// One entry of `data/allowlist.json`.
#[derive(Debug, Deserialize)]
struct Entry {
    name: String,
}

/// Every allowlisted package name, in file order.
///
/// The list is parsed once on first use and cached for the life of the
/// process. A malformed entry list is not expected (the file is shipped with
/// the crate), so parsing failures yield an empty allowlist instead of
/// panicking.
pub fn builtin_allowlist() -> &'static [String] {
    static LIST: OnceLock<Vec<String>> = OnceLock::new();
    LIST.get_or_init(|| {
        serde_json::from_str::<Vec<Entry>>(ALLOWLIST_JSON)
            .map(|entries| entries.into_iter().map(|entry| entry.name).collect())
            .unwrap_or_default()
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ships_a_non_empty_parseable_list() {
        let list = builtin_allowlist();
        assert!(
            list.iter().any(|name| name == "preact"),
            "expected preact in the allowlist, got {} entries",
            list.len()
        );
        assert!(list.iter().all(|name| !name.is_empty()));
    }

    #[test]
    fn is_cached_between_calls() {
        assert!(std::ptr::eq(builtin_allowlist(), builtin_allowlist()));
    }
}
