'use server';

import { redirect } from 'next/navigation';
import { endDraftPreview } from '@/sanity/lib/draftPreviewCookie';

/** Goes to the home page because the page being previewed may not be published. */
export async function exitDraftPreview() {
	await endDraftPreview();
	redirect('/');
}
