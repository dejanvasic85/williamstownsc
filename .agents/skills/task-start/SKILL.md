---
name: task-start
description: Use when starting work on an issue, a branch or a new change in this repo, or when the user says "/task-start", "start a new task" or "build this and open a PR".
---

# Start a task

Takes a task from a fresh worktree to an open pull request that is ready for the user to review. The user decides when to merge.

**Input:** an issue number, a branch name or a description. Name the branch `issue-<number>` for an issue, or a short slug such as `fix/fixture-dates`. If the session already gives you a branch name, use that one.

## 1. Set up

1. Read the issue or request. Ask only when an unclear requirement would change the plan.
2. Run `pnpm wt:clean`. It removes worktrees left over from merged PRs. If it fails, note it and carry on.
3. Get a worktree. Check where you are with `git rev-parse --show-toplevel`:

   - **The path contains `.claude/worktrees/`:** Claude already made a worktree for this thread. Do not make another. Run these in it:

     ```bash
     git fetch origin main
     git switch --no-track -c <branch> origin/main
     [ -e .env.local ] || ln -s ../../../.env.local .env.local
     pnpm install --frozen-lockfile
     pnpm run type:gen
     ```

     If the thread already has work on a branch, stay on that branch and skip the `git switch`.

   - **Any other checkout:** run `pnpm wt <branch>`, then work in the folder it prints. If it says the folder exists, use that folder.

4. Read `AGENTS.md` and the doc it lists for your area. Then plan from the code: what changes, in what order, and how you will check it.

## 2. Build

1. Make the change. Build only what the task needs.
2. For a change people can see, check it in a browser, on mobile and desktop, in light and dark. Give the dev server its own port: `PORT=3004 pnpm dev`, or the next free one.
3. Follow every step under "Workflow" in `AGENTS.md`. Use the same `PORT` for the e2e tests.

## 3. Open the PR

1. Commit files by name, push, and open the PR. Add `Closes #<issue>` when there is an issue.
2. Watch the checks with `gh pr checks <number> --watch`. Fix what fails.
3. Read the review comments, if there are any. Fix the valid ones, and reply with a reason to the rest.
4. Stop the dev server you started.
5. Give the user the PR link, what you checked, and anything still open. Then stop. Merge only when the user asks.

After the merge, run `/task-finish`.
