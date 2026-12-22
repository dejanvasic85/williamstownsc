import { describe, expect, it } from 'vitest';
import { getWorktreePath, parseWorktrees } from './worktreeGit.ts';

describe('getWorktreePath', () => {
	it.each([
		['feat/team-lists', '/code/williamstownsc-feat-team-lists'],
		['fix/a b//c', '/code/williamstownsc-fix-a-b-c'],
		['chore/v1.2-rc', '/code/williamstownsc-chore-v1.2-rc']
	])('puts %s next to the main checkout', (branch, expected) => {
		expect(getWorktreePath('/code/williamstownsc', branch)).toBe(expected);
	});
});

describe('parseWorktrees', () => {
	it('reads the path and branch of each worktree', () => {
		const porcelain = [
			'worktree /code/site\nHEAD abc\nbranch refs/heads/main',
			'worktree /code/site-feat-a\nHEAD def\nbranch refs/heads/feat/a\nlocked claude agent (pid 1)',
			'worktree /code/site-detached\nHEAD 123\ndetached'
		].join('\n\n');

		expect(parseWorktrees(porcelain)).toEqual([
			{ path: '/code/site', head: 'abc', branch: 'main' },
			{
				path: '/code/site-feat-a',
				head: 'def',
				branch: 'feat/a',
				lockReason: 'claude agent (pid 1)'
			},
			{ path: '/code/site-detached', head: '123' }
		]);
	});
});
