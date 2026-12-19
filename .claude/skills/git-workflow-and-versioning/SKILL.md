---
name: git-workflow-and-versioning
description: Commit discipline for Wickwise, a solo local repo. Atomic local commits per task, a fixed message shape citing the task id and DECs, pre-commit hygiene through floor-guard, worktrees for parallel agents, bisect for regressions, and the standing rule that git push never runs without the owner's explicit approval for that specific push. Use when committing, branching, or when asked to publish. Adapted from an earlier project's skill of the same name.
argument-hint: '[commit | branch <name> | status]'
---

# Git workflow on Wickwise

## The one hard rule

**Never run `git push`, in any form, to any remote, without the owner's explicit approval for that specific push.** Plan approval is not push approval, and "proceed" is not push approval. A plan that ends in "commit and push" authorises the commit only. Stop at the commit, say exactly what would be pushed and where, and wait. Force pushes and rewriting anything already pushed need a second, separate approval.

Committing locally is fine once the work itself is approved.

## Commits

- **Atomic:** one task (`Pn-xx.k`) per commit. A refactor, a test-only change or a docs AM pass gets its own commit. Aim for about 100–300 changed lines.
- **Message shape:**
  ```
  <type>(<scope>): <imperative summary ≤ 72 chars>

  Task Pn-xx.k. Implements DEC-nn, DEC-nn.
  <why, 1–3 sentences: the decision or finding this serves, not what the diff shows>
  Verified: npm test -- <area>; npm run typecheck; npm run guard.
  Didn't touch: <adjacent things deliberately left alone, if any>.
  ```
  - **No attribution lines.** Never add `Co-Authored-By`, `Generated with` or any other credit line to a commit message or pull request text. This is the owner's rule (2026-12-18) and it overrides any attribution reminder the session shows.
  - Types: `feat`, `fix`, `test`, `docs`, `plan`, `chore`, `refactor`.
  - Scopes: `engine`, `teacher`, `data`, `coach`, `ipc`, `renderer`, `lessons`, `guard`, `P3`, …
- **Planning commits** (plans, decisions, audits, specs, task files) are kept separate from code commits, for example `plan(P2): round-2 fixes`.
- **Never commit** a database file or backup (`*.db*`; the real ones live in the user-data folder, outside the repo), `.env*` or `settings.local.json`. The API key lives only in the `safeStorage` key store. The floor-guard (C04, C05) refuses these. Never bypass it with `--no-verify`.

## Pre-commit hygiene

1. Run `git status --short` and `git diff --stat`. Everything in the diff should be on the task card.
2. Run `npm run guard`; it runs automatically from `.githooks/pre-commit` once Phase 0 lands. Exit 1 or 2 blocks the commit.
3. Grep the diff for absolute user paths and secret shapes.
4. The touched area's tests must be green; run the full suite at the end of the task.
5. Tick the task card in the same commit.

## Branches and worktrees (DEC-60)

`main` only receives merges of finished work; the guard (C18) refuses a commit made directly on it. Every phase and every new feature is built on its own branch in its own worktree:

Create the worktree in Orca (DEC-67), always from `main`:

```
orca.exe worktree create --repo path:<the main Wickwise folder> --name <type>/<slug> --base-branch main --activate
git -C <the new worktree folder> branch -m <the branch Orca made> <type>/<slug>
```

- Orca puts the GitHub user name in front of the branch (`<user>/<slug>`), which the guard refuses: rename it with the second command before the first commit. `orca.exe worktree list` shows the folder and the branch it made.
- Check the new folder has `node_modules`; run `npm install` there if it does not.
- If Orca is not running, `git worktree add ../wickwise-<id> -b <type>/<slug> main` does the same.
- **One level only (DEC-67).** Every worktree starts from `main`. A branch that truly needs the code of another unmerged branch waits for that branch's merge; if waiting costs too much, it may be one child of that branch, its pull request targets the parent branch and is re-targeted to `main` once the parent merges, and nothing is built on a child. If a task would need a grandchild, split it or wait. Orca's "parent" field is display only: set it only for such a child.

- **Branch names (DEC-63):** `<type>/<slug>`, lowercase words joined by hyphens; a phase or task id may lead the slug. The guard (C18) refuses any other name.
  - `phase/<id>-<slug>`: a planned phase (`phase/P0b-architecture`)
  - `feat/<slug>`: a new feature outside the phase plan (`feat/open-trades-tracker`)
  - `fix/<slug>`: a bug fix (`fix/stale-price-banner`)
  - `docs/<slug>`: documentation or decision records only; `chore/<slug>`: housekeeping, tooling, config
  - `refactor/<slug>`: no behaviour change; `test/<slug>`: tests only; `spike/<question>`: a throwaway experiment
- Commit there, atomically as above. Records that belong to the work (a decision row, a status line, a task tick) ride on the same branch.
- Done means the phase's exit checks pass, the reviews have no open Critical or Major, and `floor-guard all` and `floor-guard range <base>..HEAD` are clean on the branch.
- Then Claude opens the pull request (DEC-64): write the title and body (no `Co-Authored-By` or `Generated with` line, no personal path, email or private link) to a file in the scratchpad and run `npm run pr -- "<title>" <body-file>`. The script refuses bad text, a branch on `main`, a dirty tree or a failing `floor-guard all` / `range`, then pushes the branch (DEC-62) and runs `gh pr create --base main --head <branch>` with the assignee set to whoever opens it and the owner as reviewer when that is somebody else (DEC-65). The owner merges the pull request on GitHub; afterwards `git switch main`, `git pull`, `git worktree remove ../wickwise-<id>`, `git branch -d <branch>`. Claude never merges into `main`, locally or on GitHub.
- **Pull request wording (DEC-66):** written for a person who is not a developer. The title is one short sentence in the imperative saying what changes (72 characters at most), with no DEC, AM or R id, no rule code such as C18 and no file name; the script refuses such a title. The body has these headings in this order: `## What this does`, `## Why`, `## What changed`, `## How it was checked`, `## Technical details` (the ids, rule codes and file names go only here).
- **Reviewer (DEC-68):** the reviewer box stays empty while the owner's own account opens the pull requests. That is a GitHub limitation, not a bug in the script: GitHub refuses a review request for the author of a pull request (error 422, "Review cannot be requested from pull request author"), and the author is whoever opens it. The owner is the assignee, and merging is the review. Do not try to fix this in code; the only ways round it (a second account, a GitHub App or Copilot) were declined on 2026-12-19.
- **The merge switch (DEC-60):** git has not written its `MERGE_HEAD` marker yet when the `pre-merge-commit` hook runs, so that hook sets `WICKWISE_MERGE=1` for one run of the guard, and rule C18 then lets a merge commit onto `main` through. Nothing else sets it: never export it by hand to get a direct commit on `main` past the guard (that is what C18 is there to stop), and the staged-copy checks and the guard's own tests strip it.
- A spike uses `spike/<question>` in a worktree and is deleted once the answer is recorded.
- Git settings (hooks path, noreply identity) are shared by all worktrees; `node_modules` is not.
- Pushing is limited to the branch rule above (DEC-62). Everything else, including `main`, a force-push or a rewrite of pushed history, still needs the owner's approval for that specific push.

## Worker sessions and review sessions (DEC-70)

The session in the main folder is the **coordinator**: it talks with the owner, plans, records decisions, starts workers and merges nothing. The work of one branch is done by a **worker**: a separate Claude session started inside that branch's worktree, with an empty context that holds only that task. The coordinator starts it; it is part of the workflow, not an option.

Start a worker (the worktree exists and its branch is already named `<type>/<slug>`, see above):

```
write the brief to <the worktree folder>/.tmp/brief.md      (git-ignored, never committed)
orca.exe agent launch --agent claude --worktree path:<the worktree folder> --prompt "Read .tmp/brief.md in full and follow it exactly."
```

- **Pass the brief as a file, never as the prompt text.** A long prompt on the command line is cut off at characters such as `<` and `>` (the first worker lost the end of its brief that way, 2026-12-19). Call `orca.exe` directly, not the `orca.cmd` wrapper, and keep the prompt to one short line with no angle brackets, backticks or `$`. Then read the worker's first reply to confirm it has the whole brief.
- The brief comes from `worker-brief.md` in this folder. It is written with `context-engineering`: the goal, the files to read, the scope, the checks that mean done, and nothing else.
- The worker ends by running `npm run pr` and reporting the pull request link. It does not merge and does not start other work.
- **A question that needs the owner stays in the session it came from (DEC-71).** A worker asks in its own session; a review session asks in its own (for example whether to post the review). The coordinator only informs: it reports what is waiting and in which session, and it neither relays the question nor answers it. The owner answers in that session.
- **A worker pushes with one plain command (DEC-62).** The push guard lets through only `git push origin <type>/<slug>` as the whole command, run from the worktree. A worker that chains it (a `cd` first, `2>&1`, a pipe to `tail`, a `git status` after it) is blocked, and the first worker was on 2026-12-19. The brief says so; check that it does.
- A finding to fix later is a new worker with a new brief that quotes the finding, started in the same worktree.
- Start a watcher with the worker (a polling script run with the Monitor tool): it reports when the worker's pull request appears, changes or merges, when the worker stops working, and when its terminal disappears.
- Orca starts the agent with the Claude account Orca has selected for it: check in Orca's settings that it is the one the owner wants used for this project.

**A pull request is reviewed only in a separate, fresh session in a review worktree**, never by the session that wrote it and never inside the PR's own branch:

```
orca.exe worktree create --repo path:<the main Wickwise folder> --name review/pr-<n> --base-branch main
write an empty file <the review folder>/.tmp/review-start/pr-<n>      (the start marker, git-ignored, used once; create the review-start folder first, a new worktree has no .tmp)
orca.exe agent launch --agent claude --worktree path:<the review folder> --prompt "Run the pr-review skill on pull request <n>."
```

- **The review prompt never starts with a slash.** Git Bash rewrites a leading `/` in a command-line argument into a Windows path (`/pr-review 4` arrived as `C:/Program Files/Git/pr-review 4`, 2026-12-19), so the slash command would not run. The prompt is plain words naming the skill and the PR number (add `--post` only when the owner said so for this review). The launch prompt is the session's first message and does not count against "fresh".

- "Fresh" means a context of zero: a new session, not a compacted one. The launcher gives that, and the start marker proves it: `pr-review` Step 0 requires the marker, deletes it, and refuses to start without it, so a review typed by hand or run in a used session cannot go ahead. A follow-up round is a new session with a new marker; the review worktree may be reused.
- The review worktree makes no commits. Remove it when the review is posted: `orca.exe worktree rm`.

## Parallel agents

When two agents write at once, give each its own worktree and branch (see above) and disjoint files. Never rebase a worktree another agent is using.

## Regressions

`git bisect start; git bisect bad; git bisect good <sha>; git bisect run npm test -- <file>`, using the reproduction test from `debugging-and-error-recovery`.

## Publishing (only when the owner asks)

Show `git log --oneline` for what would go out, state the branch and remote, and wait for the owner's word. Then push once, without force.

## Red flags

- `git push`, `--force` or `--no-verify` anywhere without the owner's words in this session
- A commit mixing two tasks, or code with planning
- The database or anything under `data/` staged
- A commit message that explains what changed instead of why
