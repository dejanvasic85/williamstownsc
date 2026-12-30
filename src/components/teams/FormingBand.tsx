import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { sanityImageLoader } from '@/lib/sanityImageLoader';
import type { SeasonOption } from '@/lib/teams/pastSeasonService';

type FormingBandProps = {
	seasonName: string;
	/** False for the younger teams, whose players never show on the site. */
	willNamePlayers: boolean;
	hasCoaches: boolean;
	logoUrl: string | null;
	latestResults: SeasonOption | null;
};

const logoSize = 184;

type FormingMessage = Pick<FormingBandProps, 'willNamePlayers' | 'hasCoaches'>;

function buildMessage({ willNamePlayers, hasCoaches }: FormingMessage): string {
	if (willNamePlayers) {
		return "We're putting the squad together for the new season. The squad list will be announced soon.";
	}
	const message = "We're getting the team ready for the new season.";
	return hasCoaches ? `${message} Meet the coaches below.` : message;
}

export function FormingBand({
	seasonName,
	willNamePlayers,
	hasCoaches,
	logoUrl,
	latestResults
}: FormingBandProps) {
	const heading = `Our ${seasonName} ${willNamePlayers ? 'squad' : 'team'} is taking shape`;
	const message = buildMessage({ willNamePlayers, hasCoaches });

	return (
		<section className="bg-brand mt-6 flex flex-col items-center gap-6 rounded-xl px-6 py-8 text-center text-white md:flex-row md:gap-14 md:px-14 md:py-12 md:text-left">
			{logoUrl && (
				<Image
					loader={sanityImageLoader}
					src={logoUrl}
					alt=""
					width={logoSize}
					height={logoSize}
					className="h-28 w-28 shrink-0 object-contain md:h-46 md:w-46"
				/>
			)}
			<div className="flex max-w-2xl flex-col items-center gap-4 md:items-start">
				<h2 className="text-3xl font-black text-balance md:text-4xl">{heading}</h2>
				<p className="text-lg">{message}</p>
				{latestResults && (
					<Link
						href={latestResults.href}
						className="bg-secondary text-secondary-content flex items-center gap-2 rounded-full px-6 py-3 font-semibold transition-opacity hover:opacity-90"
					>
						See {latestResults.name} results
						<ArrowRight className="h-4 w-4" aria-hidden="true" />
					</Link>
				)}
			</div>
		</section>
	);
}
