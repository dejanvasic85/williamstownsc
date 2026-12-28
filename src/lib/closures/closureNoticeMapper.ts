import { addDays, format, parseISO } from 'date-fns';
import { isoDateFormat, toMelbourneDate, toMelbourneDay } from '@/lib/melbourneDate';
import type { StadlyClosure } from '@/lib/stadly/stadlyClosureSchema';

export type ClosureNotice = {
	/** Holds the wording, so a closure someone dismissed shows again when its details change. */
	id: string;
	message: string;
	/** An alert has started. A warning is still to come. */
	type: 'warning' | 'alert';
};

/** How many days before a closure starts the notice goes up. */
const noticeDays = 7;

function formatDay(date: string): string {
	return format(parseISO(date), 'EEE d MMM');
}

function toPlace({ ground, pitches }: StadlyClosure): string {
	return pitches.length > 0 ? `${ground} (${pitches.join(', ')})` : ground;
}

// Never "today": a cached page can be read the day after it was built.
function toDates({ startsOn, endsOn }: StadlyClosure, hasStarted: boolean): string {
	if (startsOn === endsOn) {
		return formatDay(startsOn);
	}
	return hasStarted
		? `until ${formatDay(endsOn)}`
		: `${formatDay(startsOn)} to ${formatDay(endsOn)}`;
}

function toNotice(closure: StadlyClosure, today: string): ClosureNotice {
	const hasStarted = closure.startsOn <= today;
	const message = `${toPlace(closure)} closed ${toDates(closure, hasStarted)}: ${closure.reason}`;
	return { id: `${closure.id}:${message}`, message, type: hasStarted ? 'alert' : 'warning' };
}

/** A notice for each closure that is on now or starts within a week, in the order given. */
export function toClosureNotices(closures: StadlyClosure[], now: Date): ClosureNotice[] {
	const today = toMelbourneDate(now);
	const latestStart = format(addDays(toMelbourneDay(now), noticeDays), isoDateFormat);
	return closures
		.filter(({ startsOn, endsOn }) => endsOn >= today && startsOn <= latestStart)
		.map((closure) => toNotice(closure, today));
}
