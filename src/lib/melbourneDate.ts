import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';

const melbourneTimezone = 'Australia/Melbourne';
export const isoDateFormat = 'yyyy-MM-dd';

export function toMelbourneDay(now: Date): TZDate {
	return new TZDate(now.getTime(), melbourneTimezone);
}

/** Today in Melbourne as YYYY-MM-DD, whatever the clock of the server or browser says. */
export function toMelbourneDate(now: Date): string {
	return format(toMelbourneDay(now), isoDateFormat);
}
