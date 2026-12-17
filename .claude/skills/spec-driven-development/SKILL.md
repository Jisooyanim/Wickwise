---
name: spec-driven-development
description: Write the Wickwise spec before any code. The spec is a phase plan plus its questionnaire in planning/plans/, the DEC rows they produce, and the plan.html sections they bind, gated by /spec-designer, the plan-auditor agent and the owner's sign-off. Use when starting a phase or a significant change with no signed-off plan; when a request is vague; when one request bundles several independently testable capabilities; or when implementation shows a decision is wrong. Adapted from an earlier project's skill of the same name.
argument-hint: '[phase Pn | work item id | short description]'
---

# Spec-driven development on Wickwise

Code without a spec is guessing. Here the spec is the **planning set**:

- `planning/plan.html` is the master plan and capability map (phases P0–P9).
- Each phase gets a plan and a questionnaire in `planning/plans/`.
- Decisions land as DEC rows in `planning/decisions.md`.
- The owner's requirements in `docs/requirements.md` rank above everything.

`planning/plans/_TEMPLATE.md` owns the format.

## The gated workflow

```
SCOPE CHECK ──► SPECIFY ──► DECIDE ──► AUDIT ──► SIGN-OFF ──► /plan-to-tasks
 plan.html      plan +      /spec-     plan-     owner types
 phases         questionnaire designer  auditor   "sign off Pn"
```

Do not move on until the current gate is passed. Each gate leaves a file behind. A gate that changes a decision sends the work back one gate. Update the phase's row in `planning/status.md` as each gate passes.

### Gate 0: scope check

1. Find where the request fits. If it is already a phase or work item, refine that plan rather than writing a new spec.
2. If it is new, size it:
   - If it fits the current phase's objective, add a work item marked "added by DEC-nn".
   - If it is an independently testable capability, propose a new phase row for plan.html. Only a docs-fixer adds it, and only after the owner accepts.
   - If it bundles several capabilities, **split it first**: one row each, with dependency direction and build order.
3. Never renumber or rename a phase, work item, DEC, AM, R or F id. Add, don't reshuffle.

### Gate 1: specify

**Surface assumptions first**, in the conversation and in the plan's §1:

```
ASSUMPTIONS I'M MAKING:
1. This lands in P3 (signals and grader), after P2's engine exists.
2. It needs a new column on trades and a new threshold in config/rules.ts.
3. It changes no requirement in docs/requirements.md.
→ Correct me now, or these go into the plan as written.
```

Then write `planning/plans/Pn-<slug>.html` and `Pn-questionnaire.md` from the template. The classic spec areas live in fixed places:

| Spec area | Where it lives | What the spec must state |
|---|---|---|
| Objective | Plan header (Objective, Rule for the phase) | What, why, and what the phase must not drift into |
| Commands | `CLAUDE.md` Stack and commands | Only the commands this phase adds |
| Structure | plan.html "Project layout"; plan §4 deliverable map | The exact path and named writer for every deliverable |
| Contracts | plan.html data model; docs/architecture/06-data-model.md and 07-interfaces.md (IPC channels); plan §3 | Inputs, outputs, tables, failure modes, empty states |
| Testing | Plan §5 exit checklist; plan.html Verification | Which test or command proves each exit criterion |
| Boundaries | `CLAUDE.md`; the DEC log; plan §1 | The three tiers below, specific to this phase |

**Boundaries in three tiers**, written into the plan's §1:

- **Always:**
  - test first, with fail-closed cases;
  - one writer per file;
  - every number the owner sees is computed by code (DEC-06);
  - replay data only through `getVisible()` (DEC-07);
  - thresholds in `config/rules.ts`;
  - [S] facts proven before a rule rests on them.
- **Ask first** (becomes a questionnaire item or `Needs owner: yes`):
  - a new dependency, process, port or external service;
  - a table shape change;
  - anything that changes what a grade, tag or metric means;
  - anything that sends data off the machine;
  - an API key or anything paid;
  - leverage, shorting or real money;
  - changing a requirement.
- **Never:**
  - Claude computing or certifying a grade, risk or pass/fail;
  - a future candle reaching the renderer or the coach;
  - loosening a window's security settings or the CSP;
  - real orders or brokerage keys;
  - `git push` unasked.

**Turn vague requests into success criteria** that name a number and where it is read from:

```
REQUEST:  "Make the teacher smarter"
CRITERIA: - Each of the 10 grader tags has a firing case, a non-firing case and a boundary case in tests/teacher/grader.test.ts
          - Assignment goals tick off only for trades meeting the anti-gaming rule (tests/teacher/path.test.ts)
          - The Progress page hides outcome stats below n = 20 (e2e screenshot)
→ Are these the right targets?
```

Questions go into the **questionnaire**, never into prose. One decision per question, what it blocks, and a Recommendation, so that "agree" is a complete answer. Facts that plan.html, a DEC or a requirement already settles are not questions.

### Gate 2: decide

Run `/spec-designer questionnaire planning/plans/Pn-questionnaire.md`. It answers every open question as a senior architect, flags `Needs owner: yes` items, and proposes DEC rows where a decision binds other phases. The owner accepts with one word or overrides in the answer block.

### Gate 3: audit

Run the `plan-auditor` agent on the plan and the answered questionnaire, routed with `agent-routing` (floor T4). Append its report to `planning/plans/Pn-audit.md` as a new round. Resolve every Critical and Major, through a plan-fixer or directly, fill the round's Resolution table, and re-audit. A phase passes only with zero Critical and zero Major.

### Gate 4: sign-off

Set the phase to `review` in `planning/status.md`. Then tell the owner what to read (the plan, the decisions, the latest audit verdict) and that they sign off by typing **"sign off Pn"**.

Only after those words, in that same conversation:

1. Append the row to `planning/signoff.md`: the date, the plan's `sha256sum`, the latest audit round's counts, and the owner's words quoted.
2. Mark that phase's Proposed DECs Accepted (with the date) in `planning/decisions.md`.
3. Set status to `functional-design` and hand over to `/plan-to-tasks`.

Never edit the plan after sign-off. Any edit changes its hash and sends the phase back to `review`.

## Keeping the spec alive

- **Decisions change, so the spec changes first.** If implementation shows a decision is wrong:
  1. Stop.
  2. Propose a new DEC that amends the old one; never edit history.
  3. Update the plan (back to `review`) or plan.html (with an AM row).
  4. Then change the code.

  Tasks already started come out as `stop` for the owner to decide.
- **Scope changes are visible.** An added or cut work item is edited in the plan with its reason, and the task file follows.
- **Commits cite the spec.** Each commit names its task id and the DECs it implements.

## Common rationalisations

| Rationalisation | Reality here |
|---|---|
| "It's small, no spec needed" | Then it is a work item with a Done-when: two lines, still written down |
| "I'll update the plan after coding" | That is documentation, not a spec; the value is the questions answered first |
| "The recommendation is obviously right" | The first plan had 48 audit findings, 6 of them critical, in "obvious" designs |
| "The plan already says it" | Then cite the section; if it is not there, it is not decided |

## Red flags

- Code for a phase whose plan is not signed off
- A deliverable with no path or no writer; an exit criterion with no evidence
- A decision in chat, a commit or a code comment only
- One plan covering two independently testable capabilities
- A grader rule or nudge with no lesson cross-check (does it contradict what a lesson teaches?)

## Verification before handing over

- [ ] Scope checked; the work has a phase id and work-item ids
- [ ] Plan and questionnaire follow `_TEMPLATE.md`; the three boundary tiers are written
- [ ] Every exit criterion has a pass rule and an evidence file or command
- [ ] `/spec-designer` has decided every question; `Needs owner` items are answered
- [ ] The latest `Pn-audit.md` round shows zero Critical and zero Major
- [ ] The owner's sign-off row is in `planning/signoff.md`, its hash matches the plan, and status says `functional-design`
