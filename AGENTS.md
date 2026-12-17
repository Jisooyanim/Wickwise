# Agents on Wickwise

This file documents every development agent. `CLAUDE.md` holds the rules and `.claude/skills/using-agent-skills/SKILL.md` holds the router. Keep the three consistent: adding an agent means a row here, a row in the router's matrix, and a file under `.claude/agents/`, all in the same change.

The app itself spawns no agents. Its only use of Claude is the coach bridge (Claude API through `@anthropic-ai/sdk`, DEC-16 and DEC-17), which is application code, not a development agent.

Before any spawn, score the task with `agent-routing` and put its `Routing:` line in the brief.

| Agent | Purpose | Tools | Writes | Loads skills | Spawned by | Must not |
|---|---|---|---|---|---|---|
| `plan-auditor` | Context-blind senior architect. Audits a phase plan, its questionnaire, or plan.html, and later the deliverables. Returns a severity-graded report with quotes and owner questions | Read, Glob, Grep, Bash (read-only) | nothing | embodies security-and-hardening, doubt-driven-development, interface-and-schema-design, source-driven-development | spec-driven-development Gate 3; doubt-driven-development step 3 | edit files; soften findings; read chat history |
| `plan-fixer` | Resolves every Critical and Major of the latest audit round in one phase's plan files, using the DEC that closes it; fills the Resolution table | Read, Glob, Grep, Edit, Write, Bash | `planning/plans/Pn-*` for its phase | context-engineering, spec-driven-development, planning-and-task-breakdown, documentation-and-adrs | the coordinator after `/spec-designer` decides | edit requirements, decisions, plan.html or another phase; invent ids; answer owner questions |
| `docs-fixer` | Applies accepted DECs to `planning/plan.html`, `docs/ref/`, `docs/adr/` and templates, logging one AM row per change | Read, Glob, Grep, Edit, Write, Bash | those files plus the AM log in `planning/decisions.md` §2 | interface-and-schema-design, documentation-and-adrs, security-and-hardening, context-engineering | the coordinator, alongside plan fixers | edit `planning/plans/`, `docs/requirements.md` or DEC rows; apply a change without a DEC or finding id |
| `code-reviewer` (×2: spec axis, standards axis) | One review axis of a diff. Spec: does it do exactly what the task card, spec and DECs say. Standards: fail-closed, single writer, code decides, replay integrity, conventions | Read, Glob, Grep, Bash (`git diff`, tests, mutation check with revert) | nothing | code-review-and-quality, test-driven-development, security-and-hardening, interface-and-schema-design | code-review-and-quality step 2; the user-level `blind-audit` once code exists | edit files; merge axes; approve with an open Critical |
| research helper (`general-purpose`, background) | Reads primary sources for one fact | WebFetch, WebSearch, Read | `docs/ref/<topic>.md` | source-driven-development | planning-and-task-breakdown research tasks | decide anything |
