# P0a tasks

| Field | Value |
|---|---|
| Phase | P0a |
| Spec | `specs/P0a-scaffold-spec.md` |
| Spec sha256 | `5f2fd1ec51bbde7d70142dc3e2ef008d5fd8cbf42d53bb6711b7be1ed359ebfa` |

**Billed API calls:** only task P0a-09.2, at most $0.50 in total (about $0.29 worst case at unverified prices), after the owner's separate go.

**Needs the owner:** P0a-07.2 (installer check), P0a-09.2 (go, key, Console check), P0a-10.2 (look at the mock site).

## Work item index

| Work item | Tasks |
|---|---|
| P0a-00 | P0a-00.1 |
| P0a-01 | P0a-01.1 |
| P0a-02 | P0a-02.1, P0a-02.2, P0a-02.3, P0a-02.4 |
| P0a-03 | P0a-03.1 |
| P0a-04 | P0a-04.1, P0a-04.2, P0a-04.3, P0a-04.4, P0a-04.5 |
| P0a-05 | P0a-05.1, P0a-05.2 |
| P0a-06 | P0a-06.1 |
| P0a-07 | P0a-07.1, P0a-07.2 |
| P0a-08 | P0a-08.1 |
| P0a-09 | P0a-09.1, P0a-09.2 |
| P0a-10 | P0a-10.1, P0a-10.2 |
| P0a-11 | P0a-11.1 |
| P0a-12 | P0a-12.1 |

## Session map

| Session | Tasks |
|---|---|
| S0 | P0a-00.1 |
| S1 | P0a-01.1, P0a-02.1, P0a-02.2, P0a-02.3, P0a-02.4, P0a-03.1 |
| S2 | P0a-04.1, P0a-04.2, P0a-04.3, P0a-04.4, P0a-04.5 |
| S3 | P0a-05.1, P0a-05.2, P0a-06.1, P0a-07.1, P0a-07.2, P0a-08.1 |
| S4 | P0a-09.1, P0a-09.2 |
| S5 | P0a-10.1, P0a-10.2, P0a-11.1, P0a-12.1 |

P0a-10.1 depends only on the toolchain, so it may run alongside S2 to S4.

## Tasks

### P0a-00.1: Point process files at HTML plans

**Work item:** P0a-00 · **Decisions:** DEC-42 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J0
**Description:** Every reader of the phase plan reads the `.html` file.

**Acceptance criteria:**
- [x] The search in P0a-00's Done-when finds nothing
- [x] One AM row per changed file

**Verification:** search; `/plan-to-tasks` read the `.html` hash
**Dependencies:** none
**Files likely touched:** CLAUDE.md, skills, templates
**Size:** S · **Session:** S0
**Status:** done 2026-12-18 · **Commit:** —

### P0a-01.1: Initialise the repository

**Work item:** P0a-01 · **Decisions:** DEC-41 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J1
**Description:** A git repository whose stored bytes keep signed hashes.

**Acceptance criteria:**
- [x] `git status --short` empty after the first commit
- [x] `git cat-file blob HEAD:planning/plan.html | sha256sum` equals the sign-off row
- [x] Fail closed: a different hash stops the phase

Reviewed with the S1 diff.

**Verification:** the two commands
**Dependencies:** P0a-00.1
**Files likely touched:** `.gitignore`, `.gitattributes`
**Size:** XS · **Session:** S1
**Status:** done 2026-12-18 · **Commit:** 8448e37

#### Checkpoint P0a-A (after 00.1, 01.1)
- [x] Tests and typecheck that exist are green; checked by hand (guard not yet on)

### P0a-02.1: Pin versions and set up the toolchain

**Work item:** P0a-02 · **Decisions:** DEC-24, DEC-30 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J2
**Description:** Exact-pinned packages, TypeScript projects and the IPC contract.

**Acceptance criteria:**
- [x] Install-script list written in this card before the first install
- [x] Versions exact; typecheck green
- [x] Contract unit test rejects a wrong shape

Install-script review (2026-12-18): no installed package declares a preinstall, install or postinstall script. Electron 45.8.1 downloads its program through `node node_modules/electron/install.js`, run by hand. Pinned TypeScript 6.0.3 (typescript-eslint does not accept 7). Reviewed 2026-12-18.

**Verification:** `npm run typecheck`; `npm test`
**Dependencies:** P0a-01.1
**Files likely touched:** package.json, tsconfig*, electron.vite.config.ts, contract.ts
**Size:** M · **Session:** S1
**Status:** done 2026-12-18 · **Commit:** 5c103ff

### P0a-02.2: Lock down the window and data folder

**Work item:** P0a-02 · **Decisions:** DEC-35, DEC-47, DEC-50 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J2
**Description:** Window factory, CSP, single instance, permissions, separate dev data folder.

**Acceptance criteria:**
- [x] Unit tests: DevTools off when packaged, second instance focuses, data folder per DEC-50
- [x] Fail closed: a permission request returns false

Unit tests green. The fuse-list test moves to P0a-07.1. Reviewed 2026-12-18.

**Verification:** `npm test`
**Dependencies:** P0a-02.1
**Files likely touched:** src/main/index.ts, window.ts, index.html, tests
**Size:** M · **Session:** S1
**Status:** done 2026-12-18 · **Commit:** 5c103ff

### P0a-02.3: Wire the one channel and page

**Work item:** P0a-02 · **Decisions:** DEC-24 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J2
**Description:** Preload, handler wrapper and the placeholder page.

**Acceptance criteria:**
- [x] The page shows name, version and disclaimer
- [x] Fail closed: bad payload, bad response and foreign frame rejected

Unit tests green. Reviewed 2026-12-18.

**Verification:** `npm test`; `npm run dev`
**Dependencies:** P0a-02.2
**Files likely touched:** ipc/register.ts, preload/index.ts, renderer, tests
**Size:** M · **Session:** S1
**Status:** done 2026-12-18 · **Commit:** 5c103ff

#### Checkpoint P0a-B (after 02.1–02.3)
- [x] Tests and typecheck that exist are green; checked by hand (guard not yet on)

### P0a-02.4: Prove the security boundary end to end

**Work item:** P0a-02 · **Decisions:** DEC-35 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J2
**Description:** Playwright cases against a fresh unpackaged build.

**Acceptance criteria:**
- [x] Every P0a-02 end-to-end case passes
- [x] Fail closed: if a local file can be read, stop for a DEC

Under `file://` a script from outside the app loaded and ran; DEC-52 (accepted) serves the page from `app://wickwise`. `npm run test:e2e`: 10 passed.

**Verification:** `npm run test:e2e`
**Dependencies:** P0a-02.3
**Files likely touched:** tests/e2e/security.spec.ts, playwright.config.ts
**Size:** S · **Session:** S1
**Status:** done 2026-12-18 · **Commit:** 8687c72

### P0a-03.1: Add the npm scripts and check tools

**Work item:** P0a-03 · **Decisions:** DEC-44 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J3
**Description:** All ten commands, the lesson schema and the lint boundaries.

**Acceptance criteria:**
- [x] Exit codes as in P0a-03
- [x] Commands listed in CLAUDE.md
- [x] Fail closed: `deps:check` exits 2

`typecheck`, `lint`, `test` (30 passed), `test:e2e` (10 passed), `build`, `lessons:check` exit 0; `deps:check` exits 2. Reviewed 2026-12-18.

**Verification:** each command
**Dependencies:** P0a-02.4
**Files likely touched:** package.json, scripts/tools/, src/shared/lessons/schema.ts, eslint.config.mjs, vitest.config.ts
**Size:** M · **Session:** S1
**Status:** done 2026-12-18 · **Commit:** a698b3b

#### Checkpoint P0a-C (after 02.4, 03.1)
- [x] Tests and typecheck that exist are green; checked by hand (guard not yet on)

#### S1 review (2026-12-18): two context-blind reviewers

Standards axis: 1 Critical, 4 Minor, 2 Nit. Spec axis: 1 Major, 5 Minor, 3 Nit.

- Fixed, each with a test: the packaged-build dev-address guard (mutation check now turns red); data-folder spellings (links, `\\?\`, network, trailing dot or space, relative); Windows device names in `app://`; the local-file case no longer passes on a timeout; credentials removed from the test app's environment; a quoted blank lesson source; `import()` and `require` in lint; `engines` >= 22.18; Vitest excludes `tests/e2e/`; disclaimer wording.
- Major (evidence not recorded): recorded above.
- Kept as is: `restore()` runs only for a minimised window (on a maximised one it would shrink it); no CSP response header (DEC-47 allows one policy site); the handler wrapper stays synchronous until the first async channel needs more.
- The fixes were not re-reviewed.

### P0a-04.1: Update the constraint rows

**Work item:** P0a-04 · **Decisions:** DEC-43, DEC-46, DEC-47, DEC-48 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J4
**Description:** CONSTRAINTS.md says what the guard will check.

**Acceptance criteria:**
- [x] Rows C05, C06, C09–C12 and the Check column match the DECs
- [x] Own commit (commit 1)

**Verification:** read the diff
**Dependencies:** P0a-03.1
**Files likely touched:** CONSTRAINTS.md
**Size:** XS · **Session:** S2
**Status:** done 2026-12-18 · **Commit:** 3f60329, bb15d87, 59ea489, eaaa1c3, 95b51b4

### P0a-04.2: Build the guard core and rules C01–C05

**Work item:** P0a-04 · **Decisions:** DEC-43, DEC-46 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J4
**Description:** Scopes, exit codes and the first five rules.

**Acceptance criteria:**
- [x] A firing and a passing fixture per rule
- [x] Fail closed: a crash gives exit 2; no secret printed

**Verification:** `node --test scripts/check/floor-guard.test.mjs`
**Dependencies:** P0a-04.1
**Files likely touched:** floor-guard.mjs, floor-guard.test.mjs
**Size:** M · **Session:** S2
**Status:** done 2026-12-18 · **Commit:** f4638e9, bb15d87, 59ea489, eaaa1c3, 95b51b4

### P0a-04.3: Add rules C06–C10 and ratchets

**Work item:** P0a-04 · **Decisions:** DEC-47, DEC-48 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J4
**Description:** Leak sweep, imports, ratchets and self rules.

**Acceptance criteria:**
- [x] A firing and a passing fixture per rule
- [x] Fail closed: a lowered count without a C09 DEC fails

**Verification:** the guard tests
**Dependencies:** P0a-04.2
**Files likely touched:** floor-guard.mjs, floor-guard.test.mjs
**Size:** M · **Session:** S2
**Status:** done 2026-12-18 · **Commit:** f4638e9, bb15d87, 59ea489, eaaa1c3, 95b51b4

#### Checkpoint P0a-D (after 04.1–04.3)
- [x] Tests and typecheck that exist are green; checked by hand (guard not yet on)

### P0a-04.4: Add rules C11–C14 and C16

**Work item:** P0a-04 · **Decisions:** DEC-44, DEC-47 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J4
**Description:** Window, lesson, test-call, key and IPC rules.

**Acceptance criteria:**
- [x] A firing and a passing fixture per rule, with the import forms of DEC-47
- [x] Fail closed: unparsable contract gives exit 2

**Verification:** the guard tests
**Dependencies:** P0a-04.3
**Files likely touched:** floor-guard.mjs, floor-guard.test.mjs
**Size:** M · **Session:** S2
**Status:** done 2026-12-18 · **Commit:** f4638e9, bb15d87, 59ea489, eaaa1c3, 95b51b4

### P0a-04.5: Switch the hooks on and sweep

**Work item:** P0a-04 · **Decisions:** DEC-46, DEC-48 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J4
**Description:** Leak sweep, hooks, ratchets, then a whole-tree and range run.

**Acceptance criteria:**
- [x] A `.skip` commit is refused; output saved here
- [x] `all` and `range` exit 0; `--no-verify` ban and repair steps in CLAUDE.md

**Verification:** `npm run guard`; `floor-guard all`
**Dependencies:** P0a-04.4
**Files likely touched:** leak-sweep.test.ts, .githooks/, ratchets.json, package.json, CLAUDE.md
**Size:** M · **Session:** S2
**Status:** done 2026-12-18 · **Commit:** b48aa70, ea83165, 5889379, bb15d87, 59ea489, eaaa1c3, 95b51b4

#### Checkpoint P0a-E (after 04.4, 04.5)
- [x] Tests and typecheck that exist are green; `npm run guard` green; local commit made

#### S2 evidence and review (2026-12-18)

Refused commit (P0a-04.5), a test file with a skip (the guard's own header line `floor-guard pre-commit: C01=1 … C16=1` printed before it):

```
C01 tests/tmp-refusal.test.ts:2 test skip
commit exit 1
```

- `floor-guard all` exit 0; `floor-guard range 8448e37..HEAD` exit 0 (the commits made before the hooks, and after).
- One context-blind review of the guard: 1 Critical, 7 Major, 8 Minor. All fixed with a failing test first (guard tests 18 to 31): UTF-16 secrets; amends, merges and commented messages (`post-commit`, `pre-merge-commit`); lint and tests run on the staged copy; test counts compared from the runners at task end; `CREATE TABLE candles` allowed; the C11, C14 and C16 gaps; inapplicable scopes and empty ranges exit 2; expired exceptions. The fixes were not re-reviewed.
- Limit that remains: `post-commit` cannot block, it reports; `range` at task end is the backstop (DEC-46).

### P0a-05.1: Build the spike harness with SQLite and safeStorage

**Work item:** P0a-05 · **Decisions:** DEC-49, DEC-24 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J5
**Description:** The two riskiest platform facts, unpackaged first.

**Acceptance criteria:**
- [x] Pass or fail per check in docs/ref/platform.md
- [x] Fail closed: any SQLite fail selects better-sqlite3; a dummy string only

Evidence: `docs/ref/platform.md`. `node:sqlite` and async `safeStorage` pass unpackaged and packaged; `better-sqlite3` is not needed.

**Verification:** run the harness
**Dependencies:** P0a-02.4, P0a-04.5
**Files likely touched:** scripts/verify/harness/, docs/ref/platform.md
**Size:** M · **Session:** S3
**Status:** done 2026-12-18 · **Commit:** fb944ea, 4c78145, ca6c501

### P0a-05.2: Prove the WebSocket stream

**Work item:** P0a-05 · **Decisions:** DEC-24 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J5
**Description:** The main-process client holds a public stream for 90 seconds.

**Acceptance criteria:**
- [x] Result recorded
- [x] Fail closed: a drop before 90 seconds is a fail

Evidence: `docs/ref/platform.md`. 90 seconds, at least one closed candle, unpackaged and packaged.

**Verification:** run the harness
**Dependencies:** P0a-05.1
**Files likely touched:** harness, platform.md
**Size:** S · **Session:** S3
**Status:** done 2026-12-18 · **Commit:** fb944ea, 4c78145, ca6c501

### P0a-06.1: Prove charts and read the indicator library

**Work item:** P0a-06 · **Decisions:** DEC-12 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J5
**Description:** lightweight-charts panes under the CSP; trading-signals seeding.

**Acceptance criteria:**
- [x] L1, L5 and the chart row updated
- [x] Fail closed: a CSP violation is a fail

Evidence: `docs/ref/platform.md`, `market-data-and-libs.md` L1 and L5. The chart check FAILS under the app policy (the logo's style is blocked); recorded. DEC-54 (accepted) is applied in P1 with the chart.

**Verification:** run the harness
**Dependencies:** P0a-05.1
**Files likely touched:** harness, platform.md, market-data-and-libs.md
**Size:** S · **Session:** S3
**Status:** done 2026-12-18 · **Commit:** fb944ea, 4c78145, ca6c501

#### Checkpoint P0a-F (after 05.1–06.1)
- [x] Tests and typecheck that exist are green; `npm run guard` green; local commit made

### P0a-07.1: Configure packaging and fuses

**Work item:** P0a-07 · **Decisions:** DEC-35, DEC-49 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J6
**Description:** A packaged app with fuses, and the harness packaged too.

**Acceptance criteria:**
- [x] `npm run package` exits 0; packaged SQLite result recorded
- [x] Fail closed: a test pins the fuse list; needing admin rights stops to ask

`npm run package` exit 0 without administrator rights. Install-script review: `electron-winstaller@5.4.0` declares one (another installer format); it was not run. DEC-53 (accepted 2026-12-18) applied: six switches, the archive-replacement attack now fails. The WebSocket, SQLite and key-store checks pass packaged.

**Verification:** `npm run package`; `npm test`
**Dependencies:** P0a-05.2, P0a-06.1
**Files likely touched:** electron-builder.yml, harness config, tests
**Size:** M · **Session:** S3
**Status:** done 2026-12-18 · **Commit:** fb944ea, 4c78145, ca6c501, 6c7fefb, ee1f621, a1f751b

### P0a-07.2: Run the installer check (owner)

**Work item:** P0a-07 · **Decisions:** DEC-50 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J6
**Description:** The owner installs and uninstalls; data survives.

**Acceptance criteria:**
- [x] Fuse readback, second launch and marker recorded
- [x] Fail closed: an existing data folder refuses

Run by the owner in their own PowerShell on 2026-12-18 (build after DEC-53): every step passed (`scripts/verify/out/installer.json`, recorded in `docs/ref/platform.md` PL26 to PL31). The polite close needed force (a limit of the script's `taskkill` call; closing the window ends the unpackaged app with exit 0). Nothing was left on the PC.

**Verification:** owner runs `node scripts/verify/installer.mjs`
**Dependencies:** P0a-07.1
**Files likely touched:** installer.mjs, platform.md
**Size:** S · **Session:** S3
**Status:** done 2026-12-18 · **Commit:** fb944ea, 4c78145, ca6c501, 6c7fefb, a1f751b, 408bf98

### P0a-08.1: Prove the two market hosts

**Work item:** P0a-08 · **Decisions:** DEC-24 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J7
**Description:** Two closed klines from each public host.

**Acceptance criteria:**
- [x] D4, D6, D10 updated
- [x] Fail closed: a non-200 is recorded as a fail

Evidence: `docs/ref/market-data-and-libs.md` D4, D6, D10: both hosts answered 200 with closed rows.

**Verification:** run the script
**Dependencies:** P0a-01.1
**Files likely touched:** scripts/verify/, market-data-and-libs.md
**Size:** XS · **Session:** S3
**Status:** done 2026-12-18 · **Commit:** fb944ea, ca6c501

#### Checkpoint P0a-G (after 07.1–08.1)
- [x] Tests and typecheck that exist are green; `npm run guard` green; local commit made

#### S3 review (2026-12-18)

One context-blind review of the spikes and the installer script: 4 Major, 7 Minor and 1 Nit. No path was found where the script deletes something it did not create. Fixed: fuses are read from the installed exe; an "n" at the Explorer question fails the run; failure cleans up after itself and lists what is left; every tamper result has a control build where the attack succeeds; a dead price stream and a page without the policy now fail; fuses must read exactly on or off. The fixes were not re-reviewed.

### P0a-09.1: Write and review the API spike script

**Work item:** P0a-09 · **Decisions:** DEC-45, DEC-51 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J8
**Description:** A script proven against a loopback mock, reviewed before any key.

**Acceptance criteria:**
- [x] Prices checked; mock run passes; code-reviewer has no Critical
- [x] Fail closed: non-TTY or a set variable stops it

Evidence: `scripts/verify/claude-api.mjs` with `claude-api-lib.mts`; the tests in `tests/verify/` check its guards (18) and the uninstall-entry reader (4), and 12 run the whole script against a fake server on this machine (free). Prices re-read from the official page on 2026-12-18: Opus 5.5 $4/$20, Sonnet 5.5 $2/$10, Haiku 5.5 $0.10/$0.50 per million tokens (A5 matches). One context-blind review (T4): no key leak path and no billed call without GO found; 3 Major (a cut-off run left its call uncounted; the per-call cap check was untested; the results could not prove A7/A10/A17), 6 Minor and 5 Nit, all fixed with tests; the fixes were not re-reviewed. Per model: call 1 raw `beta.messages.create` (keeps stop reason and usage), call 2 `beta.messages.parse` with fallbacks (cache read, A9 together with parse), call 3 stable `messages.parse` (A7, A17), the fourth slot only for retrying a rejected setting. Findings from the SDK 1.22.0 sources for P5: it sends the key as `Authorization: Bearer`; `parse()` throws on a cut-off reply instead of returning null; the SDK can also read credentials from profiles and config files unless `apiKey` is given (it is, DEC-45); `fallbacks` exists only on the beta call; Haiku 5.5 has no server-side fallback; Opus 5.5 cannot have thinking turned off. Not in the task card's list: `package.json` and `package-lock.json` (the SDK was added as a development package, approved in the plan's §1).

**Verification:** mock mode run
**Dependencies:** P0a-04.5
**Files likely touched:** scripts/verify/claude-api.mjs and test
**Size:** M · **Session:** S4
**Status:** done 2026-12-18 · **Commit:** 0a7a70c, 49b1bd7, 5c1188d, ec1abc7

### P0a-09.2: Run the billed spike (owner, after a go)

**Work item:** P0a-09 · **Decisions:** DEC-45, DEC-51 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J8
**Description:** Real replies from each priced family.

**Acceptance criteria:**
- [x] docs/ref rows updated (`claude-api.md` A3, A5 to A11, A13 to A15, A17, A18 and new A19 to A27, AM-29); Console total compared: the Console showed $0.04 spent (4% of the organisation limit) against $0.0403 counted; the next-day compare is owner-pending (reminder in `planning/status.md`)
- [x] Fail closed: the script stops at $0.50 across runs (ledger and lock, tested); the owner deleted the key on 2026-12-18

**Verification:** owner runs it; `floor-guard all`
**Dependencies:** P0a-09.1
**Files likely touched:** docs/ref/claude-api.md
**Size:** S · **Session:** S4
**Status:** done 2026-12-18 · **Commit:** 40f7e7a

Run by the owner in their own PowerShell on 2026-12-18T14:12Z: models.list 14 models (ours 3 of 3), made-up key refused with 401, 9 of 9 calls ok, caching 2435 written then read, total $0.0403 counted (planned worst case $0.235, cap $0.50). Results file `scripts/verify/out/claude-api.json` holds no key.

#### Checkpoint P0a-H (after 09.1, 09.2)
- [ ] Tests and typecheck that exist are green; `npm run guard` green; local commit made

### P0a-10.1: Reconcile the mock site with the decisions

**Work item:** P0a-10 · **Decisions:** DEC-25, DEC-33, DEC-36, DEC-37, DEC-38 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J9
**Description:** A list of every screen change, then the screens.

**Acceptance criteria:**
- [x] A CHANGES.md row per DEC
- [x] Fail closed: no invented grade; live trades show tags only

Done by a builder agent, then checked by the coordinator: 54 rows in `design/mock-site/CHANGES.md` (DEC-01 to DEC-54, all 20 rows that change a screen name a picture); no "Trading Coach" under `design/`; no `gradeOf`; five sample trades reproduce the grading model's worked examples exactly (viewed: example 4 gives 86.25 → 86 → capped 69 D); a trade placed in the mock shows its tags and "Sample: real grading arrives in Phase 3", never a grade (viewed). Points the builder could not settle, for later phases (not decided here): (1) the plan says a position left open at session end is closed and left out of exit grading, DEC-37 says leaving early counts as a manual "other" exit: the mock shows neither (P2/P3 functional design); (2) grading parameter 2.2's score of 60 (self-reported signals only, none checkable unlocked) can never occur because candle direction is a checkable starter signal from day one (P3 spec: a gap to decide); (3) the mock uses 30 there; (4) the builder logged unverified choices as assumptions A2 to A7 (lesson split per level, which level unlocks which signal, tag-to-rule-card mapping, cost estimates).

**Verification:** open the page
**Dependencies:** P0a-02.1
**Files likely touched:** design/mock-site/index.html, CHANGES.md
**Size:** M · **Session:** S5
**Status:** done 2026-12-18 · **Commit:** 619cbb7, cefed40

### P0a-10.2: Screenshot and republish

**Work item:** P0a-10 · **Decisions:** DEC-41 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J9
**Description:** Evidence, the published page and the renamed prototype.

**Acceptance criteria:**
- [ ] A screenshot per change; published copy matches
- [ ] No "Trading Coach" under design/ or in either title

31 pictures in `design/mock-site/screens/` made by `scripts/tools/mock-screens.mjs` (exit 0). Before replacing the live page it was compared with the committed version: same version id as when first seen, 757 lines both, key strings equal (a careful read, not a byte diff; the tools cannot do one). The private mock page was then updated in place at the same link (version `1797571480-8362`, title "Wickwise mock app"). The prototype canvas was renamed with three one-phrase edits plus its title (version `1797571550-c508`). Afterwards the published page was read back to disk and compared with the local file: byte-identical (sha256 `b0375805af433cb81a861d92f3cd8581b664c59a2cb415ae0bd4da059203f122`). Updated again for R53/DEC-57 (several open sessions, pause and resume, an Open trades tracker; 42 pictures now): the published copy was read back and matches the local file exactly (sha256 `83d47b2b549eee84267a701f66728b4e28534b7bb6430e77966ef5a1eb8668d8`, version `1797585762-7f99`). The builder logged its guesses where DEC-57 is silent as assumptions A8 to A12 (live does not count toward the 5 and cannot be ended; at 5 only replay, chosen-period and drill starts are blocked; moving between pages is not leaving; what counts as a finished assessment; running result leaves out exit slippage). Still open: the owner looks at the page.

**Verification:** `mock-screens.mjs`; search
**Dependencies:** P0a-10.1
**Files likely touched:** scripts/tools/mock-screens.mjs, design/
**Size:** M · **Session:** S5
**Status:** done 2026-12-18 (the owner looked at the mock site after the R53 update: "No concerns") · **Commit:** 98d9824

### P0a-11.1: Name the pattern files

**Work item:** P0a-11 · **Decisions:** DEC-44 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J10
**Description:** CLAUDE.md points at one file per kind that exists.

**Acceptance criteria:**
- [x] Three existing paths listed
- [x] Fail closed: a path that does not exist fails review

Three existing paths named in `CLAUDE.md` "Pattern files": `app:getVersion` across the contract, handlers, wrapper and sweep case; `src/renderer/src/App.tsx`; `tests/main/ipc.test.ts`.

**Verification:** read CLAUDE.md
**Dependencies:** P0a-03.1
**Files likely touched:** CLAUDE.md
**Size:** XS · **Session:** S5
**Status:** done 2026-12-18 · **Commit:** 619cbb7

#### Checkpoint P0a-I (after 10.1–11.1)
- [ ] Tests and typecheck that exist are green; `npm run guard` green; local commit made

#### Phase review (2026-12-18): two context-blind reviewers over the whole of P0a

Spec axis: 1 Major, 5 Minor, 5 Nit. Standards axis: 1 Major, 9 Minor, several Nit.

- Fixed with a test each: the guard let `data:` and fixed nonces into `script-src` (C11 now allows `data:` only in `img-src` and `font-src` and no nonce); the preload may expose only one object, `wickwise` (C16); a window may have no setting beyond the six listed, and no command-line switch may be set (C11); `.gitignore` may not drop the data, key and spike-output rules (C04); a download the page starts is cancelled (unit and end-to-end test); `.tsx` tests run and are type-checked; shared code may not import main, preload, renderer, Electron or Node (lint, with a test); tests never inherit `ANTHROPIC_*` variables (setup file and a test); the folder-boundary check of the `app://` handler is now its own function, with a test that fails when the check is broken (a first version of that test passed even with the check removed, found by mutation); the installer check reads the fuse list from `electron-builder.yml` instead of a second copy; `.npmrc` sets `ignore-scripts`; stale text in `CONSTRAINTS.md`, `CLAUDE.md`, `platform.md`, `status.md` and this file corrected; the published mock page was compared with the local file (byte-identical); commit ids are recorded on every done task.
- Recorded as proposed decisions for the owner at the exit sign-off: DEC-55 (the paid spike's call shape, one more client option), DEC-56 (how the security behaviour is tested, the second-instance restore).
- Accepted as residuals (by design or later): test-count floors are compared only by `floor-guard all` at task end, not at each commit (DEC-47, CONSTRAINTS C09); the spike script keeps its own price table until `src/main/coach/prices.ts` exists in P5 (then one list, C03); every IPC channel is registered by hand in `index.ts` and a missing one fails closed (nothing is reachable); the ledger of the paid test sits in the ignored folder `scripts/verify/out/`, so `git clean -X` would reset the $0.50 limit: do not run it before the test.
- The installer check on this PC ran on the build made after DEC-53; the app code changed slightly since (download denial, boundary function). The fuse list and the packaging are unchanged, so it was not repeated; a rebuild and rerun at the end is optional.
- The fixes after the review were not reviewed again.

### P0a-12.1: Close the phase

**Work item:** P0a-12 · **Decisions:** DEC-46 · **Spec:** specs/P0a-scaffold-spec.md §2.3 journey J10
**Description:** Reviews, blind audit, evidence per exit row.

**Acceptance criteria:**
- [x] Two context-blind reviews (spec and standards axes) of everything changed since the phase review have no open Critical or Major finding. The separate blind-audit skill was not run; the two phase reviews and these two final reviews are what stands in for it
- [x] All 11 exit rows have real output below

**Verification:** `floor-guard all`, `range`
**Dependencies:** all tasks
**Files likely touched:** planning/tasks/P0a-tasks.md, planning/retro.md
**Size:** M · **Session:** S5
**Status:** done 2026-12-18 · **Commit:** see the P0a-12 commits in `git log`

## Close-out evidence

Filled by P0a-12.1, one entry per exit row of the plan's §5. All commands were run on 2026-12-18 after the commit that removed the attribution line.

| # | Exit row | Result | Output |
|---|---|---|---|
| 1 | Builds and runs securely | PASS | `npm run build` exit 0; `npm run test:e2e` 11 passed (window settings, CSP, navigation, permissions, downloads, app:// folder escapes, second launch reaches the first window's handler); the packaged build is checked by the spike harness `window` check (PL32) and the owner's installer run (all PASS, 2026-12-18T04:07:57Z) |
| 2 | Types, lint and tests clean | PASS | typecheck exit 0; lint exit 0; `npm test` 15 files, 75 passed, plus the 35 guard tests; zero skip, only or todo markers in tests, src and scripts/check |
| 3 | Every active constraint fires and passes | PASS | rules C01 to C14 and C16 (15 of 15) each have a firing and a passing guard test; the guard's 35 tests pass inside `npm test` |
| 4 | The hook refuses a violation | PASS | the refused skip commit is saved under P0a-04.5 above |
| 5 | Spikes answered | PASS, 9 of 9 | SQLite, safeStorage and version, fuses and lock, WebSocket, installer, charts (a FAIL under the app policy, closed by DEC-54), indicator oracle (L5), market hosts, and the Claude API (paid run 2026-12-18: 9 of 9 calls ok, $0.0403 counted, Console showed $0.04). Recorded in `docs/ref/platform.md` PL1 to PL33, `market-data-and-libs.md` and `claude-api.md` A19 to A27. Every fail has a DEC (52, 53, 54). The Console re-check on 2026-12-19 is owner-pending and leaves A3, A5, A14 and A27 at [S] |
| 6 | Installer works and keeps data | PASS | owner-run `installer.mjs`: install, six fuses on the installed exe, launch, second launch exits 0, uninstall, data survives, marker seen, cleanup left nothing (PL28). The installer was rebuilt from the final code (`Wickwise Setup 0.0.1.exe`, sha256 `d06b02c2c4abba268b9a2d468154c33ffbfcdbdc35d5c82ab93fabfdd846027a`); the fuse values read back from `dist/win-unpacked/Wickwise.exe` are off, off, off, on, on, off for RunAsNode, NODE_OPTIONS, inspect arguments, ASAR integrity, only-load-from-asar and file-protocol privileges, as in the first run. The rebuilt installer itself was not installed again |
| 7 | Mock site matches the decisions | PASS | `CHANGES.md` has a row for every DEC (57); 42 pictures; the published copy read back equals the local file (sha256 `83d47b2b549eee84267a701f66728b4e28534b7bb6430e77966ef5a1eb8668d8`, version `1797585762-7f99`); the owner looked after the R53 update: "No concerns" |
| 8 | No secret or user data tracked | PASS | `floor-guard all` exit 0 (C04, C05); no `sk-ant` in `scripts/verify/out/claude-api.json` or `spend.json`; `git status` clean |
| 9 | Signed master plan untouched | PASS | on 2026-12-18 `sha256sum planning/plan.html` was `28d3f761fa3ba040a9ce5090096bb2ecb01900f0b15b4f0930392906b88bdd45`, equal to the first signoff row. Afterwards the owner asked for the plan to be redacted for the public repository (DEC-59, AM-31) and signed it off again on 2026-12-19: the hash is now `134d18b34fee2009e2960207a04cc9cdbcc6d8bff14dfcbccdae577b668011b8`, equal to the new signoff row |
| 10 | Commands and patterns written down | PASS | all 10 commands and the 3 pattern paths are in `CLAUDE.md`; `lessons:check` exit 0; `deps:check` exits 2 as intended until P0b |
| 11 | Process files read HTML plans | PASS | search for `plans/Pn-<slug>.md` in `CLAUDE.md`, `AGENTS.md` and `.claude`: no hits |

`floor-guard all` exit 0 and `floor-guard range 8448e37..HEAD` exit 0. Ratchets: tests 110, e2eTests 11 (DEC-47).

Final reviews (two context-blind reviewers on everything changed since the phase review, `cc18aa2~1..HEAD`): spec axis: no Critical or Major; two Minors (a comment and a note said more than the tests prove) and a Nit (the harness header did not list the new check). Standards axis: one Critical (the second-launch test still passed with the focus call removed), found by the reviewer's own mutation. All fixed in commit 0124e4b: the test now minimises the real window and requires it restored, and a mutation that minimises instead of restoring turns it red; the harness header names the `window` check; the wording in `docs/ref/platform.md` PL32 and PL33 was corrected (AM row). The fixes themselves were checked by the mutation and the full test run, not by a third review.
