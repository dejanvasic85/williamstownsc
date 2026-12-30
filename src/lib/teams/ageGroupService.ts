const oldestJuniorAge = 18;
const youngestNamedAge = 16;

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
