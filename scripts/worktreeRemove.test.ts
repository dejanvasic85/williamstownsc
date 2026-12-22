import { describe, expect, it } from 'vitest';
import { parseRemoveArgs } from './worktreeRemove.ts';

describe('parseRemoveArgs', () => {
	it('does not force by default', () => {
		expect(parseRemoveArgs(['feat/thing'])).toEqual({ branch: 'feat/thing', force: false });
	});

	it.each([[['feat/thing', '--force']], [['--force', 'feat/thing']]])(
		'reads --force in any position: %j',
		(args) => {
			expect(parseRemoveArgs(args)).toEqual({ branch: 'feat/thing', force: true });
		}
	);

	it('shows the usage when there is no branch', () => {
		expect(() => parseRemoveArgs(['--force'])).toThrow('Usage:');
	});

	it('refuses main, even with --force', () => {
		expect(() => parseRemoveArgs(['main', '--force'])).toThrow('never removed');
	});
});
