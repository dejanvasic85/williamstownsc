import { execFileSync } from 'node:child_process';
import { existsSync, symlinkSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { findMainRoot, getWorktreePath, git, refExists, runScript } from './worktreeGit.ts';

const usage = 'Usage: pnpm wt <branch>';
const envFileName = '.env.local';
const setupCommands = [
	['install', '--frozen-lockfile'],
	['run', 'type:gen']
];

export function parseBranch(args: string[]): string {
	const { positionals } = parseArgs({ args, allowPositionals: true });
	if (positionals.length !== 1) {
		throw new Error(usage);
	}
	return positionals[0];
}

function addWorktree(mainRoot: string, path: string, branch: string): void {
	if (refExists(mainRoot, `refs/heads/${branch}`)) {
		git(mainRoot, ['worktree', 'add', path, branch]);
		return;
	}
	const startPoint = refExists(mainRoot, `refs/remotes/origin/${branch}`)
		? ['--track', '-b', branch, path, `origin/${branch}`]
		: ['--no-track', '-b', branch, path, 'origin/main'];
	git(mainRoot, ['worktree', 'add', ...startPoint]);
}

function main(): void {
	const branch = parseBranch(process.argv.slice(2));
	const mainRoot = findMainRoot();
	const path = getWorktreePath(mainRoot, branch);
	const envPath = resolve(mainRoot, envFileName);

	if (existsSync(path)) {
		throw new Error(`${path} already exists.`);
	}
	if (!existsSync(envPath)) {
		throw new Error(`No ${envFileName} in ${mainRoot}. Create it first, see .env.example.`);
	}

	git(mainRoot, ['fetch', 'origin']);
	addWorktree(mainRoot, path, branch);
	symlinkSync(relative(path, envPath), resolve(path, envFileName));
	setupCommands.forEach((args) => execFileSync('pnpm', args, { cwd: path, stdio: 'inherit' }));

	console.log(`\nWorktree ready on ${branch}:\n  cd ${path}\n  PORT=3004 pnpm dev`);
}

if (import.meta.main) {
	runScript(main);
}
