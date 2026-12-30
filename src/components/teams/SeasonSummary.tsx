import { formatOrdinal } from '@/lib/formatOrdinal';
import type { TableEntry } from '@/types/table';

type SeasonSummaryProps = {
	seasonName: string;
	entry: TableEntry;
	teamCount: number;
	isFinished: boolean;
};

export function SeasonSummary({ seasonName, entry, teamCount, isFinished }: SeasonSummaryProps) {
	const facts = [
		{
			label: isFinished ? 'Final position' : 'Position',
			value: `${formatOrdinal(entry.position)} of ${teamCount}`
		},
		{ label: 'Points', value: entry.points },
		{ label: 'Won, drew, lost', value: `${entry.wins} - ${entry.draws} - ${entry.losses}` },
		{ label: 'Goals for, against', value: `${entry.goalsFor} - ${entry.goalsAgainst}` }
	];

	return (
		<section
			aria-label={`${seasonName} season in short`}
			className="bg-surface mt-6 rounded-xl p-5 md:px-8 md:py-6"
		>
			<dl className="grid grid-cols-2 gap-x-10 gap-y-5 md:flex md:justify-between">
				{facts.map(({ label, value }) => (
					<div key={label} className="flex flex-col-reverse justify-end">
						<dt className="text-sm text-(--color-base-content-secondary)">{label}</dt>
						<dd className="text-2xl font-bold md:text-3xl">{value}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
