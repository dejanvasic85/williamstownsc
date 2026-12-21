import { z } from 'zod';

export const stadlyFormKindValues = ['player', 'coach', 'general'] as const;

const stadlyFormSchema = z.object({
	name: z.string().min(1),
	kind: z.enum(stadlyFormKindValues),
	teams: z.array(z.object({ name: z.string() })),
	url: z.url()
});

export const stadlyFormsResponseSchema = z.object({
	club: z.object({ name: z.string(), slug: z.string() }),
	forms: z.array(stadlyFormSchema)
});

export type StadlyForm = z.infer<typeof stadlyFormSchema>;
export type StadlyFormKind = StadlyForm['kind'];
