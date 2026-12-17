---
name: plan-to-tasks
description: The command that takes signed-off Wickwise phase plans to buildable tasks in fixed order. It checks planning/signoff.md and planning/status.md, writes the functional design (functional-design skill) and then the task breakdown (planning-and-task-breakdown skill), stopping at the first point that needs the owner. Use when asked to "run plan-to-tasks", "prepare P2 for build", "turn the signed-off plans into tasks", or right after the owner signs off a phase. Adapted from an earlier project's skill of the same name.
argument-hint: '[Pn]  default: every phase whose next action is functional-design or planning-and-task-breakdown, lowest first'
---

# /plan-to-tasks: signed-off plan → functional design → tasks

```
planning/signoff.md ──────► functional-design ──────► planning-and-task-breakdown
 (owner's words)             specs/Pn-<slug>-spec.md   planning/tasks/Pn-tasks.md
```

The order is fixed. This command never signs off, never edits a plan, and never decides a gap.

## Step 1. Read the state

Read `planning/status.md`, then **re-check each row against the files**:

- **Signed off:** `signoff.md` has a row whose sha256 equals `sha256sum planning/plans/Pn-<slug>.html`. If the row is missing or the hash differs, the phase is `review`.
- **Design current:** the spec exists and its `Plan sha256` row equals the plan's hash.
- **Tasks current:** the task file exists and its `Spec sha256` row equals `sha256sum specs/Pn-<slug>-spec.md`.
- **Started:** some task's Status is `in progress …` or `done …`.

Where the table and the files disagree, the files win. Fix the table and say so. Show the owner the corrected table.

## Step 2. Pick the phases

With `Pn`, that phase only. Without it, every phase whose action is `functional-design` or `planning-and-task-breakdown`, lowest number first. If there is nothing to pick, report the table and stop.

## Step 3. For each phase, loop on the action

Re-check the state before each step, and act on what the files say, never on what you expect:

| Action | Do |
|---|---|
| `functional-design` | Invoke the `functional-design` skill with `<Pn>`, then loop |
| `gaps` | If every G-row in the design's §6 now has a decision on disk, invoke `functional-design` again (it rewrites with those sources) and loop. Otherwise stop this phase and list each open G-row with its question. Next comes: a plan-fixer adds the question to `Pn-questionnaire.md`, `/spec-designer questionnaire` decides it, the owner re-signs if the plan changed, then `/plan-to-tasks` runs again |
| `planning-and-task-breakdown` | Invoke `planning-and-task-breakdown` with `<Pn>`, then loop |
| `stop` | Stop this phase and ask the owner: started tasks were cut from an older design. Only on the owner's explicit "re-cut" in this conversation, invoke `planning-and-task-breakdown` to re-cut in place |
| `review` | Stop this phase. The owner must sign off (again) by typing "sign off Pn" |
| `build`, `done`, `spec` | Nothing to do here |

If the same action comes back right after its skill ran, the skill's output failed its check. Stop the phase and report why. Never run a skill twice in a row for one phase.

Run phases one after another in the main session, never in parallel, and say which phase is next between them.

## Step 4. Finish

1. Show the final status table.
2. Report in under 120 words: for each phase, the design and task files written, the task count, and what stopped where (gaps, sign-off, started tasks) as one-line owner items.
3. Do not commit unless the owner asks; never push.

## Must not

- Write or edit `planning/signoff.md`, or treat anything but the owner's own words in this conversation as a sign-off
- Edit a plan (it un-signs the phase), or a design's or task file's sha256 row, to get past a gate
- Re-cut a task file with started tasks without the owner's explicit go in this conversation
