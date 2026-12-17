---
name: incremental-implementation
description: Build a Wickwise task as thin vertical slices, each proven and locally committed before the next - contract (types, migration, schema), then the pure engine/teacher function with its tests, then the route via getVisible, then the UI. Use whenever implementing a task from planning/tasks/Pn-tasks.md, spiking a risky question in P0, or when a change has grown past ~100 lines without a green test. Adapted from an earlier project's skill of the same name.
argument-hint: '[task id Pn-xx.k]'
---

# Incremental implementation on Wickwise

One task, one session, several small proven steps. Each step leaves `npm test` green, the app runnable and the working tree committable.

## Before the first line

1. State the task, `Pn-xx.k <title>`, and the DECs it implements. Read the task card, then load context per `context-engineering`.
2. Surface your assumptions and log them in the owner's assumptions panel. Emit the inline plan:
   ```
   PLAN:
   1. types + migration for the new column            → typecheck green
   2. engine/orders.ts gap rule, test red → green
   3. fail-closed: no 1m data for an ambiguous candle → stop-loss first, trade flagged "fill order assumed" (DEC-32)
   4. IPC channel returns it through getVisible(); leak-sweep entry
   5. UI shows the fill reason
   → Executing unless you redirect.
   ```
3. Note anything you see but are not asked to touch:
   ```
   NOTICED BUT NOT TOUCHING:
   - sizing.ts rounds before the cash cap (out of scope; raise as P2-04.x)
   ```

## Rule 0: simplicity. Rule 0.5: scope.

Prefer the boring, obvious solution. Touch only the files on the task card; if you need another, say so and add it to the card. Never clean up, rename or delete adjacent code as a side effect. Never remove a fail-closed branch, a validation or a leak-sweep entry you don't fully understand.

## Slicing strategies

Pick one per task and say which:

- **Contract first:** types, migration or zod schema land first, then the code that produces or consumes them. This is the default for anything stored or sent over IPC.
- **Risk first:** the step most likely to fail lands first, so failure is cheap. That might be an [S] fact, the order of events inside a candle, structured output combined with refusal fallbacks, or a WebSocket reconnect. This is the default for P0 spikes and for the coach bridge.
- **Vertical (tracer bullet):** the thinnest end-to-end path (module → IPC channel → renderer), then widen it. This is the default for a new screen or flow.

Never horizontal (all migrations, then all code, then all tests).

## The increment

Each increment is at most ~100 lines of production code and ends with:

1. a red-then-green test at the agreed seam (`test-driven-development`);
2. `npm test -- <area>` green and `npm run typecheck` green;
3. for any new IPC channel or coach-context builder, a leak-sweep entry;
4. a local commit (`git-workflow-and-versioning`) naming the task id and DEC.

Keep the app runnable after every increment. An unfinished rule **fails closed**: an unfinished fill rule doesn't fill, an unfinished grader rule reports "not graded yet" rather than a guessed grade, and an unfinished route returns 501. There are no feature flags.

## Spikes (P0 and design questions)

When the question is "does this platform fact hold", build a throwaway:

- a verify script under `scripts/verify/<nn>-<slug>.mjs` that prints PASS, FAIL or FALLBACK and records the result in the docs/ref row; or
- a scratch module under `scratch/<question>/`, deleted after the answer is recorded.

Spikes never touch the app's real paths. Real (billed) Claude API calls in a spike are kept to one or two tiny prompts, and only after the owner has agreed to them.

## Finishing the task

1. Run the full suite once: `npm test`, `npm run typecheck`, `npm run guard`.
2. Self-review per `code-review-and-quality`. If the task touched the server boundary, the coach bridge, replay data or grading, write the attack per `security-and-hardening`.
3. Tick the task card, and record the commit sha and verification outcomes.
4. If a doc needed a word changed, add the AM row. If a decision changed, stop and go through `spec-driven-development`.

## Common rationalisations

| Rationalisation | Reality here |
|---|---|
| "I'll test it once the whole engine is done" | The engine is a dozen edge cases. Untested for a session means wrong for a session |
| "Leave the rule permissive until it's finished" | A permissive fill or a guessed grade teaches the owner something false. Fail closed |
| "I'll fix that while I'm here" | Note it, don't touch it |
| "The spike works, I'll keep it" | Spikes have no fail-closed cases. Rebuild it as increments |

## Red flags

- More than ~100 lines without a green test
- An IPC handler that reads candles without `getVisible()`
- A task touching files not on its card
- A commit spanning two tasks

## Verification

- [ ] Every increment went red → green → committed
- [ ] Unfinished rules fail closed, with a test
- [ ] Full suite, typecheck and guard all green
- [ ] Task card ticked with the commit sha and verification outcomes
- [ ] The "noticed but not touching" list is recorded in the task card notes
