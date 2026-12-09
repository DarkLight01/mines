# Mines

A Stake-style Mines game (5×5 board, 1–24 mines) in React + JavaScript,
built with Vite. Play money only, balance starts at $100, persists in
`localStorage`, and can be topped up from the balance card.

## Run

```bash
npm install
npm run dev      # http://localhost:9002
npm run build    # outputs static files to dist/
npm run preview  # serve the production build locally
```

If dependencies change and `npm run build` fails with module-not-found
errors, run `npm install` first (stale `node_modules`).

## Layout

```
index.html               Vite entry page + fonts
src/
  lib/game.js              Pure game logic: board creation, mine placement,
                           payout multiplier table. No React.
  lib/fairness.js          Provably-fair crypto: seed generation, SHA-256
                           hash, HMAC-SHA256 mine derivation.
  hooks/use-mines-game.js  All game state (money in integer cents, board,
                           status). Gems/multiplier are derived from the
                           board; bet + mines lock in at game start.
  hooks/use-toast.js       Toast state.
  components/
    BalanceCard.jsx      Balance display + deposit.
    Controls.jsx         Bet (½/2x), mine count + slider, start/cash-out.
    FairnessPanel.jsx    Seed hash/reveal display + game verifier.
    Board.jsx / Tile.jsx The 5×5 grid.
    ui/                  button, card, input, label, toast, toaster
                         (only the shadcn components actually used).
  App.jsx                Thin composition of the above.
  main.jsx               React root + Toaster.
```

## Game math

Setup: 25 tiles, `m` mines (1–24), `g = 25 − m` gems. The player stops
(and cashes out) after finding `k` gems without replacement.

**Survival probability** — the chance that `k` picks are all gems
(hypergeometric):

```
P(k) = C(g, k) / C(25, k) = ∏_{i=0}^{k−1} (g − i) / (25 − i)
```

**Next-tile risk** — having survived `k` picks, the next tile is a mine
with probability `m / (25 − k)` and a gem with probability `(g − k) / (25 − k)`.

**Fair multiplier** — a fair game would pay

```
M_fair(m, k) = 1 / P(k) = C(25, k) / C(g, k)
```

This game's table (`src/lib/game.js`, preserved from the original
implementation) is approximately `0.99 × M_fair` — i.e. a ~1% house edge —
with a few entries deviating (see below). Payout in cents:

```
payout_cents = round(bet_cents × M(m, k))
```

**RTP / expected value** — for a fixed "cash out after `k` gems" strategy
with bet `B`, the return-to-player ratio and expected profit are

```
RTP = P(k) × M(m, k)        EV = B × (P(k) × M(m, k) − 1) ≈ −0.01 × B
```

Worked examples at `m = 3` mines (`g = 22`):

| gems `k` | P(survive) | fair × | table × | RTP   |
|----------|-----------|--------|---------|-------|
| 1        | 0.8800    | 1.1364 | 1.12    | 98.56% |
| 5        | 0.4957    | 2.0175 | 2.00    | 99.13% |
| 10       | 0.1978    | 5.0549 | 5.00    | 98.91% |
| 22 (all) | 0.000435  | 2300   | 2277    | 99.00% |

So a $10 bet cashed out after 5 gems at 3 mines pays $20.00 when it hits,
with probability 49.57%, for an expected profit of
`10 × (0.4957 × 2 − 1) ≈ −$0.09` per game.

Across all 300 table entries the RTP ranges from **96.96%**
(1 mine, 1 gem: table 1.01× vs fair 1.0312×) to **100.87%**
(5 mines, 11 gems: table 26.77× vs `0.99 × fair` 26.27× — a rare spot
where the pinned table slightly favours the player), averaging ≈98.99%.

**Variance** — the gross return is `B × M` with probability `P(k)` and
`0` otherwise, so

```
SD = B × M × √(P(k) × (1 − P(k)))
```

e.g. $10 at 3 mines cashing out after 10 gems (M = 5.00, P = 0.1978):
SD ≈ `10 × 5 × √0.1587 ≈ $19.92` — high volatility: an 80% chance of
losing $10 against a 20% chance of winning $40 profit.

**Clearing the whole board:** finding every gem without busting has
probability `1 / C(25, m)` — e.g. `1/2300` at 3 mines, matching the
2277× jackpot above (≈0.99 × 2300).

**Provably-fair math:** before the game, `SHA-256(serverSeed)` is
published as a commitment. Mine tiles come from
`HMAC-SHA256(serverSeed, clientSeed:nonce:counter)` digests, read as
uint32 chunks divided by `2^32` to get uniform floats in `[0, 1)`, fed
into a Fisher–Yates shuffle of tiles 1–25. A uniform shuffle makes every
set of `m` mine tiles equally likely (probability `1 / C(25, m)`), and
after the game the revealed seed lets anyone recompute the hash and the
exact mine set — see the Fairness panel's checker.

## Notes

- Money is integer cents throughout to avoid float rounding drift;
  payouts are `round(bet × multiplier)` in cents.
- The multiplier table in `src/lib/game.js` is preserved from the
  original implementation. A few entries differ from the
  `0.99 × C(25,g) / C(25−mines,g)` formula — verify against Stake
  before changing them.
- This app was converted from Next.js/TypeScript to Vite/React/JavaScript;
  game rules/payouts were not changed in the conversion.
- Provably fair (Stake-style): before each game the SHA-256 hash of a fresh
  random server seed is shown; mine tiles are derived via
  HMAC-SHA256(serverSeed, clientSeed:nonce) floats shuffling tiles 1–25.
  After bust/cash-out the seed is revealed in the Fairness panel, where the
  built-in checker recomputes the hash and mine tiles for any game
  ("Use last game" pre-fills it). Caveat: the seed is generated in the
  browser (play-money demo), so a determined user could read it from page
  memory mid-game — casino-grade fairness needs a server.
- Deploy: serve the static `dist/` folder from any static host.
