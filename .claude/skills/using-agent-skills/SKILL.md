---
name: using-agent-skills
description: Meta-skill that routes any piece of Wickwise work to the right skill or agent and sets the operating behaviours every skill inherits. Use at the start of a session, when deciding which skill applies, or whenever work is about to start without a spec, a task or a verification step. Adapted from an earlier project's skill of the same name (itself from addyosmani/agent-skills).
---

# Using agent skills on Wickwise

Wickwise is a local web app that teaches a beginner to trade with simulated money. Code grades the trades; the Claude API interviews the owner. These skills encode how a senior engineer would design, build and test it. This meta-skill says which skill applies and how every skill behaves.

## Skill discovery

```
Work arrives
    │
    ├── No signed-off architecture model? ────────→ architecture-modeling (before any phase is cut into tasks)
    ├── Needs a module, table, IPC channel or dependency the model lacks? → architecture-modeling update
    ├── No signed-off phase plan for it? ─────────→ spec-driven-development
    │     ├── Questionnaire to answer, decisions to make? ─→ /spec-designer
    │     └── Plan or deliverables to judge? ────────────→ plan-auditor agent (read-only)
    ├── Signed-off plan, no tasks yet? ───────────→ /plan-to-tasks
    │     ├── No current functional design? ─────────→ functional-design
    │     └── Design current, no tasks? ─────────────→ planning-and-task-breakdown
    ├── Starting a session or a task? ────────────→ context-engineering
    ├── Adding or changing a table, IPC channel, module interface, lesson schema? → interface-and-schema-design
    ├── Building a task? ─────────────────────────→ incremental-implementation
    │     ├── Any code at all? ───────────────────→ test-driven-development (test first)
    │     ├── A rule resting on a docs/ref [S] fact? → source-driven-development
    │     ├── Touches the server boundary, the coach bridge, replay data or grading? → security-and-hardening
    │     └── A new rule, gate or "closed by …" claim? → doubt-driven-development
    ├── Something broke? ─────────────────────────→ debugging-and-error-recovery
    ├── Task done, before "done"? ────────────────→ code-review-and-quality
    ├── A pull request to review before the owner merges it? → pr-review
    ├── A decision changed mid-build? ────────────→ documentation-and-adrs (DEC + AM row)
    ├── Setting up or tempted to lower a check? ──→ constraint-driven-development
    ├── Spawning an agent? ───────────────────────→ agent-routing
    ├── Committing? ──────────────────────────────→ git-workflow-and-versioning (never push)
    └── Session or phase over? ───────────────────→ retro
```

Skills live in `.claude/skills/<name>/SKILL.md` and agents in `.claude/agents/<name>.md`. The owner's user-level `blind-audit` skill audits implementations on disk; it is the counterpart of `plan-auditor` once code exists.

## Authority order

The authority order is in `CLAUDE.md`: requirements, then Accepted DECs, then plan.html and docs/ref, then phase plans, then specs. Where two sources disagree, the higher one wins and the lower one is fixed with a cited DEC or AM row. Never resolve a disagreement silently in code. `planning/signoff.md` records a state, not a decision.

## Core operating behaviours

These apply at all times, in every skill.

1. **Surface assumptions** before anything non-trivial, and wait for a correction only when it would change the work:
   ```
   ASSUMPTIONS I'M MAKING:
   1. This is task P2-03.2; DEC-08 and DEC-09 bind it.
   2. It touches src/main/engine/orders.ts and its test only.
   3. It changes no threshold in config/rules.ts.
   → Correct me now or I proceed with these.
   ```
   The owner also keeps an assumptions panel: log every unverified assumption there as well.
2. **Manage confusion actively.** If the plan says one thing and a doc says another, never guess. Name the conflict, cite both, then decide by the authority order or ask. Never invent a requirement.
3. **Push back when warranted.** Quantify the downside ("this lets Claude set the grade, which DEC-06 forbids"), propose the alternative, then accept the owner's informed decision.
4. **Code, not Claude.** Grades, tags, sizing, R, mastery, assignment pass/fail and anything else the owner is measured by is computed in `engine/` or `teacher/`. If a design has the coach compute or certify any of these, stop and fix the design.
5. **Fail closed.** If a fill can't be decided, nothing fills. If the feed is stale, nothing fills. If coach output fails validation, it is stored as "pending review". If the data visibility gate can't decide, it returns nothing.
6. **Enforce simplicity.** Before finishing, ask whether a staff engineer would say "why didn't you just…". One writer per file, one implementation per rule.
7. **Scope discipline.** Touch only what the task names. If a plan work item is wrong, change the plan (with a DEC or AM row) first, then the code.
8. **Verify, don't assume.** A task is done when its verification commands pass and the evidence is in a file or on screen. "Looks right" is not evidence.
9. **Nothing leaves the machine, nothing is pushed.** The owner's trades and journal stay under `data/`. Only interview content goes to Anthropic, through the Claude API, within the spend cap. `git push` never runs without the owner's explicit approval for that push.

## Failure modes to avoid

1. Building a work item whose phase has no signed-off plan.
2. Treating a questionnaire Recommendation or an audit "Fix:" as settled. Both are a junior's proposal until `/spec-designer` has decided and the owner has accepted.
3. Putting a decision in chat, a commit message or a code comment instead of a DEC row.
4. Spelling a field, IPC channel, tag or table name differently from the docs. Grep first.
5. A grader rule that contradicts a lesson, or that penalises an honest answer.
6. A data path that reaches the renderer or the coach without going through `getVisible()`.
7. Declaring a phase done with an exit criterion that has no pass rule and no evidence.

## Lifecycle for one phase

```
architecture-modeling        → docs/architecture/ written, audited, signed off (once; then kept current)
spec-driven-development      → Pn plan + questionnaire exist
/spec-designer               → every question decided; DEC rows proposed
plan-auditor                 → zero Critical, zero Major
owner sign-off               → the owner types "sign off Pn"; the row goes into planning/signoff.md
/plan-to-tasks               → runs the next two in order
functional-design            → specs/Pn-<slug>-spec.md
planning-and-task-breakdown  → planning/tasks/Pn-tasks.md
constraint-driven-development→ CONSTRAINTS.md + floor-guard in place before the first code commit (P0)
context-engineering          → per task: the right DECs, plan sections, files, tests
interface-and-schema-design  → contract (table, IPC channel, type, lesson schema) before code
incremental-implementation   → one vertical slice at a time
test-driven-development      → failing test first
source-driven-development    → [S] facts proven before the rule that needs them
security-and-hardening       → attack written first for boundary, coach, replay and grading changes
doubt-driven-development     → fresh-context attack on every new rule or closure claim
debugging-and-error-recovery → reproduce → localise → fix → guard
code-review-and-quality      → before any task is ticked
pr-review                    → a pull request, whole range, before the owner merges
documentation-and-adrs       → DEC/AM rows; an ADR for each hard-to-reverse boundary
git-workflow-and-versioning  → one task per commit; never push unasked
retro                        → friction turned into checks and pointers
blind-audit (user skill)     → phase deliverables judged on disk before the exit checklist is signed
```

A bug fix usually needs only `debugging-and-error-recovery`, then `test-driven-development`, then `code-review-and-quality`.

## Agents and the skills they load

`AGENTS.md` documents each agent in full.

| Agent | Loads | Spawned by | Writes |
|---|---|---|---|
| `plan-auditor` | embodies security-and-hardening, doubt-driven-development, interface-and-schema-design, source-driven-development | spec-driven-development Gate 3; doubt-driven-development | nothing |
| `plan-fixer` | context-engineering → spec-driven-development → planning-and-task-breakdown → documentation-and-adrs | the coordinator after `/spec-designer` | its phase's plan files |
| `docs-fixer` | interface-and-schema-design → documentation-and-adrs → security-and-hardening → context-engineering | the coordinator | plan.html, docs/ref, docs/adr, AM rows |
| `code-reviewer` (×2) | code-review-and-quality → test-driven-development → security-and-hardening → interface-and-schema-design | code-review-and-quality | nothing |
| research helper | source-driven-development | research tasks | `docs/ref/<topic>.md` |

## Quick reference

| Stage | Skill or agent | One line |
|---|---|---|
| Define | spec-driven-development | Phase plan + questionnaire, gated by decide, audit and sign-off |
| Define | /spec-designer | Senior architect; makes the decisions and writes DEC rows |
| Define | plan-auditor | Context-blind, read-only, severity-graded audit |
| Plan | /plan-to-tasks | Sign-off → functional design → tasks |
| Plan | functional-design | Signed-off plan restated as a cited design; decides nothing |
| Plan | planning-and-task-breakdown | Design into one-session tasks with verification commands |
| Plan | constraint-driven-development | CONSTRAINTS.md + floor-guard |
| Build | context-engineering | Load the right slice; restartable sessions |
| Build | interface-and-schema-design | Contract first, additive change |
| Build | incremental-implementation | Thin vertical slices |
| Build | source-driven-development | Platform facts proven before use |
| Build | doubt-driven-development | Claim → extract → doubt → reconcile |
| Verify | test-driven-development | Red, green, then refactor; literal expectations |
| Verify | debugging-and-error-recovery | Reproduce, localise, fix, guard |
| Review | code-review-and-quality | Spec axis + standards axis + mutation check |
| Review | pr-review | Pin the PR range, check its claims, run the gates and the public-repo sweep, call code-review-and-quality, judge against twelve blockers |
| Review | security-and-hardening | Attack first; local-only; untrusted inputs |
| Ship | documentation-and-adrs | DEC, AM, ADR, glossary |
| Ship | git-workflow-and-versioning | Atomic commits; push only on approval |
| Ship | retro | Friction into mechanical checks |
| Any | agent-routing | Model and effort per spawn |
