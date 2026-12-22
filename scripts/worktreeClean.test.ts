import { describe, expect, it } from 'vitest';
import { decideCleanup } from './worktreeClean.ts';

const path = '/code/site-feat-a';
const worktree = { path, head: 'abc', branch: 'feat/a' };
const context = { mergedPrs: [{ number: 7, headRefOid: 'abc' }], processDirs: ['/code/site'] };

describe('decideCleanup', () => {
	it.each([
		['a branch', worktree],
		['a detached commit', { path, head: 'abc' }],
		['a Claude lock', { ...worktree, lockReason: 'claude agent bridge-1 (pid 1 start 2)' }]
	])('removes a merged worktree with %s', (_name, merged) => {
		expect(decideCleanup(merged, context)).toEqual({ remove: true, reason: 'PR 7 merged' });
	});

	it.each([
		['main', { ...worktree, branch: 'main' }, 'on main'],
		['a commit added after the merge', { ...worktree, head: 'def' }, 'not the head'],
		['a lock with no reason', { ...worktree, lockReason: '' }, 'locked'],
		['a lock set by a person', { ...worktree, lockReason: 'on a USB drive' }, 'locked']
	])('keeps %s', (_name, kept, reason) => {
		const decision = decideCleanup(kept, context);
		expect(decision.remove).toBe(false);
		expect(decision.reason).toContain(reason);
	});

	it.each([
		[path, false],
		[`${path}/src`, false],
		[`${path}-two`, true]
	])('with a process running in %s, remove is %s', (dir, remove) => {
		expect(decideCleanup(worktree, { ...context, processDirs: [dir] }).remove).toBe(remove);
	});
});
