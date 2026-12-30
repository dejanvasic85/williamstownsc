import { z } from 'zod';

const photoUrlSchema = z.url({ protocol: /^https$/ }).nullable();
// Season and team slugs become part of a web address, so nothing else is accepted.
const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const stadlySeasonSchema = z.object({
	slug: slugSchema,
	name: z.string().min(1),
	current: z.boolean()
});

/** The season the club shows now and every one before it, newest first. */
export const stadlySeasonsResponseSchema = z.object({
	seasons: z.array(stadlySeasonSchema)
});

const stadlyCompetitionSchema = z.object({
	matchdayLeagueRef: z.string().min(1),
	/** Which side in the league is this team. Null when Stadly does not know. */
	matchdayTeamRef: z.string().min(1).nullable(),
	leagueName: z.string(),
	competitionName: z.string()
});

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

const stadlyTeamSchema = z.object({
	id: z.string().min(1),
	slug: slugSchema,
	name: z.string().min(1),
	/** Stadly's own label, such as "Under 16" or "Over 35s". */
	ageGroup: z.string().nullable(),
	gender: z.enum(['Male', 'Female', 'Mixed']).nullable(),
	status: z.enum(['forming', 'published', 'past']),
	photoUrl: photoUrlSchema,
	primaryCompetition: stadlyCompetitionSchema.nullable(),
	/** The same squad in earlier seasons, newest first. */
	history: z.array(stadlyTeamHistorySchema),
	coaches: z.array(stadlyCoachSchema),
	players: z.array(stadlyPlayerSchema)
});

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
