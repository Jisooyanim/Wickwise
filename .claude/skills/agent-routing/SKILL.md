---
name: agent-routing
description: Scores a Wickwise development task on five criteria before any agent is spawned and picks the model (haiku, sonnet or opus) and effort that fit it. Use before every Agent spawn in a development session (audits, fixers, reviews, research, searches), including spawns a user-level skill such as blind-audit asks for. Not used by the app at run time (the coach bridge is application code). Adapted from an earlier project's skill of the same name.
---

# Agent routing

Every spawned agent runs on the model and effort its task needs, not on the main session's. Score the task **before** writing the brief, put one `Routing:` line in the prompt, and pass the same `model` and `effort` on the spawn.

an earlier project enforces this with a PreToolUse guard hook; Wickwise has none yet. The coordinator follows the rule by hand. If routing errors recur, propose porting the guard in a retro.

## 1. Score the task (each criterion 0, 1 or 2)

| Criterion | 0 | 1 | 2 |
|---|---|---|---|
| `stakes`: what a mistake damages | Nothing kept: a search, a count, a listing | Planning or docs text with no integrity content; UI code; tooling | `getVisible`, the order engine, sizing, R, grader/teacher rules and thresholds, the coach bridge and its validation, the server boundary, DEC rows, `docs/requirements.md` |
| `judgment`: how much the agent decides | Exact instructions or exact replacement text | Bounded choices inside a given spec | Open design choices, finding what's wrong (any audit or review), writing attacks, resolving conflicts between files |
| `breadth`: context it must hold | One file or one pattern | One phase: a plan, its questionnaire and the docs it cites | Several phases, or consistency across plan.html, the decisions and requirements |
| `final`: who checks its output | The coordinator re-checks it line by line, or a test does | A later review, audit or the owner reads it first | Nothing after it: it is the audit, the review verdict or the last gate |
| `length`: work in one spawn | Under ~10 tool calls | ~10–40 tool calls | Long multi-step work, several files rewritten |

Score what the task is, not what the agent type usually does. When unsure, take the higher score. Then list what the agent may write: `writes=none`, or the paths, comma-separated with no spaces.

## 2. Map the score to a tier

| Tier | Total | Model | Effort |
|---|---|---|---|
| T0 | 0–2 | haiku | low |
| T1 | 3–4 | sonnet | medium |
| T2 | 5–6 | sonnet | high |
| T3 | 7–8 | opus | high |
| T4 | 9–10 | opus | xhigh or max |

Then apply the floors; the highest wins:

- `stakes` = 2 → at least T3. `final` = 2 → at least T2.
- Agent floors: `plan-auditor` T4, `code-reviewer` T3, `plan-fixer` T2, `docs-fixer` T2.
- Writes to `docs/requirements.md`, `planning/decisions.md`, `planning/plan.html`, `docs/architecture/`, `src/main/teacher/`, `src/main/engine/`, `src/main/data/visible.ts`, `src/main/coach/`, `src/main/secrets/`, `src/preload/` or `src/shared/ipc/` require `stakes=2`.
- Read-only agents (`plan-auditor`, `code-reviewer`, `Explore`, `Plan`) take `writes=none`.

You may route **up** by at most one tier, with ` | up: <reason>`; never down. Use `effort=max` only when `stakes=2` and `final=2`. A `fork` can't be routed (it inherits the session's model), so spawn a typed agent instead.

## 3. Write the Routing line and spawn

```
Routing: stakes=2 judgment=2 breadth=1 final=2 length=2 total=9 tier=T4 model=opus effort=xhigh writes=none | why: audit of the P3 grader plan; plan-auditor floor T4
```

The `why` names the criterion or floor that drove the tier. Tell the owner the tier in the message that launches the agents.

## 4. Examples

| Task | Scores (s j b f l) | Agent | Writes | Tier |
|---|---|---|---|---|
| Find every place a threshold is inlined instead of read from config | 0 0 1 0 0 | Explore | none | T0 |
| Apply an Accepted DEC's exact wording to plan.html §4 | 2 0 1 1 1 | docs-fixer | plan.html | T3 |
| Rewrite the P2 plan to resolve a round's findings | 2 2 1 1 2 | plan-fixer | P2 files | T3 |
| Context-blind audit of a phase plan | 2 2 2 2 2 | plan-auditor | none | T4 |
| Spec-axis review of a grader change | 2 2 1 2 1 | code-reviewer | none | T3 |
| Research note on Binance WebSocket limits | 1 1 1 1 1 | general-purpose | docs/ref | T1 |

## Must not

- Spawn without scoring, or score after deciding the model
- Lower a score to reach a cheaper tier
