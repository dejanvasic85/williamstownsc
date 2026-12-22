export type Success<TValue> = { ok: true; value: TValue };
export type Failure<TError extends string> = { ok: false; error: TError };

/** The outcome of work that can fail in ways we expect. `TError` lists every failure code. */
export type Result<TValue, TError extends string> = Success<TValue> | Failure<TError>;

export function ok(): Success<void>;
export function ok<TValue>(value: TValue): Success<TValue>;
export function ok<TValue>(value?: TValue) {
	return { ok: true, value };
}

export function fail<TError extends string>(error: TError): Failure<TError> {
	return { ok: false, error };
}
