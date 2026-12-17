---
name: functional-design
description: Writes one Wickwise phase's functional design, specs/Pn-<slug>-spec.md, in the shape of a functional design document (use cases, who may do what, empty states, journeys with input and validation tables, tables/files/config/interfaces, developer notes, test design), restating and citing the signed-off plan, its DEC rows, plan.html, docs/requirements.md and docs/ref. Decides nothing; gaps are routed back. Runs only when planning/status.md and the sign-off register say the phase needs a design. Use through /plan-to-tasks, or when asked to "write the functional design for Pn". Adapted from an earlier project's skill of the same name.
argument-hint: '<Pn>'
---

# Functional design: one readable design per signed-off phase

A signed-off plan is a dense design record. A builder needs the same content arranged as a functional design: who does what, which inputs and validations apply, which tables, IPC channels and modules exist, and how it is tested. This skill writes that document. It is a **readable view**, lowest in the authority order, and it decides nothing.

**Output:** `specs/<Pn>-<slug>-spec.md`, from `specs/_TEMPLATE.md`. One file per phase, and this skill is its only writer. `planning-and-task-breakdown` cuts tasks from it.

## Step 0. Entry check

1. `planning/signoff.md` has a row for `<Pn>` whose sha256 equals `sha256sum planning/plans/<Pn>-<slug>.html`. If not, the phase is `review`: stop and tell the owner.
2. The spec is missing, or its `Plan sha256` row differs from the plan's hash, or it has G-rows that now all have a decision on disk (a DEC row or a questionnaire answer). Otherwise it is current: stop.
3. If `planning/tasks/<Pn>-tasks.md` has started tasks (status `in progress` or `done`), set status `stop` and ask the owner before rewriting.

## Step 1. Load the sources, in authority order

1. `docs/requirements.md`: the R-ids the phase serves.
2. Every DEC the plan cites, read from `planning/decisions.md` together with any later DEC that amends it.
3. The `planning/plan.html` sections the plan names.
4. The plan itself: header, Rule for the phase, §1 to §6.
5. The questionnaire answers and the latest Resolution table in `<Pn>-audit.md`.
6. The `docs/ref/` rows the phase rests on.

Facts beat memory. Every path, table, field, IPC channel, tag and threshold you write is copied from the file that defines it. Grep it.

## Step 2. Write the design

Copy the template and fill every `_(write here)_`:

| Template section | Filled from |
|---|---|
| Header | Plan path; `Plan sha256` from `sha256sum` (never typed by hand); the sign-off row's date; **Sources**: every file you restated |
| §1, §1.1 Use cases | Plan Objective and Rule; one use-case row per observable outcome. Actors: owner, server, engine, teacher, coach (Claude API), data feed |
| §2.1 Who may do what | What the owner can do, what only the server does, what the coach may and may not see (DEC-06, DEC-07, DEC-17) |
| §2.2 Nothing to do | Empty states: no candles, offline, no trades yet, coach unavailable, n below the stats minimum |
| §2.3 onward | One journey per work item, in execution order. Inputs and Validations tables wherever a step reads input or can refuse (order validation, checklist, quiz answers) |
| §3.1 Tables and files | plan.html "Data model". Per table: fields and lifecycle (created, updated, cleared, read by) |
| §3.2 Configuration and thresholds | The values from plan.html §6.1 and settings this phase uses; their home is `config/rules.ts` |
| §3.3 Interfaces | IPC channels (from `src/shared/ipc/contract.ts` and docs/architecture/07-interfaces.md), module functions, Claude API calls: purpose, caller, inputs, outputs, failure |
| §4 Developer notes | docs/ref facts with verified dates; pattern files; Windows notes |
| §5 Test design | Plan §5 exit checklist with its evidence; fail-closed cases; leak-sweep entries |
| §6 Gaps | Anything a builder would need that no source states |

Rules:

- **Cite every row.** Each Source cell names an R, DEC, AM or F id, a plan.html section, a work item, or a docs/ref row.
- **Decide nothing.** When sources disagree, write what the higher source says and add a G-row naming the conflict. When a builder would need a value no source gives, add a G-row. A G-row's route is a question for `<Pn>-questionnaire.md`, decided by `/spec-designer`.
- **Keep every section.** A section that does not apply stays, with "Not applicable: <reason>." under it.
- **No second list.** Cite the canonical home (signal registry, tag list, `config/rules.ts`) and quote only the entries this phase uses.
- **One file, about 400 lines.** If a phase needs more, stop and ask the owner.

## Step 3. Stamp and update status

1. Fill the `Plan sha256` row from `sha256sum planning/plans/<Pn>-<slug>.html`.
2. Set `planning/status.md` to `gaps` if §6 has rows, otherwise `planning-and-task-breakdown`.

## Step 4. Report

In under 100 words: the file, its line count, the use cases and work items covered, and each G-row as one line with its question. Do not commit unless asked; never push.

## Must not

- Write when the entry check fails
- Type or copy a sha256 by hand
- Edit the plan, a DEC row, plan.html, requirements or `planning/signoff.md`
- Put a value, threshold or rule in the design that no source contains
