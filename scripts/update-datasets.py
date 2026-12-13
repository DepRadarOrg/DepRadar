#!/usr/bin/env python3
"""Regenerate the popular-package datasets in data/popular-packages/.

Each `<registry>-top<N>.json` file is rewritten as a JSON object with two
fields, `generated_at` (the UTC date the snapshot was taken) and
`packages` (a de-duplicated array of lowercase names, most-popular first).
That is the shape `src/typosquat/dataset.rs` loads and validates, and the
typosquat scanner uses the array position as a popularity rank. A file is only
rewritten when its content changes, except for the date, which is refreshed
whenever the list is re-verified on a later day.

Five registries publish a downloadable popularity ranking and are fetched in
full: npm, PyPI, crates.io, RubyGems and Packagist. Maven Central and the Go
module proxy publish no download or import ranking at all, so those two lists
are curated: every run re-checks each name against the live registry, drops
the ones that no longer resolve and keeps the curated order.

Usage:
    python3 scripts/update-datasets.py            # all registries
    python3 scripts/update-datasets.py npm pypi   # just these

Sources and caveats are documented in data/popular-packages/README.md.
Standard library only; needs Python 3.9+.
"""

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

TOP_N = 1000
# npm gets a larger reference set so squats of mid-popularity packages are caught.
NPM_TOP_N = 5000
DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "popular-packages"
USER_AGENT = "DepRadar dataset updater (https://github.com/DepRadarOrg/DepRadar)"

# npm has no official "top packages" endpoint; npm-high-impact publishes the
# ranking as a JS array in its lib/top-download.js. raw.githubusercontent.com
# is not reachable from every network, so the same file is read from jsDelivr,
# which mirrors the published npm package.
NPM_SOURCE = "https://cdn.jsdelivr.net/npm/npm-high-impact@latest/lib/top-download.js"
PYPI_SOURCE = "https://hugovk.dev/top-pypi-packages/top-pypi-packages.min.json"
CRATES_SOURCE = "https://crates.io/api/v1/crates?sort=recent-downloads&per_page=100&page={page}"
RUBYGEMS_SOURCE = "https://bestgems.org/total?page={page}"
PACKAGIST_SOURCE = "https://packagist.org/explore/popular.json?per_page=100&page={page}"
# Verification lookups for the two curated lists.
MAVEN_LOOKUP = "https://repo1.maven.org/maven2/{path}/"
GO_LOOKUP = "https://goproxy.cn/{module}/@v/list"

# Name rules, matching the dataset validation test in src/typosquat/dataset.rs.
NPM_PART = r"[a-z0-9~-][a-z0-9._~-]*"
NPM_NAME = re.compile(rf"(@{NPM_PART}/)?{NPM_PART}")
PYPI_NAME = re.compile(r"[a-z0-9]([a-z0-9._-]*[a-z0-9])?")
CRATES_NAME = re.compile(r"[a-z][a-z0-9_-]*")
RUBYGEMS_NAME = re.compile(r"[a-z0-9][a-z0-9._-]*")
MAVEN_NAME = re.compile(r"[a-z0-9._-]+:[a-z0-9._-]+")
GO_NAME = re.compile(r"[a-z0-9][a-z0-9._~-]*(/[a-z0-9][a-z0-9._~-]*)*")
PACKAGIST_NAME = re.compile(r"[a-z0-9]([a-z0-9._-]*[a-z0-9])?/[a-z0-9]([a-z0-9._-]*[a-z0-9])?")


def fetch(url, timeout=60):
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return response.read().decode("utf-8")


def npm_ranked():
    """npm names, most-downloaded first."""
    return re.findall(r"^\s*'([^']+)',?$", fetch(NPM_SOURCE), flags=re.M)


def pypi_ranked():
    """PyPI names (PEP 503 normalised), most-downloaded over 30 days first."""
    rows = json.loads(fetch(PYPI_SOURCE))["rows"]
    rows.sort(key=lambda row: row["download_count"], reverse=True)
    return [row["project"] for row in rows]


def crates_ranked():
    """crates.io names, most-downloaded over 90 days first.

    The API serves 100 crates per page. Fetching one page per second keeps
    within the crates.io crawler policy, which asks for at most one request
    per second and an identifying User-Agent.
    """
    names = []
    for page in range(1, TOP_N // 100 + 3):
        if page > 1:
            time.sleep(1)
        crates = json.loads(fetch(CRATES_SOURCE.format(page=page)))["crates"]
        names.extend(crate["name"] for crate in crates)
        if len(set(names)) >= TOP_N or not crates:
            break
    return names


def rubygems_ranked():
    """RubyGems names, most-downloaded (all time) first.

    rubygems.org's own stats page only lists the top 100 gems and its old
    top-downloads API is gone, so this reads BestGems' total-downloads
    ranking, which is built from the rubygems.org download counts and serves
    20 gems per page. Pages are fetched one per second.
    """
    names = []
    for page in range(1, TOP_N // 20 + 6):
        if page > 1:
            time.sleep(1)
        gems = re.findall(r'<td><a href="/gems/([^"]+)">', fetch(RUBYGEMS_SOURCE.format(page=page)))
        names.extend(gems)
        if len(set(names)) >= TOP_N or not gems:
            break
    return names


def packagist_ranked():
    """Packagist names (vendor/package), most-downloaded first.

    packagist.org's explore/popular endpoint serves the popular packages in
    pages of 100 with per_page=100 (15 without it), ordered by download
    count. Pages are fetched one per second.
    """
    names = []
    for page in range(1, TOP_N // 100 + 3):
        if page > 1:
            time.sleep(1)
        packages = json.loads(fetch(PACKAGIST_SOURCE.format(page=page)))["packages"]
        names.extend(package["name"] for package in packages)
        if len(set(names)) >= TOP_N or not packages:
            break
    return names


def maven_exists(coordinate):
    """Whether Maven Central still serves this groupId:artifactId.

    The repository's own directory listing is the check: it answers 200
    for a published artifact and 404 for one that was never published or
    has been withdrawn.
    """
    group, _, artifact = coordinate.partition(":")
    path = urllib.parse.quote(group.replace(".", "/") + "/" + artifact, safe="/")
    fetch(MAVEN_LOOKUP.format(path=path), timeout=20)
    return True


def go_module_exists(module):
    """Whether the module proxy still serves this module path.

    The proxy answers 404 for a path it has never seen and 200 for a known
    module, even one that has no tagged release yet (its version list is
    then empty), so a successful read is the check.
    """
    fetch(GO_LOOKUP.format(module=module), timeout=20)
    return True


def pypi_identity(name):
    return re.sub(r"[-_.]+", "-", name)


# Each registry: how to fetch or verify its list, which names are valid on it,
# and what the registry treats as the same package.
REGISTRIES = {
    "npm": {
        "fetch": npm_ranked,
        "limit": NPM_TOP_N,
        "valid": lambda name: NPM_NAME.fullmatch(name) and len(name) <= 214,
        "identity": str,
    },
    "pypi": {"fetch": pypi_ranked, "valid": PYPI_NAME.fullmatch, "identity": pypi_identity},
    "crates": {
        "fetch": crates_ranked,
        "valid": lambda name: CRATES_NAME.fullmatch(name) and len(name) <= 64,
        "identity": str,
    },
    "rubygems": {"fetch": rubygems_ranked, "valid": RUBYGEMS_NAME.fullmatch, "identity": str},
    "packagist": {
        "fetch": packagist_ranked,
        "valid": lambda name: PACKAGIST_NAME.fullmatch(name) and len(name) <= 214,
        "identity": str,
    },
    # No public ranking exists for these two: keep the curated order.
    "maven": {"verify": maven_exists, "valid": MAVEN_NAME.fullmatch, "identity": str},
    "go": {
        "verify": go_module_exists,
        "valid": lambda name: GO_NAME.fullmatch(name) and len(name) <= 255,
        "identity": str,
    },
}


def top_names(ranked, is_valid, identity, limit):
    """The `limit` highest-ranked valid, distinct names, most-downloaded first."""
    chosen = {}
    skipped = []
    for raw in ranked:
        name = raw.strip().lower()
        if not is_valid(name):
            skipped.append(raw)
            continue
        chosen.setdefault(identity(name), name)
        if len(chosen) == limit:
            break
    if len(chosen) < limit:
        sys.exit(f"source only yielded {len(chosen)} valid names, expected {limit}")
    if skipped:
        print(f"  skipped {len(skipped)} invalid name(s): {', '.join(skipped[:5])}")
    return list(chosen.values())


def read_names(path):
    """The names already in a dataset file, in file order.

    Accepts the documented object form, a legacy bare array, and a truncated
    file (recovered by scanning the quoted strings after the packages key).
    """
    text = path.read_text(encoding="utf-8")
    try:
        document = json.loads(text)
    except json.JSONDecodeError:
        marker = text.find('"packages"')
        body = text[marker:] if marker >= 0 else text
        return [
            match.group(1)
            for match in re.finditer(r'"([^"\\]*)"', body)
            if match.group(1) not in ("packages", "generated_at")
        ]
    if isinstance(document, dict):
        return [str(name) for name in document.get("packages", [])]
    return [str(name) for name in document]


def verified_names(path, verify, is_valid, identity, limit):
    """The curated names in `path`, cleaned and re-checked against the registry."""
    kept = []
    seen = set()
    skipped = 0
    for raw in read_names(path):
        name = raw.strip().lower()
        if not is_valid(name) or identity(name) in seen:
            skipped += 1
            continue
        seen.add(identity(name))
        kept.append(name)
    if not kept:
        sys.exit(f"{path.name} holds no valid names to verify")

    def alive(name):
        for attempt in range(3):
            try:
                return verify(name)
            except urllib.error.HTTPError as err:
                if err.code == 404:
                    return False
                time.sleep(1 + attempt)
            except Exception:
                time.sleep(1 + attempt)
        sys.exit(f"could not verify {name!r} after 3 attempts")

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(alive, kept))
    names = [name for name, ok in zip(kept, results) if ok]
    dropped = len(kept) - len(names)
    print(f"  verified {len(kept)} curated name(s): dropped {dropped} that no longer resolve, skipped {skipped} invalid or duplicate")
    if len(names) < limit:
        print(f"  {len(names)} name(s) left, fewer than the {limit} asked for")
    return names[:limit]


def update(registry):
    spec = REGISTRIES[registry]
    limit = spec.get("limit", TOP_N)
    path = DATA_DIR / f"{registry}-top{limit}.json"
    old = path.read_text(encoding="utf-8") if path.exists() else ""
    old_names = set(read_names(path)) if old else set()

    if "fetch" in spec:
        print(f"{registry}: fetching top {limit}")
        names = top_names(spec["fetch"](), spec["valid"], spec["identity"], limit)
    else:
        print(f"{registry}: re-verifying the curated top {limit}")
        names = verified_names(path, spec["verify"], spec["valid"], spec["identity"], limit)

    content = json.dumps({"generated_at": time.strftime("%Y-%m-%d", time.gmtime()), "packages": names}, indent=2) + "\n"
    if content == old:
        print(f"{registry}: unchanged ({path.name})")
        return
    path.write_text(content, encoding="utf-8")
    added = len(set(names) - old_names)
    removed = len(old_names - set(names))
    print(f"{registry}: wrote {path.name} ({len(names)} names, +{added} -{removed})")


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "registries",
        nargs="*",
        metavar="REGISTRY",
        help=f"registries to update: {', '.join(REGISTRIES)} (default: all)",
    )
    registries = parser.parse_args().registries or list(REGISTRIES)
    unknown = [r for r in registries if r not in REGISTRIES]
    if unknown:
        parser.error(f"unknown registry {unknown[0]!r} (choose from {', '.join(REGISTRIES)})")
    for registry in registries:
        update(registry)


if __name__ == "__main__":
    main()
