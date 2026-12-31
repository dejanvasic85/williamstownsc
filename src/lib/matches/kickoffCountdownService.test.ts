import { expect, it } from 'vitest';
import { getKickoffCountdown } from './kickoffCountdownService';

/** Saturday 3:00pm in Melbourne. */
const kickoffValue = Date.parse('2027-05-08T15:00:00+10:00');

it.each([
	['2027-05-06T23:00:00+10:00', 'waiting', 'In 2 days'],
	['2027-05-07T00:30:00+10:00', 'waiting', 'Tomorrow'],
	['2027-05-08T00:30:00+10:00', 'waiting', 'In 14 hours'],
	['2027-05-08T14:00:00+10:00', 'waiting', 'In 1 hour'],
	['2027-05-08T14:15:00+10:00', 'waiting', 'In 45 minutes'],
	['2027-05-08T14:59:30+10:00', 'waiting', 'In 1 minute'],
	['2027-05-08T15:00:00+10:00', 'underway', 'Match underway'],
	['2027-05-08T16:59:00+10:00', 'underway', 'Match underway'],
	['2027-05-08T17:00:00+10:00', 'finished', 'Match finished']
])('at %s the match is %s: %s', (now, stage, label) => {
	expect(getKickoffCountdown(kickoffValue, Date.parse(now))).toEqual({ stage, label });
});
