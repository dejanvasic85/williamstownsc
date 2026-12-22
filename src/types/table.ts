export type TableEntry = {
	teamId: string;
	teamName: string;
	clubName: string;
	logoUrl: string;
	position: number;
	played: number;
	wins: number;
	draws: number;
	losses: number;
	goalsFor: number;
	goalsAgainst: number;
	goalDifference: number;
	points: number;
};

export type TableData = {
	season: number;
	competition: string;
	entries: TableEntry[];
};
