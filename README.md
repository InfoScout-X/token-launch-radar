[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/InfoScout-X/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/InfoScout-X/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

# Token Launch Radar — model radar-2

A token launch radar for make.fun bounty `token-radar-01`: it reads the sealed
DefiLlama snapshot, ranks the protocols that record no token by what a launch
would be worth, and hands in a static dashboard a reader can use.

## How it works

`main.ts` (Node 22, standard library only) reads `input/snapshot.json`, scores
every rankable pre-token protocol with the model in `lib/model.ts`, and writes
`board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` to the
output directory:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

## The model (radar-2)

A protocol is rankable when it records no token **and** is not a wrapped, staked
or bridged product, not a versioned pool and not an exchange product — the
watchlist's own rule, applied to the whole snapshot. The board covers all 40
watchlist protocols plus every other rankable pre-token protocol (158 early
rows, 198 rows in all).

Implied value is priced from the snapshot's own figures, never from a list of
names:

- **Category multiple** — the median market-cap / TVL of live-token protocols
  in the same category, taken from this snapshot (global median where a
  category has fewer than three live comps), clamped to [0.05, 1.00].
- **Growth** — the 7-day TVL change, clamped to −50%…+150%, weighted 0.6.
- **Maturity** — rises with age up to 3 years (0.70–1.00); unknown age counts
  as 365 days.
- **Breadth** — +2% per extra chain, up to +8%.

`implied = TVL × category × growth × maturity × breadth`, with a low/high
range (×0.6 / ×1.6) and an evidence grade (A/B/C) on each row. Every row
carries a six-step farm plan derived from its category, chains, TVL and age,
each step with a cost and a time.

Live-token protocols are kept apart and shown at the market's own value, never
mixed into the ranked board.

## The dashboard

`dashboard/` is a static page with no network: the board (sortable, filterable
by search, category, chain, TVL and watchlist), a detail view for every
protocol with its pricing maths and farm plan, the live-token comparables and
the category multiples table. Hash routes: `#/p/<slug>` opens a detail,
`#/f/<params>` applies a filter.

## Files

- `main.ts` — the entrypoint
- `lib/model.ts` — the radar-2 model and the board builder
- `vendor/makefun-board.ts` — make.fun's dossier library, copied from the kit
- `dashboard/` — `index.html`, `app.css`, `app.js`
- `screenshots/` — the board, a detail view and a filtered view
- `LICENSE` — MIT
