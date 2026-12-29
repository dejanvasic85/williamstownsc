import { z } from 'zod';

const stadlyCommitteeMemberSchema = z.object({
	id: z.string().min(1),
	name: z.string().min(1),
	title: z.string().min(1),
	photoUrl: z.url({ protocol: /^https$/ }).nullable()
});

/** The committee, in the order the club chose. */
export const stadlyCommitteeResponseSchema = z.object({
	committee: z.array(stadlyCommitteeMemberSchema)
});

export type CommitteeMember = z.infer<typeof stadlyCommitteeMemberSchema>;
