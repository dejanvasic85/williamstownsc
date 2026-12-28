import { z } from 'zod';

const stadlyClosureSchema = z.object({
	id: z.string().min(1),
	ground: z.string().min(1),
	/** Empty means the whole ground. */
	pitches: z.array(z.string()),
	startsOn: z.iso.date(),
	endsOn: z.iso.date(),
	reason: z.string()
});

export const stadlyClosuresResponseSchema = z.object({ closures: z.array(stadlyClosureSchema) });

export type StadlyClosure = z.infer<typeof stadlyClosureSchema>;
