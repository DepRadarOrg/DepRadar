---
name: Contract task
about: Propose or track a change to the Soroban deprader_router contract
title: "[contract] "
labels: contract
---

## Summary

<!-- Describe the contract feature, fix, or invariant change. -->

## Entrypoints & state affected

- **Contract:** `contracts/deprader_router` (testnet ID: `CCPRQANY467KKE4ROKCNW6TH3LY3EPVFRXIXJ5V4VCYHLJKWZPOZYQJQ`)
- **Functions / storage keys:**
- **Events / error codes:** (see `docs/events.md` and `docs/contract-errors.md`)

## Security & authorization considerations

- Who must authorize this call (`require_auth`)?
- Any storage TTL, overflow, or reentrancy / state-transition invariants?

## Acceptance criteria

- [ ] Contract changes implemented in `contracts/deprader_router`
- [ ] Unit tests covering happy path and failure/auth edge cases pass (`cargo test --workspace`)
- [ ] `docs/events.md` / `docs/contract-errors.md` updated if public interface changed
- [ ] Added an entry to `PROGRESS.md` describing what was built, by whom, and which issue it closes
