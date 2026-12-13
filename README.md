# unissued-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Gading123-alt/unissued-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Gading123-alt/unissued-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

**UNISSUED — the token doesn't exist yet, its price already does.** A token launch radar that prices every protocol recording no token in the snapshot: implied value = TVL × the mcap/TVL multiple its already-tokened category peers actually trade at (median, shrunk toward the global median for thin categories) × momentum × age × chain breadth. All 40 watchlist protocols covered, 191 rows priced, each with a factor-by-factor thesis and category-specific farm steps. Bridges, wrapped/staked products and CEXes are excluded — pricing WBTC as an unissued ghost would be a lie.

Dashboard: ranked board with heat bars, search/category/chain filters, watchlist toggle, four sort orders, per-protocol detail, farm list, and the full method. No network, no outside data — every number derives from the sealed snapshot.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
python3 -m http.server -d out/dashboard 8000
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)</sub>
