import { execFileSync } from 'node:child_process';
import { basename, dirname, resolve } from 'node:path';

export type Worktree = { path: string; head?: string; branch?: string; lockReason?: string };

export function git(mainRoot: string, args: string[]): string {
	return execFileSync('git', args, { cwd: mainRoot, encoding: 'utf8' }).trim();
}

/** The common git dir sits in the main checkout, so this works from any worktree. */
export function findMainRoot(): string {
	return dirname(git(process.cwd(), ['rev-parse', '--path-format=absolute', '--git-common-dir']));
}

export function refExists(mainRoot: string, ref: string): boolean {
	return git(mainRoot, ['for-each-ref', '--format=%(refname)', ref]).split('\n').includes(ref);
}

export function getWorktreePath(mainRoot: string, branch: string): string {
	const slug = branch.replace(/[^a-zA-Z0-9._-]+/g, '-');
	return resolve(mainRoot, '..', `${basename(mainRoot)}-${slug}`);
}

function readField(lines: string[], name: string): string | undefined {
	return lines.find((line) => line.split(' ')[0] === name)?.slice(name.length + 1);
}

/** Reads the output of `git worktree list --porcelain`. */
export function parseWorktrees(porcelain: string): Worktree[] {
	return porcelain
		.split('\n\n')
		.map((block) => block.split('\n'))
		.filter(([firstLine]) => firstLine.startsWith('worktree '))
		.map(([firstLine, ...lines]) => ({
			path: firstLine.slice('worktree '.length),
			head: readField(lines, 'HEAD'),
			branch: readField(lines, 'branch')?.replace(/^refs\/heads\//, ''),
			lockReason: readField(lines, 'locked')
		}));
}

/** Runs a script's main function and prints a failure without a stack trace. */
export function runScript(main: () => void): void {
	try {
		main();
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	}
}
