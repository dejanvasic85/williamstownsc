---
name: task-finish
description: Use when a pull request in this repo has merged, or when the user says "/task-finish", "the PR is merged", "clean up the worktree" or asks to free disk space used by worktrees.
---

# Finish a task

Removes the worktree and local branch of a merged PR. GitHub deletes its own copy of the branch on merge.

**Input:** a branch name or PR number. With neither, use the current branch.

## Steps

1. **Confirm the merge.**

   ```bash
   gh pr view <branch or number> --json number,state,mergedAt
   ```

   Carry on only when `state` is `MERGED`. Otherwise remove nothing, and tell the user what you found.

2. **Stop what you started** in that worktree: the dev server, test runs and browser sessions. To find them, list the processes whose working folder is inside it:

   ```bash
   ls -l /proc/[0-9]*/cwd 2>/dev/null | grep "<worktree path>"
   ```

   Leave any `claude` process alone. It is a thread, maybe this one.

3. **Clean up.** Run `pnpm wt:clean` from outside the task's worktree, such as the folder this thread started in. It removes every worktree with a merged PR, including ones Claude made and locked, and says why it kept each of the others.

4. **Deal with this task's worktree if it was kept:**

   - **"a process is running in it", and it is the folder this thread started in:** a thread cannot remove the folder it runs in. Free the space instead, as your last command:

     ```bash
     cd "$(git rev-parse --show-toplevel)" && rm -rf node_modules .next
     ```

     The next `/task-start` or `/task-finish` removes the rest once this thread is idle.

   - **"a process is running in it", and it is another worktree:** another thread is using it. Leave it.

   - **"last commit is not the head of a merged PR":** the branch may be behind the PR, for example after "Update branch" on GitHub. In that worktree, run:

     ```bash
     git fetch origin pull/<number>/head && git merge --ff-only FETCH_HEAD
     ```

     Then run `pnpm wt:clean` again. If the merge fails, the worktree has commits that never merged. Show them to the user and ask.

   - **Failed, with modified or untracked files:** show the user `git status --short` from that worktree and ask.

5. **Tell the user** what was removed, and what was kept and why.

## Never

- Never use `--force`, or unlock a worktree by hand, unless the user agrees to lose what is in it. A Claude lock names a process shared by every thread, so it does not show whether the worktree is in use.
- Never remove a worktree for an open or closed PR.
