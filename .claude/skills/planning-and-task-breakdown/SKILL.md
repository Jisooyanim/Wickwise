---
name: planning-and-task-breakdown
description: Turn a signed-off Wickwise phase's functional design (specs/Pn-<slug>-spec.md) into small, ordered, verifiable tasks recorded in planning/tasks/Pn-tasks.md, each with acceptance criteria, verification commands, dependencies, files and a size. Use through /plan-to-tasks once the design is current, or to re-cut a phase's tasks at the owner's request. Adapted from an earlier project's skill of the same name (from addyosmani and mattpocock).
argument-hint: '[phase number]'
---

# Planning and task breakdown on Wickwise

A signed-off plan says **what** and **why**, in work items with a Done-when. Its functional design restates it as journeys, tables, interfaces and tests. This skill turns each work item into tasks that one session can implement, test and verify. There is no tracker and no CI: the task file is the whole system.

**Entry check.** Proceed only if all of these hold:

- the phase is signed off: its `signoff.md` hash equals the plan's hash;
- `specs/<Pn>-<slug>-spec.md` is current: its `Plan sha256` matches, and §6 has no open G-rows;
- no task file with started tasks exists, unless the owner said "re-cut" in this conversation.

Planning is read-only for code and **read-only for the plan**.

**API-spend check.** List at the top any task that makes real Claude API calls (the Phase 0 spike, the manual smoke test), each with its estimated cost. They are billed to the owner's Console account: keep them to a minimum, get the owner's go first, and use the mock API everywhere else (C13).

## Step 1: read before you split

- **The functional design first.** Its use cases, journeys, validation tables, tables, interfaces and test design are what you slice. Follow its Source cells when a task needs exact wording.
- The plan (§2 sessions, §3 work items, §5 exit checklist), its questionnaire answers and the last audit Resolution table.
- Every DEC the work items cite.
- Existing code the phase touches, to find the pattern file each new piece should resemble.

Write down risks and unknowns as you go. An [S] platform fact becomes a `source-driven-development` task that lands before the rule that depends on it.

## Step 2: map the dependency graph

Most Wickwise work follows one shape. Build from the bottom up:

```
contract: table migration / TypeScript types / zod schema / IPC channel shape
   │
   ├── pure module: engine/* or teacher/* function (literal in → literal out)
   │      │
   │      ├── tests: happy path, each boundary, each fail-closed case
   │      │
   │      ├── IPC channel (contract + handler) that calls it, via getVisible() for any market data
   │      │      └── handler test with a fake sender + leak-sweep entry
   │      │
   │      └── UI component that shows it (web/)
   │
   └── coach use (only explains): context builder + mock-API tests
```

**Contract first.** Once the types and migration are in, the module, IPC channel and UI can be built in any order. A shared contract is its own first task.

## Step 3: slice vertically

Each task delivers one thing that works end to end and can be proven, not a layer of everything.

**Bad (horizontal):** `all migrations` · `all engine functions` · `all tests` · `wire it up`

**Good (vertical):**

- `P2-02.1: stop-loss gapped through fills at the open (orders.ts rule + 3 tests)`
- `P1-03.2: 4h view mid-candle shows a partial candle (aggregation + leak-sweep entry)`
- `P3-04.1: counter-trend tag exempt when RSI<30 is named and verified (rule + lesson-drill test)`

Prefer **tracer bullets**: the thinnest path through every layer first, then widen.

## Step 4: write each task

One entry per task in `planning/tasks/Pn-tasks.md`, under its work item:

```markdown
## Pn-xx.k: <short imperative title>

**Work item:** Pn-xx · **Decisions:** DEC-nn · **Spec:** specs/Pn-<slug>-spec.md §2.3 journey J2
**Description:** One paragraph: what this task makes true.

**Acceptance criteria:**
- [ ] <specific, testable condition, naming the test, table or screen it is read from>
- [ ] Fail-closed path covered: <the missing / malformed / stale / timeout case and its outcome>

**Verification:**
- [ ] `npm test -- <path>`
- [ ] `npm run typecheck`
- [ ] Manual: <what to look at in the running app, if anything>

**Dependencies:** Pn-xx.j (or "none")
**Files likely touched:** (≤ 5; more means split)
**Size:** XS | S | M · **Session:** Sn
**Status:** todo · **Commit:** —
```

The Status line is exactly `todo`, `in progress (step n of m)` or `done YYYY-MM-DD`, optionally followed by ` · **Commit:** <sha>`.

## Step 5: order, checkpoints, sessions

Order the tasks so that:

1. dependencies are satisfied (contract first);
2. every task leaves `npm test` green and the app runnable;
3. **the riskiest task comes first**: an [S] fact, a replay-integrity rule, a fill rule, a grader rule, the coach bridge;
4. a **checkpoint** follows every 2–3 tasks.

```markdown
### Checkpoint Pn-A (after .1–.3)
- [ ] npm test, typecheck and guard all green
- [ ] Leak sweep green (if any IPC channel or context builder was added)
- [ ] One manual run in the app (`npm run dev`)
- [ ] git status clean except the task file; local commit made
```

Map tasks onto the plan's §2 sessions. If they don't fit, record what moves in a "Session map" table and raise it with the owner: changing the plan is a plan edit, which needs re-sign-off.

## Task sizing

| Size | Files | Example |
|---|---|---|
| XS | 1 | One threshold read from config, with its boundary test |
| S | 1–2 | One fill rule with its tests |
| M | 3–5 | An IPC channel end to end: migration, module, handler, test |
| L | 6–8 | **Split it** |
| XL | 8+ | **Never.** That is a work item |

Split further when a task takes more than one session, needs more than three acceptance criteria, touches two independent components, or has "and" in its title.

## Task file layout

`planning/tasks/Pn-tasks.md` starts with a `| Field | Value |` table:

- Phase
- Spec
- Spec sha256, from `sha256sum`, never typed by hand

Then a "Work item index" table (work item → task ids), then a "Session map" table. Set `planning/status.md` to `build` when the file is written.

**Never overwrite an unfinished task file.** If the owner asked for a re-cut of the same phase, update it in place, re-stamp it and say what changed. For a different phase, stop and ask.

## Common rationalisations

| Rationalisation | Reality here |
|---|---|
| "The work items are tasks already" | Work items are design units; most need 2–5 tasks to fit a session |
| "Tests can be a separate task" | A rule without its tests is not done: same task |
| "I'll do the fail-closed case later" | Then it ships open. The stale, missing or timeout case is an acceptance criterion |
| "The verify script can wait" | If the rule rests on an [S] fact, the verify script is the first task |

## Red flags

- A task without acceptance criteria, verification commands or a fail-closed case
- A task touching more than ~5 files or two components
- An IPC channel added with no leak-sweep entry
- Riskiest work last; no checkpoints
- A task in which Claude produces something that grading reads

## Verification before implementation starts

- [ ] The entry check passed; status now says `build`
- [ ] Every task has criteria, verification, dependencies, files, a size of M or less, and a session
- [ ] Contract tasks come first, the riskiest early, and a checkpoint every 2–3 tasks
- [ ] Tasks that make real (billed) API calls are listed at the top, with cost
- [ ] The plan is unchanged
