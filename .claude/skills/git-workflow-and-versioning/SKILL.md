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

## Branches

The trunk is `main`. Work on `main` with atomic commits. Use a branch only for a spike (`spike/<question>`, deleted once the answer is recorded) or a risky rewrite.

## Parallel agents

When two agents write at once, give each its own worktree (`git worktree add ../wickwise-<task> main`) and disjoint files. Never rebase a worktree another agent is using.

## Regressions

`git bisect start; git bisect bad; git bisect good <sha>; git bisect run npm test -- <file>`, using the reproduction test from `debugging-and-error-recovery`.

## Publishing (only when the owner asks)

Show `git log --oneline` for what would go out, state the branch and remote, and wait for the owner's word. Then push once, without force.

## Red flags

- `git push`, `--force` or `--no-verify` anywhere without the owner's words in this session
- A commit mixing two tasks, or code with planning
- The database or anything under `data/` staged
- A commit message that explains what changed instead of why
