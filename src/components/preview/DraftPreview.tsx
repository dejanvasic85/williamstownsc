'use client';

import { useRouter } from 'next/navigation';
import { useIsPresentationTool } from 'next-sanity/hooks';
import { VisualEditing } from 'next-sanity/visual-editing';
import { exitDraftPreview } from './actions';

/** Keeps a draft page in step with the Studio, and shows a way out when it is open in its own tab. */
export function DraftPreview() {
	const router = useRouter();
	const isPresentationTool = useIsPresentationTool();

	function handleRefresh() {
		router.refresh();
		return Promise.resolve();
	}

	return (
		<>
			<VisualEditing refresh={handleRefresh} />
			{isPresentationTool === false && (
				<aside
					aria-label="Draft preview"
					className="bg-neutral text-neutral-content fixed bottom-28 left-4 z-50 flex items-center gap-3 rounded-lg px-4 py-2 text-sm shadow-lg lg:bottom-4"
				>
					<p>You are viewing drafts</p>
					<form action={exitDraftPreview}>
						<button type="submit" className="btn btn-sm">
							Exit preview
						</button>
					</form>
				</aside>
			)}
		</>
	);
}
