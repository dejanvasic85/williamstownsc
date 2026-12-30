const oldestJuniorAge = 18;
const youngestNamedAge = 16;
const oldestNeverNamedAge = 14;

function getAgeLimit(ageGroup: string | null): number | null {
	const match = ageGroup?.match(/^Under (\d+)$/);
	return match ? Number(match[1]) : null;
}

export function isJuniorAgeGroup(ageGroup: string | null): boolean {
	const ageLimit = getAgeLimit(ageGroup);
	return ageLimit !== null && ageLimit <= oldestJuniorAge;
}

/** Stadly never sends the players of an Under 15 or younger team, so no page may promise them. */
export function mayShowPlayers(ageGroup: string | null): boolean {
	const ageLimit = getAgeLimit(ageGroup);
	return ageLimit === null ? ageGroup !== null : ageLimit >= youngestNamedAge;
}

/** The club never names a player aged 14 or under. Every player in one of these teams is. */
export function mustHidePlayers(ageGroup: string | null): boolean {
	const ageLimit = getAgeLimit(ageGroup);
	return ageLimit !== null && ageLimit <= oldestNeverNamedAge;
}
