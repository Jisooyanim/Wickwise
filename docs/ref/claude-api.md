# Claude API as the coach backend (DEC-16, DEC-17)

| Field | Value |
|---|---|
| Source | Claude Code's bundled `claude-api` skill (v2.1.345; model table cached 2026-11-03), read on 2026-12-15 |
| Status | Rows marked [S] stay unverified until the Phase 0 spike records a real result here. Rows A14–A18 were checked against Anthropic's documentation on 2026-12-17 (final blind audit) |
| Rule | Facts come from the SDK docs or a real response, never from memory. A failed check changes the dependent rule through a DEC |

| # | Fact | Status |
|---|---|---|
| A1 | **Historical** (the app never uses these credential paths: the client is built with an explicit `apiKey` from the key store, DEC-39). Package `@anthropic-ai/sdk`. In TypeScript, `new Anthropic()` with no arguments resolves credentials in this order: `ANTHROPIC_API_KEY`, then `ANTHROPIC_AUTH_TOKEN`, then the `ant auth login` profile | [S] |
| A2 | **Historical** (the app never uses these credential paths: the client is built with an explicit `apiKey` from the key store, DEC-39). `ant auth login` signs in to a **Claude Console** account (separate from claude.ai) and creates no key. On Windows the profile is stored under `%APPDATA%\Anthropic`. `ant auth status` shows whether a credential is active; only its `Credentials` block counts | [S] |
| A3 | API use is billed to the Console organisation's credits, never to a claude.ai plan. Some claude.ai plans may include monthly API credits; check the Console before relying on it | [S] |
| A4 | **Historical** (the app never uses these credential paths: the client is built with an explicit `apiKey` from the key store, DEC-39). If Claude Code's own `/login` expires, Claude Code can switch to the Console sign-in without asking, and its usage is then billed to the Console. Run `/login` when warned | [S] |
| A5 | `claude-opus-5-5` costs $4 input / $20 output per million tokens (cache reads $0.20). `claude-haiku-5-5` costs $0.10 / $0.50, up to 100K-token prompts. `claude-sonnet-5-5` costs $2 / $10 | [S] (cached price table) |
| A6 | On Opus 5.5, thinking can't be disabled (`{type:"disabled"}` returns a 400). `output_config.effort` defaults to `medium`, so set it explicitly. Assistant prefill returns a 400. Forced `tool_choice` `any`/`tool` returns a 400 | [S] |
| A7 | Structured output uses `client.messages.parse({... output_config: { format: zodOutputFormat(Schema) }})`. `parsed_output` is null when parsing fails, so guard it | [S] |
| A8 | Top-level `cache_control: {type:"ephemeral"}` caches the longest stable prefix (tools → system → messages). Check it works with `usage.cache_read_input_tokens` | [S] |
| A9 | Refusal handling: check `stop_reason === "refusal"` (and `stop_details`). Server-side fallback is `fallbacks: "default"` with beta `server-side-fallback-2026-07-01` on `client.beta.messages.*`. Whether it combines with `messages.parse()` is unverified | [S] |
| A10 | Typed errors: `Anthropic.AuthenticationError`, `RateLimitError`, `BadRequestError`, `APIConnectionError`, and the base `APIError`. Catch the most specific first, and never match on message text. A low credit balance reads "Your credit balance is too low…" | [S] |
| A11 | The SDK timeout is in **milliseconds** in TypeScript (default 10 min). `maxRetries` defaults to 2, and the SDK already retries 429s and connection errors | [S] |
| A12 | The API is stateless, so the full history is sent on every turn. For non-streaming calls, `max_tokens` of about 16000 is the recommended default | [S] |
| A13 | `baseURL` can point at a local mock server, which is how the tests avoid real calls | [S] |
| A14 | `GET /v1/models` (`client.models.list()`) exists: `limit` (default 20, max 1000), `after_id`, `before_id`; each item has `id`, `display_name`, `created_at` and capability fields. It returns **no prices**, so prices come from `coach/prices.ts` (DEC-34). No Anthropic page (API reference, pricing, rate limits) says whether the call is billed or counted against rate limits; it generates no tokens, so it can't incur token charges. Test key relies on this (DEC-23); Phase 0 confirms in the Console | verified (docs, 2026-12-17); "free" [S] |
| A15 | A 401 is `authentication_error` (`AuthenticationError`): a malformed, revoked or expired key. 429 → `RateLimitError`; 529 → `OverloadedError`; 5xx → `InternalServerError`; network failures and client timeouts → `APIConnectionError` | verified (docs, 2026-12-17) |
| A16 | Spend limits: an organisation that hits Anthropic's enforced spend limit gets a 429 `RateLimitError` with `error_code` `enforced_spend_limit_reached` and no `retry-after`, so retrying is pointless; a user-set spend limit returns a 400. Both get their own banner and are never retried (DEC-34) | verified (docs, 2026-12-17) |
| A17 | `client.messages.parse()` with `zodOutputFormat(schema)` from `@anthropic-ai/sdk/helpers/zod` is stable (no beta header) and returns `parsed_output` | verified (docs, 2026-12-17) |
| A18 | Prompt caching: up to 4 explicit `cache_control` breakpoints, or top-level automatic caching; 5-minute default TTL (`ttl: "1h"` optional); prompts under 512 tokens on the 5.x models are silently not cached; usage fields `cache_creation_input_tokens` and `cache_read_input_tokens` | verified (docs, 2026-12-17) |
