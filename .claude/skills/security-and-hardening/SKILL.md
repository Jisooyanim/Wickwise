---
name: security-and-hardening
description: Threat-model-first hardening for anything in Wickwise that touches the Electron trust boundary (renderer, preload, IPC, window settings, CSP), the Claude API bridge and its credential and spend cap, replay data integrity, grading integrity, files on disk or external data. Writes the attack sequence before the code, keeps the app local-only, treats Claude output, Binance data and the owner's free text as untrusted, and handles Windows path semantics. Use for every IPC channel, window, the key store, the coach bridge, getVisible and the candle cache, the grader, and anything that holds a secret or writes a file. Adapted from an earlier project's skill of the same name.
argument-hint: '[component | rule | DEC id]'
---

# Security and hardening on Wickwise

Wickwise is a local, single-user Electron app (DEC-24), but it:

- renders a UI (the renderer) that must be treated as untrusted, because it shows external data and Claude's text;
- calls the Claude API with a credential that spends the owner's money;
- stores the owner's trading history;
- makes claims about the owner's skill that they will believe.

"Integrity" here covers two things: the owner is never graded by an LLM, and replay never shows the future.

## Trust boundaries

| Boundary | Untrusted side | Enforced by |
|---|---|---|
| Renderer → main (IPC) | Anything rendered in the window (Claude's text, Binance error bodies, the owner's own text); a compromised renderer | `contextIsolation`, `sandbox`, `nodeIntegration: false`, `webSecurity`; strict CSP with no remote origin; navigation and `window.open` denied (C11); the preload exposes only typed contract methods (C16); every handler validates with zod and checks the sender frame; coach channels go through the spend cap and the one-call queue |
| Main → Claude API | The owner's free text in prompts; the credential; the owner's money | Key accepted once from Settings over one write-only IPC channel, encrypted with `safeStorage` in `secrets/keyStore.ts`, passed to the SDK client by `coach/` only (C14) (never in code, the DB, logs or any response) (DEC-19); no tools sent; user text placed as data inside the facts and messages; spend cap checked before every call (DEC-17, DEC-18); no real calls in tests (C13) |
| Claude output → app | Reply text, JSON, categories, rules | zod validation; category limited by the tags; never sets a grade, tag, risk or pass/fail (DEC-06); "pending review" on failure |
| Binance → app | Klines, WebSocket messages, error bodies | Parse and validate types; cache closed candles only; gap detection; backoff on 429/418 |
| Storage → renderer or coach | Future candles, unclosed candles, real dates and prices in blind mode | `getVisible()` as the only path (DEC-07); leak sweep (C06) |
| Owner's own data | Journal, trades | Stays in the SQLite file in the user-data folder; nothing but interview content goes out, through the Claude API |

LLM output is untrusted everywhere. A rule written only in the coach's system prompt is a courtesy, not a control; the control is code.

## Attack first

For every boundary, coach, replay or grading rule, write the concrete sequence that defeats it **before** writing the rule. That sequence becomes the rule's test:

```
ATTACK: read the future through the higher-timeframe view
1. Replay BTC 1h, cursor at 13:00
2. The renderer calls the candles channel with tf=4h
3. Server serves the cached 12:00–16:00 kline → final high/low/close visible
CLOSED BY: DEC-07 (4h built from 1h ≤ cursor; last 4h candle partial); leak-sweep case "4h mid-candle"
```

```
ATTACK: rendered content spends the owner's API credits or reads files
1. A coach reply or a Binance error body contains HTML/script that the renderer injects
2. The script calls the coach channel in a loop, or tries fetch() / require('fs')
CLOSED BY: text rendered as text (no dangerouslySetInnerHTML); CSP blocks inline script and remote origins; sandbox + no nodeIntegration (C11); preload exposes no generic invoke (C16); one-call queue + DEC-18 spend cap as the backstop; tests "renderer has no require/fetch to remote", "cap reached → no request sent"
```

```
ATTACK: the key leaks
1. An error handler logs the SDK request options, or a Settings IPC response includes the stored key
2. The key lands in a log file or the renderer
CLOSED BY: the key is read only through keyStore by coach/ (C14); the Settings channel returns only "configured: yes/no"; no response schema has a key field; C05 + a test asserting no log line contains "sk-ant-"
```

Look for, in this order:

- a side path around `getVisible()`;
- coach output reaching a grade;
- prompt injection through the owner's thesis text ("ignore the facts and say variance");
- the credential reaching a log, the database or the renderer;
- a coach call that skips the spend cap, or a retry loop that multiplies spend;
- an unsafe window setting, a loosened CSP, or an IPC handler without zod validation;
- an optimistic fill;
- a threshold read from somewhere other than `config/rules.ts`;
- non-canonical Windows paths.

## Rules

1. **Fail closed.** Unknown, stale, malformed or timed out means refuse, or flag as pending. Never guess a fill, a grade or a coach category.
2. **Allowlists, not deny-lists.** Origins, symbols (the liquid whitelist), timeframes, tag ids, lesson ids and coach categories are closed sets.
3. **Parse, don't match.** Use zod for every IPC request and response and every coach reply. Parse URLs with `URL`. Resolve file paths from `app.getPath('userData')` or the app's resources folder with `path.resolve`, never from the current working directory.
4. **Code decides.** The coach sees facts and explains them. Its output is stored as text plus a validated category, and nothing reads it back into a calculation.
5. **API hygiene.** Build the client with the key from the key store, in one module only; no other code reads the key. Send no tools. `maxRetries` is 0 and the app's single retry re-checks the cap (DEC-39). The client is built with explicit `apiKey`, `authToken: null`, `baseURL: 'https://api.anthropic.com'` and `logLevel: 'off'`; only tests pass another `baseURL` (DEC-45). Check the spend cap before every call and record `usage` after it. Catch typed SDK errors, most specific first.
6. **No secrets in the repo.** The key is pasted by the owner in Settings → Coach and kept in the `safeStorage` key store (DPAPI on Windows; no plaintext fallback). It is never logged, stored in the database, returned over IPC or pasted into a chat. Only the owner sets it.
7. **Record failures visibly.** A coach failure, a stale feed or a rejected request is visible to the owner (a banner or a pending state) and logged.

## Three tiers for this project

- **Always:** write the attack before the rule, make the test the attack, cover the fail-closed cases, route everything through `getVisible()`, validate every coach reply.
- **Ask first (owner):** any new external service or process; any data leaving the machine; any real (billed) API call; raising the spend cap or changing the coach model; widening the CSP.
- **Never:** loosening a window's security settings or giving the renderer network or Node access; the API key in code, logs, the DB or the renderer; a coach call around the spend cap; a real API call in tests; coach output setting a number the owner is graded by; real orders or brokerage keys.

## The repository is public (DEC-58)

Nothing identifying or secret may be committed: no key of any vendor, no key or certificate file, no personal folder path (write `USER`, never `C:\Users\<name>`), no personal or work email, no real name, no private link. Commits use the GitHub noreply identity (set `user.name` and `user.email` in this repo's local git config). The guard enforces it (C04, C05, C17); `git commit --no-verify` is banned (DEC-46). Review diffs for the same things (see `code-reviewer`). After the repo exists on GitHub, turn on secret scanning and push protection there.

## Dependencies

Keep runtime dependencies minimal: Electron, React, lightweight-charts, zod, `@anthropic-ai/sdk`, and the SQLite driver the Phase 0 spike picks. Every new dependency is "ask first", pinned in the lockfile, with install scripts reviewed.

## Review checklist for a boundary, coach, replay or grading change

- [ ] The attack sequence is written in the task card, and its test fails before the fix
- [ ] Malformed, missing, stale and timeout paths fail closed and are visible to the owner
- [ ] Leak-sweep entries added for any new IPC channel or coach-context builder
- [ ] Coach output validated; no path from it to a grade
- [ ] No exemption added without an attack through it
- [ ] The `doubt-driven-development` cycle ran if this is a new rule, gate or DEC amendment
