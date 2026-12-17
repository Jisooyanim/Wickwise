# P0a questionnaire

Plan: `planning/plans/P0a-scaffold.html`. The plan is written as if each Recommendation holds; an answer that differs changes the plan.

### Q1. Is the phase plan file HTML or Markdown?
**Blocks:** every phase plan, the sign-off hash
**Options:** (a) `Pn-<slug>.html`, questionnaire and audit stay `.md` (b) `.md` as `_TEMPLATE.md` and `CLAUDE.md` say (c) both, one generated from the other
**Recommendation:** (a): R48 (owner's words) outranks the file names in `CLAUDE.md` and the template, and one file avoids two copies; the template and `CLAUDE.md` are then corrected with an AM row.

> **Answer Q1:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** Phase plans are `planning/plans/Pn-<slug>.html`; questionnaire and audit stay `.md` (DEC-42).
> **Why:** R48 is the owner's own words and tops the authority order; the sign-off hashes the one file the owner reads. The answer blocks and audit rounds are working files that the skills edit as text.
> **Rejected:** `.md` plans, against R48; a generated second copy, because the signed file and the read file could differ; all three as HTML, extra editing risk for no reader.
> **Recommendation was:** kept.
> **Consequences:** every file DEC-42 lists (AM rows, after acceptance).
> **Revisit if:** The owner prefers Markdown.
> **Confidence:** High · **Needs owner:** no

### Q2. How is the Electron version chosen?
**Blocks:** P0a-02, P0a-05
**Options:** (a) scaffold on the newest stable major whose electron-vite and Vite ranges agree; the safeStorage spike confirms and pins it (b) copy the earlier app's version (c) spike first, scaffold second
**Recommendation:** (a): the spikes need a scaffold to run in, and the pin is exact so a change is visible.

> **Answer Q2:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** Pin, with an exact version, the newest supported stable Electron that has the async `safeStorage` calls and fits the declared ranges of electron-vite and Vite; the P0a-05 spike confirms it.
> **Why:** DEC-35 needs the async API, which no docs/ref row dates yet, so the spike must prove it ([S]). The spikes need a scaffold to run in.
> **Rejected:** Copying the earlier app's version, which may lack the async API; spike before scaffold, which builds a throwaway app twice.
> **Recommendation was:** refined (must have the async API and still be supported).
> **Consequences:** P0a-02, P0a-05; `docs/ref/platform.md`.
> **Revisit if:** The pinned major leaves support.
> **Confidence:** Medium · **Needs owner:** no

### Q3. Which linter does `npm run lint` run?
**Blocks:** P0a-03 (a new dependency, so it is asked)
**Options:** (a) ESLint with typescript-eslint (b) Biome (c) no linter; `lint` is an alias of `typecheck`
**Recommendation:** (a): it can forbid imports by folder, which K5 and the renderer boundary need.

> **Answer Q3:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** ESLint with `typescript-eslint` (and `@eslint/js`), flat config.
> **Why:** The K5 and renderer boundaries need folder-based import bans from the first commit, before C15 exists.
> **Rejected:** Biome, a second tool family whose folder rules this design has not verified; no linter, leaving the boundary to review only.
> **Recommendation was:** kept.
> **Consequences:** Plan §1 lists `@eslint/js`; P0a-03.
> **Revisit if:** Lint passes 30 s on this PC.
> **Confidence:** High · **Needs owner:** no

### Q4. `constraint-driven-development` says floor-guard has "no dependencies", but C11 and C16 need a code parser. Which gives way?
**Blocks:** P0a-04, exit #3
**Options:** (a) the guard may use the `typescript` devDependency's parser and nothing else; exit 2 if it can't load (b) text search only (c) a separate parser package
**Recommendation:** (a): text search can be fooled by formatting, and `typescript` is already installed. The skill's sentence and its stale `bind` subcommand name are fixed with an AM row.

> **Answer Q4:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** floor-guard may use the `typescript` devDependency's parser and no other package; if it cannot load or parse, exit 2 (DEC-44). Its test fixtures are written into a temporary folder from joined strings, so the guard never fires on its own tests and needs no path exclusion.
> **Why:** A text search for window settings passes a spread object or a comment (L-12). An exclusion for `scripts/check/` would be an unguarded folder.
> **Rejected:** Text search only, fails open; a separate parser, a new dependency; excluding the test file from scans.
> **Recommendation was:** kept, plus the fixture rule.
> **Consequences:** P0a-04; `constraint-driven-development` wording ("no dependencies", `bind`) by AM row.
> **Revisit if:** The guard takes over 10 s per commit.
> **Confidence:** High · **Needs owner:** no

### Q5. C05 as written refuses the first commit. What does it match?
**Blocks:** P0a-01, P0a-04, exit #8
**Facts:** 32+ hex strings not labelled `sha256` are in `planning/signoff.md` line 9, `docs/ref/curriculum-sources.md` line 54 (a Binance help URL) and 11 prototype files (asset ids). The text `sk-ant-` is in `CONSTRAINTS.md`, the mock site and the prototype as a placeholder or pattern.
**Options:** (a) match `sk-ant-` followed by 20 or more key characters, `ANTHROPIC_API_KEY=` with a value, and 32+ hex only in files under `src/`, `tests/`, `scripts/`, `resources/` and root config (b) a per-line allow list (c) dated exceptions in `CONSTRAINTS.md`
**Recommendation:** (a): it still catches the one secret this project has, with no list to maintain. Needs a DEC because it narrows a constraint.

> **Answer Q5:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** C05 fires everywhere on `sk-ant-` followed by 20+ of `A-Za-z0-9_-`, and on `ANTHROPIC_API_KEY=` followed by such a character. The 32+ hex test applies to `src/`, `tests/`, `scripts/`, `resources/` and root config files except `package-lock.json`, ignoring hex inside an http(s) URL and 64-hex on a line labelled `sha256` (DEC-43).
> **Why:** The project's only secret is the Anthropic key (Binance data is public, R2), and it is matched in every file. Lesson sources in `resources/` may cite the Binance URL that already trips the hex test.
> **Rejected:** Allow list and dated exceptions: both need upkeep and expiry dates for permanent facts.
> **Recommendation was:** refined (URL and lockfile cases; exact key shape).
> **Consequences:** `CONSTRAINTS.md` C05 row, in its own commit after acceptance (C10); fixtures for each case.
> **Revisit if:** A second secret appears (stocks data, P9).
> **Confidence:** High · **Needs owner:** yes (it narrows a safety check)

### Q6. What do the rules with nothing to check yet report in P0a?
**Blocks:** P0a-04, exit #3
**Options:** (a) pass only after proving the subject is absent (no `candles` reference, no `teacher/` or `engine/` file, no lesson file, no `keyStore` import), otherwise run fully (b) exit 2 until the subject exists (c) switched off until their phase
**Recommendation:** (a): every rule is live from the first commit and bites the moment its subject appears; (b) would block all commits.

> **Answer Q6:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** Every active rule runs its real check from the first commit and prints how many subjects it examined ("0 lessons"). No special "not there yet" branch. Exit 2 if `src/` or `contract.ts` cannot be read or parsed. C06 takes coach-context builders from the exports of `src/main/coach/context.ts` (DEC-44).
> **Why:** A separate proof of absence is a second check that can itself fail open when a subject is renamed (L-12). A real scan of nothing already passes.
> **Rejected:** Exit 2 until the subject exists, blocks every commit; rules off until their phase, nobody switches them on; the proposed absence proofs, extra logic.
> **Recommendation was:** overturned (no absence branch; run the real check).
> **Consequences:** P0a-04 step wording.
> **Revisit if:** A rule cannot be written before its subject exists.
> **Confidence:** High · **Needs owner:** no

### Q7. What decides between `node:sqlite` and `better-sqlite3`?
**Blocks:** P0a-05, P0b
**Options:** (a) `node:sqlite` if it passes open, WAL, rollback, INTEGER round trip and `VACUUM INTO`, in development and packaged; else `better-sqlite3` (b) `better-sqlite3` by default (c) decide in P0b
**Recommendation:** (a): no native build step and one dependency fewer.

> **Answer Q7:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** `node:sqlite` if, in the pinned Electron, it loads without a runtime flag and passes open, WAL, rollback, millisecond INTEGER round trip and `VACUUM INTO`, both in development and packaged; else `better-sqlite3`. All database access stays behind `src/main/db/`.
> **Why:** One dependency and one native build fewer (docs/ref L2). Electron's bundled Node is older than 26, so this is [S] until P0a-05.
> **Rejected:** `better-sqlite3` by default, a native rebuild on every Electron upgrade; deciding in P0b, which the model needs as an input.
> **Recommendation was:** refined (no runtime flag; one access folder).
> **Consequences:** P0a-05; `docs/ref/platform.md`; P0b data model.
> **Revisit if:** A later Electron changes `node:sqlite`.
> **Confidence:** Medium · **Needs owner:** no

### Q8. How does the API key reach the spike script, before the app has a Settings screen?
**Blocks:** P0a-09
**Options:** (a) the owner runs the script in their own terminal and types the key at a hidden prompt (b) a git-ignored `.env` file (c) an environment variable (d) postpone the spike to P5, when the key store exists
**Recommendation:** (a): the key is never written to disk or visible to the assistant (R43).

> **Answer Q8:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** The owner runs the script in their own terminal and types the key at a hidden prompt. The script sets `apiKey`, `authToken: null`, `baseURL: 'https://api.anthropic.com'` and `logLevel: 'off'` explicitly, and prints no header or error object in full (DEC-45).
> **Why:** R43. Without an explicit address, an `ANTHROPIC_BASE_URL` set on the PC would send the key elsewhere, and a debug-log variable could print it (L-11).
> **Rejected:** `.env` file or environment variable, the key stored or inherited; waiting for P5, the bridge design would rest on unproven facts.
> **Recommendation was:** refined (pin address, token and logging).
> **Consequences:** P0a-09; DEC-45 also binds P5; option names are [S] until this spike.
> **Revisit if:** The SDK renames these options.
> **Confidence:** High · **Needs owner:** yes (your key, your money)

### Q9. What limits the billed spike?
**Blocks:** P0a-09
**Options:** (a) at most 4 calls per family, `max_tokens` 1024, stop above $0.50 worst case, separate go on the day (b) one call per family exactly (c) no limit beyond the Console's
**Recommendation:** (a): caching needs a repeat call to show up, and a rejected parameter needs one retry.

> **Answer Q9:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** At most 4 calls per family, about 1,500 input tokens, `max_tokens` 2048, `maxRetries` 0; the worst case is printed first and the script stops above $0.50 in total; separate go on the day.
> **Why:** At docs/ref A5 prices ([S]) the worst case is about $0.19 (Opus) plus $0.10 (Sonnet) plus under $0.01 (Haiku), inside $0.50. 1,024 tokens risks adaptive thinking using the whole reply, which would prove nothing about parsing.
> **Rejected:** One call per family, cannot show a cache read; no script limit, unbounded on a bug.
> **Recommendation was:** refined (`max_tokens` 1024 to 2048).
> **Consequences:** P0a-09.
> **Revisit if:** Real prices differ from A5.
> **Confidence:** Medium · **Needs owner:** yes (billed calls)

### Q10. How far does the mock-site update go, and does signing off P0a approve republishing it?
**Blocks:** P0a-10, exit #7
**Options:** (a) every accepted DEC that changes a screen (DEC-20 to DEC-39), and sign-off approves republishing the same private artifact (b) only the six items the master plan lists (c) local file only
**Recommendation:** (a): the mock is the screen reference for later phases, and the master plan says "the latest revision".

> **Answer Q10:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** Reconcile the mock site with every Accepted DEC that is not superseded or withdrawn and that changes a screen; `CHANGES.md` gives a row for each, DEC-01 to the newest. "sign off P0a" approves republishing the same private artifact (title "Wickwise mock app"). Copies match when the page content is the same apart from a wrapper the host adds.
> **Why:** Later phases copy layout from the mock (master plan, "Prototype and mock site"), and DEC-08 and DEC-11 change screens too. Byte equality may be unreachable if the host adds its own wrapper ([S]).
> **Rejected:** Six listed items only, leaves known wrong screens; local only, breaks DEC-40's identical-copy rule.
> **Recommendation was:** refined (all live DECs, not just 20 to 39; comparison rule).
> **Consequences:** P0a-10, exit #7.
> **Revisit if:** The update exceeds one session.
> **Confidence:** Medium · **Needs owner:** yes (publishing)

### Q11. Which pattern files does P0a name?
**Blocks:** P0a-11
**Options:** (a) only kinds that exist (IPC channel, renderer page, test) (b) write sample engine, teacher and lesson files now (c) move all pattern files to P0b
**Recommendation:** (a): a sample engine or teacher file would be app code ahead of the architecture model.

> **Answer Q11:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** P0a names three pattern files (IPC channel, renderer page, test); engine module, teacher rule and lesson are named by the phase that writes the first (DEC-44).
> **Why:** Sample engine or teacher code would be app code before the architecture model (R17, R40).
> **Rejected:** Samples now; moving all to P0b, which leaves the first builders with none.
> **Recommendation was:** kept.
> **Consequences:** P0a-11.
> **Revisit if:** P0b wants samples.
> **Confidence:** High · **Needs owner:** no

### Q12. Where is the installer run?
**Blocks:** P0a-07, exit #6
**Options:** (a) on this PC, from the owner's own terminal session, then uninstalled (b) in Windows Sandbox or a virtual machine (c) skip until P8
**Recommendation:** (a): it is the target machine, and the installer only adds a per-user app.

> **Answer Q12:** @spec-designer (Claude), 2026-12-17
>
> **Decision:** Run install and uninstall on this PC from the session's Terminal panel (outside the Claude app's folder redirection), silently (`/S`), and check the marker from that same terminal; the owner can watch or run it.
> **Why:** R51 names this PC. Windows Sandbox would not show how the installed app behaves on it.
> **Rejected:** Virtual machine, setup cost and a different machine; waiting for P8, leaves exit #6 unproven.
> **Recommendation was:** refined (the Terminal panel, so the owner need not type it).
> **Consequences:** P0a-07; plan risk on tool downloads.
> **Revisit if:** The panel turns out to be redirected too: the owner runs it.
> **Changed after audit round 3 (E1):** the owner runs a Node script in their own terminal; the panel may share the Claude app's folder redirection.
> **Confidence:** Medium · **Needs owner:** yes (installs software)

## Spec-Designer Summary (2026-12-17)

| Q | Decision (one line) | Recommendation | Confidence | Needs owner |
|---|---|---|---|---|
| 1 | Plan in HTML, other two in Markdown | kept | High | no |
| 2 | Exact pin, async key-store API required | refined | Medium | no |
| 3 | ESLint | kept | High | no |
| 4 | Guard may use the TypeScript parser | kept | High | no |
| 5 | C05 matches the real key shape | refined | High | yes |
| 6 | Every rule runs its real check | overturned | High | no |
| 7 | `node:sqlite` if it passes, else `better-sqlite3` | refined | Medium | no |
| 8 | Hidden prompt, address and logging pinned | refined | High | yes |
| 9 | Under $0.50, separate go | refined | Medium | yes |
| 10 | All live decisions; sign-off approves republish | refined | Medium | yes |
| 11 | Three pattern files now | kept | High | no |
| 12 | Installer run from the Terminal panel | refined | Medium | yes |

**Overturned recommendations:** Q6: a separate "nothing there yet" proof is one more check that can fail open.

**For the owner:**

- Q5: accept narrowing the secret check so existing hashes and web addresses don't block commits.
- Q8: you type your Console key into a hidden prompt in your own terminal.
- Q9: you give a separate go for under $0.50 of API calls.
- Q10: signing off P0a also approves republishing your private mock-site page.
- Q12: signing off P0a also approves installing and uninstalling the test build on this PC.

**Facts verified on disk:** the hex and `sk-ant-` hits (grep), `core.autocrlf=true` and CRLF files, Visual Studio Build Tools 2019 present, mock site still says "Trading Coach". Still [S]: async `safeStorage` version and `node:sqlite` in Electron (P0a-05), API option names and prices (P0a-09), artifact wrapper (P0a-10).

