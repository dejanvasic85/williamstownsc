# Local development

First-time setup is in the [README](../README.md#developing-and-running-locally).

## Worktrees

A git worktree is a second checkout of this repo in its own folder. Use one per branch, so several people or agents can work at once.

- `pnpm wt <branch>` creates `../williamstownsc-<branch>` next to the main checkout, with any `/` in the branch name turned into `-`. A new branch starts from the latest `origin/main`. A branch that already exists, here or on GitHub, is checked out as it is.
- `pnpm wt:remove <branch>` removes the worktree and the local branch. It stops if there is uncommitted work, or commits that are not on GitHub. Add `--force` to delete them anyway. The branch on GitHub is not touched.
- `pnpm wt:clean` removes every worktree whose PR has merged, with its local branch. This includes the ones Claude makes for each thread in `.claude/worktrees`, which Claude locks. It keeps a worktree that has uncommitted work, has commits that are not in the merged PR, or has a process running in it. Add `--dry-run` to see what it would remove. It needs Linux and a signed-in `gh`.

All three commands work from any checkout. The `/task-start` and `/task-finish` skills run them for you.

Every worktree links to the main checkout's `.env.local`, so a change to that file reaches all of them.

## Ports

The dev server uses port 3003. Set `PORT` to run a second one:

```bash
PORT=3004 pnpm dev
```

Playwright reads `PORT` too:

```bash
PORT=3004 pnpm run test:e2e
```

**Give each worktree its own port when you run the e2e tests.** Playwright uses a dev server that is already running on the port, so without `PORT` it can test another worktree's code.

Set `PORT` in the shell. It has no effect in `.env.local`.

The League list in the standalone Studio ignores `PORT`: it loads from `SANITY_STUDIO_SITE_URL`, which is port 3003. The Studio at `/studio` loads it from its own address.
