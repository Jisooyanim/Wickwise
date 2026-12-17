# Claude Code CLI as the coach backend (NOT USED: historical)

> **Superseded on 2026-12-15 by DEC-16:** the coach uses the Claude API (see `claude-api.md`). This file is kept as the record of what was verified and of why the subscription route was dropped (the Terms note at the bottom). No rule may rest on it.

| Field | Value |
|---|---|
| Verified on | `claude.exe` 2.1.346, Windows 10, subscription login, 2026-12-13 (live calls during the blind audit) |
| Sources | `claude --help`; code.claude.com/docs/en/headless, /cli-reference, /sessions, /errors, /legal-and-compliance; anthropic.com/legal/consumer-terms |
| Rule | Facts marked [S] are unverified. A rule that rests on an [S] fact needs a verify task first (source-driven-development). |

| # | Fact | Status |
|---|---|---|
| C1 | `-p` runs non-interactively; on Windows, piped stdin without `-p` exits 1 | verified (docs) |
| C2 | The prompt can be piped on stdin, capped at 10 MB. Use stdin, not argv: Windows caps the command line at about 32K characters | verified (live) |
| C3 | `--output-format json` returns `type, subtype, is_error, api_error_status, result, session_id, num_turns, stop_reason, duration_ms, usage, …`. Failures inside the run (for example auth) come back as `result` on stdout with a non-zero exit | verified (live keys); error shape [S] |
| C4 | `--safe-mode` turns off CLAUDE.md, skills, plugins, hooks and MCP but keeps the subscription login working. Admin-managed policy still applies | verified (live) |
| C5 | `--bare` accepts only `ANTHROPIC_API_KEY` or `apiKeyHelper`, never the subscription login. **Do not use** | verified (help + docs) |
| C6 | `--tools ""` gives no built-in tools. `--tools`, `--allowedTools` and `--disallowedTools` are **not** restored on resume and must be passed on every call | verified (live + docs) |
| C7 | The system prompt is recorded on the first turn and reused on resume, even if different text is passed later | verified (help + live) |
| C8 | `--no-session-persistence` (print mode only): nothing is saved and the session cannot be resumed | verified (help) |
| C9 | Two `-p` calls resuming the same session at once can lose messages; turns must be serialised | verified (docs) |
| C10 | `--permission-mode dontAsk` means nothing waits on a permission prompt | verified (help) |
| C11 | Inherited Desktop environment variables (`CLAUDECODE`, `CLAUDE_CODE_*`) tag the session; remove them before spawning | verified (live observation) |
| C12 | Subscription usage windows are a rolling 5 hours plus weekly. A `-p` run does not wait for a reset. The exact JSON and exit code on a limit hit are unknown | [S] |
| C13 | Non-ASCII text over a Node pipe round-trips as UTF-8 | [S], Phase 0 spike |
| C14 | `--system-prompt-file`, `--max-turns` and `--session-id` exist in the docs but were not exercised live | [S] |
| C15 | One round trip took about 3–4 s; the default model was `claude-opus-5-5` | verified (live) |

**Terms:** Consumer Terms §3(7) forbid automated access "except … where we otherwise explicitly permit it". The docs allow an end user signing in to the unmodified binary with their own subscription, and list `claude -p` scripting as a supported use. A personal, local, single-user coach is not explicitly covered either way. That question was settled by moving the coach to the Claude API (DEC-16, then DEC-19); this file is historical.
