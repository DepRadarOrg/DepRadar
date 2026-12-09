---
name: Bug report
about: Something in the contract, scanner, frontend, or client behaves incorrectly
title: "[bug] "
labels: bug
---

## What happened

<!-- What did you run, and what went wrong? -->

## Expected behavior

## Minimal reproduction

Provide the exact command, lockfile/input snippet, or UI steps needed to reproduce the issue:

1.
2.

```bash
# Command or minimal input that triggers the bug
```

## Actual output / logs

```text
# Paste error message, stack trace, or unexpected output here
```

## Component

- [ ] `contracts/deprader_router` (Soroban contract)
- [ ] Typosquat scanner (`src/typosquat/`)
- [ ] CVE matching (`src/cve/`)
- [ ] Behavioral / lockfile scanner (`src/behavioral/`, `src/lockfile/`)
- [ ] Testnet read client (`client/`)
- [ ] Web frontend (`frontend/`)
- [ ] CI / tooling

## Environment

- Commit:
- OS:
- `rustc --version` / `node --version`:
- Browser / wallet extension (if frontend):

> **Security issue?** Don't file it here — see [SECURITY.md](../../SECURITY.md).
