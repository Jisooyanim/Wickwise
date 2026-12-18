> **Superseded:** this canvas is superseded by the mock site (`design/mock-site/index.html`) as the screen reference, and now carries the Wickwise name (DEC-28, DEC-41; P0a-10).

# Prototype: what it is, and what it taught us

| Field | Value |
|---|---|
| Canvas | a private claude.ai artifact (the link is not kept in the public repo) |
| Source copy | `design/prototype/*.dc.html`, `canvas.json`, `theme.css` (v2, 2026-12-17: 10 linked screens plus a shared title bar) |
| Look | the earlier app's theme tokens (`the earlier app's src/renderer/src/styles.css`): dark, light and slate; Segoe UI; 40 px title bar; uppercase panel headers; 1 px lines |
| Scope | Figma-style clickable prototype: one artboard per screen, linked in Play mode. The screens are Welcome, Home, Learn, Lesson 6, New session, Trade + coach, Journal, Trade detail, Progress and Settings. It uses made-up data and scripted coach replies; there are no real prices and no Claude calls. The API key box in Settings discards whatever is typed |
| Status | A design reference, not a plan. **Superseded by the mock site** (`design/mock-site/`) as the screen reference. Where each finding now stands is in plan.html, section "Prototype and mock site" (AM-09) |

## What it demonstrates

- **Trade:**
  - A blind replay chart with EMA 20, an RSI pane, and stop and target lines.
  - Up candles are hollow and down candles filled, so they can be told apart without colour.
  - An order ticket with signals (starter signals free; RSI locked until lesson 9), a thesis, stop, target and risk, plus a mood that is never graded.
  - Sizing calculated by the app, with real risk and net reward-to-risk shown before you confirm.
  - Live warnings and the cash cap.
- **Coach:**
  - The tab opens after a loss or a sloppy win.
  - The first question is written by the app (no Claude call); Claude is called only when you press Send, with the estimated cost shown.
  - The grade card says the grade was computed by the app.
  - The lesson is saved to the journal; "Add as a rule card" adds the rule to the sidebar.
- **Learn:**
  - The 16-lesson curriculum with its status.
  - A lesson page with a quiz.
  - "Your path": 3 assignments with progress and the reason for each, plus "Review me" (one Claude call).
- **Journal:** results in R, the grade, the tags and the review status.
- **Progress:**
  - A skill map, with "not enough data" for skills that have little evidence.
  - Level requirements.
  - A process-grade trend.
  - Outcome statistics hidden below 20 trades.

## Findings for the phase questionnaires

| # | Finding | Route |
|---|---|---|
| PF-1 | **Grade weights are too lenient.** With the weights in plan.html §6.1, a trade with net reward-to-risk 0.54 (`bad-rr`) that was also `chasing` still scores 75, a **B**. So it would get the gentle "variance" interview. The prototype works around this by picking the mistakes script whenever any tag is present unless the grade is A. | P3 questionnaire: raise the `bad-rr` weight, or cap the grade at C when reward-to-risk is below 1. Also P5: choose the script by tags, not only by grade |
| PF-2 | **Coach calls only on your action.** The prototype makes this concrete: an app-written first question, then Claude only on Send or "Review me". This is the owner's stated expectation (2026-12-15). | P5 questionnaire, then a DEC |
| PF-3 | **The default ticket at bar 70 is tagged `chasing`.** In a steady uptrend, price sits more than 2 ATR above the 20 EMA most of the time, so a beginner may be warned on almost every entry. | P3: check the 2-ATR threshold against real data before freezing it |
| PF-4 | **The coach tab badge and the soft "review first" prompt fit naturally in the right-hand panel**, next to the ticket rather than in a modal. | P5 functional design |
| PF-5 | **Saving the API key in Settings (owner's question, 2026-12-15).** The prototype shows three options: A, `ant auth login` (recommended, no key to store); B, paste a key; and the status shown on its own. Proposed for B: the browser sends the key once to the local server (127.0.0.1 with the launch token), the server writes it to the git-ignored `.env`, and no route ever returns it; Settings shows only "configured" and offers "Remove key". Still to decide: plain `.env` or Windows-encrypted storage (DPAPI, via PowerShell or a native module). This amends CLAUDE.md's "credential never sent to the browser" into "accepted once from the browser, never returned". | P5 questionnaire, then a DEC (`Needs owner: yes`, since it touches a secret) |
| PF-6 | **First-run screen** asks how many hours a week you can practise (requirements Q-R1) and requires ticking "this is a simulator, not financial advice" before you start. | P4 or P0: add a first-run work item; Q-R1 gets its answer at first run |
| PF-7 | **Session types** became concrete: blind replay, a chosen period, a drill, an assessment, and live. New rule shown: "a chosen period counts as practice only, not skill evidence", because you may recognise it. | P1 (sessions) and P6 (evidence weighting): needs a DEC |
| PF-8 | **The `early-exit` tag fires on the lucky-win example** (a winner closed at +0.6R with reason "other"). That is right by the plan's rule, but the beginner sees three tags at once. | P3: decide whether to group tags or show the top one first |
| PF-9 | **Model and effort in Settings**, with estimated cost per interview (Opus 5.5, Sonnet 5.5, Haiku 5.5). The spend bar and cap sit on the same card. DEC-17 already makes the model a setting; the default model is still open (requirements Q-R4). | P5 questionnaire |
| PF-11 | **Mock website** (`design/mock-site/index.html`, a private claude.ai artifact, link not kept here): every screen shares one live state. A placed trade flows into the Journal, Home, Progress and the path goals. Passing the lesson 6 quiz unlocks the Trend up signal. Preferences change the coach (no credential means replies are kept and wait; the spend cap blocks calls; the model sets the cost per reply). Building it surfaced two rules the plan doesn't state yet: (a) the coach panel stays on the review you're working on, and offers "review the next one" only after the lesson is saved; (b) a close message explains why a trade did or didn't count toward a goal (held under 3 candles, risk under 0.5%, stop under 1 ATR). | P5 (coach panel behaviour) and P6 (goal feedback) functional designs |
| PF-10 | **Global navigation** is a title bar with Home, Learn, Trade (opens New session), Journal, Progress, a spend chip and Settings. Trade opens New session rather than a live chart, so you can't trade without choosing a session first. | P4 or P5 functional design |
