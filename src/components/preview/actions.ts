'use server';

import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';

/** Goes to the home page because the page being previewed may not be published. */
export async function exitDraftPreview() {
	(await draftMode()).disable();
	redirect('/');
}
