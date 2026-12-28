import { z } from 'zod';

const minutePrecision = -1;
const timeOfDaySchema = z.iso.time({ precision: minutePrecision });

const stadlyEventSchema = z.object({
	title: z.string().min(1),
	date: z.iso.date(),
	startsAt: timeOfDaySchema.nullable(),
	endsAt: timeOfDaySchema.nullable(),
	place: z.string().nullable(),
	description: z.string().nullable(),
	linkUrl: z.url({ protocol: /^https?$/ }).nullable(),
	cancelled: z.boolean()
});

export const stadlyEventsResponseSchema = z.object({ events: z.array(stadlyEventSchema) });

export type StadlyEvent = z.infer<typeof stadlyEventSchema>;
