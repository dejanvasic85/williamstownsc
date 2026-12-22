---
name: task-start
description: Use when starting work on an issue, a branch or a new change in this repo, or when the user says "/task-start", "start a new task" or "build this and open a PR".
---

# Start a task

Takes a task from a fresh worktree to an open pull request that is ready for the user to review. The user decides when to merge.

**Input:** an issue number, a branch name or a description. Name the branch after the task:

- `issue-<number>` when there is an issue
- otherwise a short slug, such as `fix/fixture-dates`

Use this name even when the session gives you a branch name, such as `claude/project-thread-abc123`. The folder takes its name from the branch, and the user finds the work by that name.

## 1. Set up

1. Read the issue or request. Ask only when an unclear requirement would change the plan.
2. Run `pnpm wt <branch>` from any checkout. It makes `../williamstownsc-<branch>` next to the main checkout, starting from the latest `origin/main`. If it says the folder exists, use that folder.

   Do this even when you start in a `.claude/worktrees/` folder. Claude makes one for every thread. Leave it unused.

   Do all the work in the new folder. The shell can go back to its first folder between commands, so start each command with `cd <new folder> &&`, and give file tools full paths.

3. Run `pnpm wt:clean`. It removes worktrees left over from merged PRs. If it fails, note it and carry on.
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
