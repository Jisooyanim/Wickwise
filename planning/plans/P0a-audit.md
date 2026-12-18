# P0a audit

## Round 1 Audit (2026-12-17)

# Blind Audit: P0a Scaffold, quality floor, spikes, mock-site update (round 1)

**Scope read:** CLAUDE.md; docs/requirements.md; planning/decisions.md; planning/plan.html (Context, How we build it, Tech stack, Prototype and mock site, Project layout, Build phases, Verification); planning/signoff.md, status.md, handoff.md; CONSTRAINTS.md; docs/ref/claude-api.md, market-data-and-libs.md; planning/plans/_TEMPLATE.md, P0a-scaffold.html, P0a-questionnaire.md; .claude/skills/constraint-driven-development, spec-driven-development, security-and-hardening, source-driven-development, spec-designer/LESSONS.md, plus the gate lines of plan-to-tasks, planning-and-task-breakdown and functional-design; AGENTS.md; design/mock-site/index.html (grep). No deliverables exist yet.

## A. Architecture

**[Major A1] In-app spikes have no harness, and the obvious shortcut breaks the phase rule.** P0a-05 requires node:sqlite "and the same in the packaged app". P0a-06 requires charts "under the app's CSP". The plan also says "Spike code proves a fact and is never imported by the app" (header), and K5 says "A guard fixture and lint rule forbid `src/` importing `scripts/`". P0a-07 then turns RunAsNode off. The sequence: the packaged Wickwise.exe cannot run a script (the fuse is off), and the app may not import spike code. The packaged check in Q7 ("both in development and packaged") therefore has no mechanism. A builder will either put a spike flag in `src/main`, which breaks the rule, or skip the packaged half, so the driver decision rests on half its evidence. **Fix:** name a harness, for example `scripts/verify/harness/`: its own electron-vite entry and electron-builder config, importing the app's CSP and window factory from `src/` (the allowed direction), packaged with the same fuses. Add it to §5.

**[Minor A2] The deliverable map (§5) leaves out files that P0a writes.** It omits `CONSTRAINTS.md` (P0a-04 edits C05), `design/prototype/FINDINGS.md` (P0a-10), the vitest and Playwright configs, the lessons schema, the skill and template AM edits, and `planning/plans/P0a-audit.md`. That breaks one-writer-per-file. The new `docs/ref/platform.md` is also missing from the docs/ref list in CLAUDE.md "Where things are".

**[Minor A3] The lessons:check schema has no home.** P0a-03 says "validates each file in `resources/lessons/` against the zod frontmatter schema", but that schema is a Phase 4 deliverable ("Frontmatter schema with `source`…"). Name a minimal P0a schema (C12's non-empty `source`) and its path, which P4 then extends.

## B. Decision and requirement compliance

**[Minor B1] DEC-41 and the master plan disagree about the prototype, and the plan does not raise it.** DEC-41 (Accepted) says "The prototype and mock site still say 'Trading Coach'; the P0a mock-site update renames them". plan.html says "The canvas is left as it is". P0a-10 follows the plan and only checks the mock file. Raise this, or rename the prototype titles too.

**[Minor B2] The assumptions block is missing.** spec-driven-development Gate 1 says "Surface assumptions first … in the plan's §1". P0a §1 has no assumptions block, yet the plan rests on [S] claims (Claude-app folder redirection, the inspect fuse blocking Playwright, the artifact wrapper, async safeStorage, SDK option names). R44 requires them logged.

## C. Recommendation challenges

**[Major C1] Q1/DEC-42: the consequences are incomplete and unscheduled, so the first step after sign-off fails.** Q1 lists only "`_TEMPLATE.md`, `CLAUDE.md`". But plan-to-tasks Step 1 checks "`sha256sum planning/plans/Pn-<slug>.md`". functional-design (lines 15 and 58), spec-driven-development (line 49), status.md "Staleness" and specs/_TEMPLATE.md all name `.md` too. The sequence: the owner types "sign off P0a", the row hashes `P0a-scaffold.html`, then /plan-to-tasks hashes a missing `P0a-scaffold.md` and sets the phase back to `review`, or an agent improvises (L-18). Section numbering has drifted as well: planning-and-task-breakdown reads "§2 sessions, §3 work items, §5 exit checklist", but in P0a §2 is Dependencies, §5 is the Deliverable map and §6 is the Exit checklist. **Fix:** list every file in the consequences, schedule the AM edits for right after sign-off and before /plan-to-tasks, and fold §2 into §1 so the numbering matches the template.

**[Major C2] Q6/DEC-44: overturning the recommendation makes vacuous passes the design, and its reasoning is backwards.** Q6 argues "A separate proof of absence … can itself fail open when a subject is renamed … A real scan of nothing already passes." In fact a fixed-path real scan is the thing that fails open when the subject moves:
- C06 reads builders only from "the exports of `src/main/coach/context.ts`".
- C11 is an "AST scan of `src/main/`", but P0a-02 never says the CSP is set in `src/main`. electron-vite's default puts it in a `<meta>` in `src/renderer/index.html`.
- C12 scans `resources/lessons/`, which git does not track while it is empty.

The count is "printed" but nothing asserts it, and C09 ratchets only tests, sweep channels and boundary cases. Attack sequences are in G2 and G3. **Fix:**
- Ratchet each rule's examined count in `ratchets.json` once it is above zero.
- Add sentinels: any `Content-Security-Policy` in `src/` that C11 did not parse is a violation; so is a non-literal `webPreferences`; so is a context-building export under `src/main/coach/` outside `context.ts`; so is a lesson-shaped `.md` outside `resources/lessons/`.
- Name adversarial fixtures (spread, alias import, re-export, dynamic `import()`, `require`).

This tightens CONSTRAINTS.md, which the plan's §1 puts under "Ask first".

**[Major C3] Q4 + C10: the guard cannot be committed with its own test.** C10 says "never edited in the same commit as code they check". Q4 rejects excluding `scripts/check/` ("would be an unguarded folder"), and DEC-43 hex-scans `scripts/`. So `floor-guard.test.mjs` is code the guard checks. The constraint skill, however, says "Fix the guard in its own commit with its own test (C10)". The sequence: at P0a-12 close-out a guard bug is fixed in `floor-guard.mjs` plus its test, and `floor-guard self` refuses the commit. Either the test is split from the fix, or someone uses `--no-verify` (E1). P0a-04 also lists `leak-sweep.test.ts`, `ratchets.json`, the guard and the hooks together, with no commit sequence. **Decide:** C10's checked-code path list (for example, `src/`, `tests/`, `resources/` and root config, but not `scripts/check/`), and write out the P0a-04 commit order.

**[Minor] Q2:** "newest stable" Electron is the release least likely to work with Playwright's experimental `_electron`, better-sqlite3 prebuilds and electron-vite. K2 covers only "electron-vite and Vite". Add Playwright and better-sqlite3 prebuild availability to the pin rule. Prefer the newest major with the async API that all three support.

**Held:** Q3 (ESLint), Q5 (C05 shapes; no existing `sk-ant-` text reaches 20 characters, checked), Q7 (in principle; see A1), Q10, Q11 and Q12 (see K1).

## D. Buildability

**[Minor D1] The vitest setup fails as written.** Vitest's default include matches `tests/e2e/security.spec.ts` (Playwright) and `scripts/check/floor-guard.test.mjs` (node:test). Both break `npm test`. At P0a-03 no vitest test exists (leak-sweep arrives in P0a-04), so vitest exits 1 unless `passWithNoTests` is set, which is a vacuous C01. No hook or `npm test` runs the guard's own test, so a guard regression is never caught. The C09 "test count" also does not say which runner it counts. **Fix:** set an explicit include and exclude, add a contract unit test in P0a-02, chain `node --test scripts/check/` into `npm test`, and define the count.

**[Minor D2] Some security cases in P0a-02's Done-when cannot be met as written, and some are missing.**
- "a malformed `app:getVersion` request is rejected": the page only has a typed method with no arguments, so a malformed payload never reaches the handler. Unit-test the handler wrapper with a forged event, a bad payload and a foreign `senderFrame` URL.
- "focuses the first": Windows' foreground lock makes OS focus flaky. Assert that the `second-instance` handler ran and called `restore()` and `focus()`.
- The work items build sender-frame checks, "every permission denied" and "DevTools off when packaged", but none of them has a test. The last one is never exercised, because e2e runs unpackaged.

**[Minor D3] The WebSocket spike cannot observe what it promises.** P0a-05 says "receive one update and one server ping/pong interval", but the WHATWG WebSocket API exposes no ping frames. State the test instead: connected for more than 70 s (D8's 1-minute pong deadline). Also name the host (`stream.binance.com` or `data-stream.binance.vision`, D6).

## E. Operability

**[Major E1] The floor can be bypassed silently, and a broken guard has no recovery path.** The guard is "Diff-scoped against `HEAD`" (constraint skill), and C05 says "in the diff". Problems:
- P0a-01 to 03 are committed before the hooks exist, and nothing re-examines those commits.
- Exit #8 "No secret and no user data is tracked | zero hits | `npm run guard` (C04, C05)" runs on a clean tree, where C05 examines nothing.
- P0a-09's "no key or key fragment in any file (`npm run guard` exits 0)" also cannot see committed files or fragments under 20 characters.
- A guard bug that exits 2 blocks the very commit that fixes it, and the plan gives no recovery path.

**Fix:**
- Add `floor-guard all` (the whole tracked tree plus untracked files) and `floor-guard range <base>..HEAD`, run at task end and at close-out.
- Run `all` once just after the hooks go on, and use it as the evidence for exit #8.
- Ban `--no-verify` in CLAUDE.md, with a logged recovery procedure (the coordinator unsets `core.hooksPath` and records it in the task card).

The attack sequence is in G1.

## F. Measurability

**[Minor F1] The spike's cost ceiling and A5 rest on unverified prices.** "the script stops above $0.50 in total" is computed from A5, which is "[S] (cached price table)". Usage returns tokens, not dollars, so "cost" in P0a-09's Done-when can only be A5 × tokens (circular) or Console figures (which lag). **Fix:**
- Verify A5 from the pricing page before the go, and reconcile it with the Console the next day.
- Suggest a Console workspace spend limit as a hard backstop (A16).
- Set an explicit SDK timeout.
- Add A11 ("timeout is in milliseconds", which DEC-39's 180 s depends on) and A13 (mock `baseURL`, which C13 depends on) to the Done-when, plus a row for DEC-45's "[S]" option names. The source-driven skill lists "A10–A11" as Phase 0 facts.

**[Minor F2] Exit criteria measure presence, not correctness.**
- Exit #7 "every DEC has a row" counts rows; it does not check that the screens match the DECs.
- "the owner has been shown the page" (P0a-10), the three pattern files (P0a-11) and the command list in CLAUDE.md (P0a-03) are in no exit row.
- C06's "sweep list" format is undefined. A test named after a channel satisfies C06 whatever it asserts.

## G. Safety and integrity (attack sequences, most severe first)

**G1. Floor bypass (E1, Major).**
1. A builder's change trips C01.
2. They run `git commit --no-verify`.
3. At task end, `npm run guard` diffs against HEAD and finds nothing to examine.
4. Exit 0, and exits #2 and #8 are recorded green.

**G2. Future replay leak through a vacuous C06 (C2, Major).**
1. P5 adds `coach/interviewContext.ts`, whose builder reads candles past the cursor.
2. C06 reads only the exports of `context.ts`, which is absent, and reports "0 builders".
3. Exit 0, so no sweep case is ever required.
4. The coach sees the future (DEC-07).

**G3. The CSP is loosened unseen (C2, Major).**
1. The CSP lives in the `<meta>` tag of `index.html`.
2. A later edit adds `https:` to `connect-src`.
3. C11 scans only `src/main` and passes.
4. The single e2e `fetch` case catches it only if the host it targets matches.

**G4. The key leaves through the billed spike (Minor G-a).** P0a-09 claims "so nothing set on the PC can redirect or log the key". That is false:
1. The owner runs the script in a shell with `NODE_OPTIONS=--require …` (VS Code's auto-attach sets this), or with `HTTPS_PROXY`, `NODE_USE_ENV_PROXY` and `NODE_EXTRA_CA_CERTS` set.
2. The preloaded code, or a TLS-intercepting proxy, sees the key.

Nor does the plan define how results get from the owner's terminal into docs/ref. If the agent reads an output file that contains the key, that breaks R43. **Fix:**
- The script refuses to run while any `NODE_*`, proxy or `ANTHROPIC_*` variable is set.
- It asserts that no output contains the key or any 8-character substring of it.
- It writes a named results file, using a fixed fake key for the "wrong key" test, never one derived from the real key.
- Use a dedicated spike key and revoke it afterwards.

**Mis-grade:** P0a has no grader (see J1). **Optimistic fill:** none in P0a. **Foreign origin, LAN or token:** retired with DEC-13; the sender-frame check is untested (D2).

## H. Consistency

**[Minor H1] The constraint skill is stale against CONSTRAINTS.md.** The skill says "rows C01–C13", "Node, ESM, no dependencies", and lists the subcommand `bind` with no `electron` or `ipc`. CONSTRAINTS.md has C01–C16, `floor-guard electron` and `floor-guard ipc`. Q4 names an AM, but no work item applies it.

**[Minor H2] K5's mitigation does not exist.** K5 says "A guard fixture … forbid `src/` importing `scripts/`", but no active C-row covers it (C15 is off, and C08 is teacher/engine to coach only). Only the lint rule is real.

**[Minor H3] C13 and DEC-45 will collide in P5.** C13 scans test files "for real hosts". A P5 test asserting DEC-45's `baseURL: 'https://api.anthropic.com'` will trip it. Assert against the imported constant instead.

**[Minor H4] P0a-01 contradicts itself.** It says "First commit: the existing planning files only", but its Done-when says "`git status --short` is empty after the commit". CLAUDE.md, docs/, design/, .claude/, .gitignore and .gitattributes would stay untracked. Write "every existing file plus the two attribute files".

## I. Completeness

All Phase 0 items in plan.html map to P0a, with pattern files deferred by DEC-44: git init, the electron-vite app, .gitignore, the nine scripts, floor-guard with hooks and a refused violation, the eight spikes plus the market host, and the mock-site update. The gaps are C1's skill edits, A2's map rows and F1's [S] rows.

## J. Pedagogy

**[Minor J1] The mock site's made-up grades could teach the owner the wrong thing.** The mock still grades with `gradeOf = (tags) => 100 - …` (the retired points model), and the owner is shown the updated page in S5. Require its sample trades to use grading-model.md's worked examples, so the screen never shows a grade the real model would not give (the PF-1 class of error).

## K. Scope and effort

**[Minor K1] The installer check is manual, which conflicts with plan.html and rests on an unverified fact.** plan.html says spikes are "each a `scripts/verify/` script". P0a-07 is a set of manual Terminal-panel steps. The redirection claim ("visible only to that app") is [S], there is no step to detect it, and the plan does not say how an agent drives "the session's Terminal panel". Script it (P8 repeats the installer smoke test), and add a probe file the owner checks in Explorer.

**[Nit]** S3 is labelled "(local spikes)", but it includes Binance network spikes.

**[Nit]** The plan describes disk state ("done", "Visual Studio Build Tools 2019 is installed", "This PC's git has `core.autocrlf=true`"), which _TEMPLATE.md forbids.

## Verified (what held)

- `sha256sum planning/plan.html` = `28d3f761…bdd45`, matching the signoff row.
- `core.autocrlf=true` is set system-wide (`C:/Program Files/Git/etc/gitconfig`). `* -text`, plus P0a-01's blob-hash check, preserves the signed bytes.
- The questionnaire's facts are correct: hex in signoff.md:9, curriculum-sources.md:54 and 11 prototype files. No `sk-ant-` text reaches 20 key characters, so DEC-43 will not fire on existing files.
- The cost arithmetic holds at A5 prices: about $0.29 worst case.
- DEC-45 closes the paths through `ANTHROPIC_BASE_URL`, the auth token and the `ant` profile. The hidden prompt keeps the key out of chat and off disk.
- `deps:check` is kept out of pre-commit. node:sqlite is required to work "without any runtime flag", which correctly anticipates the NODE_OPTIONS fuse.
- The DEC-35 hardening items appear in P0a-02 and P0a-07.
- R40 and R41 are respected: no code, install or push before sign-off.

## Owner questions (one sentence each, Critical/Major only)

1. Do you approve adding a whole-tree mode and a commit-range mode to floor-guard, with exit #8 proven by the whole-tree run and `--no-verify` banned under a logged recovery procedure? (E1)
2. Do you approve tightening CONSTRAINTS.md so each rule's examined count can only rise and a subject found outside its scanned path counts as a violation? (C2)
3. Should C10 let the guard and its own test share a commit, and which paths count as "code they check"? (/spec-designer can decide; C3)
4. Do you approve AM edits to five skills and templates, applied right after "sign off P0a" and before /plan-to-tasks, so that HTML plans pass the sign-off hash check? (C1)
5. Where does the spike harness for packaged and in-app checks live, and is it packaged with the real fuses? (/spec-designer can decide; A1)

> Decided: owner question 1: DEC-46 (planning/decisions.md), @spec-designer, 2026-12-17
> Decided: owner question 2: DEC-47, @spec-designer, 2026-12-17
> Decided: owner question 3: DEC-48, @spec-designer, 2026-12-17
> Decided: owner question 4: DEC-42 (extended), @spec-designer, 2026-12-17
> Decided: owner question 5: DEC-49, @spec-designer, 2026-12-17

## Verdict: BLOCKED (decision needed)
Severity counts: Critical 0 · Major 5 · Minor 18 · Nit 2

### Round 1 Resolution

| Finding | Severity | Resolution (DEC / mechanism) | Where |
|---|---|---|---|
| A1 | Major | DEC-49 harness, packaged with the real fuses | P0a-05, 06, 07; §4 |
| C1 | Major | DEC-42 lists every reader; new P0a-00 runs before /plan-to-tasks; sections renumbered to the template | P0a-00; §1–§6 |
| C2 | Major | DEC-47: ratcheted counts, one-place rules, adversarial fixtures | P0a-02, 04 |
| C3 | Major | DEC-48 scope of C10; commit order written out | P0a-04 |
| E1 | Major | DEC-46: all and range scopes, --no-verify ban, repair path | §1; P0a-04, 09, 12; exit 8 |
| A2 | Minor | Deliverable map completed; platform.md added to CLAUDE.md in P0a-00 | §4; P0a-00 |
| A3 | Minor | Minimal schema at src/shared/lessons/schema.ts | P0a-03 |
| B1 | Minor | DEC-41 outranks the master plan: prototype renamed too | P0a-10 |
| B2 | Minor | Assumptions table added | §1 |
| Q2 minor | Minor | Pin rule covers Playwright and better-sqlite3 prebuilds | P0a-02 |
| D1 | Minor | Vitest include set; contract unit test; npm test runs guard tests; count defined | P0a-02, 03, 04 |
| D2 | Minor | Handler, DevTools and second-instance unit tests; permission case | P0a-02 |
| D3 | Minor | 90-second connection on the named host | P0a-05 |
| F1 | Minor | Prices checked first, mock dry run, timeout, spend limit, rows A11 and A13 | P0a-09 |
| F2 | Minor | Exit 7 needs screens seen; exits 10, 11 added; sweep-case format in DEC-47 | §5; P0a-04, 10 |
| G4 | Minor | Environment refusal, fragment check, results file, made-up wrong key, key revoked | P0a-09 |
| H1 | Minor | Skill brought up to date | P0a-00 |
| H2 | Minor | K5 names the lint rule, which has a test | P0a-03; K5 |
| H3 | Minor | DEC-45: tests assert against the constant | DEC-45 |
| H4 | Minor | First commit is every existing file | P0a-01 |
| J1 | Minor | Grades only from worked examples; points formula removed | P0a-10 |
| K1 | Minor | Installer check scripted, with an Explorer confirmation | P0a-07 |
| S3 label | Nit | Session label corrected | §2 |
| Disk state | Nit | Disk-state sentences removed or reworded | header; K1; P0a-01 |

Re-audit required: yes

## Round 2 Audit (2026-12-17)

# Blind Audit: P0a Scaffold, quality floor, spikes, mock-site update (round 2)

**Verdict: BLOCKED (decision needed).** Round 2 finds 0 Critical, 4 Major, 17 Minor and 1 Nit. All four Majors come from round-1 fixes (DEC-47, DEC-48, DEC-49) or the scaffold itself. Each can be closed by amending the Proposed DECs or adding one DEC; none needs a requirement changed.

**Scope read:**
- CLAUDE.md; docs/requirements.md; planning/decisions.md (DEC-01..49 and the AM log).
- planning/plan.html: How we build it, Tech stack, Prototype and mock site, Project layout, Build phases, Verification.
- planning/signoff.md, status.md, handoff.md.
- planning/plans/_TEMPLATE.md, P0a-scaffold.html, P0a-questionnaire.md, P0a-audit.md; specs/_TEMPLATE.md.
- CONSTRAINTS.md; AGENTS.md.
- docs/ref/claude-api.md, market-data-and-libs.md, grading-model.md.
- Skills: constraint-driven-development, spec-driven-development, plan-to-tasks, planning-and-task-breakdown, functional-design, security-and-hardening, git-workflow-and-versioning, context-engineering, spec-designer and its LESSONS.md, retro.
- design/mock-site/index.html (grading code); design/prototype (grep).
- No deliverables exist yet.

## A. Architecture

**[Major A1] DEC-47's sentinels have no scan scope, and as written they forbid what DEC-49 and P0a-02 require.**

DEC-47 says: "It is a violation to have: a `BrowserWindow` outside `src/main/window.ts` … a Content-Security-Policy anywhere but `src/renderer/index.html` and the dev-only addition in `electron.vite.config.ts`". DEC-46's `all` scope is "every tracked and untracked, non-ignored file". That collides with:
- **The harness.** DEC-49 builds it "importing the window factory and CSP from `src/`", and P0a-06 runs "in the harness under the app's CSP". A `<meta>` CSP in HTML cannot be imported, so the harness has to restate it in its own page or a header. That is a CSP outside the two allowed places.
- **The window-factory unit test** (P0a-02), which must mock `BrowserWindow` under `tests/`.
- **The guard and the e2e test.** `floor-guard.mjs` contains both search strings, and `tests/e2e/security.spec.ts` may assert on the CSP.

The guard then refuses the phase's own files, or the builder narrows the rule on the spot (L-12).

**Fix:** amend DEC-47 so the sentinels scan only `src/` and the root config files. The harness reads the meta value from `src/renderer/index.html` at build time (`?raw`). The guard and the tests build the search strings from parts.

**[Major A2] Dev runs, e2e runs and the installed app share one user-data folder.**

P0a-02 sets the product name to Wickwise. Unpackaged Electron takes its name from `package.json`, so `npm run dev` and Playwright launched on the app folder resolve `userData` to `%APPDATA%\Wickwise`. (Launched on a file path instead, it falls back to `%APPDATA%\Electron`, which other Electron dev apps share.) DEC-49 isolates only the harness. The sequence:
1. Any P0a-02/03 e2e or dev run leaves Chromium's `Local State`, `Preferences` and caches in that folder.
2. installer.ps1 "refuses to start if a Wickwise user-data folder already holds other files". Exit #6 is then blocked unless someone deletes files from the owner's data folder, which nothing approves.
3. The scripted launch of the installed app leaves its own files behind, so a re-run also refuses.
4. From P1 on, every e2e and dev run would migrate, back up and write the owner's real `wickwise.db`. DEC-31's 6% rule ("across all accounts") would count test trades. A running installed Wickwise would hold the single-instance lock, so e2e launches would exit.

**Fix (decision):** unpackaged runs call `app.setPath('userData', …)` to a separate or test-supplied folder before the lock and `ready`. A unit test checks that packaged builds use `Wickwise` and unpackaged runs never do. installer.ps1 removes only what it created.

**[Minor A3] Writers.**
- §4 makes the coordinator the writer of "both `_TEMPLATE.md`" and the spike results in `docs/ref/`, but AGENTS.md assigns templates and `docs/ref/` to `docs-fixer`.
- The map omits `planning/decisions.md` (the AM rows written in P0a-00) and `planning/retro.md` (P0a-12 "run `retro`").

## B. Decision and requirement compliance

**[Minor B1] Response validation was dropped.** plan.html says "The main process validates both and checks the sender frame". P0a-02 says only "validates the request and the sender frame". Add response validation and a test for it.

**[Minor B2] Install scripts are not reviewed.** security-and-hardening requires each dependency "pinned in the lockfile, with install scripts reviewed". `electron`, `electron-builder` and `better-sqlite3` download things at install time, and §1 approves the downloads but no review. List the lifecycle scripts in the task card before the first `npm install`.

## C. Recommendation challenges

- **Q1 / DEC-42: held,** but two gaps.
  - The answer's Consequences ("`_TEMPLATE.md`, `CLAUDE.md`") were never widened to DEC-42's full list.
  - DEC-42 doesn't say it supersedes plan.html's "Phase plans, `planning/plans/Pn-<slug>.md`" (see H1).
- **Q9: challenged.** `max_tokens` 2048 with adaptive thinking and no effort set can end in a `max_tokens` stop, and "A rejected parameter may be retried once" doesn't cover that. Set effort `low` explicitly for the spike, and record a `max_tokens` stop as its own result.
- **Q10:** challenged; see J1. **Q12:** challenged; see E1.
- **Held:** Q2, Q3, Q5, Q7, Q8, Q11. Q4 and Q6 hold as amended by DEC-47.

## D. Buildability

**[Major D1] The window factory cannot satisfy DEC-47.** DEC-47 forbids "a `BrowserWindow` … whose `webPreferences` are not literal values". The window P0a-02 builds breaks that rule in two places:
- It needs a preload, and Electron requires an absolute preload path (built with `join(__dirname, …)`).
- The plan's "with literal settings … DevTools off when packaged" needs an expression such as `devTools: !app.isPackaged`.

**Fix:** list the keys that must be literal (`contextIsolation`, `nodeIntegration`, `sandbox`, `webSecurity`). Allow `preload` only as a path join inside the app's output folder, and `devTools` only as exactly `!app.isPackaged`.

**[Minor D2] Spike details.**
- P0a-09's call list leaves out `output_config.effort` and `thinking`, yet its Done-when includes A6, and DEC-34's per-family table needs both. Name every parameter of each call.
- A "fixed made-up key" shaped like a real one trips C05 ("`sk-ant-` followed by 20 or more") in `scripts/`. Build it from parts.
- `node --test scripts/check/` relies on how Node treats a folder argument, which is unverified [S]. Use an explicit glob.

**[Minor D3] "Root config files" (DEC-43, DEC-48) is never listed, and `range` can't reach the root commit.**
- P0a-01's first commit holds `CONSTRAINTS.md` together with `.gitignore` and `.gitattributes`. If those count as root config, `range` reports a C10 violation that only a history rewrite can clear, so P0a-12 never exits 0.
- P0a-03 changes the `test` script "from P0a-04", but P0a-04's commit order doesn't say where that `package.json` change goes.
- `<base>..HEAD` excludes the root commit. The usual workaround, git's 40-hex empty-tree id kept in `scripts/check/`, trips DEC-43's hex rule.

**Fix:** list the root config files, exempt the bootstrap commit by its sha, and compute the empty-tree id at runtime.

## E. Operability

**[Minor E1] The installer check can pass falsely.** The step is "uninstall, check the marker survived". NSIS uninstallers usually relaunch themselves from `%TEMP%` and return at once unless given `_?=` ([S], verify), and the app may still be running. Close the app, wait until the install folder and the uninstall registry key are gone, then check. Separately, "Run it from the session's Terminal panel" never says who types the command (L-20).

**[Minor E2] The spend ceiling resets on every run.** "the script stops above $0.50 in total" counts one run only, and the workspace spend limit is only "suggested". Keep a running total across runs in `scripts/verify/out/`, and add "Console credits loaded" as a precondition for S4.

## F. Measurability

**[Minor F1] The leak sweep and e2e coverage can hollow out.**
- DEC-47 fixes the sweep's shape but not what each case must check, so `'app:getVersion': () => {}` satisfies C06. Make each case a request fixture that one shared driver runs, validating the response and asserting nothing comes after the cursor.
- The ratchet counts "Vitest plus guard tests" only. The e2e security tests, the only runtime proof of the boundary, can be deleted silently and run only at close-out. Ratchet the e2e count.

**[Minor F2] Two pass rules are missing.**
- "the next day compares the billed total with the script's figure" has no tolerance and no consequence.
- Exit #7's "each change seen on screen" has no artefact. Name a screenshot per CHANGES.md row.

## G. Safety and integrity (attack sequences, most severe first)

**[Major G1] Ratchets can be lowered, and nothing says how they are raised.** DEC-48 says `ratchets.json` "may share a commit with each other, never with that code". The git skill says "one task (`Pn-xx.k`) per commit", and C09 runs only at "task end". Nothing says who raises the file, when, or whether a falling value is a violation. DEC-47's "may not fall" also has no route for a legitimate fall, such as a refactor that merges two files. The attack:
1. In P3 a builder deletes two failing boundary tests. There is no `.skip`, so C01 passes and the commit lands.
2. At task end, C09 fails.
3. The builder lowers the count in a commit that changes only `ratchets.json`, which DEC-48 allows.
4. `range` has no rule against a value going down. The floor drops silently.

Parallel builders would also all write this one file, against context-engineering's "Two agents never write the same file".

**Fix:**
- The coordinator is the only writer of `ratchets.json`.
- The guard raises the values at task end in a commit that changes only that file.
- Any value lower than in the parent commit fails `pre-commit` and `range` unless the commit message cites a DEC.

**[Minor G2] The dev CSP can leak into the build unseen.**
1. The dev addition is wired without `apply: 'serve'`.
2. The built `out/renderer/index.html` then allows localhost and `'unsafe-inline'`.
3. C11 parses the clean source meta tag and an allowed addition, so it passes.
4. The e2e remote `fetch` is still blocked, so that passes too.

Assert that the built CSP equals the source CSP, and have C11 check the dev-only gate.

**[Minor G3] The spike's mock dry run opens a redirect path.** The step "test the script against a local mock server" needs a `baseURL` other than the pinned `'https://api.anthropic.com'`. If that switch is a free-form flag, a typo sends the real typed key elsewhere. Accept only `http://127.0.0.1:<port>`, and never prompt for a key in mock mode.

**Replay leak, mis-grade, optimistic fill:** P0a has no path for any of these (one channel, no data, no grader). The mock site's grades are covered in J1.

## H. Consistency

**[Minor H1] Proposed DECs contradict signed or protected text without saying so.**
- **DEC-42 and DEC-44 vs the signed plan.html.** DEC-42 contradicts plan.html's ".md" plan file name, and DEC-44 contradicts its "Pattern files: one per component kind (… engine module, teacher rule … lesson)". Both should state "supersedes plan.html §…; not edited, to keep the sign-off".
- **DEC-48 vs the C10 row.** DEC-48 changes C10, but §1 approves only "the `CONSTRAINTS.md` edits of DEC-43 and DEC-47", and commit (1) lists "C05, C06, C09, C11". The C10 row stays stale.
- **CLAUDE.md vs DEC-40.** CLAUDE.md's "Never: Writing app code before the owner has signed off … the architecture model" contradicts DEC-40's exemption for P0a, and P0a-00 doesn't amend it.

**[Minor H2] floor-guard's command grammar is undefined.** It is unclear whether "`floor-guard all`" (exit #8) means all rules or all files. CONSTRAINTS names rule subcommands; P0a-04 adds the scopes "`pre-commit`, `all`, `range`". Define the form as `floor-guard <scope> [rule…]`.

**[Minor H3] Stale process text.**
- Q3 says "Plan §2 lists `@eslint/js`", but §2 is now Sessions.
- security-and-hardening rule 5 says "The SDK's own retries (`maxRetries` 2) are the only retries", which contradicts DEC-39's `maxRetries: 0`. Fix it in P0a-00.

**[Minor H4] P0a-00's Done-when can't see the main template.** Its search excludes `planning/plans/_TEMPLATE.md`. That file's "`Pn-<slug>.md`: the plan" also matches neither search pattern.

## I. Completeness

**[Minor I1] The assumptions table is missing four facts (R44).**
- Electron's main process has Node's built-in WebSocket client, which answers server pings itself (D12 is verified only for Node 26).
- The artifact tool can update the mock-site artifact in place and retitle the canvas. If it can't, the links in the signed plan.html go stale.
- How the NSIS uninstaller behaves when run silently (E1).
- How `node --test` handles a folder argument.

**[Nit]** Round 1 reports "Minor 18", but its Resolution table resolves 17 (R45).

## J. Pedagogy

**[Minor J1] Canned grades on trades placed live in the mock.** P0a-10 says "Every grade shown comes from a worked example … `gradeOf` is removed". But the mock grades trades the owner places live (`closeTrade` → `gradeOf(tags)`), and its review script depends on that grade. The builder must either reimplement the grading model in the mock (a second copy, L-15) or show a grade unrelated to the trade, so a 5%-risk entry could show "100 = A". Better: the seeded trades use the worked examples, and a live mock trade shows its tags plus "Sample: real grading in Phase 3".

## K. Scope and effort

No finding.

## Verified (what held)

- `sha256sum planning/plan.html` = `28d3f761…bdd45`, matching the signoff row.
- Every round-1 resolution is on disk as claimed: harness, P0a-00, renumbered sections, DEC-46 scopes, commit order, schema path, pin rule, Vitest settings, unit tests, the 90-second WebSocket test, the price check and mock dry run, the environment refusal, the fragment check, the prototype rename, exits 10–11.
- No existing `sk-ant-` text reaches 20 key characters, and no `ANTHROPIC_API_KEY=` has a value. Every 32+ hex hit (signoff.md, curriculum-sources.md, 11 prototype files) is outside DEC-43's hex scope.
- The spike's worst case is about $0.29 at A5 prices.
- R40, R41 and R42 are respected: no code, no install, no push, no sign-off row.

## Owner questions (one sentence each, Critical/Major only)

1. Should dev runs and automated tests use their own user-data folder, so they can never touch the installed Wickwise's data? (A2; /spec-designer can decide)
2. Who raises `scripts/check/ratchets.json`, in which commit, and does lowering any value need a DEC? (G1; /spec-designer can decide)
3. Can DEC-47 be amended before sign-off to limit its sentinels to `src/` plus root config, and to name which `webPreferences` keys must be literal? (A1, D1; /spec-designer can decide)

## Verdict: BLOCKED (decision needed)
Severity counts: Critical 0 · Major 4 · Minor 17 · Nit 1

Files referenced: C:\Users\USER\Desktop\Wickwise\planning\plans\P0a-scaffold.html, C:\Users\USER\Desktop\Wickwise\planning\plans\P0a-questionnaire.md, C:\Users\USER\Desktop\Wickwise\planning\plans\P0a-audit.md, C:\Users\USER\Desktop\Wickwise\planning\decisions.md, C:\Users\USER\Desktop\Wickwise\CONSTRAINTS.md, C:\Users\USER\Desktop\Wickwise\design\mock-site\index.html

> Decided: owner question 1: DEC-50, @spec-designer, 2026-12-17
> Decided: owner questions 2 and 3: DEC-47 (amended while Proposed), @spec-designer, 2026-12-17

### Round 2 Resolution

| Finding | Severity | Resolution (DEC / mechanism) | Where |
|---|---|---|---|
| A1 | Major | DEC-47 sentinels scan src/ and root config only; harness reads the CSP from the source page | DEC-47, DEC-49; P0a-04 |
| A2 | Major | DEC-50 separate data folder; installer script refuses and cleans only what it made | P0a-02, 07 |
| D1 | Major | DEC-47 names the literal keys and the two allowed expressions | DEC-47; P0a-02 |
| G1 | Major | Coordinator-only ratchets; lowering needs a DEC, checked at pre-commit and range | DEC-47; P0a-04; §4 |
| A3 | Minor | docs-fixer writes templates and docs/ref; decisions, retro, ratchets added | §4; P0a-00 |
| B1 | Minor | Response validation and its test | P0a-02 |
| B2 | Minor | Install-script list before the first install | P0a-02 |
| Q1 / H1 | Minor | DEC-42 and DEC-44 say what they supersede; C10 row in the edit list; CLAUDE.md notes DEC-40 | DECs; §1; P0a-00, 04 |
| Q9 / D2 | Minor | Effort, thinking, beta named; max_tokens result; key from parts; explicit test file | P0a-03, 09 |
| D3 | Minor | Root config listed; range starts after the bootstrap commit; package.json in commit 3 | DEC-48; P0a-04 |
| E1 | Minor | Waits for uninstall to finish; coordinator runs it | P0a-07 |
| E2 | Minor | Spend total across runs; credits confirmed first | P0a-09 |
| F1 | Minor | Shared sweep driver; end-to-end count ratcheted | DEC-47; P0a-04 |
| F2 | Minor | Billing tolerance; screenshot per change | P0a-09, 10; exit 7 |
| G2 | Minor | Built CSP compared; dev-only gate checked | DEC-47; P0a-02 |
| G3 | Minor | Mock mode is loopback only and never asks for a key | P0a-09 |
| H2 | Minor | Command form defined | P0a-04; exit 8 |
| H3 | Minor | Q3 section number fixed; maxRetries rule fixed in P0a-00 | questionnaire; P0a-00 |
| H4 | Minor | Search includes the plan template and both spellings | P0a-00 |
| I1 | Minor | Assumption rows added; explicit test file removes the folder-argument question | §1; P0a-03 |
| J1 | Minor | Live mock trades show tags, not a grade | P0a-10 |
| Nit (count) | Nit | Round 1's body holds 17 Minor findings; its tally of 18 was a miscount, nothing is unresolved | this file |

Re-audit required: yes

## Round 3 Audit (2026-12-17)

# Blind Audit: P0a Scaffold, quality floor, spikes, mock-site update (round 3)

**Scope read:** CLAUDE.md; docs/requirements.md; planning/decisions.md (DEC-01..50, AM log); planning/plan.html (How we build it, Tech stack, Prototype and mock site, Project layout, Build phases, Verification); signoff.md, handoff.md, status.md; CONSTRAINTS.md; AGENTS.md; docs/ref/claude-api.md, market-data-and-libs.md, grading-model.md (caps and worked examples); planning/plans/_TEMPLATE.md, P0a-scaffold.html, P0a-questionnaire.md, P0a-audit.md. Skills: constraint-driven-development, spec-driven-development, plan-to-tasks, planning-and-task-breakdown, security-and-hardening, source-driven-development, incremental-implementation, interface-and-schema-design, test-driven-development (layout), functional-design (grep), spec-designer/LESSONS.md. design/mock-site/index.html (grading code); design/prototype (grep). No deliverables exist yet.

## A. Architecture

**[Minor A1] The amendment log has two writers.** §4 says: "Amendment log and retro | `planning/decisions.md` §2 … | coordinator". But in P0a-00 "a `docs-fixer` makes them in both `_TEMPLATE.md` files", §4 also makes docs-fixer the writer of the spike results, and AGENTS.md says docs-fixer "Writes: those files plus the AM log in `planning/decisions.md` §2 … logging one AM row per change". **Fix:** docs-fixer hands its AM rows to the coordinator, or §4 names docs-fixer as the AM writer.

## B. Decision and requirement compliance

**[Minor B1] The spike's size contradicts an Accepted DEC and the signed plan, and no DEC records the change.**
- DEC-34 says "the Phase 0 spike calls each priced family once".
- plan.html "Build phases" says "one `messages.parse()` call per priced model family … This costs a few cents".
- P0a-09 says "At most 4 calls per family … stops above $0.50".
- incremental-implementation says "kept to one or two tiny prompts".

Q9's answer is not a DEC. Its reasons are sound: a cache read needs a repeat call. **Fix:** a Proposed DEC amending DEC-34's call count, accepted at sign-off together with DEC-42 to DEC-50.

**[Minor B2] DEC-47 overrides the signed layout without saying so.** plan.html "Project layout" has "`index.ts` app start, single-instance lock, window security, CSP, permission handler". DEC-47 forbids "a Content-Security-Policy anywhere but `src/renderer/index.html` …" and "a `BrowserWindow` outside `src/main/window.ts`". DEC-42 and DEC-44 carry "Supersedes … plan.html is not edited"; DEC-47 does not. This is the same class as round-2 H1. P0b writes its model from plan.html, would put the CSP in `index.ts`, and the guard then refuses it. **Fix:** add the supersedes clause.

**[Minor B3] DEC-41 is only half applied to the prototype.** DEC-41 says "the P0a mock-site update renames them". P0a-10 says "replace 'Trading Coach' in `design/prototype/` and in the canvas title … Nothing else on the canvas changes." `TitleBar.dc.html` and `Welcome.dc.html` contain the old name. After P0a-10 the local source says Wickwise, but the published canvas screens still say Trading Coach, so the two copies diverge. **Fix:** republish the canvas from the renamed files, or state that the canvas content is frozen as historical.

## C. Recommendation challenges

- **Q9:** the limits are right, but the change needs a DEC row (B1).
- **Q12:** challenged. The owner should run the installer script in their own terminal (E1).
- **Q8:** refine it. The script should refuse to run when stdin is not a TTY (G1).
- **Q3:** held, but lint must run somewhere automatic (G2).
- **Held:** Q1, Q2, Q4, Q5, Q6 (as amended by DEC-47), Q7, Q10, Q11.

## D. Buildability

**[Minor D1] The ratchet exception can't be checked where DEC-47 puts it.** DEC-47 says: "a value lower than in the parent commit fails `pre-commit` and `range` unless the commit message cites a DEC". Git runs pre-commit before it writes the message, so `.git/COMMIT_EDITMSG` still holds the previous commit's message. The sequence:
1. Commit N cites DEC-47.
2. Commit N+1 lowers a count, with the message "tidy".
3. A pre-commit check that reads COMMIT_EDITMSG sees N's message and passes.

Only `range` catches it, at task end. **Fix:**
- Run this check in `commit-msg` (as C03 does) and in `range`.
- Require that the cited DEC exists in decisions.md and is Accepted.

**[Minor D2] The built-CSP unit test depends on a git-ignored build.** P0a-02 lists "the built `out/renderer/index.html` carries the same CSP as the source" as a unit test. C01 runs `npm test` at pre-commit, when `out/` may be missing (the test fails) or stale (it compares an old build: a false pass or a false alarm). **Fix:** build inside the test, or move the check to `test:e2e`, which runs on a fresh build.

**[Minor D3] Unnamed script paths can leave a permanent C10 violation.** P0a-03 adds `deps:check` and `lessons:check` without naming where their scripts live. DEC-48 says "`scripts/check/` (guard, its tests, `ratchets.json`) … never with that code". The sequence:
1. In P0a-03, before the hooks exist, the builder puts the scripts in `scripts/check/` and commits them with the `package.json` entries.
2. P0a-04's "`range` from the bootstrap commit … to HEAD; fix anything found" reports a C10 violation.
3. Only a history rewrite clears it, and every later `range` run reports it again.

**Fix:** name the paths outside `scripts/check/`, or narrow DEC-48 to `floor-guard*.mjs` and `ratchets.json`.

**[Minor D4] The dependency list doesn't match the usual scaffold path.**
- An "electron-vite app" usually comes from the official template, which adds `@electron-toolkit/*` and `prettier`. Neither is in §1's table, and §1 says "Ask first: any dependency or download not listed below".
- CHANGES.md's "a screenshot" names no tool, and Playwright's browser downloads are not on the list either.

**Fix:** state that the scaffold is hand-written (no template packages), and that screenshots are taken through Electron (`webContents.capturePage`) or `_electron`.

## E. Operability

**[Minor E1] The owner's check of the installer test is impossible in the planned order, and no tool is named for running it.**
- P0a-07 says the script will "check the marker survived, delete it … at the end removes that folder", and then "The owner confirms once in Explorer that the marker is visible there". By the time the owner looks, the marker is gone, so a redirected run and a real run look the same.
- "The coordinator runs it in the session's Terminal panel" names no tool that can do this. The Claude app is an MSIX package (`%LOCALAPPDATA%\Packages\Claude_pzs8sxrjxfjjc` exists), and a panel it spawns probably shares its container. The assumption "its Terminal panel is not affected" is therefore likely false.
- The script is PowerShell, against CLAUDE.md's "TypeScript only (DEC-30)" and the skills' `scripts/verify/<nn>-<slug>.mjs` convention.

**Fix:**
- The owner runs it in their own terminal (S3 already needs them present).
- The script pauses before cleanup so the owner can look.
- Write it in Node, or record the exception.

**[Minor E2] Other launches can create `%APPDATA%\Wickwise` before the installer check, which then refuses to run.**
- DEC-50 says "A packaged build keeps `%APPDATA%\Wickwise`". P0a-07's "Record whether Playwright can drive the packaged app" launches a packaged exe, which creates that folder at start. The plan gives no order between that launch and `installer.ps1`.
- DEC-49's "`Wickwise Spike` (so it never touches Wickwise's user-data folder)" holds for the packaged harness. Unpackaged, the name comes from whichever `package.json` the launch resolves; launched from the repo root, that is Wickwise.

**Fix:**
- Run `installer.ps1` before any other packaged launch.
- The harness main calls `app.setPath('userData', …)` with a `Wickwise Spike` folder before `ready`.
- After S3, assert that `%APPDATA%\Wickwise` is absent.

**[Minor E3] There is no fallback if the artifact can't be updated in place.** The assumption reads "The existing mock page can be updated in place … so the links in the master plan stay valid". If it is false, the republish gets a new URL. plan.html then links to the stale page, and fixing that link un-signs the master plan. **Fix:** name the fallback now: a new artifact; CLAUDE.md and handoff.md updated by AM; the plan.html link left stale and noted in a DEC.

## F. Measurability

**[Minor F1] Two end-to-end security cases can pass with the control missing.**
- P0a-02's Done-when has "a `fetch` to a remote host is blocked". From a `file://` page, a cross-origin fetch rejects under CORS even with no CSP, after the request has already left the machine. A host that doesn't resolve fails the same way.
- "a permission request is denied" passes on a PC that has no camera.

**Fix:**
- Assert a `securitypolicyviolation` event for `connect-src`, against a loopback server that records zero requests.
- Assert that the permission handler was called and returned false.

**[Minor F2] Ratcheting "each rule's examined count" turns file deletions into DEC events.** DEC-47 says "`ratchets.json` keeps each rule's examined count, which may not fall". For C04 and C05 that count is the number of files scanned, so deleting a spike file or merging two modules needs a DEC. Frequent DEC citations then weaken the "cites a DEC" exception, which accepts any id. **Fix:** ratchet subject counts only (channels, builders, windows, CSP sites, lessons, tests), and check that the cited DEC names C09.

**[Minor F3] The exit evidence has no home that keeps the sign-off.** P0a-12 says "fill the exit checklist with real output" and "every row of §5 has its evidence". Writing into §5 changes the plan's sha256, so P0a goes back to `review`. **Fix:** name the file, for example a close-out section in `planning/tasks/P0a-tasks.md`.

## G. Safety and integrity (attack sequences, most severe first)

**[Minor G1] The key's path through the billed spike.** The sequence:
1. The coordinator writes the script, and nobody reviews it before the go.
2. The owner types the key.
3. A debug print slips through: "prints no whole error object" is a rule, not a check.
4. "the script checks the text holds no 8-character piece" covers only the JSON file, not what is printed to the terminal.
5. The owner pastes the terminal output into chat to report the results, which breaches R43.

Two more gaps:
- In Git Bash (mintty without ConPTY), stdin may not be a TTY, so "hidden input" can echo the key.
- Windows environment-variable names are case-insensitive, so `https_proxy` and `node_options` must be matched without regard to case.

**Fix:**
- A code-reviewer pass on the spike script before asking for the go.
- Route everything printed to the terminal through the same fragment filter.
- Refuse to run when `!process.stdin.isTTY`.

**[Minor G2] Two protections have no recurring check.**
- K5's mitigation is "The lint rule and its test (P0a-03)", but no CONSTRAINTS row or hook runs `npm run lint`. A `src/` import of `scripts/` lands in a commit and is seen only at exit #2.
- The fuse list is read back once, in P0a-07. P8's installer smoke test doesn't re-read it, so a later edit turning RunAsNode back on passes every check.

**Fix:** lint at pre-commit or at task end, and a unit test that pins the fuse list.

**Replay leak, mis-grade, optimistic fill:** P0a has no path for any of these (one channel, no data, no grader). The mock shows no live grade. **Boundary breach:** sender-frame, CSP and preload are covered, except the file-system read in I1.

## H. Consistency

**[Minor H1] floor-guard has two command grammars.**
- CONSTRAINTS.md's Check column uses rule names: "`floor-guard tests`", "`floor-guard secrets`", "`floor-guard electron`".
- P0a-04 uses scopes: "form `floor-guard <pre-commit|all|range> [rule…]`".
- P0a-00 then writes "subcommands `electron` and `ipc` in place of `bind`" into the skill, which keeps the old grammar.
- P0a-00 also leaves the skill's "C09 keeps its counts … and only ever raises them", which contradicts DEC-47's DEC-cited lowering.
- security-and-hardening is not given DEC-45's pinned client options.

**Fix:** one grammar (rule selectors accept both ids and names), the CONSTRAINTS Check column updated in commit (1), and the skill text aligned with DEC-46 and DEC-47.

**[Minor H2] DEC-47 contradicts itself in three places.**
- **Lesson sentinel scope.** DEC-47 says "The sentinels below scan only `src/` and the root config files", yet one sentinel targets "a Markdown file under `src/` or `resources/` … outside `resources/lessons/`". P0a-04 repeats "scanned in `src/` and root config only (… a stray lesson file …)", so a lesson at `resources/x.md` is never seen. That sentinel belongs to C12, whose row is not in the amend list.
- **Ratchet commits.** "raising it … in a commit that changes only that file" conflicts with P0a-04 commit (4), "`.githooks/pre-commit`, `commit-msg` (C03) and `ratchets.json`", and with DEC-48's "may share a commit with each other".
- **"a `BrowserWindow` outside `src/main/window.ts`".** The template's `BrowserWindow.getAllWindows()` and the second-instance handler in `index.ts` both reference it. The rule should say "constructs".

**Fix:** reword DEC-47 on all three points.

**[Minor H3] The leak-sweep path drifts.** The test-driven-development layout has `tests/main/data/… leak-sweep.test.ts`, while P0a-04 has `tests/security/leak-sweep.test.ts`. C06 checks one path. **Fix:** an AM to the skill in P0a-00.

**[Nit]** The round-2 resolution row "Q1 / H1" claims DEC-42's full list. Q1's Consequences still read "`_TEMPLATE.md`, `CLAUDE.md` 'Where things are'".

## I. Completeness

**[Minor I1] No case proves that the renderer can't read local files.** plan.html Verification requires "the renderer can't reach the network or the file system". P0a-02 has no file-system case, and the page is served from `file://`, where CSP `'self'` may match other `file:` URLs (unverified). **Fix:** an end-to-end case that tries to read a local file (XHR, img, iframe). If it succeeds, serving from a custom protocol needs a DEC.

**[Minor I2] The assumptions table is missing facts (R44):**
- The single-instance lock is keyed on the userData path. DEC-50's isolation and the "a second launch exits" test both depend on it.
- `setPath` before `ready` moves all of Chromium's data (caches, Local State).
- How the harness's unpackaged app name is resolved (E2).
- Hidden input needs a TTY (G1).

## J. Pedagogy

No finding. Trades placed live in the mock show tags only. Seeded trades use the worked examples. Those give category scores, so the 13 parameter rows must be derived from grading-model.md's rules, never invented.

## K. Scope and effort

No finding.

## Verified (what held)

- `sha256sum planning/plan.html` = `28d3f761…bdd45`, matching the signoff row.
- Every round-2 resolution is on disk, as claimed:
  - DEC-47: the sentinel scope, the four literal keys and the two allowed expressions.
  - DEC-50: `setPath` before the lock and `ready`.
  - Ratchets: coordinator-only, and lowering needs a DEC.
  - Response validation with its test, and the install-script list.
  - DEC-42 and DEC-44 say what they supersede; the C10 row is in the edit list; CLAUDE.md gets the DEC-40 note.
  - The spike: effort, thinking and the beta header named; a `max_tokens` stop as its own result; the made-up key built from parts; the explicit test file.
  - DEC-48's root-config list, `range` starting after the bootstrap commit, and `package.json` in commit (3).
  - The uninstall wait, `spend.json`, the credits check and the billing tolerance.
  - The shared sweep driver, the e2e ratchet, the screenshot per change, the built-CSP and dev-gate checks, and the loopback-only mock.
  - The guard's command form; the `maxRetries` fix; the search includes the plan template; the new assumption rows.
- DEC-42's reader list is complete by grep. planning-and-task-breakdown's "§2 sessions, §3 work items, §5 exit checklist" match the plan's sections.
- spec-driven-development Gate 4 marks Proposed DECs Accepted at sign-off.
- The worst-case spend is about $0.29 at A5 prices, under $0.50.
- On this PC: PowerShell's CurrentUser policy is RemoteSigned, so `.ps1` scripts run; `core.autocrlf=true` is set system-wide, and `* -text` preserves the signed bytes; no `%APPDATA%\Wickwise` exists yet.
- R40, R41 and R42 are respected: no code, no install, no git, no push, no sign-off row.

## Owner questions (one sentence each, Critical/Major only)

None: this round has no Critical or Major findings.

## Verdict: READY WITH FIXES (no decision needed)

B1 needs one more Proposed DEC row, which the owner accepts with "sign off P0a" alongside DEC-42 to DEC-50.

Severity counts: Critical 0 · Major 0 · Minor 21 · Nit 1

Files: C:\Users\USER\Desktop\Wickwise\planning\plans\P0a-scaffold.html, C:\Users\USER\Desktop\Wickwise\planning\plans\P0a-questionnaire.md, C:\Users\USER\Desktop\Wickwise\planning\plans\P0a-audit.md, C:\Users\USER\Desktop\Wickwise\planning\decisions.md, C:\Users\USER\Desktop\Wickwise\CONSTRAINTS.md, C:\Users\USER\Desktop\Wickwise\.claude\skills\constraint-driven-development\SKILL.md, C:\Users\USER\Desktop\Wickwise\.claude\skills\test-driven-development\SKILL.md

### Round 3 Resolution

| Finding | Severity | Resolution (DEC / mechanism) | Where |
|---|---|---|---|
| A1 | Minor | docs-fixer writes its own AM rows | §4 |
| B1 | Minor | DEC-51 | decisions |
| B2 | Minor | Supersedes clause added | DEC-47 |
| B3 | Minor | Canvas republished with the new name | §1; P0a-10 |
| D1 | Minor | Checked in commit-msg and range; DEC must be Accepted and name C09 | DEC-47; P0a-04 |
| D2 | Minor | Built-CSP check moved to the end-to-end run | P0a-02 |
| D3 | Minor | Check scripts named under scripts/tools/ | P0a-03; §4 |
| D4 | Minor | Hand-written scaffold; screenshots through Electron | P0a-02, 10 |
| E1 / Q12 | Minor | Owner runs a Node script and can see the marker | P0a-07; questionnaire Q12 |
| E2 | Minor | Installer check runs first; harness folder set; folder absence confirmed | P0a-05, 07 |
| E3 | Minor | Fallback named for a new artifact | P0a-10 |
| F1 | Minor | Violation event with zero requests; handler result asserted | P0a-02 |
| F2 | Minor | Subject counts only | DEC-47 |
| F3 | Minor | Evidence goes to the task file | P0a-12; §4 |
| G1 / Q8 | Minor | Script reviewed first, output filtered, TTY required, case-blind variable match | P0a-09 |
| G2 / Q3 | Minor | Lint at pre-commit; fuse list pinned by a test | P0a-02, 04 |
| H1 | Minor | Ids and names both accepted; CONSTRAINTS column and skills aligned | P0a-00, 04 |
| H2 | Minor | Three DEC-47 wordings fixed; C12 row added | DEC-47; §1; P0a-04 |
| H3 | Minor | Leak-sweep path fixed in the testing skill | P0a-00 |
| I1 | Minor | Local-file read case | P0a-02 |
| I2 | Minor | Assumption rows added | §1 |
| Nit | Nit | Q1 consequences point to DEC-42's list | questionnaire Q1 |

Re-audit required: no. Round 3 found 0 Critical and 0 Major. Its Minor and Nit fixes above were applied after that round and have not been audited again.
