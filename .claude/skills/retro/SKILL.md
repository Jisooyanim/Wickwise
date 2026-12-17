---
name: retro
description: End-of-session or end-of-phase retrospective for Wickwise that turns friction into mechanical improvements - a missing pointer in CLAUDE.md, a check that should exist in CONSTRAINTS.md, a prose rule that should be a test, a no-op instruction to delete, a skill that needs a step. Reads the session's own evidence (task cards, audit rounds, commit log, the assumptions panel verdicts) and proposes changes ranked by severity. Use after each build session, after each audit round, and at phase close. Adapted from an earlier project's skill of the same name.
argument-hint: '[session | phase Pn | round N]'
---

# Retro on Wickwise

One builder, many sessions, and a fresh context each time. Whatever the last session learned the hard way is lost unless it becomes a file: a pointer, a check, a test or a skill step. The retro's output is a short list of such files, most severe first, mechanical wherever possible.

## Inputs

- The task cards touched this session: notes, "noticed but not touching", verification outcomes.
- `git log --since=<session start> --stat`.
- The latest audit round for the phase: which finding classes recur. Compare against `.claude/skills/spec-designer/LESSONS.md`.
- The owner's verdicts on logged assumptions: an assumption marked wrong is a signal that a source was missing.
- The skills used this session, and where their steps were skipped or didn't fit.

## Categories, in order of leverage

1. **Automated checks.** Was anything caught by a person that a check could have caught? Read `CONSTRAINTS.md` first; a missing guardrail is itself a finding. Propose the rule row and its floor-guard check, or a test.
2. **Prose rules that should be mechanical.** A rule in `CLAUDE.md` or a skill that was broken anyway becomes a check, and the prose line is deleted.
3. **Navigation pointers.** Did the session spend time finding where something lives? Add one line to `CLAUDE.md` "Where things are" or to the relevant skill.
4. **Information access.** Did the session need a fact only the owner has (hours per week, lesson preferences, machine setup)? Record where it now lives (`docs/requirements.md` open questions, a settings default, a docs/ref note), so the next session doesn't ask again.
5. **No-op or contradictory instructions.** An instruction followed with no effect, or stated differently by two skills, is deleted or unified.
6. **Tool economy.** A repeated multi-step shell sequence becomes an npm script, with a line in `CLAUDE.md`.
7. **Bloat.** `CLAUDE.md` is pointers and boundaries. Anything that grew into explanation moves to a doc or a skill.
8. **Skill fit.** A skill step skipped three times is wrong or misplaced; propose the edit. Steps carried over from an earlier project that never fit this project are candidates for deletion.

## Output

Append to `planning/retro.md` (create it if absent):

```markdown
## <date>: <session | Pn | round N>

| # | Severity | Observation (one line, with the evidence file) | Proposed file change | Mechanical? |
|---|---|---|---|---|
| 1 | High | ... | ... | yes |

**Applied now:** <items of 5 lines or fewer applied in this retro, with commit sha>.
**Proposed for the owner:** <anything that changes a boundary, a requirement or effort>.
```

Apply the mechanical items within scope straight away (a pointer, a check with its test, a deleted no-op line), in their own commit `chore(retro): …`. Anything touching a requirement, a DEC or effort goes to the owner, one line each.

## Rules

- Evidence, not impressions: every observation names the file where it shows.
- Prefer deleting an instruction to adding one.
- A proposed check without a failing test for it is not a proposal; write the test.
- Keep the retro under a page. Three high-leverage items beat twelve.

## Red flags

- A retro that adds prose rules and no checks
- The same observation in two consecutive retros with no file changed
- `CLAUDE.md` longer after the retro than before
