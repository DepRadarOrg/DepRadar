# Glossary

Short definitions of domain, security, and protocol terms used across DepRadar, with links to where each concept lives in the repository.

## Supply-Chain & Detection Terms

- **Typosquat** — A malicious or lookalike package registered under a name that is a small edit distance (e.g. Damerau–Levenshtein distance 1–2) away from a popular package, hoping developers mistype it during installation. Implemented in [`src/typosquat/`](../src/typosquat/).
- **Combosquat** — A package name formed by combining a popular package's name with an extra token, prefix, or suffix (such as `-js`, `-dev`, `-official`, or `python-`) to look legitimate. Detected by the pattern heuristics in [`src/typosquat/scanner.rs`](../src/typosquat/scanner.rs).
- **Homoglyph** — Visually confusable characters (for example Cyrillic `а` vs. Latin `a`, or `1` vs. `l`) used to disguise a package name as a trusted one. Handled by normalization and confusable detection in [`src/typosquat/`](../src/typosquat/).
- **Dependency confusion** — An attack where an internal/private package name is published on a public registry with a higher version so package managers resolve the public attacker package instead of the internal one. Checked via `private_packages` in [`src/registry/confusion.rs`](../src/registry/confusion.rs) and [`src/config.rs`](../src/config.rs).
- **Lockfile** — A deterministic manifest recording exact resolved dependency versions and trees (e.g. `package-lock.json`, `Cargo.lock`, `pnpm-lock.yaml`, `yarn.lock`, `requirements.txt`, `go.sum`). Parsers live in [`src/lockfile/`](../src/lockfile/mod.rs).
- **Behavioral analysis** — Deep inspection of downloaded package tarballs for suspicious install scripts (`preinstall`/`postinstall`), obfuscated payloads, outbound network beacons, or bundled binaries. Implemented in [`src/behavioral/`](../src/behavioral/mod.rs).

## Vulnerability & Risk Intelligence Terms

- **OSV (Open Source Vulnerabilities)** — The open vulnerability database (`osv.dev`) queried by DepRadar (online or via a local offline index) to match pinned dependency versions against known advisories. Client in [`src/cve/osv_client.rs`](../src/cve/osv_client.rs).
- **KEV (Known Exploited Vulnerabilities)** — CISA's catalog of vulnerabilities with confirmed active exploitation in the wild; findings present in KEV are flagged as `known_exploited`. Implemented in [`src/cve/kev.rs`](../src/cve/kev.rs).
- **EPSS (Exploit Prediction Scoring System)** — FIRST's probability score estimating how likely a CVE is to be exploited in the next 30 days. Enriched via [`src/cve/epss.rs`](../src/cve/epss.rs).
- **SARIF** — Static Analysis Results Interchange Format, a standard JSON schema consumed by GitHub Code Scanning and CI pipelines. Rendered by [`src/report/sarif.rs`](../src/report/sarif.rs).
- **Suppression (`.depradarignore`)** — An explicitly justified, optionally expiring accepted-risk entry that silences matching findings during a scan. Parsed and applied in [`src/ignore.rs`](../src/ignore.rs).

## Protocol, Bounty & Funding Terms

- **`deprader_router`** — The Stellar Soroban smart contract coordinating security bounties, claims, disputes, and payouts. Source in [`contracts/deprader_router/src/lib.rs`](../contracts/deprader_router/src/lib.rs); events in [`docs/events.md`](events.md) and errors in [`docs/contract-errors.md`](contract-errors.md).
- **`proof_ref`** — An immutable off-chain evidence reference (such as a content hash or advisory/report URI) submitted with a bounty claim so reviewers can verify the finding without storing large payloads on-chain. See [`contracts/deprader_router/src/lib.rs`](../contracts/deprader_router/src/lib.rs) and [`docs/issue-ref.md`](issue-ref.md).
- **Review window** — The bounded time period after a bounty claim is submitted during which maintainers or reviewers can approve, reject, or dispute the claim before settlement. See [`docs/architecture.md`](architecture.md) and [`docs/threat-model.md`](threat-model.md).
- **Drips Wave** — A recurring open-source funding cycle on Stellar/Drips that rewards merged contributor pull requests. Integration details live in [`docs/drips-integration.md`](drips-integration.md).
