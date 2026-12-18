# Constraints: the quality floor

These checks stop any session from quietly lowering the bar. `scripts/check/floor-guard.mjs` enforces them. Usage: `floor-guard <pre-commit|all|range <base>..HEAD> [rule…]`, rules by id or name; `range` checks each commit's diff and message (DEC-46). `git commit --no-verify` is banned. It runs from the git hooks and at the end of every task (`npm run guard`).

The floor-guard exits **0** when clean, **1** on a violation and **2** when it could not run. A 2 is never treated as a 0.

Paths are those of the Electron layout (DEC-24): `src/main/` (trusted), `src/preload/`, `src/renderer/` (untrusted UI), `src/shared/`.

| # | Constraint | Why | Check | Runs at |
|---|---|---|---|---|
| C01 | `npm test` is green, with no `.skip`, `.todo` or `.only` in tests | A skipped test is an open hole | `floor-guard <scope> tests`; the pre-commit hook also runs `npm test` | pre-commit, task end |
| C02 | `npm run typecheck` is green (main, preload, renderer and shared projects) | The bundler does no type checking | `floor-guard <scope> typecheck` | pre-commit |
| C03 | No value in `src/main/config/rules.ts` (weights, thresholds, caps, grade bands, fee and slippage defaults), `src/main/coach/prices.ts`, or the signal registry changes without a DEC id in the commit message | Weights and thresholds decide grades (DEC-26). Never loosen them to make a test pass | `floor-guard <scope> thresholds` (the `commit-msg` hook and `range`) | commit-msg, range |
| C04 | No database file (`*.db`, `*.db-wal`, `*.db-shm`), backup, `.env*` or `settings.local.json` is tracked, and `.gitignore` keeps ignoring them and `scripts/verify/out/` (DEC-47) | The owner's trades stay on their PC | `floor-guard <scope> data` | pre-commit |
| C05 | No secret-shaped string (DEC-43): `sk-ant-` followed by 20 or more of `A-Za-z0-9_-`, or `ANTHROPIC_API_KEY=` followed by such a character, anywhere; 32+ hex characters in `src/`, `tests/`, `scripts/`, `resources/` or a root config file except `package-lock.json`, ignoring hex inside an http(s) URL and a 64-hex value on a line labelled `sha256` | No keys in the repo; sign-off hashes stay allowed | `floor-guard <scope> secrets` | pre-commit |
| C06 | The leak-sweep test declares one request fixture per IPC channel in `src/shared/ipc/contract.ts` and per coach-context builder (the exports of `src/main/coach/context.ts`), and one driver runs them all. No other file under `src/main/coach/` imports from `src/main/data/` (DEC-47) | Replay integrity (DEC-07) | `floor-guard <scope> leak-sweep` | pre-commit |
| C07 | No module outside `src/main/data/` reads the `candles` table | One path out (DEC-07) | `floor-guard <scope> candles` | pre-commit |
| C08 | `teacher/` and `engine/` never import from `coach/`; nothing parsed from coach output sets a grade, score, tag or pass/fail | Code decides (DEC-06) | `floor-guard <scope> imports` | pre-commit |
| C09 | Ratchets: the subject counts in `scripts/check/ratchets.json` (tests, end-to-end tests, boundary cases, channels, coach-context builders, windows, CSP sites, lessons) never fall. Only the coordinator writes the file, in a commit with no code C10 protects. A lower value needs a commit message citing an Accepted DEC that names C09 (DEC-47) | Tightening is silent, loosening is loud | `floor-guard <scope> ratchets` | pre-commit, commit-msg, range; test counts at task end |
| C10 | `CONSTRAINTS.md`, `scripts/check/` and `.githooks/` are never edited in the same commit as `src/`, `tests/`, `resources/` or a root config file (`package.json`, `package-lock.json`, `tsconfig*.json`, `electron.vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.mjs`, `electron-builder.yml`) (DEC-48) | The bar is not lowered to pass | `floor-guard <scope> self` | pre-commit |
| C11 | A `BrowserWindow` is constructed only in `src/main/window.ts`, with `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true` as literals, `preload` as `join(__dirname, <literal>)`, `devTools` as `!app.isPackaged`, and no spread. The security policy lives only in `src/renderer/index.html` (no remote origin) with a serve-only addition in `electron.vite.config.ts`. Navigation and `window.open` are denied (DEC-47). Only `'none'`, `'self'` and hashes are allowed sources; `data:` only in `img-src` and `font-src`; no nonce. A window has no setting beyond those six, and no code sets a command-line switch | The renderer is untrusted | `floor-guard <scope> electron` plus the security test | pre-commit |
| C12 | Every lesson file passes its frontmatter schema, including a non-empty `source` (DEC-25), and no file with `handsOn:` frontmatter sits outside `resources/lessons/` | Lessons feed the skill map; the curriculum must cite real sources | `floor-guard <scope> lessons` (`npm run lessons:check`) | per edit |
| C13 | No test makes a real Claude API call or a real Binance call: coach tests set the SDK `baseURL` to the local mock, and `ANTHROPIC_API_KEY` is unset in the test environment | Tests are free and deterministic | `floor-guard <scope> api-in-tests`; the hook unsets credential variables | pre-commit |
| C14 | The API key is reachable only through `src/main/secrets/keyStore.ts`: no IPC response schema has a key field, `keyStore` is imported only by `coach/` and `ipc/keyHandlers.ts`, and nothing under `src/renderer/` or `src/preload/` imports it | The key never reaches the renderer, logs or database (DEC-19, DEC-24) | `floor-guard <scope> key` | pre-commit |
| C15 | Imports follow the allowed-imports matrix in `docs/architecture/04-module-map.md` | The architecture model is enforced, not decorative (DEC-27) | `npm run deps:check` | pre-commit, switched on at the end of P0b (DEC-40); off during P0a, when the model doesn't exist yet |
| C16 | The preload exposes only the methods generated from `src/shared/ipc/contract.ts`; no generic `invoke`/`send` passthrough; every main-process handler validates its request with the contract's zod schema; the preload calls `exposeInMainWorld` exactly once, as `wickwise`, with the generated api | One typed door between UI and main | `floor-guard <scope> ipc` | pre-commit |

## Exceptions

Each exception needs an owner, a DEC id and an expiry date. The guard fails any exception past its expiry.

| Rule | Why | DEC | Expires |
|---|---|---|---|
