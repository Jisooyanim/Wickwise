---
name: architecture-modeling
description: Model the Wickwise codebase before any code is written, as a small set of linked docs under docs/architecture/ that agents read first - C4 context, containers and components, a module map with enforced dependency rules, the domain model, the data model, interface contracts (IPC, engine/teacher signatures, coach protocol), the key flows as sequence diagrams, and quality-attribute scenarios each tied to a check. Decides structure only inside accepted DECs; anything new becomes a proposed DEC. Use after the master plan's decisions are accepted and before any phase plan is cut into tasks; whenever a task needs a module, table, IPC channel or dependency the model doesn't list; or when asked to "model the architecture", "design the codebase", "update the architecture". Based on the C4 model (Simon Brown) and arc42.
argument-hint: '[full | update <area> | check]'
---

# Architecture modelling: the map agents read before they code

A codebase that agents build in many fresh sessions drifts unless one shared model says what exists, who owns what, and what may depend on what. This skill writes that model before the first line of code and keeps it true afterwards. The model is **the contract for structure**: code follows it, and a change to structure changes the model first.

Modes (`$ARGUMENTS`):

| Mode | Does |
|---|---|
| `full` (default when `docs/architecture/` is missing) | Writes the whole model from the accepted decisions and requirements |
| `update <area>` | Changes one part, such as a new module, table or IPC channel, and everything it touches; proposes a DEC if the change is a decision |
| `check` | Compares the code on disk with the model and reports drift (modules, imports, tables, channels not in the model, and the reverse). Read-only |

## Authority and inputs

The model ranks just below the decisions: requirements, then Accepted DECs, then **`docs/architecture/`**, then plan.html, phase plans and specs. Read first:

1. `docs/requirements.md` (R-ids), `planning/decisions.md` (Accepted DECs and their amendments) and `planning/plan.html`.
2. `docs/ref/*` for platform facts. An [S] fact the structure depends on is named, together with its verify task.
3. `design/prototype/FINDINGS.md` and `design/mock-site/index.html` for the screens and flows the owner has seen.
4. `.claude/skills/spec-designer/LESSONS.md` for classes of mistake the model must not repeat (single writer, one gate for replay data, code decides).

If a structural question isn't answered by an Accepted DEC, don't guess. Write it as a **Proposed DEC** (through `/spec-designer` when it's a real trade-off) and mark the affected part of the model `PENDING DEC-nn`.

## The model: files and what each must contain

Write to `docs/architecture/`. Keep each file short; one fact lives in one file, and the others link to it. Draw diagrams in Mermaid inside Markdown, which renders in VS Code and GitHub.

| File | Contains | Must answer |
|---|---|---|
| `README.md` | What the app is in one paragraph; the reading order; a table of contents; the model's status (draft, signed off with date and hash) | "Where do I start?" |
| `01-context.md` | C4 level 1: the owner, Wickwise, Binance (public market data), the Anthropic API. What crosses each boundary, and what never does | What talks to the outside world, and with what data? |
| `02-containers.md` | C4 level 2: Electron main process, preload, renderer, the SQLite file, the safeStorage key store, bundled lesson content. Technology, responsibility and trust level of each | Where does each kind of code run, and what may it touch? |
| `03-components.md` | C4 level 3, per container: the modules (for example `data/visible`, `engine/orders`, `teacher/grader`, `coach/apiBackend`, `ipc/contract`), each with **one responsibility, the state it owns, its public interface, and what it may call** | Which module owns this behaviour and this state? |
| `04-module-map.md` | The folder tree mapped to modules, and an **allowed-imports matrix** (for example renderer → preload API only; `teacher` → `engine` and `config`, never `coach`; only `data/visible` reads candles). Also the dependency-check config that enforces it, kept in step | What may import what, and what enforces it? |
| `05-domain-model.md` | Entities and value objects (Session, Account, Order, Fill, Trade, Signal, Tag, Grade, Lesson, Quiz, HandsOn, Assignment, SkillEvidence, RuleCard, Review), their invariants, and the shared vocabulary (link to the repo-root `GLOSSARY.md`, which `documentation-and-adrs` owns and creates when the first term needs it) | What do the words mean, and which rules always hold? |
| `06-data-model.md` | Tables, keys, column types (INTEGER timestamps), lifecycle per table (created, updated, cleared, read by), migrations, backup | Where is each fact stored, and who writes it? |
| `07-interfaces.md` | Every IPC channel (name, zod request and response, error envelope, who calls it); public signatures of `engine/*` and `teacher/*`; the coach reply schema; the lesson frontmatter schema | How do the parts talk, and what can fail? |
| `08-flows.md` | Sequence diagrams for the key journeys: start session → order → fill → close → grade → review; lesson → quiz → hands-on → completion; live feed reconnect and backfill; save, test and use the API key; app start with a migration | What happens, in what order, and where can it break? |
| `09-quality.md` | Quality-attribute scenarios (replay integrity, code decides, security of the key, offline use, determinism, performance budgets, accessibility). Each has a stimulus, a response, a measure, and **the test or constraint that enforces it** | How do we know each "-ility" holds? |
| `10-decisions.md` | An index of every DEC and ADR that shapes the structure, with one line on what each fixed | Why is it built this way? |

## Steps for `full`

1. **Drivers.** List the requirements and DECs that shape the structure (for example R11 native app, R12 hands-on lessons, DEC-06 code decides, DEC-07 the replay gate, DEC-19 key only, DEC-24 Electron, DEC-26 grading). List the quality attributes in priority order. Integrity and honesty come first in this app.
2. **Context, then containers.** Write `01` and `02`. Every arrow is labelled with what crosses it.
3. **Components.** For each container, list modules with one responsibility each. If a module's description needs "and", split it. Name the **single writer** of every table and every piece of state.
4. **Module map and dependency rules.** Write `04` and the matching config for the dependency check (for example dependency-cruiser or an ESLint boundaries rule, chosen through a DEC). Add a `CONSTRAINTS.md` row so the check runs before every commit.
5. **Domain model.** Write `05`, including the invariants code must enforce (for example: an order's stop is below its price for a buy; a trade's grade is computed once at close and never edited; a lesson is complete only when its quiz and hands-on are both passed).
6. **Data model.** Write `06` from the domain model. Every column has a type and a writer.
7. **Interfaces.** Write `07`. Shapes are zod schemas in prose form, with exact names. Run the grep rule from `interface-and-schema-design`.
8. **Flows.** Write `08` with Mermaid sequence diagrams. Each step names the module and the channel it uses, and each failure branch shows what the owner sees.
9. **Quality scenarios.** Write `09`. A scenario with no enforcing test or constraint is listed as a gap, and becomes a task in the relevant phase.
10. **Doubt.** Run `doubt-driven-development` with the `plan-auditor` agent on the whole model against the requirements and DECs. Fix what it finds, through DECs where a decision changes.
11. **Sign-off.** Set the model's status to "waiting for sign-off" in `README.md` and in `planning/status.md`. The owner signs it with "sign off architecture"; the row goes into `planning/signoff.md` with the sha256 of `docs/architecture/` (hash of the concatenated files in name order).

## How other skills use the model

- `spec-driven-development`: each phase plan's deliverable map uses only modules, tables and channels in the model, or adds them through `update`.
- `functional-design`: cites `docs/architecture/*` sections as sources.
- `planning-and-task-breakdown`: the "Files likely touched" field comes from the module map.
- `context-engineering`: the model's `README.md` and the relevant component section are level-3 context for every task.
- `code-review-and-quality` (standards axis): an import, table, channel or module that isn't in the model is a **required** finding.
- `retro`: drift that `check` finds is a retro item.

## Rules

- **Model, don't code.** No source files. A code sample is allowed only as an interface signature.
- **One fact, one place.** Other files link to it; never duplicate a list (LESSONS L-15).
- **Decide nothing new silently.** A real trade-off becomes a Proposed DEC.
- **Name exactly.** Use the same names the code will use: module paths, table names, channel names, tag ids.
- **Short and living.** If a file grows beyond about 200 lines, split the part that changes often. Update the model in the same change as the code that alters structure.

## Verification

- [ ] All 11 files exist, each answering its question; nothing is marked TODO without a DEC or task id
- [ ] Every module has one responsibility, owned state, a public interface and allowed dependencies
- [ ] Every table and piece of state has exactly one writer
- [ ] The allowed-imports matrix has a matching check, and a `CONSTRAINTS.md` row runs it
- [ ] Every quality scenario names its enforcing test or constraint, or is listed as a gap with a task
- [ ] The plan-auditor pass ran and its findings are resolved; the owner's sign-off row is in `planning/signoff.md`
