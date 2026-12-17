# Handoff: planning session to build session

| Field | Value |
|---|---|
| Written | 2026-12-17, at the end of the planning session (AM-16) |
| Owner's words | "just update the docs. the build phase will be on another session" |
| Next session | Building is done in a **separate session**. The planning session built nothing, and there is no app code. |

## Where things stand

| Item | State |
|---|---|
| `docs/requirements.md` | **Confirmed by the owner** 2026-12-17 (AM-15). R1 to R52; no open questions |
| `planning/plan.html` | Revision 7.1. Two blind audits found 61 findings, all fixed (report: `planning/audits/2026-12-17-plan-blind-audit.html`). **Signed off by the owner** 2026-12-17 21:35 ("sign off master plan"), sha256 `28d3f761…bdd45`. Any edit to the file changes the hash and un-signs it |
| `planning/decisions.md` | DEC-01 to DEC-41 accepted; AM-01 to AM-17. Next ids: DEC-42, AM-18 |
| `planning/signoff.md` | One row: the master plan (2026-12-17). No phase or architecture sign-offs yet |
| `docs/architecture/` | Not written. Phase P0b writes it from the P0a spike results |
| `design/mock-site/index.html` | Design reference. Still shows the older revision; updating it to revision 7.1 and the Wickwise name is a P0a step |
| Folder | `C:\Users\USER\Desktop\Wickwise` (DEC-41; it was `trading-coach` during planning). Open the build session in this folder |
| Git | The folder is not a git repository yet; `git init` is the first P0a scaffold step |

## Before any code: the gates, in order

1. ~~The owner types **"sign off master plan"**.~~ **Done 2026-12-17** (row in `planning/signoff.md`). Before relying on it, check that `sha256sum planning/plan.html` still matches the row.
2. **P0a** (scaffold, quality floor without C15, spikes, mock-site update) is specced, audited and signed off with "sign off P0a" through the normal phase loop (plan §"The gates"). It is exempt from the architecture gate (DEC-40).
3. **P0b**: `architecture-modeling` writes `docs/architecture/`, `plan-auditor` audits it, and the owner types **"sign off architecture"**. Then C15 is switched on.
4. Each later phase: spec → `/spec-designer` → audit (zero Critical and Major) → "sign off Pn" → `/plan-to-tasks` → build → review → retro.

`planning/status.md` holds the next action for each phase. Re-check it against the files before acting.

## Rules the build session must keep

- **No app code before the sign-offs** for the master plan, the architecture model and the phase (R40, CLAUDE.md).
- **No `git push` of any kind** without the owner's explicit approval for that push (R41). Approving a plan is not approving a push. Committing locally is fine once the work is approved.
- **Sign-offs count only in the owner's own words** in that session (R42).
- **The API key** is never logged, stored in the database, sent to the renderer or pasted into a chat (R43). Any billed Claude API call outside the agreed spike and smoke test needs the owner's OK first.
- **Every unverified assumption is logged** for the owner to review (R44).
- **Plans are readable, styled HTML** (R48).
- **Code decides; Claude explains**: grades, tags, risk and pass/fail are computed by code only (R39).

## What to read first

1. `CLAUDE.md`: stack, authority order and boundaries.
2. `docs/requirements.md`: the owner's requirements (highest authority).
3. `planning/plan.html`: the master plan, especially "How we build it" and "Build phases".
4. `planning/decisions.md`: accepted DECs override the plan where they differ.
5. `AGENTS.md` and `.claude/skills/using-agent-skills/SKILL.md`: development agents and the skill router. Score every spawn with `agent-routing`, and build each agent's brief with `context-engineering`.

## Known open items (not blockers)

- A third blind review of revision 7/7.1 was not run. The owner may ask for one before signing off.
- The phases are not sized by the owner's hours (Q-R1: "it will be just agents"). The owner is still needed at each gate: sign-offs, "Needs owner" questions, paid API calls and any push.
