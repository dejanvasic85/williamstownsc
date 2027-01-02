import { unstable_cache } from 'next/cache';
import 'server-only';

/** Makes the page being built refresh within this many seconds. A shorter timer on the page wins.
 * Next.js has no direct call for this, but a page takes the shortest timer of what it caches. */
export async function limitPageTimer(seconds: number): Promise<void> {
	await unstable_cache(() => Promise.resolve(true), ['page-timer'], { revalidate: seconds })();
}
