# Phase status

The skill that changes a phase's state updates its row, in the same edit as the file it wrote. `/plan-to-tasks` reads this table, but **re-checks it against the files** (sha256 rows, signoff.md) before acting, and fixes the table if it is stale.

**Actions, in lifecycle order:**

| Action | Meaning |
|---|---|
| `spec` | There is no phase plan yet, or it has open questionnaire items or an audit round with Critical or Major findings |
| `review` | The plan has passed the audit and waits for the owner's sign-off |
| `functional-design` | Signed off; the spec is missing or stale |
| `gaps` | The spec has open G-rows |
| `planning-and-task-breakdown` | The spec is current; the task file is missing or stale |
| `build` | Tasks are cut; work is in progress |
| `stop` | Started tasks were cut from an older spec; the owner decides |
| `done` | Every task is done and every exit criterion has its evidence |

**How the checks work:**

- **Staleness:** a spec is stale when the `Plan sha256` row in its header differs from `sha256sum planning/plans/Pn-<slug>.html`. A task file is stale when its `Spec sha256` row differs from the spec's current hash.
- **Sign-off:** a phase is signed off only if `planning/signoff.md` has a row whose sha256 equals the plan's current hash.

| Phase | Plan file | Next action | Note |
|---|---|---|---|
| Master plan | `planning/plan.html` | `done` | **Signed off 2026-12-17 21:35** (signoff.md row, sha256 28d3f761…; any plan edit un-signs it). Rev 7 (2026-12-17, AM-07..AM-11): Wickwise native Electron app, sourced curriculum, weighted grading, two blind audits with every finding fixed (DEC-31..DEC-40). Rev 7.1 adds R18, R19, R49 and R52. Requirements confirmed by the owner (AM-15); no open owner questions. Building happens in a separate session: start from `planning/handoff.md` (AM-16) |
| P0a Scaffold, guard, spikes, mock-site update | `planning/plans/P0a-scaffold.html` | `done` | Exempt from the architecture gate (DEC-40). **Signed off 2026-12-18 00:14** (signoff.md row; DEC-42..57 all accepted (DEC-55 and DEC-56 on 2026-12-18; DEC-57 is R53, several open sessions and a tracker)). Spec `specs/P0a-scaffold-spec.md`, 24 tasks in `planning/tasks/P0a-tasks.md`; Sessions S1 to S3 done 2026-12-18 (installer check passed). DEC-53 (applied) and DEC-54 (for P1) accepted. Mock site and prototype updated (the owner looked at the mock site on 2026-12-18: no concerns); pattern files named. All 24 tasks done 2026-12-18 (paid spike run, exit rows evidenced in planning/tasks/P0a-tasks.md, two final reviews fixed, retro in planning/retro.md). Open for the owner only: the Console total re-check on 2026-12-19. Next: P0b, the architecture model (architecture-modeling skill, audit, then the owner types "sign off architecture" and C15 goes on) |
| P0b Architecture model | `docs/architecture/` | `spec` | Written from the P0a spike results; signed off with "sign off architecture"; then C15 switched on |
| P1 Data, replay, indicators | — | `spec` | |
| P2 Order engine | — | `spec` | |
| P3 Signals, grading and journal | — | `spec` | |
| P4 Lesson framework, levels 1–3 | — | `spec` | |
| P5 Coach | — | `spec` | |
| P6 Teacher | — | `spec` | |
| P7 Curriculum levels 4–12 | — | `spec` | |
| P8 Live mode, stats, display, installer | — | `spec` | |
| P9 Stocks (later) | — | `spec` | |

**Master plan is `review` again (DEC-59, 2026-12-18):** `planning/plan.html` was redacted for the public repository and its sha256 changed. It counts as signed only after the owner types "sign off master plan"; then write the new row in `planning/signoff.md` and update the old hash quoted in `planning/tasks/P0a-tasks.md` (exit row 9).

**Owner reminders (raise at the start of the next session, from 2026-12-19):** (1) the test API key was deleted by the owner on 2026-12-18 (done); (2) the owner compares the Console usage total with the spike total ($0.0403; the Console showed $0.04 on 2026-12-18) and tells Claude, then docs/ref/claude-api.md row A27 and the free/billing rows (A3, A5, A14) can be settled.
