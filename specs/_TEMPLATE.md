# Pn functional design: <title>

| Field | Value |
|---|---|
| Plan | `planning/plans/Pn-<slug>.html` <!-- DEC-42 --> |
| Plan sha256 | _(from `sha256sum`; never typed by hand)_ |
| Sign-off | _(the matching row in planning/signoff.md: date)_ |
| Written | YYYY-MM-DD |
| Sources | _(every file restated, backticked)_ |

> This is a readable view of the signed-off plan. It decides nothing. Every row cites its source. Where sources disagree, or are silent, it adds a G-row in §6.

## 1. General description
_(write here)_

### 1.1 Use cases
| UC | Actor (owner, server, engine, teacher, coach (Claude API), data feed) | Outcome | Source |

## 2. Logical design
### 2.1 Who may do what
_(owner actions, server-only actions, what the coach may and may not see)_
### 2.2 Nothing to do: empty states
_(no candles, no trades, coach unavailable, offline, too few trades for stats)_
### 2.3 Journeys
_(one per work item or flow, in execution order; for each step that reads input or can refuse, an Inputs table and a Validations table)_

## 3. Physical design
### 3.1 Files, tables and schemas
_(per table or file: fields, lifecycle: created by, updated by, cleared by, read by)_
### 3.2 Configuration and thresholds
_(values from config/rules.ts and settings that this phase reads or sets)_
### 3.3 Interfaces
_(HTTP routes, module functions, Claude API calls: purpose, caller, inputs, outputs, failure)_

## 4. Developer notes
_(docs/ref facts with their verified dates, pattern files, Windows notes)_

## 5. Test design
| Exit criterion | Test or command | Evidence | Fail-closed cases |

## 6. Gaps
| G | What a builder would need that no source states | Route (questionnaire question) |
