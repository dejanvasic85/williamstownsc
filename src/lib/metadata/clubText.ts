/** Adds "| Club Name" to a page title, or leaves the title alone when the club has no name yet. */
export function withClubSuffix(title: string, clubName: string | undefined): string {
	return clubName ? `${title} | ${clubName}` : title;
}

/** " at Club Name" for a sentence, or nothing when the club has no name yet. */
export function atClub(clubName: string | undefined): string {
	return clubName ? ` at ${clubName}` : '';
}
