# Retro

## 2026-12-18: P0a

| # | Severity | Observation (one line, with the evidence file) | Proposed file change | Mechanical? |
|---|---|---|---|---|
| 1 | High | Reviewers, not the builder, found tests that pass without the code they guard: the `isInside` sibling-folder test, the packaged-dev-URL guard and the second-launch test (`tests/e2e/security.spec.ts`; the last was caught by the standards reviewer's own mutation, commit 0124e4b) | Add one line to every task card template's Verification block: `Mutation: <the line broken, the test that went red>`, and to the test-driven-development skill: a fail-closed test is not done until it has been seen red against a broken copy of the code | Partly. The line is prose; a check that every card's Mutation line is filled belongs in the first P1 task, with its failing test |
| 2 | Medium | Comments and notes claimed more than the checks showed ("runs on the real window", "sandboxed with no Node", `docs/ref/platform.md` PL32 and PL33 before AM-30) | In `docs/ref` rows and test comments, say what the check observed, not what it implies; a row names the check that would fail | No |
| 3 | Medium | The fuses of the real app cannot be read back with a project command: `scripts/verify/fuses.mjs` only handles the spike harness, so the close-out used a throwaway script | Queue for P1's first task: `scripts/verify/app-fuses.mjs` that reads `dist/win-unpacked/Wickwise.exe` and compares with the list in `electron-builder.yml`, with a test that fails when a fuse differs | Yes (needs its test first) |
| 4 | Low | The owner's machine had `OPENSSL_CONF` set, which the paid-spike script refuses (correctly); the owner needed the one-line fix | Already covered by the script's own refusal message; no file change | No |

**Applied now:** the no-attribution rule (git skill and `CLAUDE.md`, commit d99aca4, at the owner's request).
**Proposed for the owner:** nothing that changes a boundary, a requirement or effort. Items 1 and 3 become tasks in P1's first session unless the owner objects.
