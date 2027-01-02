import { differenceInSeconds, set, startOfDay } from 'date-fns';
import { toMelbourneDay } from '@/lib/melbourneDate';

const holdEndHour = 7;
// The longest night, when daylight saving ends.
const longestHoldSeconds = 8 * 60 * 60;

export type OvernightHold = {
	/** How old a saved list can be. Fixed, so a list is not read again as the morning gets closer. */
	listSeconds: number;
	/** How long a page can stay, so it refreshes soon after the hold ends. */
	pageSeconds: number;
};

/** From midnight to 7 AM in Melbourne. Null for the rest of the day. */
export function getOvernightHold(now: Date): OvernightHold | null {
	const melbourneNow = toMelbourneDay(now);
	if (melbourneNow.getHours() >= holdEndHour) {
		return null;
	}

	const holdEnd = set(startOfDay(melbourneNow), { hours: holdEndHour });
	return {
		listSeconds: longestHoldSeconds,
		pageSeconds: Math.max(1, differenceInSeconds(holdEnd, melbourneNow, { roundingMethod: 'ceil' }))
	};
}
