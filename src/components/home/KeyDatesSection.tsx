import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import type { KeyDateItem } from '@/lib/keyDates/keyDateMapper';
import { routes } from '@/lib/routes';

type KeyDatesSectionProps = {
	nextKeyDate?: KeyDateItem | null;
};

export function KeyDatesSection({ nextKeyDate }: KeyDatesSectionProps) {
	return (
		<div className="bg-secondary/10 border-secondary/30 dark:bg-surface dark:border-secondary flex h-full items-center justify-between gap-4 border p-6 md:rounded-2xl">
			<div>
				<h2 className="text-2xl font-bold">Key Dates</h2>
				<p className="text-base-content/70 mt-1">
					{nextKeyDate ? (
						<>
							Next: {nextKeyDate.title},{' '}
							<time dateTime={nextKeyDate.date}>
								{format(parseISO(nextKeyDate.date), 'EEE d MMM')}
							</time>
						</>
					) : (
						'See the important dates for the season.'
					)}
				</p>
			</div>
			<Link href={routes.keyDates()} className="btn btn-secondary shrink-0">
				View Key Dates
			</Link>
		</div>
	);
}
