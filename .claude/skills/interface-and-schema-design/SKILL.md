---
name: interface-and-schema-design
description: Contract-first design for Wickwise's interfaces - SQLite tables and migrations, IPC channels and their zod request/response schemas (src/shared/ipc/contract.ts), engine and teacher function signatures, the coach reply schema, the lesson frontmatter schema, and the signal registry and tag list. Additive-only evolution, one error envelope, discriminated unions for variants, validation at the boundary, and "unknown" as a first-class outcome that fails closed. Use when adding or changing any table, IPC channel, module interface, schema, tag, signal or lesson field. Adapted from an earlier project's skill of the same name.
argument-hint: '[table | ipc-channel | module | schema] <name>'
---

# Interface and schema design on Wickwise

Every table, IPC channel and module function becomes a contract that something depends on: a later phase, the UI, the leak sweep, the owner's stored history. Design the contract first, make it hard to misuse, and change it only by addition.

## Vocabulary

- **Module:** one `.ts` file with one job, and one owner of its state.
- **Interface:** what callers see, *including* invariants and error modes. The interface is the test surface.
- **Seam:** a place a test can attach without touching internals: a pure function, an IPC handler called directly with a fake sender, the SDK's `baseURL` (pointed at the mock API in tests), `getVisible()`.
- **Pure core, thin shell:** `engine/` and `teacher/` are pure (literal in → literal out). IPC handlers and `data/` do the I/O.

## Rules

1. **Contract first.** The migration, TypeScript types and zod schema land before the code that uses them.
2. **Additive evolution.** Add nullable or defaulted columns and optional fields. Never rename, retype or drop one that stored trades depend on. A shape change gets a new numbered migration (`db/migrations/00n_*.sql`), a migration test on a copy of an old database, and an AM row.
3. **Validate at the boundary, trust inside.**
   - IPC handlers validate every request (and the main process every response) with the zod schemas in `src/shared/ipc/contract.ts`.
   - The coach protocol validates every reply.
   - `data/binance.ts` validates klines and WebSocket messages.
   - The lesson loader validates frontmatter.
   - Internal calls don't re-validate.
4. **One result envelope.** Every IPC channel resolves to `{ ok: true, data }` or `{ ok: false, error: { code, message } }`, with `code` from one shared union (for example `invalid-request`, `not-found`, `conflict`, `not-implemented`, `unavailable`). Handlers never throw across IPC. Modules throw a typed error with a `code` from the same union; never a bare string.
5. **Discriminated unions for variants.** Order `type`, order `status`, trade `exit_reason`, interview `script`, assignment `kind`, account `kind` and coach `category` are closed unions with a `kind` or `type` tag. Never a bag of nullable fields that "means" a variant.
6. **Unknown is an outcome.**
   - A fill that can't be decided (missing 1m data) is `undecided`, so no fill happens and it is flagged.
   - A coach reply that fails validation is `pending_review`.
   - A signal with no detector is `selfReported` and is never graded as a misread.

   Three outcomes wherever a side effect may have happened: success, failure, unknown. Unknown is treated as failure for integrity, and as "not counted" for stats; both are stated.
7. **One canonical list per concept.**
   - Signals: the registry in `engine/signals.ts`.
   - Tags and their weights: `config/rules.ts`.
   - Skills: one constant.
   - Lesson ids: the files themselves.

   The UI, lessons and the coach prompt import or derive from these, and never keep their own copies (LESSONS L-15).
8. **Predictable names.** Tables and columns `snake_case`; TypeScript identifiers `camelCase`; tags and codes `kebab-case` (`counter-trend`, `stop-widened`); IPC channels `<area>:<verb>` (for example `orders:place`, `settings:testKey`); files `kebab-case`. Grep for a name before coining it.
9. **Input and output shapes separate.** The order ticket request is not the stored order. Fields computed by the main process (quantity, real risk, 1R, grade) exist only in the stored or response shape and are filled by code.
10. **Idempotency where retries are possible.** Retrying a coach message with the same client id is a no-op. Re-closing a closed trade is refused with `conflict`. Backfill re-processing an already-processed candle changes nothing. State each rule and test both calls.
11. **Timestamps:** INTEGER milliseconds UTC in the database and over IPC. Convert to seconds only at the chart boundary (docs/ref L1, L2).

## Checklist for a new or changed interface

- [ ] Migration, types and zod schema written first
- [ ] Only additive changes to stored data, or a new migration with a test on an old database
- [ ] Every enum or tag value lives in exactly one canonical list; grep shows no second spelling
- [ ] Error path uses the canonical envelope; unknown fails closed
- [ ] Idempotency rule stated and tested
- [ ] One writer named for the table, column or file
- [ ] Market-data responses go through `getVisible()`, and the IPC channel has a leak-sweep entry
- [ ] Hyrum's law considered: what else reads this? (grep the plans, the specs and `web/`)

## Red flags

- A field whose meaning depends on another field's value, without a discriminated union
- A tag or error code written inline instead of imported
- A threshold compared with a literal in a module instead of read from `config/rules.ts`
- A metric computed in an IPC handler or a React component instead of `teacher/`
- Two shapes for one concept in the server and the web app
