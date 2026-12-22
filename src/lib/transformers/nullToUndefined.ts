/** Sanity typegen marks missing fields as `null`; the app models them as optional. */
export type NullToUndefined<T> = T extends null
	? undefined
	: T extends (infer Item)[]
		? NullToUndefined<Item>[]
		: T extends object
			? { [Key in keyof T]: NullToUndefined<T[Key]> }
			: T;

export function nullToUndefined<T>(value: T): NullToUndefined<T> {
	if (value === null) {
		return undefined as NullToUndefined<T>;
	}
	if (Array.isArray(value)) {
		return value.map(nullToUndefined) as NullToUndefined<T>;
	}
	if (typeof value === 'object') {
		const entries = Object.entries(value as Record<string, unknown>).map(([key, item]) => [
			key,
			nullToUndefined(item)
		]);
		return Object.fromEntries(entries) as NullToUndefined<T>;
	}
	return value as NullToUndefined<T>;
}
