# Grading model: established parameters, weighted

| Field | Value |
|---|---|
| Question | Which well-established parameters should grade a trade's **process**, and how should they be weighted so the grade is accurate (R16)? |
| Researched | 2026-12-17, web search (see Sources and `curriculum-sources.md`) |
| Status | **Accepted** (DEC-26, amended by DEC-31 and DEC-37 after the 2026-12-17 audits). Binding for `src/main/config/rules.ts` and `teacher/grader.ts` |
| Honesty note | The **parameters** are established: Elder's 2% and 6% rules, Tharp's R and expectancy, Sweeney's MAE and MFE, Steenbarger's process goals, and Duke's process-over-outcome. **No published standard sets the weights or the caps.** They are a reasoned design choice ("risk first", as Elder and Tharp both teach). They live in `config/rules.ts`, are calibrated against your results after about 50 trades, and change only through a DEC |

## Two separate scorecards (never mixed)

1. **Process grade (A–F), per trade.** How well you traded. This is what the teacher grades, and it ignores profit (Duke's "resulting").
2. **Outcome statistics, over many trades.** How your trading performs: R per trade, expectancy (mean R), win rate, average win and loss in R, maximum drawdown in R, SQN (√N × mean R ÷ SD of R; shown only from N ≥ 30, with N not capped), and MAE and MFE distributions. Shown on Progress and in the Journal from the first trade, always with the sample size and a caution label below 30 trades. Splits by signal or by mood are hidden below 20 trades in the split. Never fed into the process grade.

## The process grade: 4 categories, 13 parameters

Each parameter scores 0–100 by fixed thresholds. Each category score is the weighted mean of its *applicable* parameters. **Process grade = Σ (category weight × category score)**, rounded half up to a whole number, then capped (below). Bands: **A ≥ 90, B ≥ 80, C ≥ 70, D ≥ 60, F < 60.**

**Common definitions:**

- **Risk** is the real risk computed **at confirm** by one function, `riskAtConfirm()` in `engine/sizing.ts`, which "Size for 1% risk" also uses: (|expected entry − stop| × qty + entry fee + estimated exit fee + expected slippage on entry and stop) ÷ the account's equity at that moment. The expected entry is the limit price, the stop trigger, or for a market order the last visible close plus slippage; expected slippage uses the last closed candle's ATR%. Quantity is always rounded down, so "Size for 1% risk" never lands above 1%. The risk at fill is stored and shown too, but the grade judges the decision you made, not a gap you couldn't see.
- **ATR, EMAs and trend** come from the timeframe the trade was placed on (the chart's base timeframe), at the last closed candle before entry.
- **Trend up** = EMA20 > EMA50 and EMA50 rising (EMA50 now > EMA50 five candles ago). **Trend down** = EMA20 < EMA50 and EMA50 falling.
- **Not applicable:** a parameter that cannot be judged is left out, and its weight is shared proportionally among the rest of its category. The only case: 3.2 when the session ran out of candles with the trade open (leaving a session early is a manual "other" exit).

### 1. Risk management, 40% ("Money": Elder, Tharp)

| # | Parameter | Scoring | Weight in category | Tag (below 70) | Source |
|---|---|---|---|---|---|
| 1.1 | **Risk per trade** (at confirm) | 0.25–1% → 100 · ≤ 1.5% → 80 · < 0.25% → 70 (too small to learn from; info note) · ≤ 2% → 50 · > 2% → 0 | 40% | `oversized` | Elder 2% rule (the maximum); Tharp's 1% (the target). The risk lesson and its hands-on use 0.5–1% |
| 1.2 | **Stop placed before entry and never widened** | set and kept, or only tightened → 100 · widened or removed → 0 | 30% | `stop-widened` | Elder; Tharp (initial risk defines 1R) |
| 1.3 | **Stop distance vs volatility** | ≥ 1.0 ATR → 100 · 0.5–1.0 ATR → 50 · < 0.5 ATR → 0 | 15% | `tight-stop` | Tharp volatility stops; CMT ATR |
| 1.4 | **Monthly risk headroom**: this UTC calendar month's net losses of losing trades + the risk of open positions + the planned risk of pending entries + this trade, each in % of its own account's equity at entry | ≤ 4% → 100 · ≤ 6% → 50 · > 6% → 0 (only reachable in hands-on lessons and assessments, which are never refused) | 15% | `near-six-percent` | Elder 6% rule |

**The 6% rule is enforced at entry, not graded after the fact.** A new order whose 1.4 total would pass 6% is refused, with an explanation, until the next calendar month (UTC, wall clock). Pending entries count at their planned risk, so several pending orders can't add up past 6% unseen. The total counts every live and practice session combined, so starting a new sandbox account does not escape it. Account reset does not clear it; only a Full reset does. Hands-on lessons and assessments are never refused: they show the warning and still count. Elder's sources describe realised losses and open risk as two checks; combining them into one total is our simplification.

### 2. Plan and setup quality, 25% ("Method": CMT, Tharp)

| # | Parameter | Scoring | Weight | Tag | Source |
|---|---|---|---|---|---|
| 2.1 | **Written plan before entry** | thesis + what proves it wrong → 100 · thesis only → 50 (the thesis is required; the invalidation is optional but scored) | 25% | `no-invalidation` | Steenbarger process goals |
| 2.2 | **Signals verified**: the share of named *checkable* signals whose detector is true at entry on the named timeframe; self-reported signals named alongside don't change the share | all → 100 · at least half → 70 · fewer than half → 30 · none → 0 · self-reported only: 60 while no checkable signal is unlocked yet, 30 after | 30% | `signal-misread` | CMT confirmation |
| 2.3 | **Trend alignment** | with the trend or no trend → 100 · counter-trend with a verified mean-reversion signal (RSI < 30, lower-band touch) → 70 · counter-trend with only a self-reported support level → 30 · counter-trend without → 0 | 20% | `counter-trend` | CMT trend analysis |
| 2.4 | **Planned reward : risk, net of costs**, using the take profit set at confirm, credited at most 6 ATR from the entry (a farther target counts as 6 ATR) | ≥ 2.0 → 100 · ≥ 1.5 → 70 · ≥ 1.0 → 30 · < 1.0 → 0 | 25% | `bad-rr` | Tharp expectancy |

### 3. Execution, 15% (Sweeney)

| # | Parameter | Scoring | Weight | Tag | Source |
|---|---|---|---|---|---|
| 3.1 | **Entry quality**: how far the entry is *above* the 20 EMA, in ATR (an entry at or below the EMA is distance 0) | distance ≤ 1 ATR → 100 · ≤ 2 ATR → 60 · > 2 ATR → 0 · exempt (→ 100): a verified breakout *and* a verified volume spike | 50% | `chasing` | CMT; Sweeney entry efficiency |
| 3.2 | **Exit per plan**, judged against the stop and target set at confirm | at the original stop or target → 100 · manual with "thesis broken" or "time stop", or at a take profit moved closer → 70 · manual "other", or leaving the session early → 50 · manual "other" on a winner below +1R → 0 | 50% | `unplanned-exit` | Steenbarger execution goals; Sweeney |

Entry and exit efficiency from MAE and MFE are shown as **information** on the trade page and on Progress. They are not graded: a single trade's MFE is mostly luck.

### 4. Discipline and self-management, 20% ("Mind": Elder, Steenbarger, Duke)

| # | Parameter | Scoring | Weight | Tag | Source |
|---|---|---|---|---|---|
| 4.1 | **No revenge trade**: triggered by an entry within 10 wall-clock minutes of a losing exit in *any* account, unless it is in the same session and at least 3 candles later; or by an entry in that window whose risk % is above 1.5× the losing trade's | none → 100 · triggered → 0 | 40% | `revenge` | Elder ("Mind"); Steenbarger |
| 4.2 | **No overtrading**: entries in the rolling window of the session's last 100 candles, this one included (live: per UTC day) | within the limit → 100 · over → 0. The limit is 5; the setting *Max trades per 100 candles* can only lower it (1–5) | 30% | `overtrading` | Steenbarger |
| 4.3 | **Your own rules followed**: accepted rule cards built from a condition template that is not already one of the other 12 parameters (for example `noEntryFirstCandles(5)`, `waitAfterLoss(3)`, `maxTradesPerSession(2)`; DEC-39) | none broken, or no such cards → 100 · one → 50 · more → 0 | 30% | `rule-broken` | Steenbarger daily report card |

Self-reported emotion is **never** scored (it would reward dishonesty; audit F3). It feeds nudges and the journal only.

### Caps (applied after rounding; a cap clamps the number, not just the letter)

"At most C" sets the score to min(score, 79); "at most D" to min(score, 69). Progress charts use the capped number.

1. **Stop widened or removed → at most D.**
2. **Risk above 3% at confirm → at most D.**
3. **Core method failures** (a parameter *score* of 0, not just its tag): 2.2 = 0 (every named checkable signal was false), 2.3 = 0 (counter-trend with no reason), 2.4 = 0 (net R:R below 1) and 3.1 = 0 (more than 2 ATR above the EMA). **One → at most C; two or more → at most D.**

These stop a trade that broke a core rule from scoring well on everything else. Design finding PF-1 (R:R 0.54 plus chasing) scores 86 before caps; it has two core failures, so it is graded **69 = D** and gets the full interview.

### Worked examples (literal test fixtures)

| Trade | Risk 40% | Plan 25% | Exec 15% | Disc 20% | Raw | Caps | Grade |
|---|---|---|---|---|---|---|---|
| 1% risk, 1.4 ATR stop, Trend up verified, thesis + invalidation, R:R 2.2, exit at target | 100 | 100 | 100 | 100 | 100 | none | **100 = A** |
| 1% risk, 0.8 ATR stop, gut only (checkable signals unlocked), thesis + invalidation, R:R 1.8, chased 2.4 ATR, exit at target | 92.5 | 71.5 | 50 | 100 | 82.375 → 82 | 3.1 = 0 → at most C | **79 = C** |
| 3.1% risk, stop kept (1.4 ATR), gut only (checkable signals unlocked), thesis without invalidation, R:R 1.9, chased, closed early at +0.6R ("other") | 60 | 59 | 0 | 100 | 58.75 → 59 | risk > 3% (D) and 3.1 = 0 (C): no change | **59 = F** |
| PF-1: 1% risk, 1.2 ATR stop, Trend up verified, thesis + invalidation, R:R 0.54, chased 2.3 ATR, stopped out | 100 | 75 | 50 | 100 | 86.25 → 86 | two core failures → at most D | **69 = D** |
| 1.4% risk (between 1% and 1.5%), everything else as row 1 | 92 | 100 | 100 | 100 | 96.8 → 97 | none | **97 = A** (no `oversized` tag) |

How row 2 is built: Risk = 40×1 + 30×1 + 15×0.5 + 15×1 = 92.5. Plan = 25×1 + 30×0.3 + 20×1 + 25×0.7 = 71.5. Execution = 50×0 + 50×1 = 50. Grade = 0.4×92.5 + 0.25×71.5 + 0.15×50 + 0.2×100 = 82.375.

## Calibration (how the weights get better)

- The weights, thresholds and caps are constants in `config/rules.ts`, each with a boundary-triplet test (C03: changing them needs a DEC).
- After about 50 trades plus 2 assessments, a TypeScript script (`scripts/eval/calibrate.ts`) compares process grades with the outcome statistics. A well-calibrated rubric shows higher average R and lower drawdown for A/B trades than for D/F trades over many trades, though not trade by trade.
- If a parameter shows no relationship after 100+ trades, `/spec-designer` proposes a reweighting DEC.
- A far-away take profit no longer inflates 2.4: it is credited at most 6 ATR from the entry, and moving it closer later counts as a manual exit (DEC-37). Calibration checks whether 6 ATR is the right limit.

## Sources

- [Elder's 6 percent rule](https://www.incrediblecharts.com/trading/6_percent_rule.php) · [The 2%–6% rules](https://investmacro.com/fx/?p=14368) · [2% rule explainer](https://therighttrader.com/learn/risk-management/two-percent-rule)
- [SQN definition and bands](https://www.luxalgo.com/library/concept/sqn/) · [Tharp SQN note](https://journalplus.featurebase.app/p/system-quality-number-sqn-is-a-performance-metric-using-r) (secondary sources; the N cap of 100 some sources use is a practitioner variant and is not applied here)
- [TradeStation: entry and exit efficiency (MAE/MFE)](https://help.tradestation.com/09_01/tsportfolio/reports/trades_graphs.htm) · [MAE/MFE explained](https://in.tradingview.com/chart/AAPL/NwUpRYvK/)
- [Steenbarger: setting effective trading goals](https://seekingalpha.com/article/109628-setting-effective-trading-goals) · [SMB: daily report card](https://www.smbtraining.com/blog/the-biggest-spark-for-our-trading-improvement-in-2017)
- [Annie Duke: the resulting fallacy](https://nautil.us/the-resulting-fallacy-is-ruining-your-decisions-236901)
- [Trade grading system guide](https://journalplus.co/learn/guides/trade-grading-system-guide) · [Outcome bias in trading](https://journalplus.co/blog/outcome-bias-trading) · [A good trade that still loses](https://bookmap.com/blog/whats-a-good-trade-that-still-loses-redefining-success-beyond-pl)
