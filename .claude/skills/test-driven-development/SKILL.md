---
name: test-driven-development
description: Red-green loop for Wickwise code with Vitest. Every engine rule, indicator, signal detector, grader tag, teacher calculation, IPC handler and coach-bridge behaviour starts from a failing test at an agreed seam; fail-closed cases are mandatory; expected values are literals from the spec or an independent reference, never computed by the code under test or by Claude. Use when implementing or changing any code, and before fixing any bug. Adapted from an earlier project's skill of the same name.
argument-hint: '[task id | file path]'
---

# Test-driven development on Wickwise

The owner will trust what this app says about their trading. Tests turn "the engine fills correctly" and "the grade is right" into claims someone else can check. Write the test first; a test that passes the moment it is written proves nothing.

## The seams

Test at **pre-agreed seams**, confirmed in the task card:

| Seam | How it is driven | Catches | Misses |
|---|---|---|---|
| **Pure engine/teacher functions** (`orders`, `sizing`, `indicators`, `signals`, `grader`, `skills`, `path`, `nudges`) | Import and call with literal candles, trades and config; assert literal outputs | Fill rules, sizing, R, indicator values, tags, grades, mastery, goal ticks | Wiring, persistence |
| **`getVisible()` and the leak sweep** | Temp DB with fixture candles; call every IPC handler in the contract and every coach-context builder at a cursor | Future data or unclosed candles leaking; blind-mode dates, prices or symbols leaking | Chart rendering |
| **IPC handlers** | Call the handler directly with a fake sender and a temp SQLite file | zod validation, error envelope, sender check, empty states, no key in any response | Rendering |
| **Electron security** | Playwright `_electron` launch | Window settings, CSP, no `require`/remote `fetch` in the renderer, preload surface | Logic |
| **Coach bridge** | `mock-anthropic.ts` (a local server) set as the SDK `baseURL`; scripted responses | Request body (model, effort, `cache_control`, `fallbacks`, no tools), structured-output parse failure and retry, `max_tokens` and `refusal` stops, 401/429/credit/connection errors and their banners, timeout, queueing, spend cap blocking the call, `usage` costed, no credential in logs | The real model's wording and real latency (one manual smoke test, with the owner's go) |
| **Live feed** | A mock WebSocket server plus a mock REST server | Reconnect, backfill after a gap, stale banner, no fills on stale data, restart with open positions | Binance's real timing |
| **Lessons** | Load every `lessons/*.md` through the zod frontmatter schema | Broken quiz keys, unknown signal or skill ids | Whether the teaching is correct (content-review checklist) |
| **UI flows** | Playwright `_electron`, at checkpoints | Real rendering, keyboard stepping | Logic (covered above) |

Mock only at system boundaries: the Claude API (through `baseURL`), Binance, the clock and randomness. Never mock the project's own modules; if a test needs to, the seam is wrong.

## The loop

1. **Red.** Write the test for one behaviour at one seam. Run it. It must fail for the right reason: the assertion, not a syntax error.
2. **Green.** Write the least code that makes it pass.
3. **Run the file**, then the area. The full suite runs once, at the end of the task.
4. **Next slice.** One test, one implementation.

Refactoring is a separate step, with the tests green before and after.

## Rules that make the tests worth keeping

- **Expected values are independent literals.** Take them from a hand calculation written in the test, from plan.html, or from an independent library used only as a test oracle (`trading-signals` for indicators). Never compute the expectation with the code under test, and never let Claude produce it.
- **Boundary triplets for every threshold:** just below, exactly at, and just above (for example 1.5% vs 1.5001% risk; 2.0 ATR vs 2.0001 ATR).
- **Lesson drills as tests:** for each grader tag with an exemption, run the lesson's own setup as taught and assert that the tag does **not** fire.
- **Fail-closed cases are mandatory:**
  - missing 1m data for a candle;
  - stale feed;
  - malformed coach JSON;
  - no API credential, an API error, a timeout, a refusal, or the spend cap reached;
  - a request without the token or with a foreign Origin;
  - an invalid order (stop above entry, zero quantity, insufficient cash).

  Each must refuse or flag, never guess.
- **Both sides of every rule:** every fire has a no-fire case, and every exemption has a non-exempt twin.
- **Deterministic:** inject the clock and the RNG seed; no real network; no real Claude API call. Run the suite with `ANTHROPIC_API_KEY` unset (C13).
- **One concept per test.** Names follow the form `"<subject> <condition> → <outcome>"`.
- **Windows-safe:** use `path.join`, tolerate CRLF, use temp folders under `os.tmpdir()`.

## Layout

```
tests/main/
  engine/orders.test.ts, sizing.test.ts, indicators.test.ts, signals.test.ts
  teacher/grader.test.ts, skills.test.ts, path.test.ts, nudges.test.ts, assess.test.ts
  data/visible.test.ts, binance.test.ts, live.test.ts   (the leak sweep is tests/security/leak-sweep.test.ts)
  coach/protocol.test.ts, context.test.ts
  ipc/*.test.ts (handlers with a fake sender), security.test.ts
tests/e2e/          Playwright _electron smoke tests
  lessons/frontmatter.test.ts
  coach/api-backend.test.ts, spend.test.ts
  fixtures/candles/*.json, fixtures/mock-anthropic.ts, helpers/temp-db.ts
```

## Verify scripts are not unit tests

A `scripts/verify/` script proves a **platform fact** against the real Claude API (billed, with the owner's go) or Binance. Unit tests assume those facts. A rule that rests on an [S] fact gets its verify script first (`source-driven-development`), then its unit tests.

## Bug fixes

Reproduce first: a failing test at the right seam that goes red on the exact symptom. Then fix, then run the suite. If no seam can express the bug, that is a finding about the seams, not a reason to skip the test.

## Common rationalisations

| Rationalisation | Reality here |
|---|---|
| "I'll add the fail-closed tests after the happy path" | Then the app guesses for a session, and guessing teaches the owner false things |
| "The indicator formula is standard" | A library default (SMA-based MACD) silently differs from TradingView. Cross-check it |
| "Mocking the engine makes the IPC handler test faster" | It also makes it test nothing |
| "The leak sweep is overkill for this small IPC channel" | Every leak in the first audit came through a "small" side path |

## Red flags

- A threshold with no boundary triplet
- An expected value derived by calling the code under test, or produced by Claude
- An IPC channel with no leak-sweep entry
- A real Claude API or Binance call in `npm test`
- A test that passes with the implementation deleted

## Verification

- [ ] Every new or changed behaviour has a test that was red first
- [ ] Fail-closed cases and boundary triplets are present
- [ ] Expected values are literals or come from an independent oracle
- [ ] `npm test` and `npm run typecheck` are green; no real network, clock or Claude API
