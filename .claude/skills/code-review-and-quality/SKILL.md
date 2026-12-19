---
name: code-review-and-quality
description: Two-axis review of a Wickwise diff before a task is ticked or committed - a Spec axis (does the code do what the task card, the functional design, the DECs and plan.html say, nothing more, nothing less) and a Standards axis (fail-closed, single writer, code decides not Claude, replay integrity via getVisible, local-only boundary, Node 26/Windows conventions, simplicity). A self-review plus one context-blind code-reviewer agent per axis; findings carry severity and a quoted spec line. Adapted from an earlier project's skill of the same name.
argument-hint: '[task id | git range, default: working tree vs HEAD]'
---

# Code review and quality on Wickwise

This skill reviews a diff before a task is ticked or committed. For a whole pull request (its range, its claims, the public-repo sweep), use `pr-review`, which calls this skill for the two axes. There is no second human, so review is a self-review with a fixed checklist, plus one context-blind `code-reviewer` agent per axis. The point is not approval; it is to find what the author can't see.

## Step 0: pin the diff

```
git diff --stat HEAD            # or <range>
```

Confirm it is non-empty and limited to the task card's files. Anything outside the card is a scope finding before the review starts.

## Step 1: review the tests first, and make them bite

1. Read the new or changed tests before the code. Do they test behaviour at the agreed seam, with literal expectations, boundary triplets and fail-closed cases?
2. **Mutation sanity check:** invert one condition in the production code (`>=` to `>`, an exemption removed, `getVisible` bypassed), run the test file, then revert. If the tests stay green, that is a **Critical**: the tests don't bite.
3. Any `.skip`, `.todo` or `.only`, or a fixture edited to pass, is a finding.

## Step 2: two axes, two agents

Spawn two `code-reviewer` agents in parallel, routed with `agent-routing` (floor T3), one per axis. Give each the diff range, the task card, the pointers below and the axis name. Tell each to stay under 400 words and to find what is wrong, not validate. Report the two axes side by side; never merge or re-rank across them.

**Spec axis.** Sources: the task card's acceptance criteria, the functional design section, the DECs it cites, and the plan.html section. Findings:

- a requirement missing or partly done (quote the spec line);
- a requirement implemented wrongly (quote both);
- scope creep (code with no spec line);
- a name, field, tag, IPC channel or threshold that differs from the docs (quote the grep result).

**Standards axis.** Sources: `CLAUDE.md`, `CONSTRAINTS.md`, `security-and-hardening` and `test-driven-development`. Project rules first:

- **Code decides:** no grade, tag, risk, size, mastery or pass/fail derived from coach output; `teacher/` and `engine/` don't import `coach/`.
- **Replay integrity:** every candle, indicator or snapshot path to the renderer or the coach goes through `getVisible()`; only closed candles are cached; blind mode leaks nothing.
- **Fail-closed:** every error path refuses or flags; no `catch` that guesses; nothing fills on stale data.
- **Single writer:** no second writer of any table, column or file.
- **Thresholds:** read from `config/rules.ts`, never inlined.
- **Boundary:** secure window settings and CSP (C11); preload exposes only typed contract methods (C16); every IPC handler validates with zod; imports follow the module map (C15); the API key only via the key store, never logged, stored or returned over IPC (C14); coach calls go through the spend cap; no real API call in tests (C13).
- **Node 26 and Windows:** strippable TypeScript (`.ts` imports, `import type`, no enums); `path.join`; INTEGER columns for timestamps.

Then smells, as judgement calls that project rules override: long function, deep nesting, a boolean flag parameter, duplication, dead code, generic names, comments that restate the code.

## Step 3: severities and the verdict

Prefix each finding:

- **Critical:** a wrong grade or fill, a leak, a boundary breach, a test that doesn't bite, or a contradicted spec. Blocks the commit.
- **(required):** must be fixed before the task is ticked.
- **Nit:** style; fix if cheap.
- **FYI:** context for a later task; goes in "noticed but not touching".

Lead with the highest-leverage finding per axis. Approve only when every Critical and required item is fixed.

## Step 4: simplicity pass

Ask of the production diff: could it be fewer lines? Is each abstraction earning its keep? Would a staff engineer say "why didn't you just…"? **Never simplify a fail-closed branch, an exemption or a getVisible path** without a test proving unchanged behaviour. Claude Code's `/simplify` is fine for UI code.

## Step 5: finish

- Fixes land in the same task, with their tests, followed by one more review cycle if a Critical was found.
- Record the two one-line summaries and the mutation-check result in the task card.
- Keep a reviewed change to about 100–300 lines; above that the task was too big, so say so in the retro.

## Common rationalisations

| Rationalisation | Reality here |
|---|---|
| "I wrote it an hour ago, I know it's right" | The first plan's six Criticals were all "known right". Run the reviewers |
| "The mutation check is theatre" | One removed exemption shows whether the lesson-drill test exists |
| "Both axes said the same thing, merge them" | Keep them apart; a spec gap and a standards gap need different fixes |

## Red flags

- A review done without reading the tests
- No mutation check on an engine, teacher or getVisible change
- Findings without a quoted spec line
- An approval with an open Critical "to fix later"
