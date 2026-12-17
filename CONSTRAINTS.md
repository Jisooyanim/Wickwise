# Constraints: the quality floor

These checks stop any session from quietly lowering the bar. `scripts/check/floor-guard.mjs` enforces them. It is built in Phase 0 and runs from a git pre-commit hook and at the end of every task. Until it exists, the builder runs each row's check by hand before committing.

The floor-guard exits **0** when clean, **1** on a violation and **2** when it could not run. A 2 is never treated as a 0.

Paths are those of the Electron layout (DEC-24): `src/main/` (trusted), `src/preload/`, `src/renderer/` (untrusted UI), `src/shared/`.

| # | Constraint | Why | Check | Runs at |
|---|---|---|---|---|
| C01 | `npm test` is green, with no `.skip`, `.todo` or `.only` in tests | A skipped test is an open hole | `floor-guard tests` | pre-commit, task end |
| C02 | `npm run typecheck` is green (main, preload, renderer and shared projects) | The bundler does no type checking | `tsc --noEmit -p` for each project | pre-commit |
| C03 | No value in `src/main/config/rules.ts` (weights, thresholds, caps, grade bands, fee and slippage defaults), `src/main/coach/prices.ts`, or the signal registry changes without a DEC id in the commit message | Weights and thresholds decide grades (DEC-26). Never loosen them to make a test pass | `floor-guard thresholds` | pre-commit |
| C04 | No database file (`*.db`, `*.db-wal`, `*.db-shm`), backup, `.env*` or `settings.local.json` is tracked | The owner's trades stay on their PC | `git ls-files` filter | pre-commit |
| C05 | No secret-shaped string in the diff (`sk-ant-`, `ANTHROPIC_API_KEY=` with a value, 32+ hex characters, except a 64-hex value on a line labelled `sha256`) | No keys in the repo; sign-off hashes stay allowed | `floor-guard secrets` | pre-commit |
| C06 | The leak-sweep test exists and covers every IPC channel in `src/shared/ipc/contract.ts` and every coach-context builder | Replay integrity (DEC-07) | `floor-guard leak-sweep` (contract channel list vs sweep list) | pre-commit |
| C07 | No module outside `src/main/data/` reads the `candles` table | One path out (DEC-07) | static grep | pre-commit |
| C08 | `teacher/` and `engine/` never import from `coach/`; nothing parsed from coach output sets a grade, score, tag or pass/fail | Code decides (DEC-06) | static import scan | pre-commit |
| C09 | Ratchets: the test count, the leak-sweep channel count and the grading boundary-case count never go down | Tightening is silent, loosening is loud | `floor-guard ratchets` | task end |
| C10 | `CONSTRAINTS.md` and `floor-guard.mjs` are never edited in the same commit as code they check | The bar is not lowered to pass | `floor-guard self` | pre-commit |
| C11 | Every `BrowserWindow` has `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`; the CSP allows no remote origin; navigation and `window.open` are denied. (Replaces "server binds to 127.0.0.1", retired with DEC-13 by DEC-24) | The renderer is untrusted | `floor-guard electron` (AST scan of `src/main/`) plus the security test | pre-commit |
| C12 | Every lesson file passes its frontmatter schema, including a non-empty `source` (DEC-25) | Lessons feed the skill map; the curriculum must cite real sources | `npm run lessons:check` | per edit |
| C13 | No test makes a real Claude API call or a real Binance call: coach tests set the SDK `baseURL` to the local mock, and `ANTHROPIC_API_KEY` is unset in the test environment | Tests are free and deterministic | `floor-guard api-in-tests` (scan test files for `new Anthropic(` without `baseURL` and for real hosts; run the suite with credential variables unset) | pre-commit |
| C14 | The API key is reachable only through `src/main/secrets/keyStore.ts`: no IPC response schema has a key field, `keyStore` is imported only by `coach/` and `ipc/keyHandlers.ts`, and nothing under `src/renderer/` or `src/preload/` imports it | The key never reaches the renderer, logs or database (DEC-19, DEC-24) | static import scan + contract scan | pre-commit |
| C15 | Imports follow the allowed-imports matrix in `docs/architecture/04-module-map.md` | The architecture model is enforced, not decorative (DEC-27) | `npm run deps:check` | pre-commit, switched on at the end of P0b (DEC-40); off during P0a, when the model doesn't exist yet |
| C16 | The preload exposes only the methods generated from `src/shared/ipc/contract.ts`; no generic `invoke`/`send` passthrough; every main-process handler validates its request with the contract's zod schema | One typed door between UI and main | `floor-guard ipc` | pre-commit |

## Exceptions

Each exception needs an owner, a DEC id and an expiry date. The guard fails any exception past its expiry.

| Rule | Why | DEC | Expires |
|---|---|---|---|
