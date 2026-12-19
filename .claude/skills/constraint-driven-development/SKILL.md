---
name: constraint-driven-development
description: A written, mechanically checked quality floor for Wickwise (CONSTRAINTS.md plus scripts/check/floor-guard.mjs) that stops any session from quietly lowering the bar - no skipped tests, no threshold moved without a DEC, no IPC channel without a leak-sweep entry, no engine/teacher import of coach code, imports per the module map, no tracked database file, secure Electron windows, the key reachable only through the key store. Use when setting up the repo's checks (P0), before every commit, and whenever a change touches a threshold, a test or an integrity rule. Adapted from an earlier project's skill of the same name.
argument-hint: '[init | check | explain <rule id>]'
---

# Constraint-driven development on Wickwise

There is no CI and one builder. The only thing that stops a tired session from deleting a test "for now", nudging a grader threshold, or adding an IPC channel that skips `getVisible()` is a check that runs by itself and refuses.

This skill owns two things:

- `CONSTRAINTS.md`, the bar, in rows C01–C18 (C17, privacy, is the public-repo rule, DEC-58; C18, branch, refuses commits directly on main and badly named branches, DEC-60, DEC-63);
- `scripts/check/floor-guard.mjs`, the guard.

Both are built in Phase 0 and run from a git pre-commit hook and at the end of every task. Until the guard exists, run each row's check by hand before committing.

## CONSTRAINTS.md

Every row is numbered and has a reason, a check and a stage. The current rows are in `CONSTRAINTS.md` at the repo root. Exceptions go in its `## Exceptions` section, each with an owner, a DEC id and an expiry date; the guard fails any exception past its expiry.

## floor-guard.mjs contract

- Node, ESM. It may use the `typescript` devDependency's parser and no other package (DEC-44).
- Diff-scoped against `HEAD`, untracked files included.
- Exit **0** clean, **1** violation, **2** could not run. The pre-commit hook blocks on both 1 and 2.
- Reports the rule id, file and line; never prints a secret value.
- Command form: `floor-guard <pre-commit|all|range> [rule…]`; a rule is picked by id or name (`tests`, `thresholds`, `secrets`, `leak-sweep`, `imports`, `ratchets`, `self`, `electron`, `ipc`, `api-in-tests`). `all` scans the whole tree and `range <base>..HEAD` each commit; both run at task end and close-out. `--no-verify` is banned (DEC-46).
- C10 protects `src/`, `tests/`, `resources/` and root config files; the guard, its tests, `ratchets.json`, the hooks and `CONSTRAINTS.md` may share a commit with each other (DEC-48).
- Implementation notes:
  - **C03** reads the commit message (via the `commit-msg` hook) for a `DEC-nn` whenever `config/rules.ts`, the fee or slippage defaults, or `engine/signals.ts` changed.
  - **C06** compares the channel list in `src/shared/ipc/contract.ts` and the coach-context builders with the leak-sweep test's case list.
  - **C08** scans the import graph.
  - **C09** keeps subject counts in `scripts/check/ratchets.json`. Only the coordinator writes it; a lower value needs an Accepted DEC naming C09, checked by `commit-msg` and `range` (DEC-47).

## Guarding the bar

When reviewing a diff, treat each of these as a violation unless a DEC is cited:

- a threshold, weight, fee or slippage value moved;
- a test made easier (an assertion loosened, a fixture edited to pass, `.skip`);
- a leak-sweep case removed;
- an exemption added to a grader tag without a lesson-drill test;
- a checker silenced (`// @ts-ignore`, `catch {}` around a validation);
- unfinished work merged in a permissive state (it must fail closed).

## Setup (Phase 0)

1. Write `scripts/check/floor-guard.mjs` and `scripts/check/floor-guard.test.mjs`, with one fixture per rule proving it fires.
2. Add `.githooks/pre-commit` (runs `node scripts/check/floor-guard.mjs pre-commit`) and `.githooks/commit-msg` (C03), then run `git config core.hooksPath .githooks`.
3. Add `npm run guard` and list it in `CLAUDE.md`.

## Common rationalisations

| Rationalisation | Reality here |
|---|---|
| "I'll skip this test until the rule is finished" | Then the rule is finished open. Fail closed, with a test |
| "The threshold was too strict anyway" | Then propose a DEC. The guard lets it through with the id in the commit |
| "The guard is blocking me on a false positive" | Fix the guard in its own commit with its own test (C10), never alongside the code |
| "No CI, so no point" | No CI is exactly why the pre-commit guard exists |

## Verification

- [ ] Every `CONSTRAINTS.md` row has a reason, a check and a stage
- [ ] `floor-guard.mjs` exits 0/1/2 as specified, and each rule has a test that proves it fires
- [ ] The hooks are installed, and a deliberate violation is refused
- [ ] The Exceptions section is empty, or every entry has an owner, a DEC and an expiry
