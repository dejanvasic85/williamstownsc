import { setTimeout as delay } from 'node:timers/promises';

type HealthBody = { sanity?: string };
type RetryOptions = { attempts: number; retryDelayMs: number };

const usage = 'Usage: node scripts/smokeTest.ts <site-url>';
const requestTimeoutMs = 10_000;
const maxLoggedBodyLength = 200;
const defaultRetryOptionsValue: RetryOptions = { attempts: 6, retryDelayMs: 10_000 };

/** Returns what is wrong, or null when the site is healthy. */
async function findHealthProblem(healthUrl: string): Promise<string | null> {
	try {
		const response = await fetch(healthUrl, { signal: AbortSignal.timeout(requestTimeoutMs) });
		const body = await response.text();
		// Checking the body too means a page that is not the health route cannot pass.
		const isHealthy = response.ok && (JSON.parse(body) as HealthBody).sanity === 'ok';
		return isHealthy ? null : `${response.status} ${body.slice(0, maxLoggedBodyLength)}`;
	} catch (error) {
		return String(error);
	}
}

/** Retries, because a new deploy can take a moment to answer. */
export async function waitUntilHealthy(
	siteUrl: string,
	{ attempts, retryDelayMs }: RetryOptions = defaultRetryOptionsValue
): Promise<boolean> {
	const healthUrl = new URL('/api/health', siteUrl).href;

	for (let attempt = 1; attempt <= attempts; attempt++) {
		const problem = await findHealthProblem(healthUrl);
		if (!problem) {
			console.log(`${healthUrl} is healthy (attempt ${attempt})`);
			return true;
		}

		console.log(`Attempt ${attempt} of ${attempts}: ${problem}`);
		if (attempt < attempts) {
			await delay(retryDelayMs);
		}
	}
	return false;
}

async function main(): Promise<void> {
	const siteUrl = process.argv[2];
	if (!siteUrl) {
		throw new Error(usage);
	}
	if (!(await waitUntilHealthy(siteUrl))) {
		console.error(`::error::${siteUrl} is not healthy after the deploy`);
		process.exitCode = 1;
	}
}

if (import.meta.main) {
	await main();
}
