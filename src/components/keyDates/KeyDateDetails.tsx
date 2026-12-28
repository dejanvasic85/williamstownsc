import type { KeyDateItem } from '@/lib/keyDates/keyDateMapper';

type KeyDateDetailsProps = {
	item: KeyDateItem;
};

/** An event's time, place and link. Renders nothing when it has none of them. */
export function KeyDateDetails({ item }: KeyDateDetailsProps) {
	const summary = [item.time, item.place].filter(Boolean).join(' · ');

	if (!summary && !item.linkUrl) {
		return null;
	}

	return (
		<div className="mt-1 space-y-1 text-sm">
			{summary && <p className="text-base-content/80">{summary}</p>}
			{item.linkUrl && (
				<a
					href={item.linkUrl}
					target="_blank"
					rel="noopener noreferrer"
					className="link text-base-content inline-block font-semibold"
				>
					More details<span className="sr-only"> about {item.title} (opens in a new tab)</span>
				</a>
			)}
		</div>
	);
}
