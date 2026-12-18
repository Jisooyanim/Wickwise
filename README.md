# Wickwise

A Windows desktop app that teaches a complete beginner to trade crypto by **practising with simulated money**. You place practice trades on live and historical (replay) charts, and the app tells you how good your *process* was, not just whether you won.

> **Practice only.** Wickwise never places real orders, never connects to a broker or exchange account, and never gives financial advice. Everything is simulated, for learning. It is not affiliated with or endorsed by Binance, Anthropic or TradingView.

**Status: early development.** Phase P0a is finished (project scaffold, quality guard, platform spikes, design mock). The app itself is not usable yet. See [`planning/status.md`](planning/status.md) for where the work stands.

## How it works

- **A teacher made of code.** Every trade is graded by deterministic rules (position size, stop placement, following your own plan, and more). The same trade always gets the same grade. All thresholds live in one file.
- **A coach that only explains.** After a losing trade you can press a button and an AI coach (the Claude API) interviews you about what happened. It never computes a grade, a risk figure or a pass/fail. It is called only when you press the button, and a monthly spend cap applies.
- **Honest replay.** In replay mode no future candle can reach the screen or the coach. Blind sessions hide the coin and dates, and rebase prices.
- **Local only.** Your trades and notes stay on your PC in one SQLite file. Your Claude API key, if you add one, is stored with the operating system's key store and is never written to the database, the logs or the screen.

## Run it

Requirements: Windows 10 or newer, Node.js 22.18 or newer (developed on Node 26), npm.

```
npm install
npm run dev          # start the app in development
npm test             # unit tests and the guard's own tests
npm run test:e2e     # end-to-end tests (builds first)
npm run typecheck
npm run lint
npm run package      # build the unsigned Windows installer into dist/
```

The installer is unsigned, so Windows SmartScreen will warn when you run it.

### One-time setup after cloning

The repository ships its quality guard as git hooks. Switch them on once:

```
git config core.hooksPath .githooks
```

The guard refuses a commit that skips a test, weakens a security setting, contains a secret-shaped string or a personal folder path, or is made under a non-noreply author email. It must not be bypassed with `--no-verify`. The rules are in [`CONSTRAINTS.md`](CONSTRAINTS.md).

## What is in the repository

| Folder | What |
|---|---|
| `src/` | The app: `main` (trusted: data, engine, teacher, coach calls), `preload` (a small typed API) and `renderer` (React, sandboxed, no network). |
| `tests/` | Unit, security and end-to-end tests. |
| `scripts/` | The quality guard, the git-hook helpers, and the platform spikes and tools. |
| `docs/` | Requirements, the verified-facts notes (`docs/ref/`), and later the architecture model. |
| `planning/` | The plans, the decision log, sign-offs and task lists the project is built from. |
| `design/` | A clickable mock of the whole app and an earlier prototype. Design reference only. |
| `.claude/` | The process skills and agents used to build the project with Claude Code. |

## Security

The renderer is untrusted: it has no Node access and no network, a strict content security policy, and talks to the main process only through a typed, validated interface. The app's security checks run in the end-to-end tests. To report a problem, please open an issue and avoid including any secret.

## License

[MIT](LICENSE). Third-party libraries keep their own licenses.
