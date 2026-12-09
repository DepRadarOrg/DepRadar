# How Wave Contributors Get Paid

DepRadar participates in [Drips Wave](https://www.drips.network/wave), a recurring contribution program where merged pull requests earn points that convert into token payouts at the end of each Wave.

## 1. End-to-End Flow

1. **Pick a Wave-tagged issue** — Browse open issues labeled `drips` (or the current Wave label) in the [DepRadar issue tracker](https://github.com/DepRadarOrg/DepRadar/issues) and comment on the issue to confirm scope and request assignment.
2. **Apply on Drips Wave** — Sign in with your GitHub account on [Drips Wave](https://www.drips.network/wave), locate the issue, and submit your application if required by the active Wave rules.
3. **Submit a focused pull request** — Follow the [Contributing Guide](../CONTRIBUTING.md):
   - Scope each PR to a single issue and include `Closes #<issue-number>` in the PR description.
   - Verify locally (`cargo test` for Rust changes; `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` inside `frontend/` for dashboard changes).
   - Add an entry to [`PROGRESS.md`](../PROGRESS.md).
4. **Review & Merge** — Maintainers review the PR against the issue's acceptance criteria. Only **merged** pull requests qualify for Wave points.
5. **Points & Payout Distribution** — Once a Wave closes, Drips tallies points across all merged contributions and distributes the Wave reward pool proportionally to eligible contributors.

## 2. How Points Turn into Payouts

- **Complexity tiers:** Each Wave issue carries a complexity tier (e.g., Trivial / Small / Medium / Large) set by maintainers before merge. Higher complexity tiers award more points.
- **Proportional share:** Your payout for a Wave is proportional to your share of total points earned in that Wave's reward pool (`your_points / total_wave_points × wave_pool`).
- **Maintainer discretion:** Duplicate, low-effort, or unverified PRs are closed without points. Clean tests and adherence to the checklist in [`CONTRIBUTING.md`](../CONTRIBUTING.md) speed up review and approval.

## 3. Payout Timing & Claiming

- **Wave cycle:** Waves typically run on a fixed monthly/bi-weekly schedule published on the [Drips Wave portal](https://www.drips.network/wave).
- **Review & tally window:** After the Wave submission deadline closes, maintainers finalize reviews and Drips publishes the verified points leaderboard.
- **Claiming rewards:** Payouts are distributed via Drips / Stellar according to the active Wave program instructions. Make sure your payout wallet and profile are configured in your [Drips Wave](https://www.drips.network/wave) account before the Wave closes.

## 4. Official Documentation & References

- [Drips Network](https://www.drips.network/) — Official Drips protocol and app.
- [Drips Wave](https://www.drips.network/wave) — Official Wave schedule, contributor dashboard, and payout rules.
- [Drips Documentation](https://docs.drips.network/) — Technical documentation for Drips streams, splits, and funding.
- [DepRadar Drips Integration](./drips-integration.md) — How DepRadar connects Drips funding streams to its bounty pool.
- [Contributing to DepRadar](../CONTRIBUTING.md) — Local setup, rule harness validation, and PR checklist.
