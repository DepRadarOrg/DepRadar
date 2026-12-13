//! CISA Known Exploited Vulnerabilities (KEV) feed support.
//!
//! This module downloads and caches the CISA KEV JSON feed and provides
//! matching against CVE aliases so that findings which are known to be
//! exploited in the wild can be flagged in reports.

use std::collections::HashSet;
use std::fmt;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime};

use serde::Deserialize;

use super::osv_client::OsvVulnerability;

/// Errors from loading, caching or parsing the CISA KEV feed.
#[derive(Debug)]
pub enum KevError {
    /// Reading or writing the on-disk cache failed.
    Io(std::io::Error),
    /// The feed body wasn't the JSON shape the catalog expects.
    Decode(serde_json::Error),
    /// The feed couldn't be downloaded.
    Http(String),
    /// This platform has no cache directory, so the feed has nowhere to live.
    NoCacheDir,
}

impl fmt::Display for KevError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            KevError::Io(err) => write!(f, "KEV cache error: {err}"),
            KevError::Decode(err) => write!(f, "failed to parse CISA KEV feed JSON: {err}"),
            KevError::Http(err) => write!(f, "failed to download CISA KEV feed: {err}"),
            KevError::NoCacheDir => write!(f, "no cache directory available for the KEV feed"),
        }
    }
}

impl std::error::Error for KevError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            KevError::Io(err) => Some(err),
            KevError::Decode(err) => Some(err),
            KevError::Http(_) | KevError::NoCacheDir => None,
        }
    }
}

impl From<std::io::Error> for KevError {
    fn from(err: std::io::Error) -> Self {
        KevError::Io(err)
    }
}

impl From<serde_json::Error> for KevError {
    fn from(err: serde_json::Error) -> Self {
        KevError::Decode(err)
    }
}

/// Result type for the KEV module.
pub type Result<T> = std::result::Result<T, KevError>;

/// URL of the CISA KEV JSON feed.
pub const KEV_FEED_URL: &str =
    "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";

/// Default cache file name used when persisting the KEV feed.
pub const KEV_CACHE_FILE: &str = "known_exploited_vulnerabilities.json";

/// How long a cached KEV feed is considered fresh before re-downloading.
pub const KEV_CACHE_TTL: Duration = Duration::from_secs(24 * 60 * 60);

/// Top-level structure of the CISA KEV JSON feed.
#[derive(Debug, Deserialize)]
struct KevFeed {
    #[serde(default)]
    vulnerabilities: Vec<KevEntry>,
}

/// A single entry in the CISA KEV feed.
#[derive(Debug, Deserialize)]
struct KevEntry {
    #[serde(default, rename = "cveID")]
    cve_id: String,
}

/// Set of CVE identifiers that are known to be exploited in the wild.
#[derive(Debug, Default, Clone)]
pub struct KevCatalog {
    cve_ids: HashSet<String>,
}

impl KevCatalog {
    /// Create an empty catalog.
    pub fn new() -> Self {
        Self {
            cve_ids: HashSet::new(),
        }
    }

    /// Build a catalog from the raw JSON contents of a KEV feed.
    pub fn from_json(json: &str) -> Result<Self> {
        let feed: KevFeed = serde_json::from_str(json).map_err(KevError::Decode)?;

        let cve_ids = feed
            .vulnerabilities
            .into_iter()
            .map(|entry| entry.cve_id.trim().to_ascii_uppercase())
            .filter(|id| !id.is_empty())
            .collect();

        Ok(Self { cve_ids })
    }

    /// Number of known-exploited CVE identifiers in the catalog.
    pub fn len(&self) -> usize {
        self.cve_ids.len()
    }

    /// Returns `true` if the catalog contains no entries.
    pub fn is_empty(&self) -> bool {
        self.cve_ids.is_empty()
    }

    /// Returns `true` if the given CVE ID is in the catalog.
    pub fn contains(&self, cve_id: &str) -> bool {
        self.cve_ids.contains(&cve_id.trim().to_ascii_uppercase())
    }

    /// Adds one CVE identifier to the catalog.
    ///
    /// Useful for tests and for callers that merge several feeds.
    pub fn insert(&mut self, cve_id: impl Into<String>) {
        let cve_id = cve_id.into().trim().to_ascii_uppercase();
        if !cve_id.is_empty() {
            self.cve_ids.insert(cve_id);
        }
    }

    /// The CVE identifiers in the catalog.
    pub fn cve_ids(&self) -> &HashSet<String> {
        &self.cve_ids
    }

    /// Returns `true` if any of the provided aliases matches a known-exploited CVE.
    pub fn matches_aliases(&self, aliases: &[String]) -> bool {
        aliases.iter().any(|alias| self.contains(alias))
    }

    /// Load the KEV catalog from the on-disk cache, downloading it if the
    /// cache is missing or stale.
    ///
    /// `cache_dir` is the directory in which the feed is cached.
    pub fn load(cache_dir: &Path) -> Result<Self> {
        let cache_path = cache_dir.join(KEV_CACHE_FILE);

        if is_cache_fresh(&cache_path) {
            if let Ok(contents) = fs::read_to_string(&cache_path) {
                if let Ok(catalog) = Self::from_json(&contents) {
                    return Ok(catalog);
                }
            }
        }

        match Self::fetch(cache_dir) {
            Ok(catalog) => Ok(catalog),
            Err(err) => {
                // Fall back to a stale cache if a download fails.
                if let Ok(contents) = fs::read_to_string(&cache_path) {
                    if let Ok(catalog) = Self::from_json(&contents) {
                        return Ok(catalog);
                    }
                }
                Err(err)
            }
        }
    }

    /// Download the KEV feed, persist it to the cache directory, and return
    /// the parsed catalog.
    pub fn fetch(cache_dir: &Path) -> Result<Self> {
        let body = download(KEV_FEED_URL)?;
        let catalog = Self::from_json(&body)?;

        // Best-effort cache write; a failure to cache should not fail the load.
        let _ = write_cache(cache_dir, &body);

        Ok(catalog)
    }
}

/// Returns `true` if the cache file exists and is younger than the TTL.
fn is_cache_fresh(path: &Path) -> bool {
    let metadata = match fs::metadata(path) {
        Ok(metadata) => metadata,
        Err(_) => return false,
    };

    let modified = match metadata.modified() {
        Ok(modified) => modified,
        Err(_) => return false,
    };

    match SystemTime::now().duration_since(modified) {
        Ok(age) => age < KEV_CACHE_TTL,
        Err(_) => false,
    }
}

/// Write the raw feed body to the cache directory.
fn write_cache(cache_dir: &Path, body: &str) -> Result<()> {
    fs::create_dir_all(cache_dir)?;

    let cache_path = cache_dir.join(KEV_CACHE_FILE);
    let tmp_path = cache_path.with_extension("json.tmp");

    {
        let mut file = fs::File::create(&tmp_path)?;
        file.write_all(body.as_bytes())?;
        file.sync_all().ok();
    }

    fs::rename(&tmp_path, &cache_path)?;

    Ok(())
}

/// Download the given URL and return the response body as a string.
fn download(url: &str) -> Result<String> {
    let client = reqwest::blocking::Client::builder()
        .timeout(Duration::from_secs(30))
        .build()
        .map_err(|err| KevError::Http(err.to_string()))?;
    let response = client
        .get(url)
        .send()
        .map_err(|err| KevError::Http(err.to_string()))?;
    if !response.status().is_success() {
        return Err(KevError::Http(format!("{url}: HTTP {}", response.status())));
    }
    response
        .text()
        .map_err(|err| KevError::Http(err.to_string()))
}

/// Returns the default cache path for the KEV feed within `cache_dir`.
pub fn default_cache_path(cache_dir: &Path) -> PathBuf {
    cache_dir.join(KEV_CACHE_FILE)
}

/// Whether `cve_id` is in `catalog`.
///
/// Thin convenience wrapper over [`KevCatalog::contains`] for callers that
/// only need the yes/no answer.
pub fn is_known_exploited(catalog: &KevCatalog, cve_id: &str) -> bool {
    catalog.contains(cve_id)
}

/// Whether any CVE alias of `vuln` is in `catalog`.
pub fn vuln_is_known_exploited(catalog: &KevCatalog, vuln: &OsvVulnerability) -> bool {
    catalog.matches_aliases(&vuln.aliases)
}

/// The CVE identifiers of the cached KEV feed.
///
/// Reads the feed from the cache directory and never touches the network, so
/// a scan stays offline-safe: a missing or stale cache simply yields no
/// known-exploited CVEs. Use [`KevCatalog::fetch`] to refresh the cache.
pub fn known_exploited_ids() -> Result<HashSet<String>> {
    let dir = super::cache::kev_cache_dir().ok_or(KevError::NoCacheDir)?;
    let path = default_cache_path(&dir);
    let contents = fs::read_to_string(&path)?;
    Ok(KevCatalog::from_json(&contents)?.cve_ids().clone())
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIXTURE: &str = r#"
    {
        "title": "CISA Catalog of Known Exploited Vulnerabilities",
        "catalogVersion": "2024.01.01",
        "dateReleased": "2024-01-01T00:00:00.000Z",
        "count": 3,
        "vulnerabilities": [
            {
                "cveID": "CVE-2021-44228",
                "vendorProject": "Apache",
                "product": "Log4j2",
                "vulnerabilityName": "Apache Log4j2 Remote Code Execution Vulnerability",
                "dateAdded": "2021-12-10",
                "shortDescription": "Apache Log4j2 contains a vulnerability...",
                "requiredAction": "Apply updates per vendor instructions.",
                "dueDate": "2021-12-24",
                "knownRansomwareCampaignUse": "Known",
                "notes": ""
            },
            {
                "cveID": "CVE-2022-22965",
                "vendorProject": "VMware",
                "product": "Spring Framework",
                "vulnerabilityName": "Spring Framework Remote Code Execution Vulnerability",
                "dateAdded": "2022-04-04",
                "shortDescription": "Spring Framework contains a vulnerability...",
                "requiredAction": "Apply updates per vendor instructions.",
                "dueDate": "2022-04-25",
                "knownRansomwareCampaignUse": "Unknown",
                "notes": ""
            },
            {
                "cveID": "CVE-2023-4863",
                "vendorProject": "Google",
                "product": "Chromium",
                "vulnerabilityName": "Google Chromium Heap Buffer Overflow Vulnerability",
                "dateAdded": "2023-09-13",
                "shortDescription": "Google Chromium contains a heap buffer overflow...",
                "requiredAction": "Apply updates per vendor instructions.",
                "dueDate": "2023-10-04",
                "knownRansomwareCampaignUse": "Unknown",
                "notes": ""
            }
        ]
    }
    "#;

    #[test]
    fn parses_fixture_and_flags_matching_alias() {
        let catalog = KevCatalog::from_json(FIXTURE).expect("fixture should parse");

        assert_eq!(catalog.len(), 3);
        assert!(!catalog.is_empty());

        // The right finding is flagged.
        assert!(catalog.matches_aliases(&["CVE-2021-44228".to_string()]));
        assert!(catalog.matches_aliases(&[
            "GHSA-jfh8-c2jp-5v3q".to_string(),
            "CVE-2021-44228".to_string(),
        ]));

        // Non-exploited CVEs are not flagged.
        assert!(!catalog.matches_aliases(&["CVE-2020-0001".to_string()]));
        assert!(!catalog.matches_aliases(&[]));
    }

    #[test]
    fn matching_is_case_insensitive() {
        let catalog = KevCatalog::from_json(FIXTURE).expect("fixture should parse");
        assert!(catalog.matches_aliases(&["cve-2022-22965".to_string()]));
    }

    #[test]
    fn empty_feed_yields_empty_catalog() {
        let catalog = KevCatalog::from_json(r#"{"vulnerabilities": []}"#)
            .expect("empty feed should parse");
        assert!(catalog.is_empty());
        assert!(!catalog.matches_aliases(&["CVE-2021-44228".to_string()]));
    }
}