# Worker brief (DEC-70)

The coordinator fills this in and saves it as `.tmp/brief.md` inside the worker's worktree (git-ignored). The worker's prompt is only "Read .tmp/brief.md in full and follow it exactly." Do not use angle brackets in the brief's own commands, so that nothing depends on how a shell reads them: write `npm run pr -- "TITLE" BODYFILE`. A worker starts with an empty context, so the brief is the whole of what it knows about the task. Built with `context-engineering`: only what this task needs, nothing about other work, and pointers to files instead of pasted text.

Keep it under about 40 lines. Write the goal in plain words first: the owner reads it too.

```
GOAL
<One or two plain sentences: what is true when this is done, and why it matters.>

YOUR WORKTREE
You are in a worktree on branch <type>/<slug>, created from main. Work only here. Never switch branches, never touch main.

READ FIRST
- CLAUDE.md (loaded already) and planning/handoff.md if the task is a phase.
- <the task card or spec section, with its path>
- <only the DEC rows and docs/ref rows this task rests on, by id>
- <the pattern file to copy, by path>

SCOPE
- Files likely touched: <at most about five paths>
- Out of scope: <what a reasonable worker might wander into, named>
- If the task turns out to need a change outside this scope or a new decision, ask the owner right here in your own session (one plain question with your recommended answer) and wait for the answer. Do not decide it yourself, and do not leave the question for the coordinator.

HOW
- Test first, with a fail-closed case. Run the matching mutation to see the test fail without the code.
- Commit atomically on this branch. Decision and status rows for this work ride on this branch.
- Run `npm run guard`, `npm run typecheck`, `npm run lint`, `npm test` before you finish.
- Push only through `npm run pr`. If you must push by hand, the whole command is exactly `git push origin BRANCH` and nothing else: you are already in the worktree, so no `cd`, no `&&` or `;`, no pipe, no `2>&1`, no `git -C`. The push guard blocks anything longer. If it blocks you, do not retry or work around it: ask the owner in your own session.
- Log anything you could not verify as an assumption.

DONE WHEN
- <the specific checks or behaviour that must hold>
- The branch is committed and clean, and you have run `npm run pr -- "PLAIN TITLE" BODYFILE` (the title and body follow DEC-66: plain words, ids only under "Technical details").
- You have NOT merged, and you have not pushed anything but this branch.

REPORT BACK (your last message, under 150 words)
The pull request link, what you changed in plain words, what you did not verify, and anything you decided that the owner should know.
```

Notes for the coordinator:

- One worker per worktree, one task per worker. A review finding to fix is a new worker with a new brief that quotes the finding, started in the same worktree with `orca.exe agent launch --worktree`.
- The coordinator does not edit in a worker's worktree while the worker runs.
- Never put the API key, a personal path or a private link in a brief: the brief is passed on a command line.
