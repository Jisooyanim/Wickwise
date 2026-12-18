# Sign-off register

This file is append-only. A row is written only in the turn right after the owner typed a sign-off in chat (for example "sign off P2"). The row quotes the owner's words and records the plan's sha256 at that moment. No skill or agent writes a row on its own initiative, and a row is never edited.

Any later edit to the plan changes its hash, so the phase goes back to `review` until the owner signs off again.

| Date | Phase | Plan file | Plan sha256 | Latest audit round (Critical/Major) | Owner's words |
|---|---|---|---|---|---|
| 2026-12-17 21:35 | Master plan | `planning/plan.html` (rev 7.1) | `28d3f761fa3ba040a9ce5090096bb2ecb01900f0b15b4f0930392906b88bdd45` | 2026-12-17 round 2 (V1–V29): 0 Critical / 0 Major open; all 61 findings of both rounds fixed | "sign off master plan" |
| 2026-12-18 00:14 | P0a | `planning/plans/P0a-scaffold.html` | `f5f863acadcde48cb86d3ffd242817b6be10ebd11c20b618815c582cf067807f` | 2026-12-17 round 3: 0 Critical / 0 Major; its 21 Minor and 1 Nit fixed after the round, not re-audited | "sign off P0a" |
| 2026-12-19 00:03 | Master plan | `planning/plan.html` (rev 7.1, redacted for the public repository by DEC-59 and AM-31) | `134d18b34fee2009e2960207a04cc9cdbcc6d8bff14dfcbccdae577b668011b8` | unchanged from the 2026-12-17 row: round 2 (V1–V29), 0 Critical / 0 Major open. DEC-59 only replaced two artifact links and four mentions of an app name, so no new audit was run | "sign off master plan" |
