# Deployment Guide

This document describes how to deploy and upgrade the `deprader_router` contract on Stellar.

## Prerequisites

- [Rust](https://www.rust-lang.org/tools/install) with the `wasm32-unknown-unknown` target:
  ```bash
  rustup target add wasm32-unknown-unknown
  ```
- The [Stellar CLI](https://developers.stellar.org/docs/tools/developer-tools/cli/stellar-cli) (v21 or newer):
  ```bash
  cargo install --locked stellar-cli --features opt
  ```
- Node.js 18+ (only needed to verify the deployment with the read client in `client/`).

## Identities

The Stellar CLI stores signing keys in named identities. Create one for the deployer
and, if you want a separate admin, one for the admin:

```bash
stellar keys generate deployer --network testnet --fund
stellar keys generate admin --network testnet --fund
```

- `--network testnet` records the network the identity defaults to.
- `--fund` uses friendbot to fund the new account on testnet. On mainnet you must
  fund the account manually and omit `--fund`.

Show an identity's public key (this is the address you pass as `--admin`):

```bash
stellar keys address deployer
stellar keys address admin
```

Check the balance of an identity:

```bash
stellar keys fund deployer --network testnet   # top up on testnet
```

## Scripted Deployment

`scripts/deploy.sh` wraps the whole flow: it builds the optimized WASM, deploys it,
initializes the contract with an admin, and prints the resulting contract ID.

Usage:

```bash
./scripts/deploy.sh [--network <NETWORK>] [--source <IDENTITY>] [--admin <ADDRESS>]
```

| Argument | Default | Description |
| --- | --- | --- |
| `--network` | `testnet` | Network to deploy to (`testnet`, `futurenet`, `mainnet`, or a custom RPC name). |
| `--source` | `deployer` | Stellar CLI identity used to sign the deploy and `initialize` transactions. |
| `--admin` | address of `--source` | Address passed to `initialize --admin`. |

Example — fresh testnet deploy with a dedicated admin:

```bash
./scripts/deploy.sh --network testnet --source deployer --admin "$(stellar keys address admin)"
```

The script prints the contract ID at the end, e.g.:

```
Contract ID: CCPR...YQJQ
```

Save that ID — it is needed for verification and for updating the client and frontend.

### Manual Equivalent

If you prefer to run the steps by hand, the script performs:

1. Build the optimized WASM:
```bash
cargo build --target wasm32-unknown-unknown --release --package deprader_router
```

2. Optimize the WASM (optional but recommended):
```bash
stellar contract optimize \
  --wasm target/wasm32-unknown-unknown/release/deprader_router.wasm \
  --wasm-out deprader_router_optimized.wasm
```

3. Deploy the contract:
```bash
stellar contract deploy \
  --wasm deprader_router_optimized.wasm \
  --source <YOUR_FUNDED_ACCOUNT> \
  --network testnet
```

This returns the contract ID (e.g., `CCPR...YQJQ`).

4. Initialize the contract with an admin address:
```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source <ADMIN_ACCOUNT> \
  --network testnet \
  -- initialize --admin <ADMIN_ADDRESS>
```

## Verifying the Deployment

### With the Stellar CLI

Confirm the contract responds and the admin was set:

```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --network testnet \
  -- get_admin
```

### With the Read Client

The read client in [`client/`](client/) queries the contract over RPC. Point it at the
new contract ID and run it:

```bash
cd client
npm install
CONTRACT_ID=<CONTRACT_ID> npm start
```

If the client reads the contract ID from a different variable or file, set it there
instead — see [`client/README.md`](client/README.md) for the exact configuration.

## Updating the Contract ID

After a successful deploy, update the contract ID everywhere it is referenced:

- **`README.md`** — the contract ID shown in the project overview / usage examples.
- **`client/README.md`** and the client configuration — the ID used by the read client.
- **`frontend/`** — the ID in `frontend/src/config.ts` (or the equivalent config module)
  and the value documented in `frontend/.env.example`. If the frontend reads the ID from
  an environment variable, update your local `.env` as well.

Search the repository to make sure no stale ID remains:

```bash
grep -rn "C[A-Z0-9]\{55\}" --include="*.md" --include="*.ts" --include="*.tsx" --include="*.example" .
```

## Contract Upgrade Procedure

The `upgrade` function allows the admin to update the contract to new WASM without losing state or changing the contract ID.

### Prerequisites
- Admin account with signing authority
- New contract WASM built and optimized
- Contract must already be deployed and initialized

### Upgrade Steps

1. Build the new contract version:
```bash
cargo build --target wasm32-unknown-unknown --release --package deprader_router
stellar contract optimize \
  --wasm target/wasm32-unknown-unknown/release/deprader_router.wasm \
  --wasm-out deprader_router_v2.wasm
```

2. Install (upload) the new WASM to the network and get its hash:
```bash
stellar contract install \
  --wasm deprader_router_v2.wasm \
  --source <ADMIN_ACCOUNT> \
  --network testnet
```

This returns a 32-byte hash like `a1b2c3d4...`.

3. Invoke the `upgrade` function with the new WASM hash:
```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source <ADMIN_ACCOUNT> \
  --network testnet \
  -- upgrade --new_wasm_hash <WASM_HASH>
```

4. Verify the upgrade succeeded:
```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --source <ANY_ACCOUNT> \
  --network testnet \
  -- get_admin
```

If this returns the expected admin address, the upgrade succeeded and all state is preserved.

### Important Notes

- **State Preservation**: All bounties, claims, and admin settings remain intact after an upgrade. Only the contract code changes.
- **Contract ID**: The contract ID remains the same. Clients do not need to update their contract addresses.
- **Admin-Only**: Only the current admin can invoke `upgrade`. The call will fail for any other caller.
- **Testing**: Always test upgrades on testnet before applying them to mainnet.
- **Events**: The upgrade emits an `upgraded` event with the admin address and new WASM hash, which can be monitored for audit purposes.
- **Emergency Use**: The upgrade function can be used during the pause state if critical fixes are needed.

### Rollback

If an upgrade introduces issues, the admin can "roll back" by uploading the previous contract WASM and calling `upgrade` again with its hash. Since state is preserved, this restores the old behavior without data loss.

## Mainnet Deployment Checklist

Complete every item below before deploying or upgrading `deprader_router` on Stellar mainnet.

### 1. Audit Status
- [ ] Confirm the exact commit SHA to deploy has passed CI (`cargo test`, `cargo clippy -- -D warnings`, and contract tests in `contracts/deprader_router`).
- [ ] Review [`docs/threat-model.md`](docs/threat-model.md) and confirm all critical/high findings from any security review or external audit are resolved and documented.
- [ ] Record the deployed WASM SHA-256 hash (`sha256sum deprader_router_optimized.wasm`) in the release notes for reproducible verification.

### 2. Admin Key Custody
- [ ] Generate a dedicated mainnet admin identity separate from the deployer account; do **not** reuse testnet keys or pass `--fund` on mainnet.
- [ ] Store the mainnet admin key in a hardware wallet or multisig setup (not a plain local file on a shared host).
- [ ] If rotating from an initial deployer admin to a multisig/custody address, use the two-step transfer (`propose_admin` followed by `accept_admin`) and confirm via `get_admin` and `get_pending_admin`.

### 3. Token Allowlist & Minimum Amounts
- [ ] Decide the exact mainnet Stellar Asset Contract (SAC) addresses to support (e.g., native XLM SAC and audited USDC SAC).
- [ ] Explicitly allowlist each approved token via `allow_token --token <TOKEN_SAC>` and verify with `is_token_allowed`.
- [ ] Configure dust-prevention floors with `set_min_amount --token <TOKEN_SAC> --min_amount <STROOPS>` and verify with `get_min_amount`.
- [ ] Verify that unapproved tokens are rejected on `create_bounty`.

### 4. Pause & Emergency Drill
- [ ] Run a pre-launch pause drill on testnet (and verify on mainnet before public announcement):
  ```bash
  stellar contract invoke --id <CONTRACT_ID> --source <ADMIN_ACCOUNT> --network mainnet -- set_paused --paused true
  stellar contract invoke --id <CONTRACT_ID> --network mainnet -- is_paused
  ```
- [ ] Confirm mutating calls (`create_bounty`, `submit_claim`, `release`) fail with `Paused` while paused, then resume with `set_paused --paused false` and re-check `is_paused` returns `false`.

### 5. Upgrade Path Verification
- [ ] Confirm the contract exposes `upgrade` (admin-only) and rehearse a full `stellar contract install` + `upgrade --new_wasm_hash <WASM_HASH>` cycle on testnet first.
- [ ] Verify state preservation (`get_admin`, `bounty_count`, active bounties/claims) and confirm the previous WASM hash is archived for immediate rollback if needed.
- [ ] Document the exact rollback command sequence and verify the `upgraded` event is emitted.

### 6. Monitoring & Alerting
- [ ] Subscribe an indexer or monitoring job to the contract events documented in [`docs/events.md`](docs/events.md) — especially `pause`, `upgraded`, `admin_propose`, `admin_accept`, `released`, and `cancelled`.
- [ ] Configure alerts on unexpected admin changes, `pause` state transitions, `upgraded` events, and RPC health against `https://soroban-mainnet.stellar.org`.
- [ ] Update the mainnet contract ID across `README.md`, `client/`, and `frontend/` and confirm no stale testnet IDs remain using the `grep` command above.

## Network Endpoints

- **Testnet RPC**: `https://soroban-testnet.stellar.org`
- **Mainnet RPC**: `https://soroban-mainnet.stellar.org`

## Useful Commands

Check contract admin:
```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --network testnet \
  -- get_admin
```

Check pause state:
```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --network testnet \
  -- is_paused
```

Get bounty count:
```bash
stellar contract invoke \
  --id <CONTRACT_ID> \
  --network testnet \
  -- bounty_count
```
