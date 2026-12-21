/** Drops the items a mapper rejected by returning `null`. */
export function filterPresent<T>(items: (T | null)[]): T[] {
	return items.filter((item): item is T => item !== null);
}
