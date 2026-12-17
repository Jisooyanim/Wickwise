---
name: doubt-driven-development
description: Fresh-context adversarial review of one non-trivial Wickwise decision before it stands: a grader rule or exemption, the getVisible gate, a fill rule, the coach bridge or its validation, an Electron boundary check (window settings, CSP, preload, IPC validation, key store), a DEC amendment, a table shape. The reviewer sees the artefact and the contract, never the author's reasoning, and is told to find what is wrong. Use in-flight during a build or a decision, between /spec-designer and the fixers, and whenever a claim closes an attack "by intent". Adapted from an earlier project's skill (from addyosmani/agent-skills), with plan-auditor as the doubting party.
argument-hint: '[artefact path or DEC id] [contract: R-id | DEC-nn | plan.html §]'
---

# Doubt-driven development on Wickwise

A fix that looks airtight to its author often falls to a short attack from someone who never saw the reasoning. The first plan's "server-side replay cursor" looked safe until a reviewer asked for the 4h chart in the middle of a 4h candle. This skill makes that fresh-context attack routine, one decision at a time.

## The cycle

```
CLAIM ──► EXTRACT ──► DOUBT ──► RECONCILE ──► STOP (or cycle again, max 3)
```

### 1. Claim

State in 2–3 lines what the artefact guarantees, and against what:

```
CLAIM: getVisible() makes it impossible for the renderer or the coach to see any candle after the replay cursor.
Threat: any request the web app can make, any coach-context builder, any cached row, any timeframe.
```

### 2. Extract

Assemble only the **artefact** (the exact code, DEC row, plan section or table definition) and the **contract** (the requirement, DEC, plan.html section or test it must satisfy, quoted). Strip out the reasoning, the chat, the audit history and the DEC's "why".

### 3. Doubt

Spawn the `plan-auditor` agent, or for code a `general-purpose` agent told to adopt `.claude/agents/plan-auditor.md`. Route it with `agent-routing`. Give it the artefact and the contract **and nothing else**:

```
You see an artefact and the contract it claims to satisfy. Find what is wrong. Do NOT validate.
Write the concrete request, click or data sequence that defeats the guarantee. Try: another timeframe,
another IPC channel or code path, a cached or partial row, a boundary value, the worst-case fill, a lesson's own drill, an honest
self-report, the owner's text in a prompt, a failing or slow dependency, two calls at once, Windows paths.
If you find nothing, say so in one line and list the three attacks you tried. Under 600 words.
```

Never give the reviewer the CLAIM's rationale or the previous cycle's findings. Never let the author answer the reviewer inside the same context.

### 4. Reconcile

Classify each finding, re-reading the artefact for each:

1. **Contract misread** by the reviewer: note it. If two reviewers misread it the same way, the contract text is the defect.
2. **Valid and actionable:** fix the artefact (a DEC amendment via `/spec-designer`, an AM row, or a code change whose test is the attack).
3. **Valid trade-off:** record it as an owner-accepted residual, with the attack written out, in the DEC row or the plan's §6.
4. **Noise:** drop it, with one line saying why.

A cycle with zero actionable findings that did not list the attacks it tried is a failed cycle, not a pass.

### 5. Stop

Stop when a cycle yields only noise, or after three cycles. After three cycles with live findings, escalate to the owner with one line per unresolved attack.

## When to run it

Mandatory for:

- any new or changed grader tag, exemption, threshold or grade-formula weight;
- any change to `getVisible()`, blind mode, the candle cache or the coach context builder;
- any fill, sizing or R rule;
- any change to the coach bridge request settings, its output validation, the spend cap, or how coach output is stored;
- any Electron boundary check (window settings, CSP, preload surface, IPC validation, key store access);
- any claim that an attack is "closed", before it enters a Resolution table.

Optional for lesson text, UI layout and planning files.

## Tests are the output

Every valid, actionable attack becomes a test (in the leak sweep, the grader boundary suite, the engine edge cases or the mock-API coach suite) that must fail before the fix and pass after it. A reconcile that fixes the text but adds no test is incomplete.

## Red flags

- The reviewer prompt contains "confirm", "validate" or the author's reasoning
- A "closed by mechanism" claim with no test
- A residual accepted without the attack written out
- Three cycles and no owner escalation
- The same agent authors and doubts
