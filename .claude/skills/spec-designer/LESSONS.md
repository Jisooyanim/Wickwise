# Spec-designer lessons: recurring finding classes, and the check that prevents each

This file is the spec-designer's memory across audit rounds.

- **Every decision is checked against every row before it is written** (SKILL.md Step 2b).
- **Every round appends what it newly found** (Step 6).
- Rows are never deleted.

Seeded on 2026-12-15 from the trading-coach plan blind audit of 2026-12-13 (F-ids) and from the general classes an earlier project's lessons proved (marked "an earlier project").

Format: id · class · where it bit · ask before deciding · what the DEC must contain.

## A. Teaching and grading

| Id | Class | Seen | Ask before deciding | The DEC must contain |
|---|---|---|---|---|
| L-01 | **A rule contradicts the curriculum.** A grader tag, nudge or goal penalises what a lesson teaches: an RSI-oversold buy tagged counter-trend, a breakout tagged chasing, a thesis-invalidated exit tagged early-exit | audit F2 | *For each lesson that teaches a setup this rule touches: run the lesson's drill exactly as taught. Does the rule fire?* | An exemption tied to the named, verified signal, plus a test running the lesson's setup that must **not** fire |
| L-02 | **Honesty is penalised.** A self-reported field (emotion, confidence, signals named) lowers the grade, so the owner learns to lie and the stats become fiction | audit F3 | *If the owner answers truthfully, can it cost points?* | Self-reports feed nudges and stats only; penalties come from observed behaviour |
| L-03 | **Outcome bias.** A trigger, nudge or stat judges by win or loss, or draws a conclusion from too few trades | audit F11 | *Would a good-process loss be treated as a mistake, or a lucky win as a success? What is n?* | Grade-based triggers; outcome stats only with n and a confidence band, hidden below the minimum n (20) |
| L-04 | **Unverifiable predicate.** A rule names a signal or behaviour with no algorithmic detector ("divergence", "support", "too often") | audit F10 | *Which code computes this, with which parameters and tolerance, on which timeframe?* | A detector in the registry, or `selfReported` (never graded as a misread); thresholds in `config/rules.ts` |
| L-05 | **Gameable goal.** A goal counts the absence of a tag, so tiny, instant or signal-free trades pass it | audit F17 | *What is the cheapest sequence of actions that passes this goal without learning anything?* | Qualifying-trade rules (minimum risk, minimum candles held, spread over at least 2 sessions) and a test for the gaming sequence |
| L-06 | **Two judges, no shared facts.** The coach (Claude) and the grader (code) can reach opposite verdicts on the same trade | audit F5 | *Does the LLM see the code's verdict and facts? Is its category checked against them?* | The facts table in the prompt; the category limited by the tags; a mismatch is flagged, never saved silently |

## B. Replay and simulation honesty

| Id | Class | Seen | Ask before deciding | The DEC must contain |
|---|---|---|---|---|
| L-07 | **Future leak through a side path.** A higher timeframe, an indicator warm-up, a cache of an unclosed candle, a snapshot, the coach context, real dates or prices, or a famous-event drill reveals what comes next | audit F1, F8 | *List every path from storage to the renderer or the coach. Does each go through `getVisible()`? Could the owner recognise the period?* | An IPC channel through `getVisible()`, a leak-sweep test entry, and the blind-mode behaviour |
| L-08 | **Optimistic simulation.** Fills at the stop price through a gap, a limit filled on a touch, costs left out of R, an undefined order inside a candle | audit F4, F9 | *In the worst realistic case, what fill would a real exchange give?* | The conservative rule, the costs inside R, and a test per edge case |
| L-09 | **Dependency default conventions.** A library's default (an SMA-based MACD, a rounded RSI) silently differs from what the owner sees elsewhere (TradingView) | audit F6 | *Which convention does the owner's reference use, and what is the library's default?* | The convention stated, and a fixture cross-checked against an independent reference |

## C. Platform and operability

| Id | Class | Seen | Ask before deciding | The DEC must contain |
|---|---|---|---|---|
| L-10 | **Flags not carried across calls.** A CLI setting assumed persistent (`--tools ""` on resume) is not, so a later call runs with defaults | audit F12, docs/ref/claude-cli.md C6 (historical) | *Which settings does the platform restore, and which must be passed on every call? (The API is stateless: model, effort, system prompt and fallbacks go on every request)* | Every setting passed on every call; a test asserting the outgoing request (the request body sent to the mock API) |
| L-11 | **The invisible dependency or environment.** An inherited environment variable, PATH lookup, working directory or user setting changes behaviour (Desktop env vars, a user's CLAUDE.md or hooks leaking into the coach) | audit F12; earlier-project L-02/L-29 | *Run the process on a clean machine in your head: which executables, env vars, cwd and config files does it read, and who writes them?* | An input inventory, each item bound (literal path, app-owned cwd, explicit config). For example, an `ANTHROPIC_API_KEY` set in the shell shadows the `ant auth login` profile, and an empty one breaks auth |
| L-12 | **The enforcer fails open.** A check that crashes, times out or can't decide lets the action through (a fill on stale data, an unvalidated coach reply saved) | earlier-project L-24, P0a audit C2 and E1 (a check of a fixed path or an empty diff passes) | *If this control throws, hangs or is killed, what happens to the action it guards?* | The fail-closed outcome named, and a test that forces the failure |
| L-13 | **Usage, rate and spend limits ignored.** Bursty use (fast replay losses, backfills) hits API rate limits, the monthly spend cap or Binance weight limits | audit F14, F28; DEC-18 | *What is the peak call rate, and what does the user see at the limit?* | Queue or backoff, the user-visible state, and no data loss |

## D. State, definitions and process

| Id | Class | Seen | Ask before deciding | The DEC must contain |
|---|---|---|---|---|
| L-14 | **Closure by intent.** A control described in prose ("the coach never sees future data") with no code that enforces it | earlier-project L-01 | *Which code enforces this, and which test fails if it stops?* | The enforcing module and the test |
| L-15 | **Two lists that must stay equal.** Signals listed in a lesson and in the registry, thresholds in a doc and in code, tags in the grader and in the UI | earlier-project L-04 | *Does this create a second list of the same things?* | One constant; every consumer derives from it |
| L-16 | **State set but never cleared.** A pending interview never resolved, an open position in an abandoned session, an assignment that never expires | audit F24; earlier-project L-11 | *Who creates, updates, clears and reads each state?* | A lifecycle line per state |
| L-17 | **Undefined window.** "Too often", "right after a loss", "3 candles" with no clock or timeline anchor | audit F25; earlier-project L-12 | *Is every temporal word anchored to real time, to the trade's timeline, or to both?* | The anchor and a per-timeframe value |
| L-18 | **Phase order inverted.** A phase needs a deliverable that a later phase builds | audit F20 | *For each dependency, which phase builds it?* | Phases reordered, or the dependency moved |
| L-19 | **A requirement quietly overridden.** A reviewer's good idea contradicts the owner's explicit words (interview only some losses, versus R7 "every losing trade") | audit F11 (partly rejected) | *Does this change or narrow an E-row in requirements.md?* | `Needs owner: yes`, or an adaptation that keeps the requirement |

## E. Build tooling

| Id | Class | Seen | Ask before deciding | The DEC must contain |
|---|---|---|---|---|
| L-20 | **No mechanism for a promised check.** A criterion says "also in the packaged app" or "run a script" while another rule (a fuse, an import ban) makes it impossible | P0a audit A1, C3 | *Which executable runs this check, and does any rule in the plan forbid it?* | The harness or command, and where it lives |
| L-21 | **A decision changes a file format or name, and its readers are not listed.** | P0a audit C1 | *Grep every reader of the old name* | The list of files and when they change |

## How to use this file

1. **Before writing a decision:** walk every row that applies, write the one-line answer to its *Ask* in your notes, and make sure the DEC carries its *must contain*.
2. **Attack kit by surface:**
   - **Replay:** a higher-timeframe request mid-candle, the indicator endpoint, a snapshot, the coach-context builder, an annotation, chart dates and price levels, drill selection.
   - **Engine:** a gap through the stop, a limit touched but not traded through, stop and target in one candle, entry and stop in one candle, a fee-only loss, the cash cap.
   - **Teacher:** each lesson's drill run as taught, an honest FOMO answer, tiny and instant trades, an n of 3.
   - **Coach:** no credential, no credits, a 429, a hang, a parse failure (`parsed_output` null), a refusal, a contradictory category, two clicks at once, the spend cap reached, the owner's text containing instructions, the key showing up in a log.
   - **Server:** a foreign Origin, a missing token, a LAN request.
   - **Live:** sleep and wake, a 24 h disconnect, a restart with open positions, a 429.
3. **After each round:** add new classes and extend the *Seen* column of existing ones.
