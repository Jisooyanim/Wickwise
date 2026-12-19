---
name: pr-review
description: Review a Wickwise pull request (a branch against main on the public GitHub repository) before the owner merges it. Pins the PR's whole range, reconciles it with the PR's own claims, runs the guard and test gates, sweeps the public-repo rules (privacy, secrets, attribution, signed documents, branch names), then hands the two-axis code review (spec, standards) to code-review-and-quality and judges the result against twelve named blockers. Handles follow-up rounds by reading the previous review's comment on the PR. Delivers a pasteable markdown review and a plain-words summary, and posts it as one comment on the PR when the owner says yes, or at once when invoked with `--post`. Review only: it never fixes findings, never touches the PR's branch, never approves or merges. Built from the ai-assisted-testing review-mr skill (range pinning, claim verification, rounds, tiers, self-audit) and the esg-v3-tenancy-tests reviewer suite (teeth, negative controls, determinism, scope fence, named blockers, binding over any score). Use for "review this PR", "review PR 3", "pre-merge check of this branch".
argument-hint: '<PR number | PR URL | branch> [--post]'
---

# PR review on Wickwise

`code-review-and-quality` reviews a diff before a task is ticked. This skill reviews a **pull request**: everything on a branch since it left `main`, as it will land on a public repository, and what the PR says about itself. It owns the PR layer only. The two-axis code review lives in `code-review-and-quality` and is called, never copied (one writer per rule).

The question is not "does the code look nice". It is: **can this PR land and leave a wrong grade, a leaked future candle, a loosened boundary, a test that cannot fail, a private detail in a public repo, or a signed document edited without the owner, while its description says all is well?**

## The two rules that outrank everything else

1. **Every number, count or state in the review comes from a command run in this session**: not from memory, not from the PR description, not from an earlier round. If you did not run it, you do not claim it.
2. **What you could not verify is reported as loudly as what you could.** A review with an empty "Could not verify" list hid something. A check that did not run is `n/a`; it is never counted as a pass.

## Scope: this skill only reviews

Its whole job is to read a PR, test it, and say what is wrong with it. Everything else is out of scope, **even when asked mid-review and even when the fix is one line**:

- It does not fix findings: no edit, commit, amend, rebase or push on the PR's branch; no fix branch; no second PR; no patch file. The remedy goes in the Recommendation as one line.
- It does not open, close, merge, approve, request changes on, label, assign or re-title a PR, and does not resolve or reply to threads.
- The only things it writes are the report file in `.tmp/pr-reviews/` and, on the owner's yes, one comment on the PR (Step 10). Scratch worktrees are removed at the end.
- A request to fix what the review found is a separate task, started outside this skill, normally on its own branch. Say so and stop; do not roll the fix into the review round.

The verdict is a verdict, not an approval. Approving and merging are the owner's acts on GitHub.

## Inputs

`pr` is a number, a URL or a branch name. `--post` (optional) is the owner's yes for this one review, given in advance: see Step 10. Without it nothing is posted until the owner says yes. `pr` is required: the review runs outside the PR's own branch (Step 0), so there is no "current branch's PR". With none given, stop and ask for it. If the PR is not found, stop and say so.

## Step 0: Start fresh and apart (stop if either check fails)

A review that shares the author's context or the author's branch is not blind. Check both before anything else, and stop at the first failure. Do not review "just this once", whatever is said in chat: a written exception is a new owner decision.

1. **Fresh.** Before this invocation the conversation holds only what the harness loads by itself (instruction files, memory, the second-brain notes). The one launch prompt that names this skill and the PR (for example "Run the pr-review skill on pull request 4.") is the invocation itself and does not count as an earlier turn (DEC-73). If there is any other earlier user or assistant turn, any earlier tool output or any compaction summary, stop. Fresh means a context of zero, not a compacted one. This is also checked mechanically: the coordinator writes a one-time start marker, the file `.tmp/review-start/pr-<number>` in the review worktree, before it launches this session. Require it, then delete it as the first thing you do. The marker is used up even if a later check fails: start again with a new session and a new marker. No marker means this session was not started by the launcher for this PR (typed by hand, or a session that already ran a review): stop.
2. **Apart.** Resolve the PR (`gh pr view <pr> --json number,headRefName`). Then all of these must hold:
   - `git branch --show-current` matches `(^|/)review[/-]pr-<number>$`, the name of a review worktree, and differs from `headRefName`;
   - the folder you are in (`git rev-parse --show-toplevel`) is not the worktree where `headRefName` is checked out (`git worktree list --porcelain`).

A later round gets a new session and a new marker, in the same review worktree or a new one.

On a failure, write one plain line saying which check failed and print the two launcher commands from `git-workflow-and-versioning` ("Worker sessions and review sessions"), then stop. Write nothing else.

## Step 1: Resolve and pin the whole range (fail fast)

```
gh pr view <pr> --json number,title,body,state,isDraft,baseRefName,headRefName,headRefOid,baseRefOid,author,commits,files,statusCheckRollup,mergeable,reviewDecision
git fetch origin <headRefName> main
git merge-base origin/main <headRefOid>
git log --format='%h %an <%ae> | %cn <%ce> | %s' <merge-base>..<headRefOid>
git diff --name-status <merge-base>..<headRefOid>
```

1. **Pin the revision.** Compare `headRefOid` with the commit you review (`git rev-parse HEAD` in your worktree). State both in the header. Reviewing a different revision than the PR is the most embarrassing failure available; a stale branch is fetched, not reviewed.
2. **Pin the range, not the tip.** A PR is every commit since the merge base. Record the commit count and the full list (hash, subject).
3. **Reconcile.** The commit count from GitHub must equal `git rev-list --count <merge-base>..<head>`. The `files` list from GitHub must equal `git diff --name-only <merge-base>..<head>`. A mismatch means you resolved the wrong range: stop and re-resolve; never reconcile by dropping files.
4. **Force-push check.** A listed commit unreachable from your head means the branch was rewritten after it was opened. Say so, review the current range only, and re-verify every earlier finding against it (Step 2).
5. **Freshness.** `git rev-list --count <head>..origin/main` above 0 means `main` has moved. Review the branch as it will land: `git merge-tree --write-tree origin/main <head>` (or a throwaway merge in a scratch worktree); a conflict is a finding in the file it touches. Grep the merge result for novelty and "already true on main" claims, never the branch alone, and check "was this already true before the PR?" against `origin/main`, so a rule this PR itself adds is not counted as its own prior art.
6. **Work in a scratch worktree** at the head (`git worktree add ../wickwise-pr-<n> <head>`), so the mutation check in Step 6 never touches the branch. Remove it at the end. Never `git stash`.
7. **Size.** Over about 300 changed lines of production code, say the PR was too big (retro item), and review it by area rather than skipping.

## Step 2: Previous round (follow-ups)

Look for an earlier review of this skill on the PR: `gh pr view <pr> --json comments,reviews`, and find a body whose first line is `<!-- pr-review | round=<n> | reviewed_sha=<sha> -->` (fallback: a heading `# Review: PR #` or the trailer line). The highest round, whoever posted it, is the previous round. If none, this is round 1.

- Head equals `reviewed_sha` and that round is the owner's or yours: stop with "nothing new since round n".
- Otherwise classify **every** earlier finding: **Resolved** (say what changed and where), **Not addressed** (carry forward verbatim), **Partially addressed** (say what is left), **No longer applicable**, or **Not adopted** (the earlier round was someone else's and you disagree; one sentence why). None is silently dropped.
- **Delta only.** Steps 4 to 7 analyse the commits since `reviewed_sha`; files unchanged since then reuse the earlier verdict.
- **Previous-review miss cap.** Before calling a finding new, check that every location it cites did not already exist with the same text at `reviewed_sha` (`git grep <pattern> <reviewed_sha>`), and was not in scope of an earlier finding. If both hold it is the earlier review's miss: cap it at the earlier finding's tier and say so. The cap never excuses a Critical.

## Step 3: Categorise the changes

Put every changed file in one kind. The kinds decide which later steps run; a mixed PR runs the union.

| Kind | Paths | Extra care |
|---|---|---|
| App code | `src/main/**`, `src/preload/**`, `src/renderer/**`, `src/shared/**` | all of Step 6 and 7; boundary and replay rules |
| Tests | `tests/**`, `*.test.*` | teeth first (B1, B2, B3) |
| Planning and docs | `planning/**`, `docs/**`, `specs/**`, `design/**` | authority order; signed documents (B10) |
| Skills and agents | `.claude/**`, `AGENTS.md` | registration parity with the sibling skills; no runtime idiom where intent would do |
| Guard, hooks, scripts | `scripts/**`, `.githooks/**`, `CONSTRAINTS.md`, `package.json`, `.gitignore` | a loosened check is a finding; dependencies need an architecture update first |
| Packaging and config | `electron*.yml`, `tsconfig*`, `vitest.config.ts`, `playwright.config.ts` | security fuses, CSP, window settings |

A docs-only PR skips the mutation check and the replay and boundary criteria and records them `n/a`. It still runs Steps 4 and 5 in full.

## Step 4: Verify the PR's claims, then run the gates

1. **Extract every claim** the PR makes about itself: title, each body bullet ("tests pass", "no behaviour change", "closes task X", "guard clean"). Each claim becomes a row: claim, the command that checks it, result. A claim with no check is **unverified** and goes in "Could not verify".
2. **Run the gates at the head, in the scratch worktree** (`npm install` there first if needed) and paste exit codes and counts:
   - `npm run typecheck`, `npm run lint`, `npm test`. In a fresh worktree install with `npm ci --ignore-scripts` (no Electron download) and say so under "Could not verify". `npm test` runs two runners (vitest, then `node --test`) and the tail shows only the last: add both counts and compare the sum with `scripts/check/ratchets.json` (`tests`); a PR that claims a new floor must match it exactly.
   - `node scripts/check/floor-guard.mjs all` and `node scripts/check/floor-guard.mjs range <merge-base>..<head>`
   - `npm run lessons:check` when lessons changed; `npm run test:e2e` only when the PR touches the window, preload, IPC or CSP.
3. Red at the head is a Critical (B12), whatever the PR says. "CI is green" from `statusCheckRollup` is not a substitute for running them; if the repo has no CI, say so.
4. A test count that fell, a `.skip`, `.todo`, `.only`, or a changed fixture or golden value is a finding until Step 6 explains it.

## Step 5: The public-repo sweep (PR-only checks)

The repository is public (DEC-58). Run each as a command over the **added lines and every commit message and the PR text**, and report each hit as `file:line` and its kind, **never the value itself**.

| Check | How |
|---|---|
| Personal folder path (only `USER`, `x`, `Public`, `Default` allowed) | `git diff <range> -U0` scan; guard rule C17 |
| Author and committer email of **every** commit end in `@users.noreply.github.com` | the `git log` of Step 1; never print the address |
| No real name, work email, private link (claude.ai artifact, internal host) | scan diff, commit messages, PR title and body |
| No secret shape (GitHub, AWS, Slack, Google, Stripe, `sk-` keys, private-key blocks, `.env*`, `*.pem`, `*.key`, `*.sqlite`) | guard C04, C05 plus a scan of added lines |
| No `Co-Authored-By` or `Generated with` line in a commit message or the PR body (owner's rule) | `git log --format=%B <range>` and the PR body |
| No `--no-verify` evidence: hook-bypassing commits | commit exists but `floor-guard pre-commit` would have refused it |
| Branch name is `<type>/<slug>` (phase, feat, fix, docs, chore, refactor, test, spike); no commit made directly on `main` | `headRefName`; guard C18 where present |
| PR text if `scripts/tools/pr-check.mts` exists on the merge result: run `checkPrTitle` and `checkPrText` over title and body | title plain words, 72 characters at most, no DEC, AM, R or C id, no file name; body sections What this does, Why, What changed, How it was checked, Technical details |
| New dependency, process or external service | `package.json` and lockfile diff; the architecture model must change first (CLAUDE.md "Ask first") |

## Step 6: The code review: delegate, do not copy

If the PR contains app code or tests, run `code-review-and-quality` with the PR's range as its argument (`<merge-base>..<head>`), including its Step 1 mutation check, which you run **in the scratch worktree**: invert one condition, run the touched test file, revert with `git checkout -- <file>`. Two `code-reviewer` agents (spec axis, standards axis), routed with `agent-routing`. For the spec axis the "task card" is the PR's linked task (`planning/tasks/Pn-tasks.md`) plus the DECs it cites; a PR with no task card and no DEC behind it is itself a scope finding. Keep the two axes side by side; never merge or re-rank them.

**Probe what the PR adds.** When the PR adds or changes a checker (a guard rule, a text filter, a validator, a hook), the mutation check is not enough: run it against a short list of known-bad and known-good inputs, written to a file in the scratchpad, and compare the result with the rule it claims to implement (DEC, `CONSTRAINTS.md` row). Every shape or case the rule names must appear in the probe. A checker that accepts a case its own rule lists is a finding even when every existing test is green: the tests only cover what the author thought of.

A docs-only PR gets the spec axis only, against the authority order (requirements, DECs, architecture, plan, ref, plan files, specs; higher wins), plus Step 7's signed-document checks.

**The blind pass (app code touching `engine/`, `teacher/`, `getVisible`, IPC, the coach bridge or the key store).** Also spawn one context-blind `code-reviewer`. It receives the diff and the blocker table below, and **not** the PR description, the task card, or any earlier finding. It must classify before it is told anything about the intent: a reviewer primed with the expected outcome confirms it. Compare its findings with the two axes; a Critical only the blind pass found is reported as such.

## Step 7: Judge against the blockers

A **blocker is binding**; it makes the verdict CHANGES REQUIRED whatever else is good. There is no score to negotiate with.

| # | Blocker | Typical evidence |
|---|---|---|
| B1 | A test that cannot fail: green after the mutation, only asserts "no error", or `.skip` / `.todo` / `.only` | Step 6 mutation result |
| B2 | A negative or refusal case with no positive control on the same path (a broken or unrouted handler passes every "refused") | the spec: both cases, same path |
| B3 | An expected value, fixture or golden edited to match what the code now does | `git diff` on tests and fixtures, with the reason |
| B4 | A candle, indicator, snapshot or coach context reaching the renderer or the coach other than through `getVisible()`; a future candle in replay; blind mode leaking | imports and call paths |
| B5 | A grade, tag, risk, size, mastery or pass/fail derived from coach output, or `engine/`/`teacher/` importing `coach/` | imports, `config/rules.ts` use |
| B6 | Boundary loosened: window security, CSP, renderer network or Node access, a preload method outside the contract, an IPC handler without zod, a channel not in `contract.ts` (C11, C14, C16) | the diff of those files |
| B7 | The API key logged, stored in the database, returned over IPC or committed; any secret shape | Step 5 |
| B8 | A privacy leak in the diff, a commit message, the PR text, or a commit's author or committer (C17) | Step 5 |
| B9 | An attribution line, a `--no-verify` commit, a direct commit on `main`, or a push or merge outside DEC-62 | Step 5 |
| B10 | A signed or owner-only document changed without the owner's words: `planning/plan.html` edited (un-signs it), `planning/signoff.md` written, `docs/requirements.md` changed, a DEC row's history rewritten | `git log -p` on those paths; the owner's message in this PR or session |
| B11 | Scope breach: code or files with no task, DEC or spec line behind them; an unreviewed new dependency, process or service | Step 6 spec axis, Step 5 |
| B12 | Typecheck, lint, tests or `floor-guard` not clean at the head | Step 4 |

Also run these per-item criteria and file what they find as required items (they block only through B1 to B12):

- **Determinism:** no sleeps, retries or ordering assumptions; data seeded by the test, not left over from a previous run; no real clock or network. A retry turns a nondeterministic failure into a silent pass. Run the changed test files twice and compare.
- **Fail-closed:** every new error path refuses or flags; no `catch` that guesses; nothing fills on stale data.
- **Single writer:** no second writer of a table, column, file or threshold; thresholds only in `config/rules.ts`; signals only in the registry.
- **Traceability:** task card ↔ DEC ↔ requirement ↔ test; every id cited exists (`grep` it); a name, channel or field spelled the same everywhere.
- **Fixture integrity:** shared fixtures not mutated by another test; the empty and edge cases exist and something uses them, not merely builds them.
- **Readability:** a stranger sees what behaviour a test protects within 30 seconds; the failure message names the case.

## Step 8: Classify every finding, then read the verdict off them

Classify first, derive the verdict second; deciding the verdict first is how a review lists three blockers under a green summary.

**Find the rule before filing "inconsistent".** The commonest wrong finding is a deliberate convention reported as drift. Before one survives, locate what establishes the convention: a DEC, `CLAUDE.md`, `CONSTRAINTS.md`, `docs/ref`, or two siblings doing the same. Rule says the PR is right: not a finding (it goes in verified-clean). Rule says it is wrong: a finding, citable. No rule either way: an **open question**, never a defect, and never a proposed rename to a convention you inferred.

| Tier | Icon | Meaning |
|---|---|---|
| **Critical** | 🔴 | Any blocker B1 to B12, or a contradicted spec line. Blocks the merge |
| **(required)** | 🟡 | Real, localised, must be fixed before merge |
| **Nit** | 🔵 | Style or low consequence; fine to skip |
| **FYI** | ⚪ | Outside this PR; noticed, not touching |

The icon is not a mood. It is read off the tier, and the verdict icon off the highest tier present.

- **Pre-existing cap.** A defect already on `origin/main` that the PR did not write or change is capped at **FYI** and labelled *Pre-existing*. Prove it with `git show <merge-base>:<path>`, not memory. The cap never covers what the PR's diff introduced, or a Critical the PR newly makes reachable.
- **Severity is separate from disposition.** Required-before-merge does not make a finding Critical.
- Every finding carries `file:line`, the quoted rule or spec line, and the command that showed it.

**Verdict, exactly one:**

- 🟢 **READY**: no Critical, no required item open.
- 🟢 **READY WITH FOLLOW-UPS**: no Critical, no required item; the follow-ups are 🔵 or ⚪ and named.
- 🔴 **CHANGES REQUIRED**: any 🔴 Critical.
- 🟡 **CHANGES REQUIRED**: no Critical, but at least one 🟡 required item open.

## Step 9: Write the review

Save to `.tmp/pr-reviews/pr-<n>/round-<k>-review.md` (`.tmp/` is gitignored; never write a review into a tracked folder, it can quote paths). Print it in the chat as well. The file is posted verbatim in Step 10, so keep the marker first and the trailer last.

**Make it scannable.** Icons say what a line is before it is read; collapsing keeps evidence out of the way until wanted.

- **Tier icons:** 🔴 Critical, 🟡 required, 🔵 Nit, ⚪ FYI, on every finding line in the summary, the finding itself, and the Recommendation.
- **Status icons in tables:** ✅ passed or clean, ❌ failed or refused, ➖ `n/a` (excluded, never a pass), ⚠️ could not verify.
- **Section icons:** one per heading, as in the shape below, and the same every round so a reader learns them.
- **Visible always** (the 15-second read): the title, the verdict block, 💬 In plain words, 👀 At a glance, 🔁 Since the last review, ❓ Could not verify, 🛠️ Recommendation. "Could not verify" is never collapsed: unverified work must not hide.
- **Collapsed with `<details>`** (evidence, read on demand): 🧾 Claims checked, 🚦 Gates, 🔐 Public-repo sweep, 🔎 each finding (one block each), ✅ Verified clean, 📝 Assumptions.
- **The summary line of a collapsed block carries its result**, so it can stay closed: `🚦 Gates: 5 of 5 clean`, `🔐 Public-repo sweep: 8 checks, 0 hits`, `🧾 Claims checked: 6 confirmed, 1 unverified`.
- **A block holding a failure is opened** (`<details open>`): a red gate, a sweep hit, or a claim that failed. A finding block stays closed, because At a glance already names it.
- **GitHub renders markdown inside `<details>` only after a blank line** after `</summary>` and before `</details>`; leave both, or tables show as plain text.

Shape, in this order:

````
<!-- pr-review | round=<k> | reviewed_sha=<head sha> -->
# 🔍 Review: PR #<n> <title> (Round <k>)

> ### <🔴|🟡|🟢> Verdict: <CHANGES REQUIRED | READY WITH FOLLOW-UPS | READY>
> <one line: the blocker or required count and the weightiest item, or what was verified>

*Reviewed at `<head sha>` vs `main` `<base sha>` · <N> commits · <M> files · merge: <current|materialized|stale>*
*Reviewer: `<model>` · Reasoning effort: `<as the runtime exposes it, else "not exposed by runtime">`*

## 💬 In plain words
<three sentences for the owner, no jargon, trading terms explained>

## 👀 At a glance
| | Finding | Where |
|---|---|---|
| 🟡 | **F1** the defect, not the remedy | `file:line` |

## 🔁 Since the last review (Round <k-1>)      (round 2 and later only, from Step 2)
| Previous finding | Status | Detail |
|---|---|---|

<details>
<summary><strong>🧾 Claims checked: <n> confirmed, <n> failed, <n> unverified</strong></summary>

| | Claim | Check | Result |
|---|---|---|---|

</details>

<details>
<summary><strong>🚦 Gates: <n> of <n> clean</strong></summary>

| | Command | Exit | Result |
|---|---|---|---|

</details>

<details>
<summary><strong>🔐 Public-repo sweep: <n> checks, <n> hits</strong></summary>

| | Check | Result |
|---|---|---|

</details>

## 🔎 Findings
<details>
<summary><strong>F1 · 🟡 the same line as At a glance</strong></summary>

<evidence, the quoted rule or spec line, the command that showed it, file:line>

</details>

<details>
<summary><strong>✅ Verified clean: <n> items</strong></summary>

| | Item | Evidence |
|---|---|---|

</details>

## ❓ Could not verify
- ⚠️ <what was missing; never empty, or say why nothing was unverifiable>

<details>
<summary><strong>📝 Assumptions: <n></strong></summary>

<each also logged with the assumptions tool, R44>

</details>

## 🛠️ Recommendation
1. 🟡 one line citing F<n>
2. 🔵 one line citing F<n>

`pr-review · round=<k> · reviewed_sha=<sha> · merge=<current|materialized|stale> · gates=<clean|red|not-run>`
````

Label findings F1..Fn once, in tier order; every other place cites the label. The verdict, At a glance and Recommendation are three renderings of the same classification and must agree, icons included; check them against each other before saving. The Step 10 text check runs over the whole file, tags and icons included.

## Self-audit gate (before delivering)

- [ ] Reviewed revision equals the PR's `headRefOid`; range and file list reconciled with GitHub.
- [ ] Every number in the report came from a command run this session.
- [ ] Every earlier finding classified; none dropped; the miss cap used only with `git show` proof.
- [ ] Gates were run at the head, not read from CI.
- [ ] The sweep covered every commit's author and message and the PR text, and no value was printed.
- [ ] Every "inconsistent" finding names the rule it was checked against.
- [ ] Mutation check done in the scratch worktree and reverted (or recorded `n/a` with the reason).
- [ ] A Critical that only the blind pass found is marked as such.
- [ ] "Could not verify" is non-empty or you have said why nothing was unverifiable, and it is not inside a `<details>`.
- [ ] Icons agree across the verdict, At a glance, each finding and the Recommendation; every `<details>` summary shows its result and any block with a failure is `open`; each `<details>` has its blank lines.
- [ ] Scratch worktree removed; the PR's branch untouched.

## Step 10: Post the review (the owner's call)

Posting is the one outward-facing action this skill has, on a public repository, so it happens only with the owner's explicit yes for **that** review. There are two ways to give it:

- **`--post` on the invocation** (for example the launch prompt "Run the pr-review skill on pull request 3 with --post."). The flag is the yes, for the review this invocation produces and nothing else: it does not carry over to a later round, another PR, or a re-run without the flag. Do not infer it from an earlier `--post`, from a PR having been posted before, or from the owner saying "review it".
- **Asked after the review**, when the flag is absent: offer once, naming the action and the target on a line of its own: "Post this review as a comment on PR #<n>?" and post only on a yes.

Neither way skips the checks below. With `--post`, a failed check means **not posted**: say which check failed and leave the file, because the owner agreed to post a clean review of this revision, not any text at any cost. Under unattended or batch runs, post only with `--post`.

Before posting:

1. **Text check.** Run the Step 5 text rules over the whole review body: no personal path, email, private link, name, key shape or attribution line. The review reports hits as `file:line` and kind and never prints a value, so a clean body is expected; a hit means the report quoted something it should not, so fix the report, not the rule.
2. **Marker.** The first line is the hidden `<!-- pr-review | round=<k> | reviewed_sha=<sha> -->` marker and the last line is the trailer. Step 2 of the next round depends on both.
3. **Still the same revision.** Re-read `headRefOid`. If the PR moved since the review, say so and offer a new round instead of posting a stale one.
4. **No duplicate.** If a comment already carries this round and this `reviewed_sha`, do not post again; give its link.
5. **Size.** A comment is limited to 65536 characters. If the report is longer, post the sections up to "Findings" and the Recommendation, and say where the full file is; never silently truncate.

Post as an ordinary comment, never as a GitHub review with a state:

```
gh pr comment <n> --body-file .tmp/pr-reviews/pr-<n>/round-<k>-review.md
```

Then read it back (`gh pr view <n> --json comments`) and confirm the marker, the round and the sha in the posted body, and give the owner the comment URL. A new round is a new comment; do not edit or delete an earlier one. The one exception is the owner asking you to re-render the same round at the same `reviewed_sha` (for example a new layout): then edit that comment in place with `gh api -X PATCH repos/<owner>/<repo>/issues/comments/<id> -F body=@<file>`, after the same text check, and read it back. If the post fails, say so and leave the file; do not retry through another route.

Never `gh pr review --approve`, `--request-changes`, `gh pr merge`, `gh pr close`, `gh pr edit` or a thread resolution. GitHub refusing a review request for the author is its limitation (DEC-68), not a finding.

## Common rationalisations

| Rationalisation | Reality here |
|---|---|
| "CI is green, skip the gates" | The head may differ from what CI ran, and this repo's guard runs locally. Run them |
| "The PR says no behaviour change" | A claim is a row to check, not a fact |
| "It is only docs, skip the sweep" | Docs are where personal paths, private links and signed-file edits arrive |
| "The tests pass, so they bite" | Green after a mutation is the finding |
| "Score it 85 and move on" | A blocker fires regardless of anything else; there is no score to buy an exemption |
| "That looks inconsistent, file it" | Grep for the governing rule first |
| "The previous round missed it, so it is new" | Check `reviewed_sha` before calling it new |
| "It is a one-line fix, I will just push it" | This skill reviews. The fix is a separate task, on its own branch |

## Red flags

- A review of the last commit instead of the whole range
- A verdict with a Critical missing from At a glance
- A secret, path or email value printed in the report
- A mutation check run on the PR's own branch
- "Looks good" with an empty Could-not-verify list
- Posting without `--post` or the owner's explicit yes for that review; approving, merging or editing the PR at all
- Reading `--post` as permission for anything but one comment on this review
- A fix, a commit or a branch created during a review
