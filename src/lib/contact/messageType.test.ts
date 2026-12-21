import { describe, expect, it } from 'vitest';
import { isJoinClubType, toMessageType } from '@/lib/contact/messageType';

describe('toMessageType', () => {
	it('keeps a message type', () => {
		expect(toMessageType('sponsor')).toBe('sponsor');
		expect(toMessageType('program')).toBe('program');
	});

	it('falls back to general for player, coach, unknown or missing types', () => {
		expect(toMessageType('player')).toBe('general');
		expect(toMessageType('nope')).toBe('general');
		expect(toMessageType(undefined)).toBe('general');
	});
});

describe('isJoinClubType', () => {
	it('is true for the old player and coach links only', () => {
		expect(isJoinClubType('player')).toBe(true);
		expect(isJoinClubType('coach')).toBe(true);
		expect(isJoinClubType('general')).toBe(false);
		expect(isJoinClubType(undefined)).toBe(false);
	});
});
