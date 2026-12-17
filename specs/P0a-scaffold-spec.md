# P0a functional design: scaffold, quality floor, spikes, mock-site update

| Field | Value |
|---|---|
| Plan | `planning/plans/P0a-scaffold.html` |
| Plan sha256 | `f5f863acadcde48cb86d3ffd242817b6be10ebd11c20b618815c582cf067807f` |
| Sign-off | 2026-12-18 00:14 |
| Written | 2026-12-18 |
| Sources | `docs/requirements.md`, `planning/decisions.md`, `planning/plan.html`, `planning/plans/P0a-scaffold.html`, `planning/plans/P0a-questionnaire.md`, `planning/plans/P0a-audit.md`, `CONSTRAINTS.md`, `docs/ref/claude-api.md`, `docs/ref/market-data-and-libs.md` |

> This is a readable view of the signed-off plan. It decides nothing. Every row cites its source. Where sources disagree, or are silent, it adds a G-row in §6.

## 1. General description

P0a produces a secure, empty Wickwise desktop app that builds, tests and packages; a guard that refuses bad commits; the platform facts proven on the owner's PC; and a mock website that matches the accepted decisions. It builds no trading feature, grading rule, market-data feature, database table or coach screen (plan header).

### 1.1 Use cases

| UC | Actor | Outcome | Source |
|---|---|---|---|
| UC1 | owner | Opens the app and sees the name, version and disclaimer | P0a-02 |
| UC2 | server | Refuses a bad IPC payload, a foreign sender frame, navigation, new windows and every permission | P0a-02, DEC-35 |
| UC3 | server | A second launch focuses the first; test and development runs use their own data folder | P0a-02, DEC-35, DEC-50 |
| UC4 | server | A commit that breaks a constraint is refused | P0a-04, DEC-46 |
| UC5 | owner | Installs and uninstalls a test build; their data folder survives | P0a-07 |
| UC6 | coach (Claude API) | One billed spike records what each model family accepts | P0a-09, DEC-45, DEC-51 |
| UC7 | data feed | Public market hosts and the WebSocket stream are proven reachable | P0a-05, P0a-08 |
| UC8 | owner | Looks at a mock website that matches the decisions | P0a-10 |

## 2. Logical design

### 2.1 Who may do what

| Actor | May | May not | Source |
|---|---|---|---|
| Renderer (the screen part) | Call the one typed method `app:getVersion` | Use Node, read local files, reach the network, open windows | P0a-02 |
| Main process | Validate request, response and sender frame | Expose a generic `invoke` | P0a-02, C16 |
| Owner | Run the installer check and the API spike in their own terminal; give the separate go for billed calls | Be asked to paste a key into chat | P0a-07, P0a-09, R43 |
| Coach (Claude API) | Answer the spike's test prompts | Receive any owner data | P0a-09 |
| Coordinator | Write `contract.ts`, `ratchets.json` and config files | Push, or bypass the hooks | DEC-40, DEC-46, DEC-47 |

### 2.2 Nothing to do: empty states

| State | Behaviour | Source |
|---|---|---|
| No lesson files | `lessons:check` passes and prints 0 lessons | P0a-03 |
| No module map yet | `deps:check` exits 2; the hook does not call it | P0a-03, DEC-44 |
| A guard rule has nothing to examine | It still runs and prints the count; exit 2 if `src/` or `contract.ts` cannot be read | DEC-44, DEC-47 |
| No go for the API spike | Claude API rows stay [S] and P0a cannot close | P0a-09 |
| Candles, trades, coach screen | Not applicable: none exist in P0a | plan header |

### 2.3 Journeys

Each journey's steps and pass condition are the work item's list and Done-when in the plan; they are not restated a second time here.

| J | Work item | In short | Done when (summary) |
|---|---|---|---|
| J0 | P0a-00 | Process files read HTML plans; constraint skill updated | No phase plan is named `.md` anywhere listed |
| J1 | P0a-01 | `git init`, `.gitattributes` (`* -text`), `.gitignore`, first commit | Clean status; stored plan.html hash equals the sign-off row |
| J2 | P0a-02 | Hand-written Electron scaffold, one channel, one page | Unit and end-to-end security cases pass |
| J3 | P0a-03 | npm scripts, lesson schema, lint boundaries | All exit 0 except `deps:check` (2) |
| J4 | P0a-04 | floor-guard and git hooks, in the DEC-48 commit order | Guard tests pass; a `.skip` commit is refused; `all` exits 0 |
| J5 | P0a-05, 06 | SQLite, safeStorage, WebSocket, charts, indicator library | Pass or fail recorded per spike |
| J6 | P0a-07 | Fuses, packaging, installer check | Fuse readback, second launch, marker survives |
| J7 | P0a-08 | Two public market hosts | Both results recorded |
| J8 | P0a-09 | Claude API spike | Rows recorded; no key in any file |
| J9 | P0a-10 | Mock site and prototype names and screens | A `CHANGES.md` row per DEC, a screenshot per change |
| J10 | P0a-11, 12 | Pattern files; close-out | Three pattern paths; every exit row has evidence |

#### Inputs and validations

| Input | Validation | On failure | Source |
|---|---|---|---|
| `app:getVersion` request and response | zod schemas in `src/shared/ipc/contract.ts`; sender frame checked | Rejected | P0a-02 |
| Lesson frontmatter | `src/shared/lessons/schema.ts`: non-empty `source` | `lessons:check` fails | P0a-03, C12 |
| Commit (staged diff and message) | floor-guard rules C01–C14, C16 | Exit 1 or 2; commit refused | P0a-04 |
| Spike terminal and environment | A real TTY; no `ANTHROPIC_*`, `NODE_*` or proxy variable (any case) | Script stops before asking for the key | P0a-09 |
| API key at the hidden prompt | Held in memory; output filtered for 8-character fragments | Nothing written | P0a-09, R43 |
| Installer check start | `%APPDATA%\\Wickwise` does not exist | Script refuses | P0a-07 |

## 3. Physical design

### 3.1 Files, tables and schemas

No database table is created (plan header). The files, their writers and readers are the plan's §4 deliverable map, which is their one home. State with a lifecycle:

| File | Created by | Updated by | Cleared by | Read by | Source |
|---|---|---|---|---|---|
| `scripts/check/ratchets.json` | P0a-04 | coordinator at task end | never; lowering needs a DEC naming C09 | guard | DEC-47 |
| `scripts/verify/out/spend.json` | spike script | each run | owner | spike script | P0a-09 |
| `scripts/verify/out/claude-api.json` | spike script | each run | owner | docs-fixer | P0a-09 |
| `%APPDATA%\\Wickwise-dev` | unpackaged runs | the app | owner | the app | DEC-50 |

### 3.2 Configuration and thresholds

No grading threshold or setting is read or set in P0a; `src/main/config/rules.ts` is not created by this phase's work items. Spike limits (4 calls per family, `max_tokens` 2048, $0.50) are the script's own (DEC-51).

### 3.3 Interfaces

| Interface | Caller | Input → output | Failure | Source |
|---|---|---|---|---|
| IPC `app:getVersion` | renderer through preload | nothing → the app version | rejected | P0a-02 |
| `floor-guard <pre-commit|all|range> [rule…]` | hooks, coordinator | files → report | 0 clean, 1 violation, 2 could not run | DEC-46 |
| `npm run dev, build, test, test:e2e, typecheck, lint, guard, deps:check, lessons:check, package` | builder | repo → result | non-zero exit | P0a-03 |
| Claude `messages.parse()` and `models.list()` | spike script only | test prompt → parsed reply and usage | typed SDK error; no retries | P0a-09, DEC-45 |

## 4. Developer notes

- Windows: `core.autocrlf=true` on this PC, hence `* -text` (P0a-01). Folders created from inside the Claude app may be private to it (P0a-07).
- Exact-pin Electron by P0a-02's rule; list install-time scripts before the first `npm install`.
- docs/ref: D4, D6, D8, D10 (market data); L1, L5 (charts, indicator library); L2 (`node:sqlite`); A5–A11, A13, A14 (Claude API). Rows marked [S] stay unproven until their spike.
- Pattern files: none yet; P0a-11 names three.
- Cases the guard's import and window scans must catch are listed in DEC-47.

## 5. Test design

| Exit criterion (plan §5) | Test or command | Evidence | Fail-closed cases |
|---|---|---|---|
| 1 secure app | `npm run build`, `test`, `test:e2e` | output | remote fetch, local file read, window open, permission, bad payload |
| 2 clean checks | `npm run typecheck`, `lint`, `test` | output | skipped test fails |
| 3 guard rules | `node --test scripts/check/floor-guard.test.mjs` | output | crash or unreadable input gives 2 |
| 4 refused commit | commit a `.skip` test | task card | hook blocks |
| 5 spikes | `scripts/verify/` | `docs/ref/` | a fail needs a DEC |
| 6 installer | `node scripts/verify/installer.mjs` | `docs/ref/platform.md` | existing data folder refuses |
| 7 mock site | screens and artifact | `CHANGES.md`, screenshots | no live grade shown |
| 8 no secrets or data | `floor-guard all C04 C05` | output | key-shaped string fails |
| 9 master plan untouched | `sha256sum planning/plan.html` | signoff row | any difference stops |
| 10 commands and patterns | read `CLAUDE.md` | 10 commands, 3 paths | missing entry fails |
| 11 HTML plans | the P0a-00 search | output | old name fails |

Leak sweep: one request fixture for `app:getVersion` in `tests/security/leak-sweep.test.ts` (DEC-47).

## 6. Gaps

None. Exact strings the plan leaves to the builder (for example the CSP text) are bounded by the rules above and checked by C11.
