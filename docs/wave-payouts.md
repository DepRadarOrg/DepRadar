# How Wave Contributors Get Paid

DepRadar participates in [Drips Wave](https://www.drips.network/wave), a recurring
contributor-funding program powered by [Drips](https://www.drips.network/). This guide
explains how issues, points, and payouts work from start to finish.

> For the on-chain bounty router prototype and how Drips streams fund the contract
> pool, see [`docs/drips-integration.md`](drips-integration.md).

## 1. Pick an Eligible Issue

1. Browse open issues labeled `drips` (or the active Wave label) in the
   [DepRadar issue tracker](https://github.com/DepRadarOrg/DepRadar/issues?q=is%3Aopen+is%3Aissue+label%3Adrips).
2. Read [`CONTRIBUTING.md`](../CONTRIBUTING.md) and comment on the issue to request
   assignment before starting implementation.
3. Keep each pull request scoped to a single issue, add an entry to
   [`PROGRESS.md`](../PROGRESS.md), and include `Closes #<issue-number>` in the PR
   description.

## 2. How Points Work

Drips Wave rewards contributors proportionally based on **points** earned during a
Wave cycle:

- Maintainers assign a complexity/tier label to each Wave issue before or during the
  cycle (for example, trivial/low, medium, or high complexity).
- When your pull request passes CI (`cargo test`, `cargo clippy`, `cargo fmt`, and
  any `frontend/` checks when applicable) and is **merged** into `main` within the
  active Wave window, the issue's points are credited to your GitHub account on
  Drips Wave.
- Points are awarded only for merged pull requests — draft, unmerged, or closed PRs
  do not earn Wave points.

## 3. How Points Turn Into Payouts

At the end of each Wave cycle, the Wave's reward pool is distributed across
contributors according to the points they earned during that cycle:

```text
Your Wave Payout = Wave Reward Pool × (Your Merged Points / Total Wave Points)
```

- Every merged issue increases your share of the cycle's pool.
- Exact pool sizes, cycle dates, and point multipliers are published on the active
  Wave page on [Drips Wave](https://www.drips.network/wave) and documented in the
  official [Drips Documentation](https://docs.drips.network/).

## 4. Payout Timing & Claiming

1. **Wave Close & Review:** After a Wave cycle closes, maintainers and Drips Wave
   operators finalize merged PR attribution and point totals.
2. **Distribution:** Rewards are allocated on-chain via Drips after finalization
   (typically within days to a couple of weeks after the Wave ends, depending on
   the specific Wave schedule).
3. **Claiming:** Connect your GitHub account and payout wallet on
   [Drips](https://www.drips.network/) (following the official
   [Drips Documentation](https://docs.drips.network/)) to collect your streamed or
   allocated funds.

## 5. Quick Pre-PR Verification Checklist

Before opening a pull request for a Wave issue, verify locally:

```sh
cargo test
```

If your change touches the frontend (`frontend/`), run the frontend checks as well:

```sh
cd frontend && npm run lint && npm run typecheck && npm test && npm run build
```

Then confirm your PR includes:

- A [`PROGRESS.md`](../PROGRESS.md) entry describing what changed and how it was tested.
- `Closes #<issue-number>` in the PR description so GitHub and Drips Wave link your
  PR to the funded issue automatically.

## Official References

- [Drips Network](https://www.drips.network/)
- [Drips Wave](https://www.drips.network/wave)
- [Drips Documentation](https://docs.drips.network/)
- [DepRadar Contributing Guide](../CONTRIBUTING.md)
- [DepRadar Drips Integration Architecture](drips-integration.md)
