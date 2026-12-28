import { TZDate } from '@date-fns/tz';
import { format, parse, subMonths } from 'date-fns';
import type { StadlyEvent } from '@/lib/stadly/stadlyEventSchema';

export type KeyDateItem = {
	title: string;
	/** YYYY-MM-DD. */
	date: string;
	description?: string;
	/** Such as "6:00pm to 9:00pm". Left out when no time is set. */
	time?: string;
	place?: string;
	linkUrl?: string;
	cancelled: boolean;
};

const melbourneTimezone = 'Australia/Melbourne';
const isoDateFormat = 'yyyy-MM-dd';
/** How far back the key dates page goes. A year keeps a whole season up until the next one starts. */
const pastMonthsShown = 12;

function toMelbourneDay(now: Date): TZDate {
	return new TZDate(now.getTime(), melbourneTimezone);
}

/** Today in Melbourne as YYYY-MM-DD, whatever the clock of the server or browser says. */
export function toMelbourneDate(now: Date): string {
	return format(toMelbourneDay(now), isoDateFormat);
}

function formatTime(time: string): string {
	return format(parse(time, 'HH:mm', new Date(0)), 'h:mmaaa');
}

function toTimeLabel({ startsAt, endsAt }: StadlyEvent): string | undefined {
	return startsAt && endsAt ? `${formatTime(startsAt)} to ${formatTime(endsAt)}` : undefined;
}

export function toKeyDate(event: StadlyEvent): KeyDateItem {
	return {
		title: event.title,
		date: event.date,
		description: event.description ?? undefined,
		time: toTimeLabel(event),
		place: event.place ?? undefined,
		linkUrl: event.linkUrl ?? undefined,
		cancelled: event.cancelled
	};
}

/** Every upcoming date, and the past ones recent enough to show. */
export function filterShownKeyDates(items: KeyDateItem[], now: Date): KeyDateItem[] {
	const earliest = format(subMonths(toMelbourneDay(now), pastMonthsShown), isoDateFormat);
	return items.filter((item) => item.date >= earliest);
}

/** The first date from today on that is still going ahead. Expects the earliest first. */
export function findNextKeyDate(items: KeyDateItem[], now: Date): KeyDateItem | null {
	const today = toMelbourneDate(now);
	return items.find((item) => item.date >= today && !item.cancelled) ?? null;
}
