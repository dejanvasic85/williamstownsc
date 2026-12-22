import { describe, expect, it } from 'vitest';
import { parseBranch } from './worktree.ts';

describe('parseBranch', () => {
	it('reads the branch', () => {
		expect(parseBranch(['feat/thing'])).toBe('feat/thing');
	});

	it.each([[[]], [['one', 'two']]])('shows the usage for %j', (args) => {
		expect(() => parseBranch(args)).toThrow('Usage:');
	});

	it('rejects an unknown flag', () => {
		expect(() => parseBranch(['feat/thing', '--nope'])).toThrow('--nope');
	});
});
