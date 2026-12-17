---
name: documentation-and-adrs
description: Record the why on Wickwise in the places the project uses - DEC rows in planning/decisions.md for decisions, AM rows in its amendment log for changes to plan.html, docs/ref and templates, ADRs under docs/adr/ for hard-to-reverse boundaries, a GLOSSARY.md for trading and project terms, and inline comments only for gotchas. Use when a design change lands, a term is used two ways, a boundary is drawn, or a doc and the code disagree. Adapted from an earlier project's skill of the same name.
argument-hint: '[dec | am | adr <slug> | glossary <term>]'
---

# Documentation and ADRs on Wickwise

The design record is easy to break: most audit findings are two documents disagreeing. This skill keeps the record single-sourced. Nothing is written twice, and every change points at the decision that caused it.

## Where each kind of "why" lives

| Kind | Home | Format | Written by |
|---|---|---|---|
| A decision | `planning/decisions.md` §1 | `DEC-nn` row: status, imperative rule with exact names and numbers, "Amends DEC-nn", source or findings | `/spec-designer` proposes; the owner accepts |
| A phase-local decision | The questionnaire answer block, then the plan's §1 | The answer shape from `/spec-designer` | `/spec-designer` |
| A change to plan.html, docs/ref or a template | `planning/decisions.md` §2 | `AM-nn` row: what was wrong (finding id), what changed, where, which DEC | Whoever edits the doc (usually a docs-fixer) |
| A hard-to-reverse boundary | `docs/adr/ADR-nnn-<slug>.md` | Status, Date, Context, Decision, Alternatives (with rejection reasons), Consequences, **Enforced by** (test, constraint or verify script) | spec-driven-development Gate 1, or when a build reveals one |
| A term | `GLOSSARY.md` (repo root, created when first needed) | Term, a 1–2 sentence definition, an `Avoid:` list of near-synonyms, a pointer to the defining section | Anyone who finds a term used two ways |
| A gotcha in code | Inline comment, one line, naming the DEC, AM or docs/ref row | `// DEC-09: gap through stop fills at the open, not the stop.` | The author |

Never write: a decision only in a commit message; a doc edited without an AM row; a comment that restates the code; commented-out code; a TODO without a task id.

## DEC rows

A DEC is imperative, names exact files, tables, fields, tags and numbers, says what it amends, and lists the findings it resolves. It doesn't explain at length; the reasoning lives in the spec-designer's answer or in the audit. It stays Proposed until the owner accepts it. Accepted DECs are never edited, only amended by a later DEC.

## ADRs

Write one only when all three hold:

- it is hard to reverse once trades exist in the database;
- a reader without the history would find it surprising;
- it came out of a real trade-off.

Candidates:

- the `getVisible()` single gate;
- code decides, Claude explains;
- the coach on the Claude API (not the subscription), with a spend cap;
- sandbox accounts per replay session;
- spot long-only for v1.

Lifecycle: Proposed → Accepted → Superseded by ADR-mmm. **Every ADR names what enforces it**: a test, a `CONSTRAINTS.md` row or a verify script. An ADR nothing enforces is a wish.

## Glossary

Start it the first time a word is used two ways. Seed terms:

- R / 1R
- process grade
- tag
- exemption
- qualifying trade
- blind mode
- cursor
- higher-timeframe partial candle
- sandbox account
- assessment set
- mastery
- evidence event
- lucky win
- fee-only loss

Definitions point at the section that defines them and carry no implementation detail.

## Keeping docs and code aligned

- Requirements win over DECs, DECs win over plan.html, and code follows them all. When code must deviate, the deviation goes to `spec-driven-development` first.
- After any plan.html edit: add the AM row and set its status row back to `review`.
- `CLAUDE.md` is pointers and boundaries. When a rule becomes mechanical, it moves to `CONSTRAINTS.md` with a check.

## Red flags

- A doc changed with no AM row, or an AM row that cites no DEC or finding
- Two definitions of one term
- An ADR with no "Enforced by"
- A DEC edited after acceptance
