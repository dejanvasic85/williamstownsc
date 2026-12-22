import { execFileSync } from 'node:child_process';
import { readdirSync, readlinkSync } from 'node:fs';
import { sep } from 'node:path';
import { parseArgs } from 'node:util';
import { type Worktree, findMainRoot, git, parseWorktrees, runScript } from './worktreeGit.ts';

const protectedBranch = 'main';
const mergedPrLimit = '200';
const claudeLockPrefix = 'claude ';

type MergedPr = { number: number; headRefOid: string };
type CleanContext = { mergedPrs: MergedPr[]; processDirs: string[] };
type CleanDecision = { remove: boolean; reason: string };

/** Matches on the exact commit, because a squash merge leaves the branch's own commits off main. */
export function decideCleanup(worktree: Worktree, context: CleanContext): CleanDecision {
	const { path, head, branch, lockReason } = worktree;
	const mergedPr = context.mergedPrs.find((pr) => pr.headRefOid === head);

	if (branch === protectedBranch) {
		return { remove: false, reason: `on ${protectedBranch}` };
	}
	if (!mergedPr) {
		return { remove: false, reason: 'last commit is not the head of a merged PR' };
	}
	if (lockReason !== undefined && !lockReason.startsWith(claudeLockPrefix)) {
		return { remove: false, reason: 'locked by someone' };
	}
	if (context.processDirs.some((dir) => dir === path || dir.startsWith(path + sep))) {
		return { remove: false, reason: 'a process is running in it' };
	}
	return { remove: true, reason: `PR ${mergedPr.number} merged` };
}

function fetchMergedPrs(mainRoot: string): MergedPr[] {
	const fields = ['--limit', mergedPrLimit, '--json', 'number,headRefOid'];
	const output = execFileSync('gh', ['pr', 'list', '--state', 'merged', ...fields], {
		cwd: mainRoot,
		encoding: 'utf8'
	});
	return JSON.parse(output) as MergedPr[];
}

/** Claude's lock names a shared process that outlives each thread, so only a working folder shows use. */
function listProcessDirs(): string[] {
	return readdirSync('/proc')
		.filter((name) => /^\d+$/.test(name))
		.flatMap((pid) => {
			try {
				return [readlinkSync(`/proc/${pid}/cwd`)];
			} catch {
				return [];
			}
		});
}

/** Git refuses to remove uncommitted work. A lock is put back when it does. */
function removeWorktree(mainRoot: string, { path, branch, lockReason }: Worktree): void {
	if (lockReason !== undefined) {
		git(mainRoot, ['worktree', 'unlock', path]);
	}
	try {
		git(mainRoot, ['worktree', 'remove', path]);
	} catch (error) {
		if (lockReason !== undefined) {
			git(mainRoot, ['worktree', 'lock', '--reason', lockReason, path]);
		}
		throw error;
	}
	if (branch) {
		git(mainRoot, ['branch', '-D', branch]);
	}
}

function cleanWorktree(mainRoot: string, worktree: Worktree, reason: string): void {
	try {
		removeWorktree(mainRoot, worktree);
		console.log(`Removed ${worktree.path} (${reason})`);
	} catch {
		// Git has already printed why.
		console.error(`Failed ${worktree.path}`);
		process.exitCode = 1;
	}
}

function main(): void {
	const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean', default: false } } });
	const mainRoot = findMainRoot();
	const context = { mergedPrs: fetchMergedPrs(mainRoot), processDirs: listProcessDirs() };

	parseWorktrees(git(mainRoot, ['worktree', 'list', '--porcelain']))
		.filter(({ path }) => path !== mainRoot)
		.forEach((worktree) => {
			const { remove, reason } = decideCleanup(worktree, context);
			if (remove && !values['dry-run']) {
				cleanWorktree(mainRoot, worktree, reason);
				return;
			}
			console.log(`${remove ? 'Would remove' : 'Kept'} ${worktree.path} (${reason})`);
		});
}

if (import.meta.main) {
	runScript(main);
}
