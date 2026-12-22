import { parseArgs } from 'node:util';
import { findMainRoot, git, parseWorktrees, refExists, runScript } from './worktreeGit.ts';

const usage = 'Usage: pnpm wt:remove <branch> [--force]';
const protectedBranch = 'main';

type RemoveArgs = { branch: string; force: boolean };

export function parseRemoveArgs(args: string[]): RemoveArgs {
	const { positionals, values } = parseArgs({
		args,
		allowPositionals: true,
		options: { force: { type: 'boolean', default: false } }
	});
	if (positionals.length !== 1) {
		throw new Error(usage);
	}
	const [branch] = positionals;
	if (branch === protectedBranch) {
		throw new Error(`${protectedBranch} is never removed.`);
	}
	return { branch, force: values.force };
}

function findWorktree(mainRoot: string, branch: string): string | undefined {
	const worktrees = parseWorktrees(git(mainRoot, ['worktree', 'list', '--porcelain']));
	return worktrees.find((worktree) => worktree.branch === branch)?.path;
}

/** Checked before anything is removed, so a refusal leaves both worktree and branch alone. */
function assertNothingToLose(mainRoot: string, branch: string, path?: string): void {
	if (path && git(path, ['status', '--porcelain'])) {
		throw new Error(`${path} has uncommitted work. Pass --force to delete it.`);
	}
	if (git(mainRoot, ['rev-list', '--max-count=1', `refs/heads/${branch}`, '--not', '--remotes'])) {
		throw new Error(`${branch} has commits that are not on GitHub. Pass --force to delete them.`);
	}
}

function main(): void {
	const { branch, force } = parseRemoveArgs(process.argv.slice(2));
	const mainRoot = findMainRoot();

	if (!refExists(mainRoot, `refs/heads/${branch}`)) {
		throw new Error(`No local branch ${branch}.`);
	}

	const path = findWorktree(mainRoot, branch);
	if (path === mainRoot) {
		throw new Error(`${branch} is checked out in the main checkout. Switch branch there first.`);
	}
	if (!force) {
		assertNothingToLose(mainRoot, branch, path);
	}

	if (path) {
		git(mainRoot, ['worktree', 'remove', ...(force ? ['--force'] : []), path]);
		console.log(`Removed worktree ${path}`);
	}
	console.log(git(mainRoot, ['branch', '-D', branch]));
}

if (import.meta.main) {
	runScript(main);
}
