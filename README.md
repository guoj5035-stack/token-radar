# token-radar

**v6: Brier 0.2045, AUC 0.754 — Walk-Forward Validated**

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/guoj5035-stack/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/guoj5035-stack/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar ranks 198 pre-token protocols from the sealed DefiLlama snapshot with a heavily shrunk Huber size-curve valuation, leave-one-out and walk-forward holdout checks, calibrated cross-sectional launch odds, bootstrap rank intervals, a complete 758-protocol exclusion ledger, and costed farm plans with pro-rata economics and a portfolio planner.

## Run it

```sh
mkdir -p out
node main.ts --input <path-to-snapshot.json> --output out
```

The program uses only the Node standard library and the sealed snapshot. It writes `board.json`, `data.js`, `dashboard/`, `screenshots/`, and `dossier.json` to the output directory. Open `out/dashboard/index.html` in a browser to inspect the board, protocol details, method evidence, live-token comparison, and farm planner.

---

<sub>Entered on [make.fun](https://make.fun/?ref=veypty5n&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
