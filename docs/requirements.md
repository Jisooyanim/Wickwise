# Requirements

| Field | Value |
|---|---|
| Status | **Confirmed by the owner 2026-12-17** ("Mark it confirmed"). Drafted by Claude from every owner message of 2026-12-13 to 2026-12-17, and audited against them on 2026-12-17 (a blind audit that read only the owner's words and this file). |
| Rule | Only the owner changes this file. A conflicting DEC is raised as `Needs owner: yes`, never applied silently. |

Each row is tagged **E** (explicit: the owner said it or accepted it) or **I** (implied: needed for a total beginner to get what was asked, or a necessary consequence of an E row). Quotes are the owner's exact words.

## Product

| Id | Requirement | Tag |
|---|---|---|
| R1 | An app that teaches the owner to trade crypto first and stocks later. "Crypto first, stocks after" | E |
| R2 | It is a mock app: no real money, no brokerage or exchange account, no real orders. "its more like a mock app" | E |
| R3 | It starts from scratch, for a total beginner. "I will learn from scratch"; "Total beginner". (The order of topics is R20) | E |
| R4 | Trades can be placed on live data or on historical data (replay). "I will make trades based on live data or historical data, it depends" | E |
| R5 | The owner "learns it live": by trading in practice, not only by reading. "I will learn it live" | E |
| R6 | It teaches the different signals. "I will learn diff signals etc." | E |
| R7 | After a **losing trade**, the coach asks about the owner's thought process and the signals the trade was based on. The interview is offered, and the owner starts it (R19). "If I make a losing trade, u will ask my thought process -- whats the diff signals thatt I based on" | E |
| R8 | It acts as a teacher: it analyses the owner's trades. "I need this app to be ateacher like.. it will analyze my trades" | E |
| R9 | It gives a personal learning path to improve. "give me a learning path to improve" | E |
| R10 | Coaching uses the **Claude API** with the owner's API key (a Console account, billed per use), not the owner's Claude subscription. Changed by the owner on 2026-12-15: "let's go with the API key then". Superseded: "Claude subscription, not API" | E |
| R11 | It is a **native desktop app** on the owner's Windows PC. Changed by the owner on 2026-12-17: "lets change this from local webapp to a native app". Superseded: "Local web app" | E |
| R12 | After each lesson there is a quiz **and** a hands-on practice trade that applies the lesson, so the learning is actually used. "After a lesson, there should be a quiz and a live hands on of the lession thru a trade to make sure that there will be application of the learning". Clarified on 2026-12-17 (Q-R5): "live" means "A real practice trade", not live market prices | E |
| R13 | The order ticket mocks a real exchange's order format and fields, Binance as the example. "Mock the order format and fields based on a real trading app say Binance for example". (That it is the *spot* ticket follows from R2 and no leverage: I) | E |
| R14 | Settings → Coach has one button that tests whether the API key is valid. "Can we have a testing the api key if valid? Just a button will do" | E |
| R15 | The curriculum's foundation is a **real-world curriculum**, not one Claude made up; Claude may add knowledge on top. "the foundation of the curriculum should be a real life curriculum instead of it being a whole claude generated curriculum" | E |
| R16 | Grading uses **well-established parameters, weighted**, so the grade is accurate; the parameters are chosen through web research. "grading should have a well established parameters. And these parameters should be weighted so that the grade would be accurate. I will leave it to u what parameters should this be thru web search" | E |
| R17 | The codebase is **modelled (architecture) before coding**, so agents understand the app (see R46). "I want this to the codebase to be modeled first before coding so that agents would understand the app better" | E |
| R18 | The coach **only reviews**, after a trade; it never guides the owner during a trade. Owner, Q-R2: "only review". (Pre-trade warnings computed by code are not the coach) | E |
| R19 | The Claude API is called only for coaching, and only when the owner personally starts it; coaching happens in a chat pane. "the api call would only be when u are coaching and this will be triggered by me personally and not u right? so like there will be a chat pane of some sort" | E |
| R52 | After a **winning trade with a poor process** (a "lucky win", graded C or lower), the coach also offers an interview; as with R7, the owner starts it (R19). Owner, Q-R6: "Yes, keep it" | E |
| R53 | Several trade sessions can stay open at once, each paused and resumed, keeping its own chart position, practice account and open trade, and a tracker lists every ongoing trade. Option B of three that Claude offered; one open position per session stays. "Can we support multiple trade sessions? And have a tracker for these ongoing trades?"; "go with B then" (2026-12-18) | E |

## Platform, name, look and stack

| Id | Requirement | Tag |
|---|---|---|
| R30 | The app is named **Wickwise**. "Lets go with wickwise" (asked for a name "eye catching yet meaningful") | E |
| R31 | Data is kept in a local database embedded in the app, with **no Docker**. The owner asked "This app wouldnt need a database?", then "If it needs database, then dockerize this", then accepted the pushback: "okay pushback with python and docker then". Superseded: "dockerize this" | E |
| R32 | **No Python**: the teacher's evaluation is written in the app's own language. "for the teacher eval, we dont need python here for meaningful eval?"; accepted: "okay pushback with python and docker then" | E |
| R38 | The app's look is based on the earlier app, the owner's existing app. "More like similar to the project the earlier app is my basis for the look" | E |
| R51 | It runs on the owner's Windows 10 Pro PC; the development machine has Node v26.10.0 and git | E |

## Settings and screens

| Id | Requirement | Tag |
|---|---|---|
| R33 | Settings saves the coach's API key. "Should have a settings right to save the api key?" | E |
| R34 | Settings is in the navigation bar. "add the settings page to the nav bar" | E |
| R35 | Settings → Coach is kept simple: the API key (R33), the test button (R14) and a model **dropdown** whose list updates as models change (not a hard-coded list). "shouldnt it just be the api key to make things simpler? also models should be a dropdown no since there are times the model gets updated?" | E |
| R36 | The theme is chosen in the app's own Display settings with radio buttons or a dropdown, and does not follow Claude's light or dark setting. "Theme should be radio or dropdown and not follows claudes light or dark settings" | E |
| R37 | Candles on the charts can be customised (style and colours). "Candles as well should be customizable" | E |
| R50 | The main pages (Learn, Trade, Journal, Settings and the rest) are in the navigation, and each item opens its own page. "Other pages arent working, lcicking Learn trade journal etc just redirects me to the learn to trade screen" | E |

## Implied must-haves

| Id | Requirement | Tag |
|---|---|---|
| R20 | A structured curriculum in order: market basics (what a candle, an order and a stop loss are), then risk, then signals; plain language and a glossary | I |
| R21 | Reasoning and signals are recorded **at entry**, not only asked about after a loss | I |
| R22 | Replay never reveals future data, by any path | I |
| R23 | Fill, fee and slippage rules are defined and the same every time; a stop and target hit in one candle has a documented rule | I |
| R24 | The quality of a decision is rated separately from its outcome. A lucky win with a bad process is flagged; a good-process loss is not a mistake | I |
| R25 | Improvement is measured: a baseline, the same metrics over time, and small samples labelled as such | I |
| R26 | A loss caused only by fees is recognised and taught as a fees lesson | I |
| R27 | The app keeps working when the coach is unavailable (no key, no credits, rate limit, offline, spend cap reached); pending interviews are listed for the owner to start later | I |
| R28 | Data stays local; only interview content goes to Anthropic, through the Claude API under the owner's Console account | I |
| R29 | No personalised financial advice; a visible educational disclaimer; honesty that simulation is kinder than real trading | I |
| R39 | Grades, analysis and the learning path are computed by the app's code; the coach only explains them (follows from R16 and R19) | I |
| R49 | Every trading term the app shows, settings such as slippage included, has a plain-language explanation where it appears (the owner had to ask "What is slippage?") | I |

## How it is designed, built and checked

| Id | Requirement | Tag |
|---|---|---|
| R45 | The plan is blind-audited, and **every** finding is fixed, not just some. "employ a blind audit to audit the plan and fix all items"; "Do a final blind audit of the plan to check if there are gaps and fix them all"; "fix all" | E |
| R46 | The app is **built by agents**, using process skills copied from an earlier project that cover design → coding → testing, including spec-designer, an architecture skill (R17) and context-engineering. "copy some skills needed for this e.g. spec-designer"; "all of the things needed for design -> coding -> testing etc"; "since this will be agentic building"; "it will be just agents" | E |
| R47 | A clickable prototype (all pages connected, like Figma) and a working mock website come before the detailed plan and feed into it; the plan has a section for them. "Can we make a prototype first?"; "all pages should be connected similar to figma? I will use the prototype to make the plan more detailed"; "can we make a mock website of this prototype"; "Add the section" | E |
| R48 | Plans are readable, styled HTML documents. "Can u make the plan html more readable instead of it being a plain html only?" | E |

## Standing rules

| Id | Rule | Tag |
|---|---|---|
| R40 | No building or coding until the owner approves. "sorry why are u building already? i didnt approve the plan yet" | E |
| R41 | Never `git push` without the owner's explicit approval for that specific push; approving a plan is not approving a push | E |
| R42 | A sign-off counts only when the owner types it | E |
| R43 | The API key is never logged, stored in the database, sent to the UI after saving, or pasted into a chat | E |
| R44 | Anything unverified is logged as an assumption for the owner to review (zero-assumption policy) | E |

## Open questions for the owner

| Id | Question |
|---|---|
| Q-R1 | ~~How many hours a week can you give to building?~~ **Answered 2026-12-17:** it doesn't matter, "it will be just agents"; phases are not sized by the owner's hours. Note (not part of the answer): the owner's time is still needed at the gates (sign-offs, "Needs owner" questions, paid API calls, any `git push`), and the first-run screen asks for weekly *learning* time (plan §9). |
| Q-R2 | ~~Should the coach also guide you during a trade, or only review afterwards?~~ **Answered 2026-12-17:** "only review" (R18). |
| Q-R3 | ~~Do you accept the subscription-terms position?~~ **Answered 2026-12-15:** use the Claude API instead (R10). |
| Q-R4 | ~~Which model should the coach use, and what monthly spend cap?~~ The owner chose a model **dropdown** (R35) but never named a default model or a cap amount. Claude's defaults (Claude Opus 5.5, a $5 monthly cap kept under "More options" so the Coach card stays simple, DEC-18, DEC-34) were accepted with the plan: "No more concerns with the plan" (2026-12-17). Both can be changed in Settings at any time. |
| Q-R5 | ~~Did R12's "live hands on" mean live market prices, or a real practice trade?~~ **Answered 2026-12-17:** "A real practice trade". Note (Claude's design, not the answer): hands-on runs on a blind replay by default, with a live-prices option (DEC-36). |
| Q-R6 | **Answered 2026-12-17:** "Yes, keep it" (R52). ~~R7 covers losing trades. Should the coach also offer an interview after a *winning* trade with a poor process (a "lucky win")? The plan offers one for wins graded C or lower (DEC-11), and a short praise card for good wins; as always, you start it (R19). Recommended: yes, because R24 says a lucky win with a bad process is a mistake worth learning from.~~ |
