import { TZDate } from '@date-fns/tz';
import { addMinutes, differenceInCalendarDays, differenceInMinutes } from 'date-fns';
import { matchDurationMinutes, melbourneTimezone } from '@/lib/matches/fixtureDateTimeService';

export type KickoffCountdown = {
	stage: 'waiting' | 'underway' | 'finished';
	label: string;
};

const minutesInHour = 60;

function formatCount(count: number, unit: string): string {
	return `In ${count} ${unit}${count === 1 ? '' : 's'}`;
}

function formatWait(kickoff: TZDate, now: TZDate): string {
	const days = differenceInCalendarDays(kickoff, now);
	if (days > 1) {
		return formatCount(days, 'day');
	}
	if (days === 1) {
		return 'Tomorrow';
	}

	const minutes = Math.max(1, differenceInMinutes(kickoff, now, { roundingMethod: 'ceil' }));
	return minutes < minutesInHour
		? formatCount(minutes, 'minute')
		: formatCount(Math.floor(minutes / minutesInHour), 'hour');
}

/** How far off a match is, by Melbourne days. Both times are in milliseconds. */
export function getKickoffCountdown(kickoffAt: number, nowAt: number): KickoffCountdown {
	const kickoff = new TZDate(kickoffAt, melbourneTimezone);
	const now = new TZDate(nowAt, melbourneTimezone);

	if (now < kickoff) {
		return { stage: 'waiting', label: formatWait(kickoff, now) };
	}
	return now < addMinutes(kickoff, matchDurationMinutes)
		? { stage: 'underway', label: 'Match underway' }
		: { stage: 'finished', label: 'Match finished' };
}
