# Curriculum foundation: real-world sources

| Field | Value |
|---|---|
| Question | Which established curricula should Wickwise's lessons be built on, so the foundation is a real curriculum and Claude only adds explanations and examples on top (R15)? |
| Researched | 2026-12-17, web search (see Sources) |
| Status | **Accepted** (DEC-25, 2026-12-17). Binding for the curriculum and every lesson's `source` field |
| Copyright | We follow these curricula's **topic structure and order** and cite them. We never copy their text: every lesson is written originally, and each lesson's frontmatter cites the source topic it covers |

## The sources and what each contributes

| Source | What it is | What we take from it | Confidence |
|---|---|---|---|
| **CMT Association, CMT Level I** (Chartered Market Technician) | The professional body of knowledge for technical analysis. Level I measures "basic, entry-level competence", with a focus on definitions and recognition | **The technical-analysis spine.** Topics: theory and history, markets, market indicators, chart construction, trend, chart and pattern analysis, confirmation (volume), cycles, selection and decision, system testing, statistical analysis, ethics. Study guides report the 2026 weights as Theory and History 38%, Classical Techniques 33%, Advanced Techniques 26%, Ethics 3%. **These weights are unverified against the official program guide** | Topics: high. Weights: medium (third-party) |
| **Babypips, School of Pipsology** | A free beginner course, about 11 grade-style courses from "Preschool" upward, with ~300–400 short lessons | **The beginner sequencing pattern:** tiny lessons, graded levels, a quiz per section, and "you can't skip ahead". Its content is forex, so we copy the *structure*, not the topics | Structure: high. Exact grade list: medium |
| **Binance Academy, Beginner Track** | 6 fixed courses on blockchain basics, cryptocurrencies, DeFi, Web3, and trading and investing | **Crypto market basics:** what an exchange, a wallet and a stablecoin are, custody, and security | Medium (course list changes over time) |
| **Van K. Tharp** (*Trade Your Way to Financial Freedom*; *The Definitive Guide to Position Sizing*) | The origin of the R-multiple, expectancy and the System Quality Number (SQN) | **The risk and statistics module:** R-multiples (initial risk = entry − stop), expectancy = mean R, SQN = √N × mean R ÷ SD of R; position sizing | High (definitions). SQN score bands differ between sources |
| **Alexander Elder** (*The New Trading for a Living*) | A classic text organised as "Mind, Method, Money" | **Risk rules:** the **2% rule** (never risk more than 2% of equity on one trade) and the **6% rule** (no new trades for the rest of the month once this month's losses plus open risk reach 6%). Also the "Mind, Method, Money" framing for the course | High (both rules are widely documented; which book first stated them is disputed) |
| **Brett Steenbarger** (*The Daily Trading Coach*) | A trading psychologist | **Psychology and review module:** process goals (risk management, idea generation, execution, self-management) and a daily report card graded against your own goals | Medium (the concept is well documented; evidence of effect is anecdotal) |
| **Annie Duke** (*Thinking in Bets*) | Decision science, drawn from poker | **"Resulting"**: judging a decision by its outcome is an error. This is the basis for grading process, not P&L | High (concept). Applying it to trading is our own step |
| **John Sweeney** (*Maximum Adverse Excursion*, 1996) | Trade-management analysis | **MAE and MFE**, and entry and exit efficiency | Medium (definitions only cited second-hand) |
| **SEC / Investor.gov, FINRA** | Regulator investor education | **Honest-risk content:** day trading "can result in substantial financial losses in a very short period", leverage magnifies losses, and crypto assets may lack basic investor protections | High |

## Curriculum structure (DEC-25, Accepted)

The structure is graded levels in Babypips' style. Technical analysis follows CMT Level I's topic order, risk follows Tharp and Elder, psychology follows Steenbarger and Duke, and crypto basics and safety follow Binance Academy and the SEC. Each lesson then gets a quiz and a hands-on trade (R12).

| Level | Lessons | Foundation (cite in each lesson's frontmatter) |
|---|---|---|
| 1. Before you trade | What markets and exchanges are; spot vs derivatives; stablecoins; custody and exchange risk; scams; "this is practice" | Binance Academy Beginner Track; SEC crypto alerts; CMT "markets" |
| 2. Reading a chart | Price, candles, timeframes, volume; Dow theory basics | CMT theory and history, chart construction |
| 3. Orders and costs | Market, limit, stop and stop-limit orders; TP/SL; fees, spread, slippage, gaps | CMT markets; exchange order documentation |
| 4. Risk first | R-multiples, position sizing, 1% per trade as the target and 2% as Elder's maximum, the 6% monthly rule, expectancy, why tight stops cost more | Tharp; Elder (2% and 6% rules) |
| 5. Probability and you | Variance, sample size, "resulting", journaling, process goals | Duke; Steenbarger; Tharp (SQN, sample size) |
| 6. Trend | Swing highs and lows, moving averages, crossovers, trendlines | CMT trend analysis, market indicators |
| 7. Structure | Support and resistance, breakouts and fakeouts, chart patterns | CMT chart and pattern analysis |
| 8. Confirmation | Volume, momentum (RSI), MACD, divergence | CMT confirmation, market indicators |
| 9. Volatility | ATR, Bollinger Bands, stop placement by volatility | CMT market indicators; Tharp (volatility stops) |
| 10. Putting it together | Confluence, multiple timeframes, building a written trading plan | CMT selection and decision |
| 11. Testing yourself | Backtest vs forward test, statistics of your own results, MAE and MFE | CMT system testing, statistical analysis; Sweeney |
| 12. Dangers | Leverage and liquidation, altcoin and liquidity risk, overtrading, burnout | SEC/FINRA; Elder; Steenbarger |

**What Claude may add:** plain-language explanations, worked examples on real (blind) chart data, quiz questions and analogies. Each must be traceable to the lesson's cited source topic. The content-review checklist gains one line: "Every claim matches the cited source; nothing contradicts it."

## Sources

- [CMT Association: About the CMT Program](https://cmtassociation.org/chartered-market-technician)
- [CMT Association: FAQ, required readings](https://cmtassociation.org/cmt-program/frequently-asked-questions)
- [CMT Level I exam facts (third-party study guide, 2026 weights)](https://open-exam-prep.com/study-guides/cmt-level1/introduction/about-cmt-level1)
- [Efficient Learning: CMT program overview](https://efficientlearning.com/cmt/resources/program-overview/)
- [Babypips: School of Pipsology](https://www.babypips.com/learn/forex)
- [Babypips support: progress tracking](https://support.babypips.com/hc/en-us/articles/115005679986-School-of-Pipsology-Progress-Tracking-has-returned-with-a-new-look)
- [Binance Academy: Beginner Track](https://www.binance.com/en/academy/track/beginner-track)
- [Binance: What are the Binance Academy courses?](https://www.binance.com/en/support/faq/e6598a77a0bb4528a1749fd70025c638)
- [System Quality Number (SQN) summary](https://www.luxalgo.com/library/concept/sqn/)
- [Elder's 6 percent rule](https://www.incrediblecharts.com/trading/6_percent_rule.php)
- [The 2%–6% money management rules](https://investmacro.com/fx/?p=14368)
- [Steenbarger: setting effective trading goals](https://seekingalpha.com/article/109628-setting-effective-trading-goals)
- [SMB Training: the daily report card](https://www.smbtraining.com/blog/the-biggest-spark-for-our-trading-improvement-in-2017)
- [Nautilus: the resulting fallacy (Annie Duke)](https://nautil.us/the-resulting-fallacy-is-ruining-your-decisions-236901)
- [TradeStation: entry and exit efficiency](https://help.tradestation.com/09_01/tsportfolio/reports/trades_graphs.htm)
- [Investor.gov: day trading risks](https://www.investor.gov/introduction-investing/investing-basics/glossary/day-trading-risks)
- [SEC: crypto asset securities investor alert](https://sec.gov/oiea/investor-alerts-and-bulletins/exercise-caution-crypto-asset-securities-investor-alert)
