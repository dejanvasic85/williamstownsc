import { z } from 'zod';

const photoUrlSchema = z.url({ protocol: /^https$/ }).nullable();
// Season and team slugs become part of a web address, so nothing else is accepted.
const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const stadlySeasonSchema = z.object({
	slug: slugSchema,
	name: z.string().min(1),
	current: z.boolean()
});

/** The seasons the club shows, newest first. The newest is the current one. */
export const stadlySeasonsResponseSchema = z.object({
	seasons: z.array(stadlySeasonSchema)
});

const stadlyCompetitionSchema = z.object({
	matchdayLeagueRef: z.string().min(1),
	/** Which side in the league is this team. Null when Stadly does not know. */
	matchdayTeamRef: z.string().min(1).nullable(),
	leagueName: z.string().nullable(),
	competitionName: z.string().nullable()
});

type LinkedCompetition = z.infer<typeof stadlyCompetitionSchema> & { isPrimary: boolean };

function findPrimaryCompetition(competitions: LinkedCompetition[]): StadlyCompetition | null {
	return competitions.find((competition) => competition.isPrimary) ?? null;
}

const stadlyTeamHistorySchema = z.object({
	season: slugSchema,
	id: z.string().min(1),
	slug: slugSchema
});

const stadlyCoachSchema = z.object({
	name: z.string().min(1),
	title: z.string(),
	photoUrl: photoUrlSchema
});

const stadlyPlayerSchema = z.object({
	name: z.string().min(1),
	position: z.enum(['Goalkeeper', 'Defender', 'Midfielder', 'Forward']).nullable(),
	squadNumber: z.number().int().nullable(),
	captaincy: z.enum(['captain', 'vice_captain']).nullable(),
	photoUrl: photoUrlSchema
});

const stadlyTeamReplySchema = z.object({
	id: z.string().min(1),
	slug: slugSchema,
	name: z.string().min(1),
	/** Stadly's own label, such as "Under 16" or "Over 35s". */
	ageGroup: z.string().nullable(),
	gender: z.enum(['Male', 'Female', 'Mixed']).nullable(),
	status: z.enum(['forming', 'published', 'past']),
	photoUrl: photoUrlSchema,
	/** Every linked competition, cups included. The club may not have picked a main one. */
	competitions: z.array(stadlyCompetitionSchema.extend({ isPrimary: z.boolean() })),
	/** The same squad in earlier seasons, newest first. */
	history: z.array(stadlyTeamHistorySchema),
	coaches: z.array(stadlyCoachSchema),
	players: z.array(stadlyPlayerSchema)
});

/** The site shows one league per team, so only the main one is kept. */
const stadlyTeamSchema = stadlyTeamReplySchema.transform(({ competitions, ...team }) => ({
	...team,
	primaryCompetition: findPrimaryCompetition(competitions)
}));

export const stadlySeasonTeamsResponseSchema = z.object({
	season: stadlySeasonSchema,
	teams: z.array(stadlyTeamSchema)
});

export type StadlySeason = z.infer<typeof stadlySeasonSchema>;
export type StadlyTeam = z.infer<typeof stadlyTeamSchema>;
export type StadlyTeamHistory = z.infer<typeof stadlyTeamHistorySchema>;
export type StadlyCompetition = z.infer<typeof stadlyCompetitionSchema>;
export type StadlyCoach = z.infer<typeof stadlyCoachSchema>;
export type StadlyPlayer = z.infer<typeof stadlyPlayerSchema>;
